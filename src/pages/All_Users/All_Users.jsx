import React, { useEffect, useState, useContext } from "react";
import { StoreContext } from "../../context/StoreContext";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "./All_Users.css";

const All_Users = ({ url }) => {
  const { token } = useContext(StoreContext);
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch all users
  const fetchUsers = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await axios.get(`${url}/api/admin/all-users`, {
        headers: { token },
      });
      if (res.data.success) {
        setUsers(res.data.data);
      } else {
        toast.error("Failed to fetch users");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error fetching users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [token]);

  // Group users by area
  const groupedByArea = users.reduce((acc, user) => {
    const areaName = user.area || "Unknown Area";
    if (!acc[areaName]) acc[areaName] = [];
    acc[areaName].push(user);
    return acc;
  }, {});

  // ✅ Toggle block/unblock a specific user
  const toggleBlock = async (userId, isCurrentlyBlocked) => {
    if (
      !window.confirm(
        `Are you sure you want to ${isCurrentlyBlocked ? "Unblock" : "Block"} this user?`,
      )
    )
      return;

    try {
      const res = await axios.post(
        `${url}/api/admin/user/toggle-block/${userId}`,
        {},
        { headers: { token } },
      );

      if (res.data.success) {
        toast.info(res.data.message);
        // Update the users array locally
        setUsers((prev) =>
          prev.map((u) =>
            u._id === userId ? { ...u, isBlocked: res.data.isBlocked } : u,
          ),
        );
      }
    } catch (err) {
      console.error(err);
      toast.error("Block action failed");
    }
  };

  if (loading) return <p className="loading-text">Loading users...</p>;

  return (
    <div className="all-users">
      <h2>All Users Management</h2>

      {Object.entries(groupedByArea).map(([areaName, areaUsers]) => (
        <section key={areaName} className="area-section">
          <h3>
            {areaName} ({areaUsers.length})
          </h3>

          <div className="users-grid">
            {areaUsers.map((user) => (
              <div key={user._id} className="user-card">
                <p>
                  <strong>Name:</strong> {user.name}
                </p>
                <p>
                  <strong>Email:</strong> {user.email}
                </p>
                {user.phone && (
                  <p>
                    <strong>Phone:</strong> {user.phone}
                  </p>
                )}
                {user.address && (
                  <p>
                    <strong>Address:</strong> {user.address}
                  </p>
                )}
                <p>
                  <strong>Role:</strong>{" "}
                  <span
                    className={
                      user.role === "admin" ? "role-admin" : "role-user"
                    }
                  >
                    {user.role.toUpperCase()}
                  </span>
                </p>
                <p>
                  <strong>Status:</strong>{" "}
                  <span className={user.isBlocked ? "blocked" : "active"}>
                    {user.isBlocked ? "BLOCKED" : "ACTIVE"}
                  </span>
                </p>
                <p>
                  <strong>Joined:</strong>{" "}
                  {new Date(user.createdAt).toLocaleDateString()}
                </p>

                {/* SEE HISTORY BUTTON */}
                <button
                  className="history-btn"
                  onClick={() => navigate(`/admin/user-history/${user._id}`)}
                >
                  👁️ See History
                </button>

                {/* BLOCK / UNBLOCK BUTTON */}
                <button
                  className={user.isBlocked ? "unblock-btn" : "block-btn"}
                  onClick={() => toggleBlock(user._id, user.isBlocked)}
                >
                  {user.isBlocked ? "🔓 Unblock Customer" : "🚫 Block Customer"}
                </button>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

export default All_Users;

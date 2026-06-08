import React, { useEffect, useState, useContext, useCallback } from "react";
import { StoreContext } from "../../context/StoreContext";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "./All_Users.css";
import { ConfirmDialog } from "../../components/ConfirmDialog/ConfirmDialog";

const All_Users = ({ url }) => {
  const { token } = useContext(StoreContext);
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmBlock, setConfirmBlock] = useState(null);

  const fetchUsers = useCallback(async () => {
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
  }, [url, token]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const groupedByArea = users.reduce((acc, user) => {
    const areaName = user.area || "Unknown Area";
    if (!acc[areaName]) acc[areaName] = [];
    acc[areaName].push(user);
    return acc;
  }, {});

  const runToggleBlock = async (userId, isCurrentlyBlocked) => {
    try {
      setSubmitting(true);
      const res = await axios.post(
        `${url}/api/admin/user/toggle-block/${userId}`,
        {},
        { headers: { token } },
      );

      if (res.data.success) {
        toast.info(res.data.message);
        setUsers((prev) =>
          prev.map((u) =>
            u._id === userId ? { ...u, isBlocked: res.data.isBlocked } : u,
          ),
        );
      }
    } catch (err) {
      console.error(err);
      toast.error("Block action failed");
    } finally {
      setSubmitting(false);
      setConfirmBlock(null);
    }
  };

  if (loading && users.length === 0) {
    return (
      <div
        className="all-users all-users--loading"
        aria-busy="true"
        aria-live="polite"
      >
        <div className="users-skeleton-title" />
        <div className="users-skeleton-grid">
          <div className="users-skeleton-card" />
          <div className="users-skeleton-card" />
          <div className="users-skeleton-card" />
        </div>
        <p className="users-loading-caption">Loading users…</p>
      </div>
    );
  }

  return (
    <div className="all-users">
      <ConfirmDialog
        open={Boolean(confirmBlock)}
        title={
          confirmBlock?.isCurrentlyBlocked ? "Unblock customer" : "Block customer"
        }
        message={
          confirmBlock
            ? confirmBlock.isCurrentlyBlocked
              ? `${confirmBlock.name} will be able to place orders again.`
              : `${confirmBlock.name} will not be able to place orders until unblocked.`
            : ""
        }
        confirmText={
          confirmBlock?.isCurrentlyBlocked ? "Unblock" : "Block"
        }
        cancelText="Cancel"
        variant={confirmBlock?.isCurrentlyBlocked ? "primary" : "danger"}
        onCancel={() => !submitting && setConfirmBlock(null)}
        onConfirm={() =>
          confirmBlock &&
          runToggleBlock(confirmBlock.userId, confirmBlock.isCurrentlyBlocked)
        }
        confirmDisabled={submitting}
      />

      <header className="users-page-header">
        <h1 className="users-page-title">Customers</h1>
        <p className="users-page-subtitle">
          View accounts by area, open order history, or block access.
        </p>
        <button
          type="button"
          className="users-refresh-btn"
          onClick={() => fetchUsers()}
          disabled={loading}
        >
          {loading ? "Refreshing…" : "Refresh list"}
        </button>
      </header>

      {loading && users.length > 0 ? (
        <p className="users-inline-loading" aria-live="polite">
          Updating…
        </p>
      ) : null}

      {!loading && users.length === 0 ? (
        <div className="users-empty" role="status">
          <h2 className="users-empty-title">No users yet</h2>
          <p className="users-empty-text">
            When customers register, they will appear here grouped by delivery
            area.
          </p>
          <button
            type="button"
            className="users-primary-btn"
            onClick={() => fetchUsers()}
          >
            Try again
          </button>
        </div>
      ) : null}

      {Object.entries(groupedByArea).map(([areaName, areaUsers]) => (
        <section key={areaName} className="area-section">
          <h2 className="area-heading">
            {areaName}{" "}
            <span className="users-count-badge">{areaUsers.length}</span>
          </h2>

          <div className="users-grid">
            {areaUsers.map((user) => (
              <article key={user._id} className="user-card">
                <p>
                  <strong>Name</strong> {user.name}
                </p>
                <p>
                  <strong>Email</strong> {user.email}
                </p>
                {user.phone ? (
                  <p>
                    <strong>Phone</strong> {user.phone}
                  </p>
                ) : null}
                {user.address ? (
                  <p>
                    <strong>Address</strong> {user.address}
                  </p>
                ) : null}
                <p>
                  <strong>Role</strong>{" "}
                  <span
                    className={
                      user.role === "admin" ? "role-admin" : "role-user"
                    }
                  >
                    {user.role.toUpperCase()}
                  </span>
                </p>
                <p>
                  <strong>Status</strong>{" "}
                  <span className={user.isBlocked ? "blocked" : "active"}>
                    {user.isBlocked ? "Blocked" : "Active"}
                  </span>
                </p>
                <p>
                  <strong>Joined</strong>{" "}
                  {new Date(user.createdAt).toLocaleDateString()}
                </p>

                <div className="user-card-actions">
                  <button
                    type="button"
                    className="history-btn"
                    onClick={() => navigate(`/admin/user-history/${user._id}`)}
                  >
                    Order history
                  </button>
                  <button
                    type="button"
                    className={user.isBlocked ? "unblock-btn" : "block-btn"}
                    onClick={() =>
                      setConfirmBlock({
                        userId: user._id,
                        isCurrentlyBlocked: user.isBlocked,
                        name: user.name || user.email || "This customer",
                      })
                    }
                  >
                    {user.isBlocked ? "Unblock" : "Block"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

export default All_Users;

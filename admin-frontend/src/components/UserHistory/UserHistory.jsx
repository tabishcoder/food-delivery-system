import React, { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import "./UserHistory.css"
const UserHistory = ({ url }) => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { token } = useContext(StoreContext);

  const [history, setHistory] = useState([]);
  const [userInfo, setUserInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUserHistory = async () => {
    try {
      const res = await axios.get(`${url}/api/admin/user-history/${userId}`, {
        headers: { token },
      });
      if (res.data.success) {
        setHistory(res.data.data);
        // User info is now inside the first order's user object because of .populate()
        if (res.data.data.length > 0) {
          setUserInfo(res.data.data[0].user);
        }
      }
    } catch (err) {
      toast.error("Error fetching data");
    } finally {
      setLoading(false);
    }
  };

  const toggleBlock = async () => {
    if (
      !window.confirm(
        `Are you sure you want to ${
          userInfo.isBlocked ? "Unblock" : "Block"
        } this user?`
      )
    )
      return;
    try {
      const res = await axios.post(
        `${url}/api/admin/user/toggle-block/${userId}`,
        {},
        { headers: { token } }
      );
      if (res.data.success) {
        toast.info(res.data.message);
        setUserInfo({ ...userInfo, isBlocked: res.data.isBlocked });
      }
    } catch (err) {
      toast.error("Block action failed");
    }
  };

  useEffect(() => {
    fetchUserHistory();
  }, [userId]);

  if (loading) return <p>Loading...</p>;

  return (
    <div className="user-history add flex-col">
      <div className="history-header">
        <button onClick={() => navigate(-1)}>← Back</button>
        <h2>Customer Profile</h2>
      </div>

      {userInfo && (
        <div className="user-info-banner">
          <div>
            <p>
              <strong>Name:</strong> {userInfo.name}
            </p>
            <p>
              <strong>Email:</strong> {userInfo.email}
            </p>
            <p>
              <strong>Phone:</strong> {userInfo.phone}
            </p>
          </div>
          <button
            className={userInfo.isBlocked ? "unblock-btn" : "block-btn"}
            onClick={toggleBlock}
          >
            {userInfo.isBlocked ? "🔓 Unblock Customer" : "🚫 Block Customer"}
          </button>
        </div>
      )}

      <h3>Order History</h3>
      <div className="history-table">
        {history.map((order) => (
          <div key={order._id} className="history-card">
            {order.orderNumber ? <p>Order #: {order.orderNumber}</p> : null}
            <p>Date: {new Date(order.createdAt).toLocaleDateString()}</p>
            <p>Total: Rs {order.totalAmount}</p>
            <p className={`status ${order.status}`}>
              {order.status.toUpperCase()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UserHistory;

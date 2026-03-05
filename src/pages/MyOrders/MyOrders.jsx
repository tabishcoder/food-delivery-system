import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import "./MyOrders.css";
import { useDispatch, useSelector } from "react-redux";
import { assets } from "../../assets/frontend_assets/assets";
import { setCartItems } from "../../redux/slices/cartSlice";
import {
  removeOrder,
  setActiveOrder,
  setOrders,
} from "../../redux/slices/orderSlice";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import GiveFeedback from "../../components/GiveFeedback/GiveFeedback";

const MyOrders = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const token = useSelector((state) => state.auth.token);
  const url = useSelector((state) => state.auth.backendUrl);
  const currentDinnerDate = useSelector((state) => state.food.dinnerDate);

  const [deliveryTime, setDeliveryTime] = useState("");
  const [orders, setLocalOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("placed");
  const [refreshFlag, setRefreshFlag] = useState(0);
  
  const url1 =
    "https://img.icons8.com/?size=100&id=wx8uPx8fpvDL&format=png&color=000000";
  const fetchDeliveryTime = async () => {
    try {
      const res = await axios.get(`${url}/api/orders/delivery-time`, {
        headers: { token },
      });
      if (res.data.success) setDeliveryTime(res.data.deliveryTime || "");
    } catch (error) {
      // Check if server sent a response
      if (
        error.response &&
        error.response.data &&
        error.response.data.message
      ) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Something went wrong");
      }
      console.error(error); // optional, for debugging
    }
  };


  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${url}/api/orders/my-orders`, {
        headers: { token },
      });

      if (res.data.success) {
        setLocalOrders(res.data.data || []);
        dispatch(setOrders(res.data.data || []));

        const active = (res.data.data || []).find(
          (o) => o.status === "placed" && o.deliveryDate === currentDinnerDate
        );
        dispatch(setActiveOrder(active || null));
      } else {
        setLocalOrders([]);
        dispatch(setOrders([]));
      }
    } catch {
      toast.error("Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchOrders();
      fetchDeliveryTime();
    }
  }, [token, refreshFlag]);

  const filteredOrders = useMemo(
    () => orders.filter((o) => o.status === filter),
    [orders, filter]
  );

  const handleEditOrder = async (order) => {
    const ok = window.confirm(
      "Edit this order?\nThis will delete the existing order and load items into your cart."
    );
    if (!ok) return;

    try {
      await axios.delete(`${url}/api/orders/${order._id}`, {
        headers: { token },
      });

      dispatch(
        setCartItems(
          order.items.map((i) => ({
            productId: i._id,
            quantity: i.quantity,
            name: i.name,
            price: i.price,
          }))
        )
      );

      dispatch(removeOrder(order._id));
      dispatch(setActiveOrder(null));
      toast.success("Order loaded into cart");
      setRefreshFlag((f) => f + 1);
      navigate("/");
    } catch {
      toast.error("Failed to edit order");
    }
  };

  const getDeliveryRange = (timeStr, addMinutes = 60) => {
    if (!timeStr) return "";
    const [time, period] = timeStr.split(" ");
    let [h, m] = time.split(":").map(Number);
    if (period === "PM" && h !== 12) h += 12;
    if (period === "AM" && h === 12) h = 0;

    const start = new Date();
    start.setHours(h, m, 0, 0);
    const end = new Date(start.getTime() + addMinutes * 60000);

    const fmt = (d) => {
      let hr = d.getHours();
      const min = d.getMinutes().toString().padStart(2, "0");
      const p = hr >= 12 ? "PM" : "AM";
      hr = hr % 12 || 12;
      return `${hr}:${min} ${p}`;
    };
    return `${fmt(start)} – ${fmt(end)}`;
  };

  return (
    <div className="my-orders">
      <header className="orders-header">
        <div>
          <h2>My Orders</h2>
          {deliveryTime && (
            <p className="delivery-time">
              Estimated delivery:{" "}
              <strong>{getDeliveryRange(deliveryTime)}</strong>
            </p>
          )}
        </div>

        <div className="controls">
          <div className="filter-group">
            {["placed", "delivered", "rejected"].map((f) => (
              <button
                key={f}
                className={`filter-btn ${filter === f ? "active" : ""}`}
                onClick={() => setFilter(f)}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
            <button
              className="icon-btn"
              onClick={() => setRefreshFlag((f) => f + 1)}
            >
              ⟳
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {loading ? (
          <div className="skeleton-list">Loading…</div>
        ) : filteredOrders.length === 0 ? (
          <div className="no-orders card">
            <img src={url1} className="empty-ill" alt="" />

            {filter === "placed" && (
              <>
                <h3>No active orders</h3>
                <p>Looks like you haven’t placed an order yet.</p>
              </>
            )}

            {filter === "delivered" && (
              <>
                <h3>Congratulations 🎉</h3>
                <p>Your delivered orders will come here</p>
              </>
            )}

            {filter === "rejected" && (
              <>
                <h3>Wow! 🙌</h3>
                <p>You have no rejected orders.</p>
              </>
            )}

            <div className="cta-row">
              <button className="primary" onClick={() => navigate("/")}>
                Order Now
              </button>
              <button
                className="ghost"
                onClick={() => setRefreshFlag((f) => f + 1)}
              >
                Refresh
              </button>
            </div>
          </div>
        ) : (
          <div className="orders-grid">
            {filteredOrders.map((order) => (
              <article className="order-card card" key={order._id}>
                <div className="card-left">
                  <img src={url1} className="order-img" alt="" />
                </div>

                <div className="card-body">
                  <div className="card-top">
                    <h4 className="items-title">
                      {order.items
                        .map((i) => `${i.name} x${i.quantity}`)
                        .join(", ")}
                    </h4>
                    <span className={`status-badge status-${order.status}`}>
                      {order.status}
                    </span>
                  </div>

                  <div className="meta-row">
                    <div className="meta-item">
                      <small>Dinner Date</small>
                      <strong>{order.deliveryDate}</strong>
                    </div>

                    <div className="meta-item">
                      <small>Delivery Time</small>
                      <strong>{getDeliveryRange(deliveryTime)}</strong>
                    </div>

                    <div className="meta-item">
                      <small>Total</small>
                      <strong>Rs {order.totalAmount}</strong>
                    </div>
                  </div>

                  <div className="card-actions">
                    {order.status === "placed" &&
                      order.deliveryDate === currentDinnerDate && (
                        <button
                          className="btn edit-btn"
                          onClick={() => handleEditOrder(order)}
                        >
                          Edit
                        </button>
                      )}
                    <button
                      className="btn outline"
                      onClick={() => setRefreshFlag((f) => f + 1)}
                    >
                      Refresh
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <GiveFeedback/>
    </div>
  );
};

export default MyOrders;

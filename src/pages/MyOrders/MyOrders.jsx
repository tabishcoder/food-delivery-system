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

const MyOrders = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const token = useSelector((state) => state.auth.token);
  const url = useSelector((state) => state.auth.backendUrl);
  const currentDinnerDate = useSelector((state) => state.food.dinnerDate);

  const [deliveryTime, setDeliveryTime] = useState("");
  const [orders, setLocalOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("placed"); // default to placed
  const [refreshFlag, setRefreshFlag] = useState(0);

  // fetch delivery time
  const fetchDeliveryTime = async () => {
    try {
      const res = await axios.get(`${url}/api/orders/delivery-time`, {
        headers: { token },
      });
      if (res.data.success) setDeliveryTime(res.data.deliveryTime || "");
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch delivery time");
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
    } catch (err) {
      console.error("Error fetching orders", err);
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

  // filtered list
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  const handleEditOrder = async (order) => {
    const ok = window.confirm(
      `Edit this order?\nThis will delete the existing order and load items into your cart.`
    );
    if (!ok) return;

    try {
      await axios.delete(`${url}/api/orders/${order._id}`, {
        headers: { token },
      });

      const normalized = order.items.map((item) => ({
        productId: item._id,
        quantity: item.quantity,
        name: item.name,
        price: item.price,
      }));

      dispatch(setCartItems(normalized));
      dispatch(removeOrder(order._id));
      dispatch(setActiveOrder(null));

      toast.success("Order deleted and loaded into cart!");
      setRefreshFlag((f) => f + 1);
      navigate("/");
    } catch (err) {
      console.error(err);
      toast.error("Failed to edit order.");
    }
  };

  const handleRefresh = () => setRefreshFlag((f) => f + 1);

  const getDeliveryRange = (timeStr, addMinutes = 30) => {
    if (!timeStr) return "";
    const [time, period] = timeStr.split(" ");
    let [hours, minutes] = time.split(":").map(Number);
    if (period === "PM" && hours !== 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
    const startDate = new Date();
    startDate.setHours(hours, minutes, 0, 0);
    const endDate = new Date(startDate.getTime() + addMinutes * 60000);
    const format = (date) => {
      let h = date.getHours();
      const m = date.getMinutes().toString().padStart(2, "0");
      const p = h >= 12 ? "PM" : "AM";
      h = h % 12 || 12;
      return `${h}:${m} ${p}`;
    };
    return `${format(startDate)} – ${format(endDate)}`;
  };

  const formatCurrency = (num) =>
    typeof num === "number" ? num.toLocaleString("en-IN") : num;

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
          <div
            className="filter-group"
            role="tablist"
            aria-label="Order filters"
          >
            {["placed", "delivered", "rejected"].map((f) => (
              <button
                key={f}
                className={`filter-btn ${filter === f ? "active" : ""}`}
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
            <button
              className="icon-btn refresh-btn"
              title="Refresh"
              onClick={handleRefresh}
            >
              ⟳
            </button>
          </div>
        </div>
      </header>

      <main className="orders-main container">
        {loading ? (
          <div className="skeleton-list">Loading...</div>
        ) : filteredOrders.length === 0 ? (
          <div className="no-orders card">
            <img
              src={assets.empty_orders}
              alt="No orders"
              className="empty-ill"
            />
            <h3>No orders yet</h3>
            <p>Looks like you haven't placed any orders.</p>
            <div className="cta-row">
              <button className="primary" onClick={() => navigate("/")}>
                Order Now
              </button>
              <button className="ghost" onClick={handleRefresh}>
                Refresh
              </button>
            </div>
          </div>
        ) : (
          <div className="orders-grid">
            {filteredOrders.map((order) => (
              <article className="order-card card" key={order._id}>
                <div className="card-left">
                  <img
                    src={assets.parcel_icon}
                    alt="parcel"
                    className="order-img"
                  />
                </div>

                <div className="card-body">
                  <div className="card-top">
                    <h4 className="items-title">
                      {order.items
                        .map((i) => `${i.name} x${i.quantity}`)
                        .join(", ")}
                    </h4>
                    <div className={`status-badge status-${order.status}`}>
                      {order.status}
                    </div>
                  </div>

                  <div className="meta-row">
                    <div className="meta-item">
                      <small>Dinner Date</small>
                      <strong>{order.deliveryDate || "-"}</strong>
                    </div>

                    <div className="meta-item">
                      <small>Delivery Time</small>
                      <strong>{getDeliveryRange(deliveryTime)}</strong>
                    </div>

                    <div className="meta-item">
                      <small>Total</small>
                      <strong>Rs {formatCurrency(order.totalAmount)}</strong>
                    </div>
                  </div>

                  <div className="card-actions">
                    {order.deliveryDate === currentDinnerDate &&
                      order.status === "placed" && (
                        <button
                          className="btn edit-btn"
                          onClick={() => handleEditOrder(order)}
                        >
                          Edit
                        </button>
                      )}
                    <button className="btn outline" onClick={handleRefresh}>
                      Refresh
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default MyOrders;

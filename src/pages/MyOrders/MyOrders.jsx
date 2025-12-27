import { useEffect, useState } from "react";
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
  const cartItems = useSelector((state) => state.cart.cartItems);
  const [deliveryTime, setDeliveryTime] = useState("");

  const [orders, setLocalOrders] = useState([]);
  const fetchDeliveryTime = async () => {
    try {
      const res = await axios.get(`${url}/api/orders/delivery-time`, {
        headers: { token },
      });

      if (res.data.success) {
        setDeliveryTime(res.data.deliveryTime);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch delivery time");
    }
  };
useEffect(() => {
  if (token) {
    fetchOrders();
    fetchDeliveryTime();
  }
}, [token]);

  // Fetch orders
  const fetchOrders = async () => {
    try {
      const res = await axios.get(`${url}/api/orders/my-orders`, {
        headers: { token },
      });

      if (res.data.success) {
        console.log(res.data);
        setLocalOrders(res.data.data);
        dispatch(setOrders(res.data.data));

        const active = res.data.data.find(
          (o) => o.status === "placed" && o.deliveryDate === currentDinnerDate
        );
        dispatch(setActiveOrder(active || null));
      }
    } catch (err) {
      console.error("Error fetching orders", err);
      toast.error("Failed to fetch orders");
    }
  };

  useEffect(() => {
    if (token) fetchOrders();
  }, [token]);

  // Edit order
  const handleEditOrder = async (order) => {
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
      fetchOrders();
      navigate("/");
    } catch (err) {
      console.error(err);
      toast.error("Failed to edit order.");
    }
  };
const getDeliveryRange = (timeStr, addMinutes = 30) => {
  if (!timeStr) return "";

  // Example input: "8:10 PM"
  const [time, period] = timeStr.split(" ");
  let [hours, minutes] = time.split(":").map(Number);

  // Convert to 24h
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

  return (
    <div className="my-orders">
      <h2>My Orders</h2>
      {deliveryTime && (
        <p className="delivery-time">
          Estimated Delivery Time:{" "}
          <strong>{getDeliveryRange(deliveryTime)}</strong>
        </p>
      )}

      <div className="container">
        {orders.length === 0 ? (
          <div className="no-orders">You have not placed any orders yet.</div>
        ) : (
          orders.map((order) => (
            <div key={order._id} className="order-card">
              <img
                src={assets.parcel_icon}
                alt="Parcel"
                className="order-img"
              />

              <div className="order-details">
                <p className="order-items">
                  <strong>Items:</strong>{" "}
                  {order.items
                    .map((i) => `${i.name} x ${i.quantity}`)
                    .join(", ")}
                </p>
                <p className="order-date">
                  <strong>Dinner Date:</strong> {order.deliveryDate || "-"}
                </p>
              </div>

              <div className="order-meta">
                <div className="order-price">Rs {order.totalAmount}</div>
                <div className="order-status">
                  <span>●</span> {order.status}
                </div>
                <div className="order-actions">
                  {order.deliveryDate === currentDinnerDate &&
                    order.status === "placed" && (
                      <button
                        className="edit-btn"
                        onClick={() => handleEditOrder(order)}
                      >
                        Edit
                      </button>
                    )}
                  <button className="refresh-btn" onClick={fetchOrders}>
                    Refresh
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default MyOrders;

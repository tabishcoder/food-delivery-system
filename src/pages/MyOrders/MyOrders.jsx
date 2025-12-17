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
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

const MyOrders = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const token = useSelector((state) => state.auth.token);
  const url = useSelector((state) => state.auth.backendUrl);
  const currentDinnerDate = useSelector((state) => state.food.dinnerDate);
  const cartItems = useSelector((state) => state.cart.cartItems);

  const [orders, setLocalOrders] = useState([]);
  useEffect(() => {
    console.log("🛒 CART UPDATED:", cartItems);
  }, [cartItems]);

  // Fetch orders
  const fetchOrders = async () => {
    try {
      const res = await axios.get(`${url}/api/orders/my-orders`, {
        headers: { token },
      });

      if (res.data.success) {
        setLocalOrders(res.data.data);
        dispatch(setOrders(res.data.data));

        // Find active order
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
  // Edit order
  const handleEditOrder = async (order) => {
    try {
      console.log("Editing order:", order);

      // 1️⃣ Delete the old order
      await axios.delete(`${url}/api/orders/${order._id}`, {
        headers: { token },
      });

      // 2️⃣ Normalize items for cart
      // Use _id of the order item as key
      const normalized = order.items.map((item) => ({
        productId: item._id, // cart key
        quantity: item.quantity,
        name: item.name, // keep name for reference in cart
        price: item.price, // keep price
      }));

      console.log("Normalized items for cart:", normalized);

      // 3️⃣ Save to Redux cart
      dispatch(setCartItems(normalized));

      // 4️⃣ Remove order from Redux orders list
      dispatch(removeOrder(order._id));

      // 5️⃣ Clear active order
      dispatch(setActiveOrder(null));

      toast.success("Order deleted and loaded into cart!");

      // 6️⃣ Refresh orders
      fetchOrders();
      navigate("/")
    } catch (err) {
      console.error(err);
      toast.error("Failed to edit order.");
    }
  };

  return (
    <div className="my-orders">
      <h2>Orders</h2>

      <div className="container">
        {orders.length === 0 ? (
          <div>You have not placed any order yet</div>
        ) : (
          orders.map((order) => (
            <div key={order._id} className="my-orders-order">
              <img src={assets.parcel_icon} alt="Parcel" />

              <div className="order-details">
                <p className="order-items">
                  <strong>Items:</strong>{" "}
                  {order.items
                    .map((i) => `${i.name} x ${i.quantity}`)
                    .join(", ")}
                </p>

                <p>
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

                  <button onClick={fetchOrders}>Refresh</button>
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

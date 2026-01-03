import { useEffect, useState } from "react";
import "./PlaceOrder.css";
import axios from "axios";
import { toast } from "sonner";
import { useNavigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { clearCart, selectTotalCartAmount } from "../../redux/slices/cartSlice";
import UpdateAddressModal from "./UpdateAddressModal";
import { FaShoppingCart } from "react-icons/fa";
import { setActiveOrder } from "../../redux/slices/orderSlice";

const PlaceOrder = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();
  const bill = location.state?.bill;

  const totalAmount = useSelector(selectTotalCartAmount);
  const cartItems = useSelector((state) => state.cart.cartItems);
  const food_list = useSelector((state) => state.food.food_list || []);
  const currentDinner = useSelector((state) => state.food.currentDinner || []);
  const dinnerDate = useSelector((state) => state.food.dinnerDate || "");
  const token = useSelector((state) => state.auth.token);
  const url = useSelector((state) => state.auth.backendUrl);

  const [showAddressModal, setShowAddressModal] = useState(false);
  const [user, setUser] = useState(null);
  const [deliveryTime, setDeliveryTime] = useState("");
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
  useEffect(() => {
    if (!token) return;

    const loadDeliveryTime = async () => {
      try {
        const res = await axios.get(`${url}/api/orders/delivery-time`, {
          headers: { token },
        });
        if (res.data.success) setDeliveryTime(res.data.deliveryTime || "");
        
      } catch (err) {
        console.error(err);
        toast.error(
          err?.response?.data?.message || "Failed to fetch delivery time"
        );
      }
    };

    loadDeliveryTime();
  }, [token, url]);

  useEffect(() => {
    if (!bill) {
      toast.error("Please review cart first");
      navigate("/cart");
    }
  }, [bill, navigate]);

  // Load user profile
  useEffect(() => {
    if (!token) return;
    const loadUser = async () => {
      try {
        const res = await axios.get(`${url}/api/user/me`, {
          headers: { token },
        });
        if (res.data.success) setUser(res.data.data);
      } catch {
        toast.error("Error loading profile");
      }
    };
    loadUser();
  }, [token, url]);

  const placeOrder = async (e) => {
    e.preventDefault();
    if (!totalAmount) return toast.error("Cart is empty!");
    if (!user?.address) return toast.info("Please Add Your Address First!");

    const allFoods = [...food_list, ...currentDinner];

    const orderItems = Object.entries(cartItems)
      .filter(([_, qty]) => qty > 0)
      .map(([id, qty]) => {
        const product = allFoods.find((f) => String(f._id) === id);
        return {
          _id: id,
          name: product?.name || "Unknown Item",
          quantity: qty,
          price: product?.price || 0,
        };
      });

    if (orderItems.length === 0) return toast.error("Cart items not found!");

    const orderData = {
      items: orderItems,
      totalAmount: bill.total,
      deliveryDate: dinnerDate,
    };

    try {
      const response = await axios.post(`${url}/api/orders/place`, orderData, {
        headers: { token },
      });
      if (response.data.success) {
        toast.success("Order placed successfully!");
        dispatch(clearCart());
        if (dinnerDate)
          dispatch(
            setActiveOrder({
              orderId: response.data.data._id,
              items: orderItems,
              dinnerDate,
            })
          );
        navigate("/myorders");
      } else toast.error(response.data.message || "Failed to place order");
    } catch (err) {
      console.error(err);
     const backendMsg =
       err?.response?.data?.message ||
       "Something went wrong while placing the order";
     toast.error(backendMsg);
    }
  };

  return (
    <div className="app place-order-container">
      {/* LEFT SIDE: USER INFO */}
      <div className="user-info">
        <h2 className="title">Delivery Information</h2>

        <div className="info-item">
          <label>Deliver To</label>
          <p>{user?.address || "No address saved"}</p>
          <button onClick={() => setShowAddressModal(true)}>Edit</button>
        </div>
        <div>
          {deliveryTime && (
            <p className="delivery-time">
              Estimated delivery:{" "}
              <strong>{getDeliveryRange(deliveryTime)}</strong>
            </p>
          )}
        </div>

        <div className="info-item">
          <label>Phone</label>
          <p>{user?.phone || "No phone saved"}</p>
        </div>
      </div>

      {/* RIGHT SIDE: ORDER SUMMARY */}
      <div className="order-summary">
        <div className="payment-card">
          <h3>Payment Method</h3>
          <p>Cash on Delivery</p>
        </div>

        <div className="bill-summary">
          <h3>Order Summary</h3>

          <div className="order-items">
            {Object.entries(cartItems)
              .filter(([_, qty]) => qty > 0)
              .map(([id, qty]) => {
                const product = [...food_list, ...currentDinner].find(
                  (f) => String(f._id) === id
                );
                return (
                  <div className="summary-item" key={id}>
                    <span>
                      {product?.name || "Item"} × {qty}
                    </span>
                  </div>
                );
              })}
          </div>

          <div className="summary-item total">
            <b>Total Payable</b>
            <b>PKR {bill.total}</b>
          </div>
        </div>

        <button className="place-order-btn" onClick={placeOrder}>
          <FaShoppingCart className="buy-icon" />
          <span>Confirm Order - PKR {bill.total}</span>
        </button>
      </div>

      {showAddressModal && (
        <UpdateAddressModal
          user={user}
          close={() => setShowAddressModal(false)}
          refresh={setUser}
        />
      )}
    </div>
  );
};

export default PlaceOrder;

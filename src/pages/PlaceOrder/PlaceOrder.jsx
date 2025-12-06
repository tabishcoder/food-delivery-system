import { useEffect, useState } from "react";
import "./PlaceOrder.css";
import axios from "axios";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { clearCart, selectTotalCartAmount } from "../../redux/slices/cartSlice";
import UpdateAddressModal from "./UpdateAddressModal";
import { FaShoppingCart } from "react-icons/fa";

const PlaceOrder = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const totalAmount = useSelector(selectTotalCartAmount);
  const cartItems = useSelector((state) => state.cart.cartItems);
  const food_list = useSelector((state) => state.food.food_list || []);
  const currentDinner = useSelector((state) => state.food.currentDinner || []);
  const token = useSelector((state) => state.auth.token);
  const url = useSelector((state) => state.auth.backendUrl);

  const [showAddressModal, setShowAddressModal] = useState(false);
  const [user, setUser] = useState(null);

  // Load user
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

    if (!totalAmount) {
      toast.error("Cart is empty!");
      return;
    }

    // Merge food sources (same as Cart)
    const allFoods = [...food_list, ...currentDinner];

    // Build final items
    const orderItems = Object.entries(cartItems)
      .filter(([id, qty]) => qty > 0)
      .map(([productId, qty]) => {
        const product = allFoods.find((f) => String(f._id) === productId);

        return {
          productId,
          name: product?.name || "Unknown Item",
          quantity: qty,
          price: product?.price || 0,
        };
      });

    console.log("Cart Items:", cartItems);
    console.log("Selected Order Items:", orderItems);

    if (orderItems.length === 0) {
      toast.error("Cart items not found in product list!");
      return;
    }

    const orderData = {
      items: orderItems,
      totalAmount: totalAmount + 50,
    };

    try {
      const response = await axios.post(`${url}/api/orders/place`, orderData, {
        headers: { token },
      });

      if (response.data.success) {
        toast.success("Order placed successfully!");
        dispatch(clearCart());
        navigate("/orders");
      } else {
        toast.error(response.data.message || "Failed to place order");
      }
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong while placing the order");
    }
  };

  return (
    <div className="app place-order-container">
      {/* Left */}
      <div className="user-info">
        <h2 className="title">Delivery Information</h2>
        <div className="info-item">
          <label>Deliver To</label>
          <p>{user?.address || "No address saved"}</p>
          <button onClick={() => setShowAddressModal(true)}>Edit</button>
        </div>

        <div className="info-item">
          <label>Phone</label>
          <p>{user?.phone || "No phone saved"}</p>
        </div>
      </div>

      {/* Right */}
      <div className="order-summary">
        <div className="payment-card">
          <h3>Payment Method</h3>
          <p>Cash on Delivery</p>
        </div>

        <div className="bill-summary">
          <h3>Bill Summary</h3>
          <div className="summary-item">
            <span>Subtotal</span>
            <span>PKR {totalAmount}</span>
          </div>
          <div className="summary-item">
            <span>Delivery Fee</span>
            <span>PKR {totalAmount === 0 ? 0 : 50}</span>
          </div>
          <div className="summary-item total">
            <b>Total</b>
            <b>PKR {totalAmount === 0 ? 0 : totalAmount + 50}</b>
          </div>
        </div>

        <button className="place-order-btn" onClick={placeOrder}>
          <FaShoppingCart className="buy-icon" />
          <span>Place Order - PKR {totalAmount + 50}</span>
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

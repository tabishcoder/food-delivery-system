import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useSelector, useDispatch } from "react-redux";
import {
  addToCart,
  removeFromCart,
  setCartItems,
} from "../../redux/slices/cartSlice";
import "./CurrentDinner.css";
import { useNavigate } from "react-router-dom";

const CurrentDinner = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const cartItems = useSelector((state) => state.cart.cartItems);
  const activeOrder = useSelector((state) => state.orders.activeOrder);
  const token = useSelector((state) => state.auth.token);

  const url = import.meta.env.VITE_API_URL;

  const [dinnerItems, setDinnerItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState("");

  const isLocked = activeOrder !== null;

  // 🔐 AUTH GUARD (ONLY LOGIC ADDED)
  const requireLogin = (action) => {
    if (!token) {
      toast.info("Please Login / Create Account first");
      return;
    }
    action();
  };

  const fetchDinner = async () => {
    try {
      setLoading(true);

      const res = await axios.get(`${url}/api/menu/currentDinner`);
      const items = res.data.data || [];

      setDinnerItems(items);
      setDate(res.data.dinnerDate);

      // 🔥 CLEAN CART (keep valid items only)
      const validItemIds = new Set(items.map((i) => i._id));
      const cleanedCart = [];

      Object.entries(cartItems).forEach(([itemId, qty]) => {
        if (validItemIds.has(itemId)) {
          cleanedCart.push({
            productId: itemId,
            quantity: qty,
          });
        }
      });

      dispatch(setCartItems(cleanedCart));
    } catch (err) {
      toast.error("Failed to fetch today's dinner");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDinner();
  }, []);

  if (loading) return <p className="loading">Loading dinner...</p>;
  if (!dinnerItems.length)
    return <p className="no-dinner">No dinner available today</p>;

  return (
    <section className="current-dinner">
      <h2 className="dinner-title">🍽 Dinner for {date}</h2>

      {isLocked && (
        <div className="locked-banner">
          🔒 You already placed today’s order
          <span>
            Go to <strong>My Orders → Edit</strong> to modify
          </span>
        </div>
      )}

      <div className="dinner-grid">
        {dinnerItems.map((item, idx) => (
          <div
            key={item._id}
            className="dinner-card"
            style={{ animationDelay: `${idx * 0.08}s` }}
          >
            <div className="dinner-info">
              <h3>{item.name}</h3>
              <p className="desc">{item.description || "Fresh & delicious"}</p>
              <p className="price">Rs {item.price}</p>
            </div>

            {isLocked ? (
              <button className="btn locked" disabled>
                Order Placed
              </button>
            ) : !cartItems[item._id] ? (
              <button
                className="btn add"
                onClick={() =>
                  requireLogin(() => dispatch(addToCart(item._id)))
                }
              >
                + Add
              </button>
            ) : (
              <div className="counter">
                <button
                  onClick={() =>
                    requireLogin(() => dispatch(removeFromCart(item._id)))
                  }
                >
                  −
                </button>
                <span>{cartItems[item._id]}</span>
                <button
                  onClick={() =>
                    requireLogin(() => dispatch(addToCart(item._id)))
                  }
                >
                  +
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="checkout-container">
        <button
          className="btn-checkout"
          onClick={() => requireLogin(() => navigate("/cart"))}
        >
          Proceed To Cart <span>&rarr;</span>
        </button>
      </div>
    </section>
  );
};

export default CurrentDinner;

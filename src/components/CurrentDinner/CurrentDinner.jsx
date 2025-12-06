// src/components/User/CurrentDinner.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useSelector, useDispatch } from "react-redux";
import {
  addToCart,
  removeFromCart,
} from "../../redux/slices/cartSlice";
import "./CurrentDinner.css";

const CurrentDinner = () => {
  const dispatch = useDispatch();
  const cartItems = useSelector((state) => state.cart.cartItems);
  const url = import.meta.env.VITE_API_URL;

  const [dinnerItems, setDinnerItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState("");

  const fetchDinner = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${url}/api/menu/currentDinner`);
      setDinnerItems(res.data.data || []);
      setDate(res.data.dinnerDate);
      setLoading(false);
    } catch (err) {
      setLoading(false);
      toast.error("Failed to fetch today's dinner");
    }
  };

  useEffect(() => {
    fetchDinner();
  }, []);

  if (loading) return <p className="loading">Loading dinner...</p>;
  if (!dinnerItems.length)
    return <p className="no-dinner">No dinner available today</p>;

  return (
    <div className="current-dinner-container">
      <h2 className="current-dinner-title">Dinner for {date}</h2>
      <div className="dinner-grid">
        {dinnerItems.map((item, idx) => (
          <div
            key={item._id}
            className="dinner-item-card"
            style={{ animationDelay: `${idx * 0.1}s` }}
          >
            <div className="dinner-item-info">
              <h3 className="dinner-item-name">{item.name}</h3>
              <p className="dinner-item-desc">{item.description || "-"}</p>
              <p className="dinner-item-price">${item.price}</p>
            </div>

            {!cartItems[item._id] ? (
              <button
                className="add-btn"
                onClick={() => dispatch(addToCart(item._id))}
              >
                Add
              </button>
            ) : (
              <div className="cart-counter">
                <button onClick={() => dispatch(removeFromCart(item._id))}>
                  -
                </button>
                <span>{cartItems[item._id]}</span>
                <button onClick={() => dispatch(addToCart(item._id))}>+</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default CurrentDinner;

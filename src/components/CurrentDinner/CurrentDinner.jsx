// src/components/User/CurrentDinner.jsx
import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import "./CurrentDinner.css"; // we'll define some simple styles

const CurrentDinner = () => {
  const { url, cartItems, addToCart, removeFromCart } =
    useContext(StoreContext);
  const [dinnerItems, setDinnerItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchDinner = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${url}/api/menu/currentDinner`);
      setDinnerItems(res.data.data || []);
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
      <h2 className="current-dinner-title">Today's Dinner</h2>
      <div className="dinner-grid">
        {dinnerItems.map((item) => (
          <div key={item._id} className="dinner-item-card">
            <div className="dinner-item-info">
              <p className="dinner-item-name">{item.name}</p>
              <p className="dinner-item-desc">{item.description || "-"}</p>
              <p className="dinner-item-price">${item.price}</p>
            </div>
            {!cartItems[item._id] ? (
              <button className="add-btn" onClick={() => addToCart(item._id)}>
                Add
              </button>
            ) : (
              <div className="cart-counter">
                <button onClick={() => removeFromCart(item._id)}>-</button>
                <span>{cartItems[item._id]}</span>
                <button onClick={() => addToCart(item._id)}>+</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default CurrentDinner;

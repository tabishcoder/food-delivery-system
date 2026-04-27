import  { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useSelector, useDispatch } from "react-redux";
import {
  addToCart,
  removeFromCart,
  setCartItems,
} from "../../redux/slices/cartSlice";
import { useNavigate } from "react-router-dom";
import "./CurrentDinner.css";

const DEFAULT_IMAGE =
  "https://res.cloudinary.com/dppgxpdue/image/upload/v1/menu-items/default-food.png";

const CurrentDinner = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const cartItems = useSelector((state) => state.cart.cartItems);
  const activeOrder = useSelector((state) => state.orders.activeOrder);
  const token = useSelector((state) => state.auth.token);
  const url = import.meta.env.VITE_API_URL;

  const [dinnerItems, setDinnerItems] = useState([]);
  const [activeCategory, setActiveCategory] = useState("All");
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState("");
  const [orderClosingHour, setOrderClosingHour] = useState("");
  const [timer, setTimer] = useState("");
  const isLocked = activeOrder !== null;
  const [backendMessage, setBackendMessage] = useState("");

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
      setBackendMessage(res.data.message || "");
      const items = res.data.data || [];
      const closingHour = res.data.orderClosingHour; // ✅ Correct

      setDinnerItems(items);
      setDate(res.data.dinnerDate);
      setOrderClosingHour(closingHour);

      // Clean cart
      const validItemIds = new Set(items.map((i) => i._id));
      const cleanedCart = Object.entries(cartItems)
        .filter(([id]) => validItemIds.has(id))
        .map(([id, qty]) => ({ productId: id, quantity: qty }));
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

  // ================== TIMER ==================
  useEffect(() => {
    if (!orderClosingHour || !date) return;

    const closingDate = new Date(date); // e.g., "Saturday, December 27, 2025"
    closingDate.setHours(orderClosingHour, 0, 0, 0); // set closing hour

    const interval = setInterval(() => {
      const now = new Date();
      const diff = closingDate - now;

      if (diff <= 0) {
        setTimer("Order closed");
        clearInterval(interval);
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimer(`${hours}h ${minutes}m ${seconds}s left`);
    }, 1000);

    return () => clearInterval(interval);
  }, [orderClosingHour, date]);

  // Categories
  const categories = useMemo(() => {
    const cats = [...new Set(dinnerItems.map((i) => i.category))];
    console.log(cats);
    console.log(dinnerItems)
    return ["All", ...cats];
  }, [dinnerItems]);

  // 24hr number + date string -> "1:00 PM 27/12/2025"
  const formatAMPM = (hour24, dateStr) => {
    if (!hour24 || !dateStr) return "";
    const dateObj = new Date(dateStr);
    dateObj.setHours(hour24, 0, 0, 0);

    let hours = dateObj.getHours();
    const minutes = dateObj.getMinutes();
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'

    const day = dateObj.getDate().toString().padStart(2, "0");
    const month = (dateObj.getMonth() + 1).toString().padStart(2, "0");
    const year = dateObj.getFullYear();

    return `${hours}:${minutes
      .toString()
      .padStart(2, "0")} ${ampm} ${day}/${month}/${year}`;
  };

  const filteredItems = useMemo(() => {
    if (activeCategory === "All") return dinnerItems;
    return dinnerItems.filter((i) => i.category === activeCategory);
  }, [dinnerItems, activeCategory]);

  if (loading)
    return (
      <section
        className="current-dinner current-dinner-loading"
        aria-busy="true"
        aria-label="Loading today’s menu"
      >
        <p className="loading-label">Loading today’s menu…</p>
        <div className="dinner-skeleton-grid">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="dinner-card-skeleton" />
          ))}
        </div>
      </section>
    );
  if (!dinnerItems.length)
    return <p className="no-dinner">{backendMessage}</p>;

  return (
    <section className="current-dinner">
      <h2 className="dinner-title-card">
        🍽 Dinner for <span>{date}</span>
      </h2>

      <h3 className="order-close-time">
        Order close time: {formatAMPM(orderClosingHour, date)}{" "}
        <span className="timer">{timer}</span>
      </h3>

      {isLocked && (
        <div className="locked-banner">
          🔒 Your order has been successfully placed and will be delivered on
          time.
          <div>
            Need to make changes? Go to <strong>My Orders → Edit</strong>.
          </div>
        </div>
      )}

      {/* CATEGORY BAR */}
      <div className="category-sticky">
        <div className="category-bar">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`category-btn ${
                activeCategory === cat ? "active" : ""
              }`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* FOOD GRID */}
      <div className="dinner-grid">
        {filteredItems.map((item) => (
          <div key={item._id} className="dinner-card">
            <img
              src={item.imageUrl || DEFAULT_IMAGE}
              alt={item.name}
              className="food-img"
            />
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
          Proceed To Cart →
        </button>
      </div>
    </section>
  );
};

export default CurrentDinner;

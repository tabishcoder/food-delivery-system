import  { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useSelector, useDispatch } from "react-redux";
import {
  addToCart,
  removeFromCart,
  setCartItems,
} from "../../redux/slices/cartSlice";
import { setCurrentDinner, setDinnerDate } from "../../redux/slices/foodSlice";
import { useNavigate } from "react-router-dom";
import "./CurrentDinner.css";

function formatCloseTimePk(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

function formatPlainPkClock(hour24, minute = 0) {
  if (!Number.isFinite(hour24) || hour24 < 0 || hour24 > 23) return "";
  const m = Number.isFinite(Number(minute))
    ? Math.max(0, Math.min(59, Math.floor(Number(minute))))
    : 0;
  const h12 = hour24 % 12 || 12;
  const ap = hour24 >= 12 ? "PM" : "AM";
  return `${h12}:${String(m).padStart(2, "0")} ${ap}`;
}

const DEFAULT_IMAGE =
  "https://res.cloudinary.com/dppgxpdue/image/upload/v1/menu-items/default-food.png";

const CurrentDinner = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const cartItems = useSelector((state) => state.cart.cartItems);
  const activeOrder = useSelector((state) => state.orders.activeOrder);
  const token = useSelector((state) => state.auth.token);
  const url = import.meta.env.VITE_API_URL;
  const selectedAreaId = useSelector((state) => state.area.selectedAreaId);

  const [dinnerItems, setDinnerItems] = useState([]);
  const [activeCategory, setActiveCategory] = useState("All");
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState("");
  const [orderClosingHour, setOrderClosingHour] = useState("");
  const [orderClosingMinute, setOrderClosingMinute] = useState(0);
  const [nextPreviewHour, setNextPreviewHour] = useState(null);
  const [nextPreviewMinute, setNextPreviewMinute] = useState(0);
  const [closingAtIso, setClosingAtIso] = useState(null);
  const [timer, setTimer] = useState("");
  const isLocked = activeOrder !== null;
  const [backendMessage, setBackendMessage] = useState("");
  const [previewClosesSameDay, setPreviewClosesSameDay] = useState(false);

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
      const res = await axios.get(`${url}/api/menu/currentDinner`, {
        params: { areaId: selectedAreaId || undefined },
      });
      setBackendMessage(res.data.message || "");
      const items = res.data.data || [];
      const closingHourRaw =
        res.data.dinnerOrderClosingHour ?? res.data.orderClosingHour;
      const closingHour = Number(closingHourRaw);
      const isoRaw = res.data.dinnerClosingAtIso ?? res.data.closingAtIso;

      setDinnerItems(items);
      const labelDate = res.data.dinnerDate ?? "";
      setDate(labelDate);
      dispatch(setCurrentDinner(items));
      dispatch(setDinnerDate(labelDate));
      setOrderClosingHour(Number.isFinite(closingHour) ? closingHour : "");
      const om = Number(res.data.orderClosingMinute ?? res.data.dinnerOrderClosingMinute);
      setOrderClosingMinute(Number.isFinite(om) ? om : 0);
      const nh = Number(res.data.nextDinnerDisplayHour);
      setNextPreviewHour(Number.isFinite(nh) ? nh : null);
      const nm = Number(res.data.nextDinnerDisplayMinute);
      setNextPreviewMinute(Number.isFinite(nm) ? nm : 0);
      setClosingAtIso(typeof isoRaw === "string" ? isoRaw : null);
      setPreviewClosesSameDay(res.data.previewClosesSameDay === true);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch when area changes
  }, [selectedAreaId]);

  // ================== TIMER ==================
  useEffect(() => {
    const tick = (endMs) => {
      const diff = endMs - Date.now();
      if (diff <= 0) {
        setTimer("Order closed");
        return false;
      }
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setTimer(`${hours}h ${minutes}m ${seconds}s left`);
      return true;
    };

    if (closingAtIso) {
      const end = Date.parse(closingAtIso);
      if (!Number.isFinite(end)) return undefined;
      if (!tick(end)) return undefined;
      const interval = setInterval(() => {
        if (!tick(end)) clearInterval(interval);
      }, 1000);
      return () => clearInterval(interval);
    }

    if (typeof orderClosingHour !== "number" || !date) return undefined;

    const closingDate = new Date(date);
    closingDate.setHours(orderClosingHour, orderClosingMinute, 0, 0);
    const interval = setInterval(() => {
      const diff = closingDate - Date.now();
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
  }, [closingAtIso, orderClosingHour, orderClosingMinute, date]);

  // Categories
  const categories = useMemo(() => {
    const cats = [
  ...new Set(
    dinnerItems
      .map((i) => i.category?.name)
      .filter(Boolean)
  ),
];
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
        Order close time:{" "}
        {formatCloseTimePk(closingAtIso) ||
          (typeof orderClosingHour === "number"
            ? `${formatPlainPkClock(orderClosingHour, orderClosingMinute)} (Pakistan)`
            : formatAMPM(orderClosingHour, date))}{" "}
        <span className="timer">{timer}</span>
      </h3>

      {typeof nextPreviewHour === "number" && (
        <p className="meal-preview-hint">
          After orders close, the next dinner listing usually appears from about{" "}
          <strong>{formatPlainPkClock(nextPreviewHour, nextPreviewMinute)}</strong>{" "}
          Pakistan time. That value is your admin setting{" "}
          <strong>next dinner display time</strong> ({nextPreviewHour}:
          {String(nextPreviewMinute).padStart(2, "0")} on a 24-hour clock)—it is{" "}
          <em>not</em> the same as the order closing time above.
        </p>
      )}

      {previewClosesSameDay ? (
        <p className="meal-preview-hint">
          Note: In your selected area, tomorrow’s dinner may be visible earlier,
          but the <strong>preview closes the same day (tonight)</strong>.
        </p>
      ) : null}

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
              {Number.isFinite(Number(item.priceHalf)) && Number(item.priceHalf) > 0 ? (
                <div className="price-row" aria-label="Pricing">
                  <span className="price-chip">
                    Half <strong>Rs {Number(item.priceHalf)}</strong>
                  </span>
                  <span className="price-chip">
                    Full{" "}
                    <strong>
                      Rs {Number(item.priceFull ?? item.price)}
                    </strong>
                  </span>
                </div>
              ) : (
                <div className="price-row" aria-label="Price">
                  <span className="price-chip">
                    Price{" "}
                    <strong>
                      Rs {Number(item.priceFull ?? item.price)}
                    </strong>
                  </span>
                </div>
              )}
            </div>

            {isLocked ? (
              <button className="btn locked" disabled>
                Order Placed
              </button>
            ) : (
              <div className="size-counters" role="group" aria-label="Select size and quantity">
                {Number.isFinite(Number(item.priceHalf)) && Number(item.priceHalf) > 0 ? (
                  <div className="size-counter">
                    <div className="size-label">Half</div>
                    {!cartItems[`${item._id}|half`] ? (
                      <button
                        type="button"
                        className="btn add"
                        onClick={() =>
                          requireLogin(() => dispatch(addToCart({ id: item._id, size: "half" })))
                        }
                      >
                        + Add Half
                      </button>
                    ) : (
                      <div className="counter">
                        <button
                          type="button"
                          onClick={() =>
                            requireLogin(() =>
                              dispatch(removeFromCart({ id: item._id, size: "half" }))
                            )
                          }
                        >
                          −
                        </button>
                        <span>{cartItems[`${item._id}|half`]}</span>
                        <button
                          type="button"
                          onClick={() =>
                            requireLogin(() =>
                              dispatch(addToCart({ id: item._id, size: "half" }))
                            )
                          }
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                ) : null}

                <div className="size-counter">
                  <div className="size-label">Full</div>
                  {!cartItems[`${item._id}|full`] ? (
                    <button
                      type="button"
                      className="btn add"
                      onClick={() =>
                        requireLogin(() => dispatch(addToCart({ id: item._id, size: "full" })))
                      }
                    >
                      + Add Full
                    </button>
                  ) : (
                    <div className="counter">
                      <button
                        type="button"
                        onClick={() =>
                          requireLogin(() =>
                            dispatch(removeFromCart({ id: item._id, size: "full" }))
                          )
                        }
                      >
                        −
                      </button>
                      <span>{cartItems[`${item._id}|full`]}</span>
                      <button
                        type="button"
                        onClick={() =>
                          requireLogin(() =>
                            dispatch(addToCart({ id: item._id, size: "full" }))
                          )
                        }
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="checkout-container">
        <button
          type="button"
          className="btn-checkout"
          onClick={() =>
            requireLogin(() => {
              try {
                sessionStorage.setItem("gk_cart_meal_tab", "dinner");
              } catch {
                /* ignore */
              }
              navigate("/cart");
            })
          }
        >
          Proceed To Cart →
        </button>
      </div>
    </section>
  );
};

export default CurrentDinner;

import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useSelector, useDispatch } from "react-redux";
import {
  addToLunchCart,
  removeFromLunchCart,
  setLunchCartItems,
} from "../../redux/slices/cartSlice";
import { setCurrentLunch, setLunchDate } from "../../redux/slices/foodSlice";
import { useNavigate } from "react-router-dom";
import "../CurrentDinner/CurrentDinner.css";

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

const CurrentLunch = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const cartItems = useSelector((state) => state.cart.lunchCartItems);
  const activeOrder = useSelector((state) => state.orders.activeLunchOrder);
  const token = useSelector((state) => state.auth.token);
  const selectedAreaId = useSelector((state) => state.area.selectedAreaId);
  const url =
    useSelector((state) => state.auth.backendUrl) ||
    import.meta.env.VITE_API_URL ||
    "";

  const [lunchItems, setLunchItems] = useState([]);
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

  const fetchLunch = async () => {
    if (!url) return;
    try {
      setLoading(true);
      const res = await axios.get(`${url}/api/menu/currentLunch`, {
        params: { areaId: selectedAreaId || undefined },
      });
      console.log(res);
      setBackendMessage(res.data.message || "");
      const items = res.data.data || [];

      if (res.data.mealType && res.data.mealType !== "lunch") {
        toast.error("Unexpected menu response for lunch.");
        setLunchItems([]);
        setDate("");
        setOrderClosingHour("");
        setOrderClosingMinute(0);
        setNextPreviewHour(null);
        setNextPreviewMinute(0);
        setClosingAtIso(null);
        return;
      }

      const closingHour = Number(res.data.lunchOrderClosingHour);
      const isoRaw = res.data.lunchClosingAtIso;

      setLunchItems(items);
      const labelDate = res.data.lunchDate ?? res.data.dinnerDate ?? "";
      setDate(labelDate);
      dispatch(setCurrentLunch(items));
      dispatch(setLunchDate(labelDate));
      setOrderClosingHour(Number.isFinite(closingHour) ? closingHour : "");
      const closingMin = Number(res.data.lunchOrderClosingMinute);
      setOrderClosingMinute(Number.isFinite(closingMin) ? closingMin : 0);
      const nh = Number(
        res.data.lunchNextDisplayHour ?? res.data.nextLunchDisplayHour,
      );
      setNextPreviewHour(Number.isFinite(nh) ? nh : null);
      const nm = Number(
        res.data.lunchNextDisplayMinute ?? res.data.nextLunchDisplayMinute,
      );
      setNextPreviewMinute(Number.isFinite(nm) ? nm : 0);
      setClosingAtIso(typeof isoRaw === "string" ? isoRaw : null);
      setPreviewClosesSameDay(res.data.previewClosesSameDay === true);

      const validItemIds = new Set(items.map((i) => i._id));
      const cleanedCart = Object.entries(cartItems)
        .filter(([id]) => validItemIds.has(id))
        .map(([id, qty]) => ({ productId: id, quantity: qty }));
      dispatch(setLunchCartItems(cleanedCart));
    } catch (err) {
      toast.error("Failed to fetch today's lunch");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLunch();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch when API base is known
  }, [selectedAreaId, url]);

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

    setTimer("");
    return undefined;
  }, [closingAtIso]);

  const categories = useMemo(() => {
    const cats = [
      ...new Set(lunchItems.map((i) => i.category?.name).filter(Boolean)),
    ];

    return ["All", ...cats];
  }, [lunchItems]);

  const filteredItems = useMemo(() => {
  if (activeCategory === "All") return lunchItems;

  return lunchItems.filter(
    (i) => i.category?.name === activeCategory
  );
}, [lunchItems, activeCategory]);

  if (loading)
    return (
      <section
        className="current-dinner current-dinner-loading"
        aria-busy="true"
        aria-label="Loading today’s lunch menu"
      >
        <p className="loading-label">Loading today’s lunch menu…</p>
        <div className="dinner-skeleton-grid">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="dinner-card-skeleton" />
          ))}
        </div>
      </section>
    );
  if (!lunchItems.length) return <p className="no-dinner">{backendMessage}</p>;

  return (
    <section className="current-dinner">
      <h2 className="dinner-title-card">
        🥪 Lunch for <span>{date}</span>
      </h2>

      <h3 className="order-close-time">
        Order close time:{" "}
        {formatCloseTimePk(closingAtIso) ||
          (typeof orderClosingHour === "number"
            ? `${formatPlainPkClock(orderClosingHour, orderClosingMinute)} (Pakistan)`
            : "—")}{" "}
        <span className="timer">{timer}</span>
      </h3>

      {typeof nextPreviewHour === "number" && (
        <p className="meal-preview-hint">
          After orders close, the next lunch listing usually appears from about{" "}
          <strong>{formatPlainPkClock(nextPreviewHour, nextPreviewMinute)}</strong>{" "}
          Pakistan time.
          That value is your admin setting{" "}
          <strong>next lunch display time</strong> ({nextPreviewHour}:
          {String(nextPreviewMinute).padStart(2, "0")} on a 24-hour clock)—it is{" "}
          <em>not</em> the same as the order closing time above.
        </p>
      )}

      {previewClosesSameDay ? (
        <p className="meal-preview-hint">
          Note: In your selected area, tomorrow’s lunch may be visible earlier,
          but the <strong>preview closes the same day (tonight)</strong>.
        </p>
      ) : null}

      {isLocked && (
        <div className="locked-banner">
          🔒 Your lunch order has been successfully placed and will be delivered
          on time.
          <div>
            Need to make changes? Go to <strong>My Orders → Edit</strong>.
          </div>
        </div>
      )}

      <div className="category-sticky">
        <div className="category-bar">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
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
              <button type="button" className="btn locked" disabled>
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
                          requireLogin(() =>
                            dispatch(addToLunchCart({ id: item._id, size: "half" }))
                          )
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
                              dispatch(
                                removeFromLunchCart({ id: item._id, size: "half" })
                              )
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
                              dispatch(addToLunchCart({ id: item._id, size: "half" }))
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
                        requireLogin(() =>
                          dispatch(addToLunchCart({ id: item._id, size: "full" }))
                        )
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
                            dispatch(
                              removeFromLunchCart({ id: item._id, size: "full" })
                            )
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
                            dispatch(addToLunchCart({ id: item._id, size: "full" }))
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
                sessionStorage.setItem("gk_cart_meal_tab", "lunch");
              } catch {
                /* ignore */
              }
              navigate("/cart?meal=lunch");
            })
          }
        >
          Proceed To Cart →
        </button>
      </div>
    </section>
  );
};

export default CurrentLunch;

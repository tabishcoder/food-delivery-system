import { useEffect, useState, useMemo } from "react";
import "./PlaceOrder.css";
import axios from "axios";
import { toast } from "sonner";
import { useNavigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  clearCart,
  clearLunchCart,
  selectTotalCartAmount,
  selectTotalLunchCartAmount,
} from "../../redux/slices/cartSlice";
import UpdateAddressModal from "./UpdateAddressModal";
import { FaShoppingCart } from "react-icons/fa";
import { setActiveOrder, setActiveLunchOrder } from "../../redux/slices/orderSlice";
import Breadcrumbs from "../../components/Breadcrumbs/Breadcrumbs";

// #region agent log
const agentLog = (location, message, data) => {
  try {
    fetch("http://127.0.0.1:7522/ingest/cde3bf43-46fc-41c1-8ad8-9fdafce003c7", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "c737a2",
      },
      body: JSON.stringify({
        sessionId: "c737a2",
        runId: "pre-fix",
        hypothesisId: "P1-P3",
        location,
        message,
        data,
        timestamp: Date.now(),
      }),
    }).catch(() => {});
  } catch {
    /* ignore */
  }
};
// #endregion

const PlaceOrder = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();
  const bill = location.state?.bill;
  const meal = location.state?.meal === "lunch" ? "lunch" : "dinner";
  const couponCode =
    typeof location.state?.couponCode === "string"
      ? location.state.couponCode.trim()
      : "";

  const cartItems = useSelector((state) =>
    meal === "lunch" ? state.cart.lunchCartItems : state.cart.cartItems
  );
  const totalAmount = useSelector(
    meal === "lunch" ? selectTotalLunchCartAmount : selectTotalCartAmount
  );
  const food_list = useSelector((state) => state.food.food_list || []);
  const currentDinner = useSelector((state) => state.food.currentDinner || []);
  const currentLunch = useSelector((state) => state.food.currentLunch || []);
  const dinnerDate = useSelector((state) => state.food.dinnerDate || "");
  const lunchDate = useSelector((state) => state.food.lunchDate || "");
  const token = useSelector((state) => state.auth.token);
  const url = useSelector((state) => state.auth.backendUrl);

  const deliveryDate = meal === "lunch" ? lunchDate : dinnerDate;

  const currentMealMenu = useMemo(
    () => (meal === "lunch" ? currentLunch : currentDinner),
    [meal, currentLunch, currentDinner]
  );

  const [showAddressModal, setShowAddressModal] = useState(false);
  const [user, setUser] = useState(null);
  const [deliveryTime, setDeliveryTime] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);

  const getDeliveryRange = (timeStr, addMinutes = 60) => {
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
      // #region agent log
      const startedAt = Date.now();
      agentLog("PlaceOrder.jsx:loadDeliveryTime", "start", {
        meal,
        tokenPresent: Boolean(token),
        backendUrlPresent: Boolean(url),
        backendUrl: url ? String(url) : "",
      });
      // #endregion
      try {
        const res = await axios.get(
          `${url}/api/orders/delivery-time?meal=${encodeURIComponent(meal)}`,
          {
            headers: { token },
          }
        );
        if (res.data.success) setDeliveryTime(res.data.deliveryTime || "");
        // #region agent log
        agentLog("PlaceOrder.jsx:loadDeliveryTime", "success", {
          meal,
          ms: Date.now() - startedAt,
          ok: Boolean(res?.data?.success),
          hasDeliveryTime: Boolean(res?.data?.deliveryTime),
        });
        // #endregion
      } catch (err) {
        // #region agent log
        agentLog("PlaceOrder.jsx:loadDeliveryTime", "error", {
          meal,
          ms: Date.now() - startedAt,
          status: err?.response?.status ?? null,
          hasResponse: Boolean(err?.response),
        });
        // #endregion
        toast.error("Failed to fetch delivery time");
      }
    };

    loadDeliveryTime();
  }, [token, url, meal]);

  useEffect(() => {
    if (!bill) {
      toast.error("Please review cart first");
      navigate(meal === "lunch" ? "/cart?meal=lunch" : "/cart");
    }
  }, [bill, navigate, meal]);

  useEffect(() => {
    if (!token) return;

    const loadUser = async () => {
      // #region agent log
      const startedAt = Date.now();
      agentLog("PlaceOrder.jsx:loadUser", "start", {
        tokenPresent: Boolean(token),
        backendUrlPresent: Boolean(url),
        backendUrl: url ? String(url) : "",
      });
      // #endregion
      try {
        const res = await axios.get(`${url}/api/user/me`, {
          headers: { token },
        });
        if (res.data.success) setUser(res.data.data);
        // #region agent log
        agentLog("PlaceOrder.jsx:loadUser", "success", {
          ms: Date.now() - startedAt,
          ok: Boolean(res?.data?.success),
          hasAddress: Boolean(res?.data?.data?.address),
          hasPhone: Boolean(res?.data?.data?.phone),
        });
        // #endregion
      } catch {
        // #region agent log
        agentLog("PlaceOrder.jsx:loadUser", "error", {
          ms: Date.now() - startedAt,
        });
        // #endregion
        toast.error("Error loading profile");
      }
    };

    loadUser();
  }, [token, url]);

  if (!bill) return null;

  const placeOrder = async (e) => {
    e.preventDefault();
    if (placingOrder) return;

    if (!totalAmount) return toast.error("Cart is empty!");
    if (!user?.address) return toast.info("Please add your address first!");

    const allFoods = [...food_list, ...currentMealMenu];

    const orderItems = Object.entries(cartItems)
      .filter(([, qty]) => qty > 0)
      .map(([key, qty]) => {
        const s = String(key);
        const idx = s.lastIndexOf("|");
        const id = idx > 0 ? s.slice(0, idx) : s;
        const size = idx > 0 && s.slice(idx + 1) === "half" ? "half" : "full";
        const product = allFoods.find((f) => String(f._id) === id);
        const full = Number(product?.priceFull ?? product?.price ?? 0);
        const half =
          product?.priceHalf === undefined || product?.priceHalf === null
            ? null
            : Number(product?.priceHalf);
        const unit = size === "half" ? Number(half ?? 0) : full;
        return {
          _id: id,
          name: product?.name || "Unknown Item",
          size,
          quantity: qty,
          price: unit || 0,
        };
      });

    if (orderItems.length === 0) return toast.error("Cart items not found!");

    const orderData = {
      items: orderItems,
      deliveryDate,
      mealType: meal,
      ...(couponCode ? { couponCode } : {}),
    };

    try {
      setPlacingOrder(true);

      const response = await axios.post(`${url}/api/orders/place`, orderData, {
        headers: { token },
      });

      if (response.data.success) {
        const placed = response.data.data;
        const ref = placed?.orderNumber;
        toast.success(
          ref
            ? meal === "lunch"
              ? `Lunch order placed! ${ref}`
              : `Order placed! ${ref}`
            : meal === "lunch"
              ? "Lunch order placed successfully!"
              : "Order placed successfully!"
        );
        if (meal === "lunch") dispatch(clearLunchCart());
        else dispatch(clearCart());

        if (meal === "lunch") {
          dispatch(setActiveLunchOrder(placed || null));
        } else {
          dispatch(setActiveOrder(placed || null));
        }

        navigate("/myorders");
      } else {
        toast.error(response.data.message || "Failed to place order");
      }
    } catch (err) {
      const backendMsg =
        err?.response?.data?.message ||
        "Something went wrong while placing the order";
      toast.error(backendMsg);
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="app place-order-container">
      <Breadcrumbs />
      <div className="user-info">
        <h2 className="title">Delivery Information</h2>

        <div className="info-item">
          <label>Deliver To</label>
          <p>{user?.address || "No address saved"}</p>
          <button
            type="button"
            onClick={() => setShowAddressModal(true)}
            disabled={placingOrder}
          >
            Edit
          </button>
        </div>

        {deliveryTime && (
          <p className="delivery-time">
            Estimated {meal === "lunch" ? "lunch" : "dinner"} delivery:{" "}
            <strong>{getDeliveryRange(deliveryTime)}</strong>
          </p>
        )}

        <div className="info-item">
          <label>Phone</label>
          <p>{user?.phone || "No phone saved"}</p>
        </div>
      </div>

      <div className="order-summary">
        <div className="payment-card">
          <h3>Payment Method</h3>
          <p>Cash on Delivery</p>
        </div>

        <div className="bill-summary">
          <h3>Order Summary {meal === "lunch" ? "(Lunch)" : "(Dinner)"}</h3>

          <div className="order-items">
            {Object.entries(cartItems)
              .filter(([, qty]) => qty > 0)
              .map(([key, qty]) => {
                const s = String(key);
                const idx = s.lastIndexOf("|");
                const id = idx > 0 ? s.slice(0, idx) : s;
                const product = [...food_list, ...currentMealMenu].find(
                  (f) => String(f._id) === id
                );
                const halfOk =
                  Number.isFinite(Number(product?.priceHalf)) &&
                  Number(product?.priceHalf) > 0;
                const size =
                  idx > 0 && s.slice(idx + 1) === "half" ? "Half" : "Full";
                return (
                  <div className="summary-item" key={key}>
                    <span>
                      {product?.name || "Item"}{" "}
                      {halfOk ? `(${size}) ` : ""}
                      × {qty}
                    </span>
                  </div>
                );
              })}
          </div>

          <div className="summary-item">
            <span>Subtotal</span>
            <span>PKR {bill.subtotal}</span>
          </div>
          {bill.discounts?.items?.amount > 0 && (
            <div className="summary-item discount-line">
              <span>{bill.discounts.items.label}</span>
              <span>− PKR {bill.discounts.items.amount}</span>
            </div>
          )}
          <div className="summary-item">
            <span>Delivery</span>
            <span>PKR {bill.discounts?.delivery?.finalFee ?? 0}</span>
          </div>
          {bill.coupon && bill.coupon.amount > 0 && (
            <div className="summary-item discount-line">
              <span>{bill.coupon.label}</span>
              <span>− PKR {bill.coupon.amount}</span>
            </div>
          )}

          <div className="summary-item total">
            <b>Total Payable</b>
            <b>PKR {bill.total}</b>
          </div>
        </div>

        <button
          type="button"
          className="place-order-btn"
          onClick={placeOrder}
          disabled={placingOrder}
        >
          <FaShoppingCart className="buy-icon" />
          <span>
            {placingOrder
              ? "Placing Order..."
              : `Confirm Order - PKR ${bill.total}`}
          </span>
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

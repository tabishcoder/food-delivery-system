import "./Cart.css";
import { useSelector, useDispatch } from "react-redux";
import {
  addToCart,
  removeFromCart,
  addToLunchCart,
  removeFromLunchCart,
} from "../../redux/slices/cartSlice";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useEffect, useState, useMemo } from "react";
import axios from "axios";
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
        hypothesisId: "C1-C4",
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

const sumQty = (obj) =>
  Object.values(obj || {}).reduce((acc, q) => acc + Number(q || 0), 0);

const CART_MEAL_TAB_KEY = "gk_cart_meal_tab";
const parseCartKey = (key) => {
  const s = String(key);
  const idx = s.lastIndexOf("|");
  if (idx <= 0) return { id: s, size: "full" };
  const id = s.slice(0, idx);
  const size = s.slice(idx + 1) === "half" ? "half" : "full";
  return { id, size };
};

const Cart = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const meal = searchParams.get("meal") === "lunch" ? "lunch" : "dinner";

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("meal")) return;
    try {
      if (sessionStorage.getItem(CART_MEAL_TAB_KEY) === "lunch") {
        setSearchParams({ meal: "lunch" }, { replace: true });
      }
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restore last tab once on load
  }, []);

  const dinnerCart = useSelector((state) => state.cart.cartItems);
  const lunchCart = useSelector((state) => state.cart.lunchCartItems);
  const cartItems = meal === "lunch" ? lunchCart : dinnerCart;

  const dinnerTotalQty = sumQty(dinnerCart);
  const lunchTotalQty = sumQty(lunchCart);

  const food_list = useSelector((state) => state.food.food_list);
  const currentDinner = useSelector((state) => state.food.currentDinner);
  const currentLunch = useSelector((state) => state.food.currentLunch);
  const { token, backendUrl } = useSelector((state) => state.auth);

  const [bill, setBill] = useState(null);
  const [loadingBill, setLoadingBill] = useState(false);
  const [couponDraft, setCouponDraft] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState("");

  const orderEditItems = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("orderEditItems") || "[]");
    } catch {
      return [];
    }
  }, []);

  const currentMealList = meal === "lunch" ? currentLunch : currentDinner;
  const allItems = useMemo(
    () => [...food_list, ...currentMealList, ...orderEditItems],
    [food_list, currentMealList, orderEditItems]
  );

  const isCartEmpty = Object.keys(cartItems).length === 0;

  const itemsById = useMemo(() => {
    const map = new Map();
    allItems.forEach((i) => map.set(String(i._id), i));
    return map;
  }, [allItems]);

  const cartLines = useMemo(() => {
    return Object.entries(cartItems || {})
      .map(([key, qty]) => {
        const { id, size } = parseCartKey(key);
        const item = itemsById.get(String(id));
        if (!item) return null;
        const full = Number(item.priceFull ?? item.price);
        const half =
          item.priceHalf === undefined || item.priceHalf === null
            ? null
            : Number(item.priceHalf);
        const unit = size === "half" ? half : full;
        const hasHalf = Number.isFinite(half) && half > 0;
        return {
          key,
          id,
          size,
          qty: Number(qty) || 0,
          item,
          unitPrice: Number.isFinite(unit) ? unit : 0,
          hasHalf,
        };
      })
      .filter((r) => r && r.qty > 0);
  }, [cartItems, itemsById]);

  useEffect(() => {
    const calculateBill = async () => {
      if (!token || Object.keys(cartItems).length === 0) {
        setBill(null);
        return;
      }

      // #region agent log
      const startedAt = Date.now();
      agentLog("Cart.jsx:calculateBill", "start", {
        meal,
        tokenPresent: Boolean(token),
        backendUrlPresent: Boolean(backendUrl),
        backendUrl: backendUrl ? String(backendUrl) : "",
        cartKeys: Object.keys(cartItems || {}).length,
        cartLines: Array.isArray(cartLines) ? cartLines.length : -1,
        appliedCouponLen: String(appliedCouponCode || "").length,
      });
      // #endregion

      try {
        setLoadingBill(true);
        const res = await axios.post(
          `${backendUrl}/api/orders/calculate`,
          {
            cartLines: cartLines.map((l) => ({
              itemId: l.id,
              size: l.size,
              qty: l.qty,
            })),
            mealType: meal,
            ...(appliedCouponCode.trim()
              ? { couponCode: appliedCouponCode.trim() }
              : {}),
          },
          { headers: { token } }
        );

        if (res.data.success) {
          setBill(res.data.bill);
        } else {
          toast.error(res.data.message || "Failed to calculate bill");
          setBill(null);
        }
      } catch (err) {
        // #region agent log
        agentLog("Cart.jsx:calculateBill", "error", {
          meal,
          ms: Date.now() - startedAt,
          status: err?.response?.status ?? null,
          hasResponse: Boolean(err?.response),
        });
        // #endregion
        const msg = err.response?.data?.message;
        const status = err.response?.status;
        if (msg) toast.error(msg);
        else toast.error("Failed to calculate bill");
        if (
          appliedCouponCode &&
          status === 400 &&
          /coupon|invalid code|no longer active|expired|does not reduce/i.test(
            String(msg || "")
          )
        ) {
          setAppliedCouponCode("");
          setCouponDraft("");
        }
        setBill(null);
      } finally {
        setLoadingBill(false);
        // #region agent log
        agentLog("Cart.jsx:calculateBill", "finally", {
          meal,
          ms: Date.now() - startedAt,
          loadingBillNext: false,
        });
        // #endregion
      }
    };

    calculateBill();
  }, [cartItems, cartLines, token, backendUrl, meal, appliedCouponCode]);

  const handleCheckout = () => {
    if (!token) {
      toast.info("Please sign in first to proceed to checkout");

      return;
    }
    if (Object.keys(cartItems).length === 0) {
      toast.info("Your cart is empty");
      return;
    }
    if (!bill) {
      toast.error("Bill not ready yet");
      return;
    }
    navigate("/order", {
      state: { bill, meal, couponCode: appliedCouponCode.trim() },
    });
  };

  const visibleOffers = bill
    ? [
        bill.discounts.items.amount > 0 && bill.discounts.items.label,
        bill.discounts.delivery.discountAmount > 0 &&
          bill.discounts.delivery.label,
        bill.coupon && bill.coupon.label,
      ].filter(Boolean)
    : [];

  const addItem = meal === "lunch" ? addToLunchCart : addToCart;
  const removeItem = meal === "lunch" ? removeFromLunchCart : removeFromCart;

  const setMealTab = (next) => {
    try {
      sessionStorage.setItem(
        CART_MEAL_TAB_KEY,
        next === "lunch" ? "lunch" : "dinner"
      );
    } catch {
      /* ignore */
    }
    if (next === "lunch") setSearchParams({ meal: "lunch" });
    else setSearchParams({});
  };

  const mealTabs = (
    <div className="cart-meal-tabs" role="tablist" aria-label="Cart by meal">
      <button
        type="button"
        role="tab"
        aria-selected={meal === "dinner"}
        className={`cart-meal-tab ${meal === "dinner" ? "active" : ""}`}
        onClick={() => setMealTab("dinner")}
      >
        Dinner {dinnerTotalQty > 0 ? `(${dinnerTotalQty})` : ""}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={meal === "lunch"}
        className={`cart-meal-tab ${meal === "lunch" ? "active" : ""}`}
        onClick={() => setMealTab("lunch")}
      >
        Lunch {lunchTotalQty > 0 ? `(${lunchTotalQty})` : ""}
      </button>
    </div>
  );

  if (dinnerTotalQty === 0 && lunchTotalQty === 0) {
    return (
      <div className="cart">
        <Breadcrumbs />
        {mealTabs}
        <div className="cart-empty" role="status">
          <span className="cart-empty-icon" aria-hidden="true">
            🛒
          </span>
          <h3>Your carts are empty</h3>
          <p>
            Browse today&apos;s menu on the home page using Order Dinner or Order Lunch,
            then add items. Each meal has its own cart.
          </p>
          <button
            type="button"
            className="cart-empty-btn"
            onClick={() => navigate("/")}
          >
            Browse menu
          </button>
        </div>
      </div>
    );
  }

  if (isCartEmpty) {
    const otherHas =
      meal === "dinner" ? lunchTotalQty > 0 : dinnerTotalQty > 0;

    return (
      <div className="cart">
        <Breadcrumbs />
        {mealTabs}
        <div className="cart-empty cart-empty-other-tab" role="status">
          <span className="cart-empty-icon" aria-hidden="true">
            🛒
          </span>
          <h3>This cart is empty</h3>
          <p>
            {meal === "dinner"
              ? "Nothing in your dinner cart."
              : "Nothing in your lunch cart."}
            {otherHas
              ? ` Switch tabs above — you have items in your ${meal === "dinner" ? "lunch" : "dinner"} cart.`
              : ""}
          </p>
          {otherHas && (
            <button
              type="button"
              className="cart-empty-btn"
              onClick={() => setMealTab(meal === "dinner" ? "lunch" : "dinner")}
            >
              Open {meal === "dinner" ? "lunch" : "dinner"} cart
            </button>
          )}
          {!otherHas && (
            <button
              type="button"
              className="cart-empty-btn"
              onClick={() => navigate("/")}
            >
              Browse menu
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="cart">
      <Breadcrumbs />
      {mealTabs}
      <div className="cart-items">
        <div className="cart-items-title">
          <p>Title</p>
          <p>Price</p>
          <p>Qty</p>
          <p>Total</p>
          <p>Remove</p>
        </div>
        <hr />

        {cartLines.map((line) => (
            <div key={line.key} className="cart-item-wrapper">
              <div className="cart-items-item">
                <p>
                  {line.item.name}{" "}
                  {line.hasHalf ? (
                    <span style={{ opacity: 0.75, fontWeight: 700 }}>
                      ({line.size === "half" ? "Half" : "Full"})
                    </span>
                  ) : null}
                </p>
                <p>Rs {line.unitPrice}</p>

                <div className="cart-counter">
                  <button
                    type="button"
                    onClick={() => dispatch(removeItem({ id: line.id, size: line.size }))}
                  >
                    -
                  </button>
                  <span>{line.qty}</span>
                  <button
                    type="button"
                    onClick={() => dispatch(addItem({ id: line.id, size: line.size }))}
                  >
                    +
                  </button>
                </div>

                <p>Rs {line.unitPrice * line.qty}</p>

                <button
                  type="button"
                  onClick={() => dispatch(removeItem({ id: line.id, size: line.size }))}
                  className="cross"
                  aria-label={`Remove ${line.item.name} (${line.size}) from cart`}
                >
                  ✕
                </button>
              </div>
              <hr />
            </div>
          ))}
      </div>

      <div className="cart-bottom">
        <div className="cart-total">
          <h2>Cart Summary {meal === "lunch" ? "(Lunch)" : "(Dinner)"}</h2>

          {!token && <p className="cart-warning">Login to see final bill</p>}
          {loadingBill && <p>Calculating bill...</p>}

          {bill && (
            <>
              <div className="cart-total-details">
                <p>Subtotal</p>
                <p>Rs {bill.subtotal}</p>
              </div>

              {bill.discounts.items.amount > 0 && (
                <div className="cart-total-details discount">
                  <p>{bill.discounts.items.label}</p>
                  <p>
                    - Rs {bill.discounts.items.amount} (
                    {bill.discounts.items.percentage}%)
                  </p>
                </div>
              )}

              <div className="cart-total-details">
                <p>Delivery Fee</p>
                <p>
                  Rs {bill.discounts.delivery.finalFee}
                  {bill.discounts.delivery.discountAmount > 0 && (
                    <span>
                      {" "}
                      (- Rs {bill.discounts.delivery.discountAmount}
                      {bill.discounts.delivery.discountPercentage != null
                        ? ` | ${bill.discounts.delivery.discountPercentage}%`
                        : ""}
                      )
                    </span>
                  )}
                </p>
              </div>

              {bill.coupon && bill.coupon.amount > 0 && (
                <div className="cart-total-details discount">
                  <p>{bill.coupon.label}</p>
                  <p>− Rs {bill.coupon.amount}</p>
                </div>
              )}

              <hr />

              <div className="cart-coupon-row">
                <input
                  type="text"
                  className="cart-coupon-input"
                  placeholder="Coupon code (optional)"
                  value={couponDraft}
                  onChange={(e) => setCouponDraft(e.target.value.toUpperCase())}
                  aria-label="Coupon code"
                />
                <button
                  type="button"
                  className="cart-coupon-apply"
                  onClick={() =>
                    setAppliedCouponCode(couponDraft.trim().toUpperCase())
                  }
                >
                  Apply
                </button>
                <button
                  type="button"
                  className="cart-coupon-clear"
                  onClick={() => {
                    setCouponDraft("");
                    setAppliedCouponCode("");
                  }}
                >
                  Clear
                </button>
              </div>
              {appliedCouponCode ? (
                <p className="cart-coupon-applied">
                  Using code: <strong>{appliedCouponCode}</strong>
                </p>
              ) : null}

              <div className="cart-total-details total">
                <b>Total</b>
                <b>Rs {bill.total}</b>
              </div>

              {visibleOffers.length > 0 && (
                <div className="cart-offers">
                  <p>Applied Offers:</p>
                  <ul>
                    {visibleOffers.map((offer, idx) => (
                      <li key={idx}>🎉 {offer}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          <button
            type="button"
            onClick={handleCheckout}
            className="checkout-btn"
          >
            PROCEED TO CHECKOUT
          </button>
        </div>
      </div>
    </div>
  );
};

export default Cart;

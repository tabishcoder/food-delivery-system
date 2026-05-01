import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import "./MyOrders.css";
import { useDispatch, useSelector } from "react-redux";
import { setCartItems, setLunchCartItems } from "../../redux/slices/cartSlice";
import {
  removeOrder,
  setActiveOrder,
  setActiveLunchOrder,
  setOrders,
} from "../../redux/slices/orderSlice";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import GiveFeedback from "../../components/GiveFeedback/GiveFeedback";

const MyOrders = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const token = useSelector((state) => state.auth.token);
  const url = useSelector((state) => state.auth.backendUrl);
  const currentDinnerDate = useSelector((state) => state.food.dinnerDate);
  const currentLunchDate = useSelector((state) => state.food.lunchDate);

  const [deliveryByMeal, setDeliveryByMeal] = useState({
    dinner: "",
    lunch: "",
  });
  const [orders, setLocalOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("placed");
  const [mealScope, setMealScope] = useState("all");
  const [refreshFlag, setRefreshFlag] = useState(0);
  
  const url1 =
    "https://img.icons8.com/?size=100&id=wx8uPx8fpvDL&format=png&color=000000";
  const fetchDeliveryTimes = async () => {
    try {
      const [dRes, lRes] = await Promise.all([
        axios.get(`${url}/api/orders/delivery-time?meal=dinner`, {
          headers: { token },
        }),
        axios.get(`${url}/api/orders/delivery-time?meal=lunch`, {
          headers: { token },
        }),
      ]);
      setDeliveryByMeal({
        dinner:
          dRes.data.success && dRes.data.deliveryTime
            ? dRes.data.deliveryTime
            : "",
        lunch:
          lRes.data.success && lRes.data.deliveryTime
            ? lRes.data.deliveryTime
            : "",
      });
    } catch (error) {
      // Check if server sent a response
      if (
        error.response &&
        error.response.data &&
        error.response.data.message
      ) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Something went wrong");
      }
      console.error(error); // optional, for debugging
    }
  };


  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${url}/api/orders/my-orders`, {
        headers: { token },
      });

      if (res.data.success) {
        setLocalOrders(res.data.data || []);
        dispatch(setOrders(res.data.data || []));

        const activeDinner = (res.data.data || []).find(
          (o) =>
            o.status === "placed" &&
            o.deliveryDate === currentDinnerDate &&
            (o.mealType === "dinner" || !o.mealType)
        );
        dispatch(setActiveOrder(activeDinner || null));

        const activeLunch = (res.data.data || []).find(
          (o) =>
            o.status === "placed" &&
            o.deliveryDate === currentLunchDate &&
            o.mealType === "lunch"
        );
        dispatch(setActiveLunchOrder(activeLunch || null));
      } else {
        setLocalOrders([]);
        dispatch(setOrders([]));
      }
    } catch {
      toast.error("Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchOrders();
      fetchDeliveryTimes();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refresh when token/service dates change only
  }, [token, refreshFlag, currentDinnerDate, currentLunchDate, dispatch]);


  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.status !== filter) return false;
      if (mealScope === "lunch") return o.mealType === "lunch";
      if (mealScope === "dinner")
        return o.mealType === "dinner" || !o.mealType;
      return true;
    });
  }, [orders, filter, mealScope]);

  const handleEditOrder = async (order) => {
    const ok = window.confirm(
      "Edit this order?\nThis will delete the existing order and load items into your cart."
    );
    if (!ok) return;

    try {
      await axios.delete(`${url}/api/orders/${order._id}`, {
        headers: { token },
      });

      const lineItems = order.items.map((i) => ({
        productId: i._id,
        size: i.size === "half" ? "half" : "full",
        quantity: i.quantity,
        name: i.name,
        price: i.price,
      }));

      if (order.mealType === "lunch") {
        dispatch(setLunchCartItems(lineItems));
        dispatch(setActiveLunchOrder(null));
      } else {
        dispatch(setCartItems(lineItems));
        dispatch(setActiveOrder(null));
      }

      dispatch(removeOrder(order._id));
      toast.success("Order loaded into cart");
      setRefreshFlag((f) => f + 1);
      navigate(order.mealType === "lunch" ? "/cart?meal=lunch" : "/cart");
    } catch {
      toast.error("Failed to edit order");
    }
  };

  const getDeliveryRange = (timeStr, addMinutes = 60) => {
    if (!timeStr) return "";
    const [time, period] = timeStr.split(" ");
    let [h, m] = time.split(":").map(Number);
    if (period === "PM" && h !== 12) h += 12;
    if (period === "AM" && h === 12) h = 0;

    const start = new Date();
    start.setHours(h, m, 0, 0);
    const end = new Date(start.getTime() + addMinutes * 60000);

    const fmt = (d) => {
      let hr = d.getHours();
      const min = d.getMinutes().toString().padStart(2, "0");
      const p = hr >= 12 ? "PM" : "AM";
      hr = hr % 12 || 12;
      return `${hr}:${min} ${p}`;
    };
    return `${fmt(start)} – ${fmt(end)}`;
  };

  return (
    <div className="my-orders">
      <button
        onClick={() => navigate("/")}
        style={{
          padding: "10px 16px",
          border: "1px solid #cbd5e1",
          borderRadius: "10px",
          background: "#f3f4f6",
          color: "#1f2937",
          fontWeight: "600",
          cursor: "pointer",
          boxShadow: "inset 0 1px 0 #ffffff, 0 4px 10px rgba(0,0,0,0.06)"
        }}
      >
        ← Back
      </button>
      <header className="orders-header">
        <div>
          <h2>My Orders</h2>
          {(deliveryByMeal.dinner || deliveryByMeal.lunch) && (
            <div className="delivery-time delivery-time-multi">
              {deliveryByMeal.dinner && (
                <p>
                  Estimated dinner delivery:{" "}
                  <strong>{getDeliveryRange(deliveryByMeal.dinner)}</strong>
                </p>
              )}
              {deliveryByMeal.lunch && (
                <p>
                  Estimated lunch delivery:{" "}
                  <strong>{getDeliveryRange(deliveryByMeal.lunch)}</strong>
                </p>
              )}
            </div>
          )}
        </div>

        <div className="controls">
          <div className="filter-group filter-group-status">
            {["placed", "delivered", "rejected"].map((f) => (
              <button
                key={f}
                type="button"
                className={`filter-btn ${filter === f ? "active" : ""}`}
                onClick={() => setFilter(f)}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
            <button
              type="button"
              className="icon-btn"
              onClick={() => setRefreshFlag((f) => f + 1)}
            >
              ⟳
            </button>
          </div>
          <div className="filter-group filter-group-meal" role="group" aria-label="Filter by meal">
            {[
              { id: "all", label: "All meals" },
              { id: "dinner", label: "Dinner" },
              { id: "lunch", label: "Lunch" },
            ].map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className={`filter-btn ${mealScope === id ? "active" : ""}`}
                onClick={() => setMealScope(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="container">
        {loading ? (
          <div className="skeleton-list">Loading…</div>
        ) : filteredOrders.length === 0 ? (
          <div className="no-orders card">
            <img src={url1} className="empty-ill" alt="" />

            {filter === "placed" && (
              <>
                <h3>No active orders</h3>
                <p>Looks like you haven’t placed an order yet.</p>
              </>
            )}

            {filter === "delivered" && (
              <>
                <h3>Congratulations 🎉</h3>
                <p>Your delivered orders will come here</p>
              </>
            )}

            {filter === "rejected" && (
              <>
                <h3>Wow! 🙌</h3>
                <p>You have no rejected orders.</p>
              </>
            )}

            <div className="cta-row">
              <button className="primary" onClick={() => navigate("/")}>
                Order Now
              </button>
              <button
                className="ghost"
                onClick={() => setRefreshFlag((f) => f + 1)}
              >
                Refresh
              </button>
            </div>
          </div>
        ) : (
          <div className="orders-grid">
            {filteredOrders.map((order) => (
              <article className="order-card card" key={order._id}>
                <div className="card-left">
                  <img src={url1} className="order-img" alt="" />
                </div>

                <div className="card-body">
                  <div className="card-top">
                    <div className="card-top-left">
                      <span
                        className={`order-meal-tag ${
                          order.mealType === "lunch"
                            ? "order-meal-tag--lunch"
                            : "order-meal-tag--dinner"
                        }`}
                      >
                        {order.mealType === "lunch" ? "Lunch" : "Dinner"}
                      </span>
                      <h4 className="items-title">
                        {(() => {
                          const hasAnyHalf = (order.items || []).some(
                            (i) => i.size === "half"
                          );
                          return (order.items || [])
                            .map((i) => {
                              const size = i.size === "half" ? "Half" : "Full";
                              return `${i.name}${hasAnyHalf ? ` (${size})` : ""} x${i.quantity}`;
                            })
                            .join(", ");
                        })()}
                      </h4>
                    </div>
                    <span className={`status-badge status-${order.status}`}>
                      {order.status}
                    </span>
                  </div>

                  <div className="meta-row">
                    {order.orderNumber ? (
                      <div className="meta-item">
                        <small>Order #</small>
                        <strong>{order.orderNumber}</strong>
                      </div>
                    ) : null}
                    <div className="meta-item">
                      <small>
                        {order.mealType === "lunch" ? "Lunch date" : "Dinner date"}
                      </small>
                      <strong>{order.deliveryDate}</strong>
                    </div>

                    <div className="meta-item">
                      <small>Delivery time</small>
                      <strong>
                        {getDeliveryRange(
                          order.mealType === "lunch"
                            ? deliveryByMeal.lunch
                            : deliveryByMeal.dinner
                        ) || "—"}
                      </strong>
                    </div>

                    <div className="meta-item">
                      <small>Total</small>
                      <strong>Rs {order.totalAmount}</strong>
                    </div>
                    {order.couponCode ? (
                      <div className="meta-item">
                        <small>Coupon</small>
                        <strong>
                          {order.couponCode}
                          {order.discountApplied != null
                            ? ` (−Rs ${order.discountApplied})`
                            : ""}
                        </strong>
                      </div>
                    ) : null}
                  </div>

                  <div className="card-actions">
                    {order.status === "placed" &&
                      ((order.mealType === "lunch" &&
                        order.deliveryDate === currentLunchDate) ||
                        ((!order.mealType || order.mealType === "dinner") &&
                          order.deliveryDate === currentDinnerDate)) && (
                        <button
                          className="btn edit-btn"
                          onClick={() => handleEditOrder(order)}
                        >
                          Edit
                        </button>
                      )}
                    <button
                      className="btn outline"
                      onClick={() => setRefreshFlag((f) => f + 1)}
                    >
                      Refresh
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <GiveFeedback/>
    </div>
  );
};

export default MyOrders;

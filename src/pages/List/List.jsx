import React, { useEffect, useState, useContext, useCallback } from "react";
import "./List.css";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { ConfirmDialog } from "../../components/ConfirmDialog/ConfirmDialog";

function OrderCouponLine({ order }) {
  if (!order?.couponCode) return null;
  return (
    <p>
      <b>Coupon:</b> {order.couponCode}
      {order.discountApplied != null ? ` (−Rs ${order.discountApplied})` : ""}
    </p>
  );
}

function AdminMealPill({ order }) {
  const isLunch = order?.mealType === "lunch";
  return (
    <span
      className={`order-meal-pill ${
        isLunch ? "order-meal-pill--lunch" : "order-meal-pill--dinner"
      }`}
    >
      {isLunch ? "Lunch" : "Dinner"}
    </span>
  );
}

const List = ({ url }) => {
  const navigate = useNavigate();
  const { token, admin } = useContext(StoreContext);

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0],
  );

  const [rejectForId, setRejectForId] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [completeForId, setCompleteForId] = useState(null);
  const [bulkDeliver, setBulkDeliver] = useState(null);
  const [mealFilter, setMealFilter] = useState("all");

  const fetchOrders = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const mealQ = mealFilter === "all" ? "" : `&mealType=${mealFilter}`;
      const res = await axios.get(
        `${url}/api/admin/orders?deliveryDate=${selectedDate}${mealQ}`,
        { headers: { token } },
      );

      if (res.data.success) {
        setOrders(res.data.data);
      }
    } catch {
      toast.error("Error fetching orders");
    } finally {
      setLoading(false);
    }
  }, [url, token, selectedDate, mealFilter]);

  useEffect(() => {
    if (!admin || !token) {
      navigate("/login", { replace: true });
      return;
    }
    fetchOrders();
  }, [admin, token, selectedDate, mealFilter, navigate, fetchOrders]);

  const groupedByArea = orders.reduce((acc, order) => {
    if (!order.user || !order.user.areaId) return acc;

    const areaId = order.user.areaId._id;
    const areaName = order.user.areaId.name;

    if (!acc[areaId]) {
      acc[areaId] = { areaName, orders: [] };
    }
    acc[areaId].orders.push(order);
    return acc;
  }, {});

  const orphanOrders = orders.filter((o) => !o.user || !o.user.areaId);

  const exportToExcel = (areaName, areaOrders, onlyPlaced) => {
    const dataOrders = onlyPlaced
      ? areaOrders.filter((o) => o.status === "placed")
      : areaOrders;

    if (dataOrders.length === 0) {
      toast.error("No orders found");
      return;
    }

    const data = dataOrders.map((order, idx) => ({
      "#": idx + 1,
      Meal: order.mealType === "lunch" ? "Lunch" : "Dinner",
      Customer: order.user?.name,
      Phone: order.user?.phone,
      Address: order.user?.address,
      Items: order.items.map((i) => `${i.name} x ${i.quantity}`).join(", "),
      Coupon: order.couponCode || "",
      "Coupon discount": order.discountApplied ?? "",
      Total: order.totalAmount,
      Status: order.status.toUpperCase(),
      "Delivery Date": selectedDate,
    }));

    const sheet = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, "Orders");

    XLSX.writeFile(
      wb,
      `${areaName}_${onlyPlaced ? "PLACED_ONLY" : "ALL"}_${selectedDate}.xlsx`,
    );
  };

  const exportKitchenList = () => {
    const placedOrders = orders.filter((o) => o.status === "placed");

    if (placedOrders.length === 0) {
      toast.error("No placed orders for selected date");
      return;
    }

    const itemMap = new Map();
    placedOrders.forEach((order) => {
      order.items.forEach((item) => {
        const prev = itemMap.get(item.name) || 0;
        itemMap.set(item.name, prev + Number(item.quantity));
      });
    });

    const data = Array.from(itemMap.entries()).map(([name, qty]) => ({
      Item: name,
      Quantity: qty,
    }));

    const sheet = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, "Kitchen List");

    XLSX.writeFile(wb, `Kitchen_List_${selectedDate}.xlsx`);
    toast.success("Kitchen list generated");
  };

  const runStatusUpdate = async (id, status, reason = "") => {
    try {
      setSubmitting(true);
      const res = await axios.put(
        `${url}/api/admin/orders/status/${id}`,
        { status, reason },
        { headers: { token } },
      );

      if (res.data.success) {
        toast.success(`Order ${status}`);
        await fetchOrders();
      }
    } catch {
      toast.error("Update failed");
    } finally {
      setSubmitting(false);
    }
  };

  const confirmReject = async () => {
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      toast.warning("Please enter a rejection reason");
      return;
    }
    const id = rejectForId;
    setRejectForId(null);
    setRejectReason("");
    await runStatusUpdate(id, "rejected", trimmed);
  };

  const confirmComplete = async () => {
    const id = completeForId;
    setCompleteForId(null);
    await runStatusUpdate(id, "delivered", "");
  };

  const confirmBulkDeliver = async () => {
    if (!bulkDeliver) return;
    const { areaId, mealType } = bulkDeliver;
    setBulkDeliver(null);
    try {
      setSubmitting(true);
      const body = {
        areaId,
        fromStatus: "placed",
        toStatus: "delivered",
        deliveryDate: selectedDate,
      };
      if (mealType === "lunch" || mealType === "dinner") {
        body.mealType = mealType;
      }

      const res = await axios.post(
        `${url}/api/admin/orders/bulk-update`,
        body,
        { headers: { token } },
      );

      if (res.data.success) {
        toast.success(`${res.data.updatedCount} orders updated`);
        await fetchOrders();
      }
    } catch {
      toast.error("Bulk update failed");
    } finally {
      setSubmitting(false);
    }
  };

  const closeReject = () => {
    if (submitting) return;
    setRejectForId(null);
    setRejectReason("");
  };

  if (loading && orders.length === 0) {
    return (
      <div
        className="list add flex-col list-order-page"
        aria-busy="true"
        aria-live="polite"
      >
        <div className="list-skeleton-header">
          <div className="list-skeleton-line list-skeleton-line--lg" />
          <div className="list-skeleton-line list-skeleton-line--sm" />
        </div>
        <div className="list-skeleton-cards">
          <div className="list-skeleton-card" />
          <div className="list-skeleton-card" />
          <div className="list-skeleton-card" />
        </div>
        <p className="list-loading-caption">Loading orders…</p>
      </div>
    );
  }

  return (
    <div className="list add flex-col list-order-page">
      <ConfirmDialog
        open={Boolean(rejectForId)}
        title="Reject order"
        message="Customers will see this reason. Be clear and professional."
        confirmText="Reject order"
        cancelText="Cancel"
        variant="danger"
        onCancel={closeReject}
        onConfirm={confirmReject}
        confirmDisabled={submitting}
      >
        <label htmlFor="reject-reason" className="adm-dialog-label">
          Reason
        </label>
        <textarea
          id="reject-reason"
          data-dialog-initial-focus
          className="adm-dialog-input"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="e.g. Item unavailable for this date"
          rows={4}
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(completeForId)}
        title="Complete order"
        message="Mark this order as delivered? This updates order status for the customer."
        confirmText="Mark delivered"
        cancelText="Cancel"
        variant="primary"
        onCancel={() => !submitting && setCompleteForId(null)}
        onConfirm={confirmComplete}
        confirmDisabled={submitting}
      />

      <ConfirmDialog
        open={Boolean(bulkDeliver)}
        title="Mark area as delivered"
        message={
          bulkDeliver
            ? `Mark all placed orders in ${bulkDeliver.areaName} for ${selectedDate} as delivered?${
                bulkDeliver.mealType === "lunch"
                  ? " Only lunch orders in this filter."
                  : bulkDeliver.mealType === "dinner"
                    ? " Only dinner orders in this filter."
                    : ""
              }`
            : ""
        }
        confirmText="Mark all delivered"
        cancelText="Cancel"
        variant="primary"
        onCancel={() => !submitting && setBulkDeliver(null)}
        onConfirm={confirmBulkDeliver}
        confirmDisabled={submitting}
      />

      <header className="list-title-flex">
        <div className="list-heading-block">
          <h2 id="orders-page-title">Order management</h2>
          <p className="list-subtitle">
            Filter by delivery date and meal type, export, and update status.
          </p>
        </div>

        <div className="list-toolbar">
          <label className="list-date-field">
            <span className="list-date-label">Meal filter</span>
            <select
              className="list-meal-select"
              aria-label="Filter orders by meal"
              value={mealFilter}
              onChange={(e) => setMealFilter(e.target.value)}
            >
              <option value="all">All meals</option>
              <option value="dinner">Dinner only</option>
              <option value="lunch">Lunch only</option>
            </select>
          </label>
          <label className="list-date-field">
            <span className="list-date-label">Delivery date</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-describedby="orders-page-title"
            />
          </label>
          <button
            type="button"
            className="list-btn list-btn--secondary"
            onClick={() => fetchOrders()}
            disabled={loading}
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
          <button
            type="button"
            className="list-btn list-btn--accent"
            onClick={exportKitchenList}
          >
            Kitchen list
          </button>
        </div>
      </header>

      {loading && orders.length > 0 ? (
        <p className="list-inline-loading" aria-live="polite">
          Updating…
        </p>
      ) : null}

      {!loading && orders.length === 0 ? (
        <div className="list-empty" role="status">
          <div className="list-empty-icon" aria-hidden />
          <h3 className="list-empty-title">No orders for this date</h3>
          <p className="list-empty-text">
            Try another delivery date or refresh after new orders arrive.
          </p>
          <button
            type="button"
            className="list-btn list-btn--primary"
            onClick={() => fetchOrders()}
          >
            Refresh
          </button>
        </div>
      ) : null}

      {orphanOrders.length > 0 ? (
        <section className="area-section list-orphan-section">
          <div className="area-header">
            <h3 className="area-title">
              Unassigned area{" "}
              <span className="order-count-badge">{orphanOrders.length}</span>
            </h3>
            <div className="area-actions">
              <button
                type="button"
                className="list-btn list-btn--secondary"
                onClick={() =>
                  exportToExcel("Unassigned", orphanOrders, true)
                }
              >
                Export placed
              </button>
              <button
                type="button"
                className="list-btn list-btn--secondary"
                onClick={() =>
                  exportToExcel("Unassigned", orphanOrders, false)
                }
              >
                Export all
              </button>
            </div>
          </div>
          <div className="orders-grid">
            {orphanOrders.map((order) => (
              <article
                key={order._id}
                className={`order-card ${order.status}`}
              >
                <p className="order-status-pill" data-status={order.status}>
                  {order.status}
                </p>
                <div className="order-card-head">
                  <AdminMealPill order={order} />
                </div>
                <p>
                  <b>User:</b> {order.user?.name ?? "—"}
                </p>
                <p>
                  <b>Items:</b>{" "}
                  {order.items
                    .map((i) => `${i.name} x ${i.quantity}`)
                    .join(", ")}
                </p>
                <p>
                  <b>Total:</b> Rs {order.totalAmount}
                </p>
                <OrderCouponLine order={order} />
                <div className="order-btns">
                  {order.status === "placed" ? (
                    <>
                      <button
                        type="button"
                        className="list-btn list-btn--success"
                        onClick={() => setCompleteForId(order._id)}
                      >
                        Complete
                      </button>
                      <button
                        type="button"
                        className="list-btn list-btn--danger"
                        onClick={() => setRejectForId(order._id)}
                      >
                        Reject
                      </button>
                    </>
                  ) : null}
                  <button
                    type="button"
                    className="list-btn list-btn--ghost"
                    onClick={() =>
                      navigate(`/admin/user-history/${order.user?._id}`)
                    }
                  >
                    View history
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {Object.entries(groupedByArea).map(([areaId, area]) => {
        const hasPlaced = area.orders.some((o) => o.status === "placed");
        const totalOrders = area.orders.length;

        return (
          <section key={areaId} className="area-section">
            <div className="area-header">
              <h3 className="area-title">
                {area.areaName}{" "}
                <span className="order-count-badge">{totalOrders}</span>
              </h3>

              <div className="area-actions">
                {hasPlaced ? (
                  <button
                    type="button"
                    className="list-btn list-btn--success"
                    onClick={() =>
                      setBulkDeliver({
                        areaId,
                        areaName: area.areaName,
                        mealType:
                          mealFilter === "all" ? undefined : mealFilter,
                      })
                    }
                  >
                    Mark all delivered
                  </button>
                ) : null}

                <button
                  type="button"
                  className="list-btn list-btn--secondary"
                  onClick={() => exportToExcel(area.areaName, area.orders, true)}
                >
                  Export placed
                </button>

                <button
                  type="button"
                  className="list-btn list-btn--secondary"
                  onClick={() =>
                    exportToExcel(area.areaName, area.orders, false)
                  }
                >
                  Export all
                </button>
              </div>
            </div>

            <div className="orders-grid">
              {area.orders.map((order) => (
                <article
                  key={order._id}
                  className={`order-card ${order.status}`}
                >
                  <p className="order-status-pill" data-status={order.status}>
                    {order.status}
                  </p>
                  <div className="order-card-head">
                    <AdminMealPill order={order} />
                  </div>
                  <p>
                    <b>User:</b> {order.user?.name}
                  </p>
                  <p>
                    <b>Items:</b>{" "}
                    {order.items
                      .map((i) => `${i.name} x ${i.quantity}`)
                      .join(", ")}
                  </p>
                  <p>
                    <b>Total:</b> Rs {order.totalAmount}
                  </p>
                  <OrderCouponLine order={order} />

                  <div className="order-btns">
                    {order.status === "placed" ? (
                      <>
                        <button
                          type="button"
                          className="list-btn list-btn--success"
                          onClick={() => setCompleteForId(order._id)}
                        >
                          Complete
                        </button>
                        <button
                          type="button"
                          className="list-btn list-btn--danger"
                          onClick={() => setRejectForId(order._id)}
                        >
                          Reject
                        </button>
                      </>
                    ) : null}

                    <button
                      type="button"
                      className="list-btn list-btn--ghost"
                      onClick={() =>
                        navigate(`/admin/user-history/${order.user?._id}`)
                      }
                    >
                      View history
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
};

export default List;

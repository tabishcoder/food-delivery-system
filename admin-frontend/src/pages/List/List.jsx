import { useEffect, useState, useContext, useCallback } from "react";
import "./List.css";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { ConfirmDialog } from "../../components/ConfirmDialog/ConfirmDialog";
import {
  fetchOrdersForExport,
  buildKitchenAggregateRows,
  buildKitchenFullDetailRows,
  buildRiderRows,
  groupPlacedOrdersByArea,
  sanitizeSheetName,
  slugifyExportFilename,
} from "./orderExportUtils.js";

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
  const [exportBusy, setExportBusy] = useState(false);
  const [kitchenSelectKey, setKitchenSelectKey] = useState(0);
  const [areaSelectKeys, setAreaSelectKeys] = useState({});
  const [orphanSelectKey, setOrphanSelectKey] = useState(0);

  const bumpAreaSelectKey = (areaId) => {
    setAreaSelectKeys((prev) => ({
      ...prev,
      [areaId]: (prev[areaId] || 0) + 1,
    }));
  };

  const withExport = async (fn) => {
    if (exportBusy) return;
    setExportBusy(true);
    try {
      await fn();
    } catch (e) {
      console.error(e);
      toast.error(e?.message || "Export failed");
    } finally {
      setExportBusy(false);
    }
  };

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
      "Order #": order.orderNumber ?? "",
      Meal: order.mealType === "lunch" ? "Lunch" : "Dinner",
      Customer: order.user?.name,
      Phone: order.user?.phone,
      Address: order.user?.address,
      Items: order.items
        .map((i) => {
          const hasAnyHalf = (order.items || []).some((x) => x.size === "half");
          const size = i.size === "half" ? "Half" : "Full";
          return `${i.name}${hasAnyHalf ? ` (${size})` : ""} x ${i.quantity}`;
        })
        .join(", "),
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

  const exportKitchenAllMeals = () =>
    withExport(async () => {
      const data = await fetchOrdersForExport({
        url,
        token,
        deliveryDate: selectedDate,
        status: "placed",
      });
      const rows = buildKitchenAggregateRows(data);
      if (rows.length === 0) {
        toast.error("No placed orders for selected date");
        return;
      }
      const sheet = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, sheet, sanitizeSheetName("All meals", 0));
      XLSX.writeFile(wb, `Kitchen_All_${selectedDate}.xlsx`);
      toast.success("Kitchen list (all meals) saved");
    });

  const exportKitchenMeal = (mealType) =>
    withExport(async () => {
      const data = await fetchOrdersForExport({
        url,
        token,
        deliveryDate: selectedDate,
        status: "placed",
        mealType,
      });
      const rows = buildKitchenAggregateRows(data);
      if (rows.length === 0) {
        toast.error("No placed orders for this meal on selected date");
        return;
      }
      const sheet = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        wb,
        sheet,
        sanitizeSheetName(mealType === "lunch" ? "Lunch" : "Dinner", 0),
      );
      XLSX.writeFile(
        wb,
        `Kitchen_${mealType === "lunch" ? "Lunch" : "Dinner"}_${selectedDate}.xlsx`,
      );
      toast.success(
        `Kitchen list (${mealType === "lunch" ? "lunch" : "dinner"}) saved`,
      );
    });

  const exportKitchenByArea = () =>
    withExport(async () => {
      const data = await fetchOrdersForExport({
        url,
        token,
        deliveryDate: selectedDate,
        status: "placed",
      });
      const { groups, orphans } = groupPlacedOrdersByArea(data);
      const wb = XLSX.utils.book_new();
      let idx = 0;
      for (const g of Object.values(groups)) {
        const rows = buildKitchenAggregateRows(g.orders);
        if (rows.length === 0) continue;
        const sheet = XLSX.utils.json_to_sheet(rows);
        XLSX.utils.book_append_sheet(wb, sheet, sanitizeSheetName(g.areaName, idx));
        idx += 1;
      }
      if (orphans.length > 0) {
        const rows = buildKitchenAggregateRows(orphans);
        if (rows.length > 0) {
          const sheet = XLSX.utils.json_to_sheet(rows);
          XLSX.utils.book_append_sheet(
            wb,
            sheet,
            sanitizeSheetName("Unassigned", idx),
          );
        }
      }
      if (!wb.SheetNames?.length) {
        toast.error("No placed orders for selected date");
        return;
      }
      XLSX.writeFile(wb, `Kitchen_ByArea_${selectedDate}.xlsx`);
      toast.success("Kitchen by area saved");
    });

  const exportKitchenFullDetail = () =>
    withExport(async () => {
      const data = await fetchOrdersForExport({
        url,
        token,
        deliveryDate: selectedDate,
        status: "placed",
      });
      const rows = buildKitchenFullDetailRows(data, selectedDate);
      if (rows.length === 0) {
        toast.error("No placed orders for selected date");
        return;
      }
      const sheet = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, sheet, sanitizeSheetName("Full detail", 0));
      XLSX.writeFile(wb, `Kitchen_Full_Placed_${selectedDate}.xlsx`);
      toast.success("Full kitchen detail saved");
    });

  const onKitchenToolbarChange = (e) => {
    const mode = e.target.value;
    setKitchenSelectKey((k) => k + 1);
    if (!mode) return;
    switch (mode) {
      case "all":
        exportKitchenAllMeals();
        break;
      case "lunch":
        exportKitchenMeal("lunch");
        break;
      case "dinner":
        exportKitchenMeal("dinner");
        break;
      case "by-area":
        exportKitchenByArea();
        break;
      case "full":
        exportKitchenFullDetail();
        break;
      default:
        break;
    }
  };

  const exportAreaScoped = (areaId, areaName, kind) =>
    withExport(async () => {
      const slug = slugifyExportFilename(areaName);
      const common = {
        url,
        token,
        deliveryDate: selectedDate,
        status: "placed",
        areaId,
      };

      const fetchRiderRows = async (mealType) => {
        const params = { ...common };
        if (mealType === "lunch" || mealType === "dinner") {
          params.mealType = mealType;
        }
        const data = await fetchOrdersForExport(params);
        return buildRiderRows(data, selectedDate);
      };

      const fetchKitchenAgg = async (mealType) => {
        const data = await fetchOrdersForExport({
          ...common,
          mealType,
        });
        return buildKitchenAggregateRows(data);
      };

      if (kind === "rider") {
        const rows = await fetchRiderRows();
        if (rows.length === 0) {
          toast.error("No placed orders for this area");
          return;
        }
        const sheet = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, sheet, sanitizeSheetName("Rider", 0));
        XLSX.writeFile(wb, `Rider_${slug}_All_${selectedDate}.xlsx`);
        toast.success("Rider list saved");
        return;
      }

      if (kind === "rider-lunch") {
        const rows = await fetchRiderRows("lunch");
        if (rows.length === 0) {
          toast.error("No placed lunch orders for this area");
          return;
        }
        const sheet = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, sheet, sanitizeSheetName("Rider Lunch", 0));
        XLSX.writeFile(wb, `Rider_${slug}_Lunch_${selectedDate}.xlsx`);
        toast.success("Rider list (lunch) saved");
        return;
      }

      if (kind === "rider-dinner") {
        const rows = await fetchRiderRows("dinner");
        if (rows.length === 0) {
          toast.error("No placed dinner orders for this area");
          return;
        }
        const sheet = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, sheet, sanitizeSheetName("Rider Dinner", 0));
        XLSX.writeFile(wb, `Rider_${slug}_Dinner_${selectedDate}.xlsx`);
        toast.success("Rider list (dinner) saved");
        return;
      }

      if (kind === "kitchen-lunch") {
        const rows = await fetchKitchenAgg("lunch");
        if (rows.length === 0) {
          toast.error("No placed lunch orders for this area");
          return;
        }
        const sheet = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, sheet, sanitizeSheetName("Kitchen", 0));
        XLSX.writeFile(wb, `Kitchen_${slug}_Lunch_${selectedDate}.xlsx`);
        toast.success("Kitchen totals (lunch) saved");
        return;
      }

      if (kind === "kitchen-dinner") {
        const rows = await fetchKitchenAgg("dinner");
        if (rows.length === 0) {
          toast.error("No placed dinner orders for this area");
          return;
        }
        const sheet = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, sheet, sanitizeSheetName("Kitchen", 0));
        XLSX.writeFile(wb, `Kitchen_${slug}_Dinner_${selectedDate}.xlsx`);
        toast.success("Kitchen totals (dinner) saved");
      }
    });

  const onAreaExportChange = (areaId, areaName) => (e) => {
    const kind = e.target.value;
    bumpAreaSelectKey(areaId);
    if (!kind) return;
    exportAreaScoped(areaId, areaName, kind);
  };

  const exportOrphanScoped = (kind) =>
    withExport(async () => {
      const data = await fetchOrdersForExport({
        url,
        token,
        deliveryDate: selectedDate,
        status: "placed",
      });
      const orphan = data.filter(
        (o) => o.status === "placed" && !o.user?.areaId,
      );
      if (orphan.length === 0) {
        toast.error("No unassigned placed orders for selected date");
        return;
      }
      if (kind === "rider") {
        const rows = buildRiderRows(orphan, selectedDate);
        const sheet = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, sheet, sanitizeSheetName("Rider", 0));
        XLSX.writeFile(wb, `Rider_Unassigned_${selectedDate}.xlsx`);
        toast.success("Rider list (unassigned) saved");
        return;
      }
      if (kind === "kitchen") {
        const rows = buildKitchenAggregateRows(orphan);
        if (rows.length === 0) {
          toast.error("Nothing to export");
          return;
        }
        const sheet = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(
          wb,
          sheet,
          sanitizeSheetName("Unassigned", 0),
        );
        XLSX.writeFile(wb, `Kitchen_Unassigned_${selectedDate}.xlsx`);
        toast.success("Kitchen totals (unassigned) saved");
      }
    });

  const onOrphanExportChange = (e) => {
    const kind = e.target.value;
    setOrphanSelectKey((k) => k + 1);
    if (!kind) return;
    exportOrphanScoped(kind);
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
          <label className="list-date-field list-export-field">
            <span className="list-date-label">Kitchen Excel</span>
            <select
              key={kitchenSelectKey}
              className="list-meal-select list-export-select"
              aria-label="Kitchen Excel exports for selected delivery date"
              defaultValue=""
              disabled={exportBusy}
              onChange={onKitchenToolbarChange}
            >
              <option value="">Choose export…</option>
              <option value="all">All meals (item totals)</option>
              <option value="lunch">Lunch only (totals)</option>
              <option value="dinner">Dinner only (totals)</option>
              <option value="by-area">By area (sheet per area)</option>
              <option value="full">Full detail (each order row)</option>
            </select>
          </label>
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
            <div className="area-actions area-actions--wrap">
              <label className="list-date-field list-export-field list-export-field--inline">
                <span className="list-date-label">Unassigned</span>
                <select
                  key={orphanSelectKey}
                  className="list-meal-select list-export-select"
                  aria-label="Excel exports for orders without an area"
                  defaultValue=""
                  disabled={exportBusy}
                  onChange={onOrphanExportChange}
                >
                  <option value="">Rider / kitchen…</option>
                  <option value="rider">Rider list (placed)</option>
                  <option value="kitchen">Kitchen totals (placed)</option>
                </select>
              </label>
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
                {order.orderNumber ? (
                  <p>
                    <b>Order #:</b> {order.orderNumber}
                  </p>
                ) : null}
                <p>
                  <b>User:</b> {order.user?.name ?? "—"}
                </p>
                <p>
                  <b>Items:</b>{" "}
                  {order.items
                    .map((i) => {
                      const hasAnyHalf = (order.items || []).some(
                        (x) => x.size === "half"
                      );
                      const size = i.size === "half" ? "Half" : "Full";
                      return `${i.name}${hasAnyHalf ? ` (${size})` : ""} x ${i.quantity}`;
                    })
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

              <div className="area-actions area-actions--wrap">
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

                <label className="list-date-field list-export-field list-export-field--inline">
                  <span className="list-date-label">Rider / kitchen</span>
                  <select
                    key={`${areaId}-${areaSelectKeys[areaId] || 0}`}
                    className="list-meal-select list-export-select"
                    aria-label={`Rider and kitchen Excel for ${area.areaName}`}
                    defaultValue=""
                    disabled={exportBusy}
                    onChange={onAreaExportChange(areaId, area.areaName)}
                  >
                    <option value="">Choose…</option>
                    <option value="rider">Rider (all meals)</option>
                    <option value="rider-lunch">Rider (lunch)</option>
                    <option value="rider-dinner">Rider (dinner)</option>
                    <option value="kitchen-lunch">Kitchen lunch totals</option>
                    <option value="kitchen-dinner">Kitchen dinner totals</option>
                  </select>
                </label>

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
                  {order.orderNumber ? (
                    <p>
                      <b>Order #:</b> {order.orderNumber}
                    </p>
                  ) : null}
                  <p>
                    <b>User:</b> {order.user?.name}
                  </p>
                  <p>
                    <b>Items:</b>{" "}
                    {order.items
                        .map((i) => {
                          const hasAnyHalf = (order.items || []).some(
                            (x) => x.size === "half"
                          );
                          const size = i.size === "half" ? "Half" : "Full";
                          return `${i.name}${hasAnyHalf ? ` (${size})` : ""} x ${i.quantity}`;
                        })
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

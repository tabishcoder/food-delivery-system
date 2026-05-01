import axios from "axios";

/**
 * Fetches orders for admin exports (independent of on-screen meal filter).
 * @param {object} p
 * @param {string} p.url - API base
 * @param {string} p.token
 * @param {string} p.deliveryDate - YYYY-MM-DD
 * @param {string} [p.status] - e.g. "placed"
 * @param {"lunch"|"dinner"} [p.mealType]
 * @param {string} [p.areaId]
 */
export async function fetchOrdersForExport({
  url,
  token,
  deliveryDate,
  status,
  mealType,
  areaId,
}) {
  const params = new URLSearchParams();
  params.set("deliveryDate", deliveryDate);
  if (status) params.set("status", status);
  if (mealType === "lunch" || mealType === "dinner") {
    params.set("mealType", mealType);
  }
  if (areaId) params.set("areaId", areaId);

  const res = await axios.get(`${url}/api/admin/orders?${params.toString()}`, {
    headers: { token },
  });

  if (!res.data?.success) {
    throw new Error(res.data?.message || "Failed to fetch orders");
  }
  return res.data.data || [];
}

export function formatOrderItemsLine(order) {
  const hasAnyHalf = (order.items || []).some((x) => x.size === "half");
  return (order.items || [])
    .map((i) => {
      const size = i.size === "half" ? "Half" : "Full";
      return `${i.name}${hasAnyHalf ? ` (${size})` : ""} x ${i.quantity}`;
    })
    .join(", ");
}

export function orderNo(order) {
  if (order.orderNumber) return order.orderNumber;
  const id = order._id?.toString?.() ?? "";
  return id.length >= 6 ? id.slice(-6) : id;
}

/**
 * Aggregated item quantities for kitchen (placed orders only).
 * @param {object[]} orders
 */
export function buildKitchenAggregateRows(orders) {
  const placed = orders.filter((o) => o.status === "placed");
  const itemMap = new Map();
  placed.forEach((order) => {
    (order.items || []).forEach((item) => {
      const label = `${item.name} (${item.size === "half" ? "Half" : "Full"})`;
      const prev = itemMap.get(label) || 0;
      itemMap.set(label, prev + Number(item.quantity));
    });
  });
  return Array.from(itemMap.entries()).map(([name, qty]) => ({
    Item: name,
    Quantity: qty,
  }));
}

/**
 * One row per placed order — full kitchen detail export.
 */
export function buildKitchenFullDetailRows(orders, deliveryDateFallback) {
  const placed = orders.filter((o) => o.status === "placed");
  return placed.map((order, idx) => ({
    "#": idx + 1,
    "Order #": order.orderNumber ?? "",
    Meal: order.mealType === "lunch" ? "Lunch" : "Dinner",
    Customer: order.user?.name ?? "",
    Phone: order.user?.phone ?? "",
    Address: order.user?.address ?? "",
    Area: order.user?.areaId?.name ?? "",
    Items: formatOrderItemsLine(order),
    Coupon: order.couponCode || "",
    "Coupon discount": order.discountApplied ?? "",
    Total: order.totalAmount,
    Status: order.status.toUpperCase(),
    "Delivery Date": order.deliveryDate ?? deliveryDateFallback,
  }));
}

/**
 * Rider delivery sheet — one row per placed order.
 */
export function buildRiderRows(orders, deliveryDateFallback) {
  const placed = orders.filter((o) => o.status === "placed");
  return placed.map((order) => ({
    Order_No: orderNo(order),
    Name: order.user?.name ?? "",
    Mobile_number: order.user?.phone ?? "",
    Bill_total: order.totalAmount,
    Items: formatOrderItemsLine(order),
    Address: order.user?.address ?? "",
    Area: order.user?.areaId?.name ?? "",
    Meal: order.mealType === "lunch" ? "Lunch" : "Dinner",
    Delivery_date: order.deliveryDate ?? deliveryDateFallback,
    Coupon: order.couponCode || "",
    Coupon_discount: order.discountApplied ?? "",
  }));
}

/**
 * Group placed orders by user area (for multi-sheet kitchen by area).
 */
export function groupPlacedOrdersByArea(orders) {
  const placed = orders.filter((o) => o.status === "placed");
  const groups = {};
  const orphans = [];

  for (const order of placed) {
    if (!order.user?.areaId?._id) {
      orphans.push(order);
      continue;
    }
    const id = order.user.areaId._id.toString();
    if (!groups[id]) {
      groups[id] = {
        areaId: id,
        areaName: order.user.areaId.name || "Area",
        orders: [],
      };
    }
    groups[id].orders.push(order);
  }

  return { groups, orphans };
}

/**
 * Excel sheet name: max 31 chars; strip characters Excel rejects in titles.
 */
export function sanitizeSheetName(name, fallbackIndex = 0) {
  let s = String(name || "Sheet")
    .replace(/[^a-zA-Z0-9 _-]+/g, "-")
    .trim()
    .slice(0, 31);
  if (!s) s = `Sheet${fallbackIndex}`;
  return s;
}

export function slugifyExportFilename(str) {
  const out = String(str || "export")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
  return out || "export";
}

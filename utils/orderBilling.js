import userModel from "../models/userModel.js";
import menuModel from "../models/menuModel.js";
import Area from "../models/areaModel.js";
import orderModel from "../models/orderModel.js";
import Coupon from "../models/couponModel.js";

export function normalizeCouponCode(code) {
  if (code === undefined || code === null) return "";
  const s = String(code).trim().toUpperCase().replace(/\s+/g, "");
  return s;
}

function normalizeCouponForBilling(coupon) {
  if (!coupon) return coupon;

  const hasPrice = typeof coupon.applyPriceDiscount === "boolean";
  const hasDelivery = typeof coupon.applyDeliveryDiscount === "boolean";

  let applyPriceDiscount = coupon.applyPriceDiscount;
  let applyDeliveryDiscount = coupon.applyDeliveryDiscount;

  // Backward compat: older coupons only have `type`.
  if (!hasPrice && !hasDelivery) {
    applyPriceDiscount = coupon.type === "price_discount";
    applyDeliveryDiscount = coupon.type === "delivery_discount";
  }

  return {
    ...coupon,
    applyPriceDiscount: Boolean(applyPriceDiscount),
    applyDeliveryDiscount: Boolean(applyDeliveryDiscount),
    firstOrderOnly: Boolean(coupon.firstOrderOnly),
  };
}

/**
 * Load and validate a coupon for billing. Does not increment usage (done on place order).
 */
export async function resolveCouponForBilling(rawCode) {
  const code = normalizeCouponCode(rawCode);
  if (!code) return { ok: true, coupon: null };

  const rawCoupon = await Coupon.findOne({ code }).lean();
  const coupon = normalizeCouponForBilling(rawCoupon);
  if (!coupon) {
    return { ok: false, message: "Invalid coupon code" };
  }
  if (!coupon.isActive) {
    return { ok: false, message: "This coupon is no longer active" };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    return { ok: false, message: "This coupon has expired" };
  }

  const dv = Number(coupon.discountValue);
  if (!Number.isFinite(dv) || dv <= 0) {
    return { ok: false, message: "This coupon is misconfigured" };
  }
  if (coupon.valueType === "percent" && dv > 100) {
    return { ok: false, message: "This coupon is misconfigured" };
  }

  if (!coupon.applyPriceDiscount && !coupon.applyDeliveryDiscount) {
    return { ok: false, message: "This coupon is misconfigured" };
  }

  return { ok: true, coupon };
}

function computeCouponAmount({
  valueType,
  discountValue,
  base,
}) {
  if (base <= 0) return 0;

  let amount =
    valueType === "percent"
      ? Math.round((base * discountValue) / 100)
      : Math.round(discountValue);

  amount = Math.min(Math.max(amount, 0), base);
  return amount;
}

/**
 * Full bill: area / first-order discounts + optional coupon. Used by calculate + place order.
 * @param {{
 *  userId: import("mongoose").Types.ObjectId|string,
 *  cartItems?: Record<string, number>,
 *  cartLines?: Array<{ itemId: string, size: "half"|"full", qty: number }>,
 *  mealType: "lunch"|"dinner",
 *  couponCode?: string|null
 * }}
 */
export async function computeUserOrderBill({
  userId,
  cartItems,
  cartLines,
  mealType,
  couponCode: rawCouponCode,
}) {
  const hasLegacyCart =
    cartItems && typeof cartItems === "object" && Object.keys(cartItems).length > 0;
  const hasLines = Array.isArray(cartLines) && cartLines.length > 0;
  if (!hasLegacyCart && !hasLines) {
    return { ok: false, status: 400, message: "Cart is empty" };
  }

  const user = await userModel.findById(userId);
  if (!user) {
    return { ok: false, status: 404, message: "User not found" };
  }
  if (!user.areaId) {
    return { ok: false, status: 400, message: "Delivery area not set" };
  }

  const areaConfig = await Area.findById(user.areaId);
  if (!areaConfig) {
    return { ok: false, status: 400, message: "Invalid delivery area" };
  }
  if (areaConfig.isBlocked) {
    return {
      ok: false,
      status: 403,
      message: "Service is not available in your area",
    };
  }

  const userOrdersCount = await orderModel.countDocuments({ user: user._id });
  const isFirstOrder = userOrdersCount === 0;

  const meal = mealType === "lunch" ? "lunch" : "dinner";
  const menus = await menuModel.find({ meal });
  const itemMap = new Map();
  for (const menu of menus) {
    for (const item of menu.items) {
      itemMap.set(item._id.toString(), item);
    }
  }

  let subtotal = 0;
  const getUnitPrice = (item, size) => {
    const full = Number(item.priceFull ?? item.price);
    const half = item.priceHalf === undefined || item.priceHalf === null ? null : Number(item.priceHalf);
    if (size === "half") {
      return Number.isFinite(half) && half > 0 ? half : NaN;
    }
    return Number.isFinite(full) && full > 0 ? full : NaN;
  };

  if (hasLines) {
    for (const row of cartLines) {
      const itemId = String(row?.itemId || "");
      const size = row?.size === "half" ? "half" : "full";
      const qty = Number(row?.qty) || 0;
      if (!itemId || qty <= 0) continue;
      const item = itemMap.get(itemId);
      if (!item) continue;
      const unit = getUnitPrice(item, size);
      if (!Number.isFinite(unit)) continue;
      subtotal += unit * qty;
    }
  } else {
    for (const [itemId, qty] of Object.entries(cartItems)) {
      const item = itemMap.get(itemId);
      if (!item) continue;
      // legacy cart assumes full pricing
      const unit = getUnitPrice(item, "full");
      if (!Number.isFinite(unit)) continue;
      subtotal += unit * (Number(qty) || 0);
    }
  }

  const itemDiscountPercentage = isFirstOrder
    ? areaConfig.firstOrderDiscountOnItems
    : areaConfig.discountOnAllItemsExceptFirstOrder;

  const itemsDiscountAmount = (subtotal * itemDiscountPercentage) / 100;
  const merchandiseNet = Math.max(0, subtotal - itemsDiscountAmount);

  const originalDeliveryFee = areaConfig.deliveryFee;
  let deliveryDiscountAmount = isFirstOrder
    ? areaConfig.deliveryDiscountFirstOrder
    : areaConfig.deliveryDiscountExceptFirstOrder;
  deliveryDiscountAmount = Math.min(
    deliveryDiscountAmount,
    originalDeliveryFee,
  );
  const finalDeliveryFee = originalDeliveryFee - deliveryDiscountAmount;

  const deliveryPct =
    originalDeliveryFee > 0
      ? Math.round((deliveryDiscountAmount / originalDeliveryFee) * 100)
      : 0;

  const baseBill = {
    subtotal,
    discounts: {
      items: {
        percentage: itemDiscountPercentage,
        amount: itemsDiscountAmount,
        label: isFirstOrder
          ? "First Order Item Discount 🎉"
          : "Item Discount",
      },
      delivery: {
        originalFee: originalDeliveryFee,
        discountAmount: deliveryDiscountAmount,
        finalFee: finalDeliveryFee,
        discountPercentage: deliveryPct,
        label: isFirstOrder
          ? "First Order Delivery Discount 🚚"
          : "Delivery Discount",
      },
    },
    appliedOffers: isFirstOrder
      ? [
          "First Order Item Discount Applied 🎉",
          "First Order Delivery Discount Applied 🚚",
        ]
      : ["Standard Discounts Applied"],
  };

  const couponRes = await resolveCouponForBilling(rawCouponCode);
  if (!couponRes.ok) {
    return {
      ok: false,
      status: 400,
      message: couponRes.message,
    };
  }

  let couponBlock = null;
  let couponDiscountAmount = 0;
  let total = merchandiseNet + finalDeliveryFee;

  if (couponRes.coupon) {
    const c = couponRes.coupon;
    if (c.firstOrderOnly && !isFirstOrder) {
      return {
        ok: false,
        status: 400,
        message: "This coupon is only valid on your first order",
      };
    }

    const discountValue = Number(c.discountValue);
    const priceCouponAmount = c.applyPriceDiscount
      ? computeCouponAmount({
          valueType: c.valueType,
          discountValue,
          base: merchandiseNet,
        })
      : 0;
    const deliveryCouponAmount = c.applyDeliveryDiscount
      ? computeCouponAmount({
          valueType: c.valueType,
          discountValue,
          base: finalDeliveryFee,
        })
      : 0;

    couponDiscountAmount = priceCouponAmount + deliveryCouponAmount;

    if (couponDiscountAmount <= 0) {
      return {
        ok: false,
        status: 400,
        message:
          "This coupon does not reduce your current bill (for example, delivery may already be free or the cart total is zero).",
      };
    }

    total = Math.max(
      0,
      merchandiseNet -
        Math.min(priceCouponAmount, merchandiseNet) +
        (finalDeliveryFee - Math.min(deliveryCouponAmount, finalDeliveryFee)),
    );

    const appliesTo =
      c.applyPriceDiscount && c.applyDeliveryDiscount
        ? "order value + delivery"
        : c.applyPriceDiscount
          ? "order value"
          : "delivery";

    const label =
      c.valueType === "percent"
        ? `Coupon ${c.code} (${c.discountValue}% off ${appliesTo})`
        : `Coupon ${c.code} (Rs ${c.discountValue} off ${appliesTo})`;

    couponBlock = {
      code: c.code,
      type: c.type,
      label,
      amount: couponDiscountAmount,
      valueType: c.valueType,
      discountValue: c.discountValue,
      firstOrderOnly: Boolean(c.firstOrderOnly),
    };
  }

  total = Math.round(Math.max(0, total));

  return {
    ok: true,
    bill: {
      ...baseBill,
      coupon: couponBlock,
      total,
    },
    couponMongoId: couponRes.coupon?._id ?? null,
    couponDiscountAmount,
  };
}

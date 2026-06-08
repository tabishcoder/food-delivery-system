import mongoose from "mongoose";
import Coupon from "../models/couponModel.js";
import orderModel from "../models/orderModel.js";
import { normalizeCouponCode } from "../utils/orderBilling.js";

function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function coerceBool(v) {
  if (v === true || v === false) return v;
  if (v === "true") return true;
  if (v === "false") return false;
  return Boolean(v);
}

function deriveFlagsFromLegacyType(type) {
  return {
    applyPriceDiscount: type === "price_discount",
    applyDeliveryDiscount: type === "delivery_discount",
  };
}

export const listCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();

    const agg = await orderModel.aggregate([
      {
        $match: {
          couponCode: { $exists: true, $nin: [null, ""] },
        },
      },
      {
        $group: {
          _id: { $toUpper: "$couponCode" },
          orderCount: { $sum: 1 },
          uniqueUsers: { $addToSet: "$user" },
          discountFromOrders: { $sum: { $ifNull: ["$discountApplied", 0] } },
          revenueAfterCoupon: { $sum: { $ifNull: ["$finalPriceAfterDiscount", "$totalAmount"] } },
        },
      },
      {
        $project: {
          code: "$_id",
          orderCount: 1,
          uniqueUserCount: { $size: "$uniqueUsers" },
          discountFromOrders: 1,
          revenueAfterCoupon: 1,
        },
      },
    ]);

    const byCode = Object.fromEntries(
      agg.map((row) => [String(row.code).toUpperCase(), row]),
    );

    const data = coupons.map((c) => {
      const s = byCode[c.code] || {};
      return {
        ...c,
        statsFromOrders: {
          orderCount: s.orderCount ?? 0,
          uniqueUserCount: s.uniqueUserCount ?? 0,
          discountFromOrders: s.discountFromOrders ?? 0,
          revenueAfterCoupon: s.revenueAfterCoupon ?? 0,
        },
      };
    });

    return res.json({ success: true, data });
  } catch (err) {
    console.error("listCoupons error:", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed to list coupons" });
  }
};

export const createCoupon = async (req, res) => {
  try {
    const {
      code,
      type,
      applyPriceDiscount,
      applyDeliveryDiscount,
      firstOrderOnly,
      valueType = "percent",
      discountValue,
      isActive = true,
      expiresAt,
      description = "",
    } = req.body;

    const norm = normalizeCouponCode(code);
    if (!norm || norm.length < 3) {
      return res.status(400).json({
        success: false,
        message: "Coupon code must be at least 3 characters",
      });
    }
    const hasExplicitFlags =
      hasOwn(req.body, "applyPriceDiscount") || hasOwn(req.body, "applyDeliveryDiscount");

    let flags = {
      applyPriceDiscount: false,
      applyDeliveryDiscount: false,
    };

    if (hasExplicitFlags) {
      flags.applyPriceDiscount = coerceBool(applyPriceDiscount);
      flags.applyDeliveryDiscount = coerceBool(applyDeliveryDiscount);
    } else {
      if (
        type !== "delivery_discount" &&
        type !== "price_discount" &&
        type !== "mixed"
      ) {
        return res.status(400).json({ success: false, message: "Invalid type" });
      }
      flags = deriveFlagsFromLegacyType(type);
      if (type === "mixed") {
        flags.applyPriceDiscount = true;
        flags.applyDeliveryDiscount = true;
      }
    }

    if (!flags.applyPriceDiscount && !flags.applyDeliveryDiscount) {
      return res.status(400).json({
        success: false,
        message: "Select at least one discount target (price and/or delivery)",
      });
    }

    if (valueType !== "percent" && valueType !== "fixed") {
      return res.status(400).json({ success: false, message: "Invalid valueType" });
    }

    const dv = Number(discountValue);
    if (!Number.isFinite(dv) || dv <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "discountValue must be a positive number" });
    }
    if (valueType === "percent" && dv > 100) {
      return res.status(400).json({
        success: false,
        message: "Percentage cannot exceed 100",
      });
    }

    const doc = await Coupon.create({
      code: norm,
      type:
        flags.applyPriceDiscount && flags.applyDeliveryDiscount
          ? "mixed"
          : flags.applyDeliveryDiscount
            ? "delivery_discount"
            : "price_discount",
      applyPriceDiscount: flags.applyPriceDiscount,
      applyDeliveryDiscount: flags.applyDeliveryDiscount,
      firstOrderOnly: coerceBool(firstOrderOnly),
      valueType,
      discountValue: dv,
      isActive: Boolean(isActive),
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      description: String(description || "").slice(0, 500),
    });

    return res.status(201).json({ success: true, data: doc });
  } catch (err) {
    if (err?.code === 11000) {
      return res
        .status(409)
        .json({ success: false, message: "A coupon with this code already exists" });
    }
    console.error("createCoupon error:", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed to create coupon" });
  }
};

export const patchCoupon = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid id" });
    }

    const allowed = [
      "isActive",
      "description",
      "expiresAt",
      "discountValue",
      "valueType",
      "applyPriceDiscount",
      "applyDeliveryDiscount",
      "firstOrderOnly",
    ];
    const patch = {};
    for (const k of allowed) {
      if (k in req.body) patch[k] = req.body[k];
    }

    if (Object.keys(patch).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No updatable fields supplied (isActive, description, expiresAt, discountValue, valueType)",
      });
    }

    if ("isActive" in patch) {
      patch.isActive = Boolean(patch.isActive);
    }

    if ("applyPriceDiscount" in patch) {
      patch.applyPriceDiscount = coerceBool(patch.applyPriceDiscount);
    }
    if ("applyDeliveryDiscount" in patch) {
      patch.applyDeliveryDiscount = coerceBool(patch.applyDeliveryDiscount);
    }
    if ("firstOrderOnly" in patch) {
      patch.firstOrderOnly = coerceBool(patch.firstOrderOnly);
    }

    if ("discountValue" in patch) {
      const dv = Number(patch.discountValue);
      if (!Number.isFinite(dv) || dv <= 0) {
        return res.status(400).json({
          success: false,
          message: "discountValue must be a positive number",
        });
      }
      patch.discountValue = dv;
    }

    if ("valueType" in patch) {
      if (patch.valueType !== "percent" && patch.valueType !== "fixed") {
        return res.status(400).json({ success: false, message: "Invalid valueType" });
      }
    }

    if ("expiresAt" in patch) {
      patch.expiresAt = patch.expiresAt ? new Date(patch.expiresAt) : null;
    }

    if ("description" in patch) {
      patch.description = String(patch.description || "").slice(0, 500);
    }

    const willTouchFlags =
      "applyPriceDiscount" in patch || "applyDeliveryDiscount" in patch;

    if (willTouchFlags) {
      const existing = await Coupon.findById(id).select({
        applyPriceDiscount: 1,
        applyDeliveryDiscount: 1,
        type: 1,
      });
      if (!existing) {
        return res.status(404).json({ success: false, message: "Coupon not found" });
      }

      const nextApplyPrice =
        "applyPriceDiscount" in patch
          ? patch.applyPriceDiscount
          : typeof existing.applyPriceDiscount === "boolean"
            ? existing.applyPriceDiscount
            : deriveFlagsFromLegacyType(existing.type).applyPriceDiscount;
      const nextApplyDelivery =
        "applyDeliveryDiscount" in patch
          ? patch.applyDeliveryDiscount
          : typeof existing.applyDeliveryDiscount === "boolean"
            ? existing.applyDeliveryDiscount
            : deriveFlagsFromLegacyType(existing.type).applyDeliveryDiscount;

      if (!nextApplyPrice && !nextApplyDelivery) {
        return res.status(400).json({
          success: false,
          message: "Select at least one discount target (price and/or delivery)",
        });
      }

      patch.type =
        nextApplyPrice && nextApplyDelivery
          ? "mixed"
          : nextApplyDelivery
            ? "delivery_discount"
            : "price_discount";
    }

    const updated = await Coupon.findByIdAndUpdate(
      id,
      { $set: patch },
      { new: true, runValidators: true },
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: "Coupon not found" });
    }

    return res.json({ success: true, data: updated });
  } catch (err) {
    console.error("patchCoupon error:", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed to update coupon" });
  }
};

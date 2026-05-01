import mongoose from "mongoose";
import Coupon from "../models/couponModel.js";
import orderModel from "../models/orderModel.js";
import { normalizeCouponCode } from "../utils/orderBilling.js";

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
    if (type !== "delivery_discount" && type !== "price_discount") {
      return res.status(400).json({ success: false, message: "Invalid type" });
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
      type,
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

    const allowed = ["isActive", "description", "expiresAt", "discountValue", "valueType"];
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

import mongoose from "mongoose";

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["delivery_discount", "price_discount", "mixed"],
      required: true,
    },
    /** New model: coupon can apply to items, delivery, or both. */
    applyPriceDiscount: { type: Boolean, default: false },
    applyDeliveryDiscount: { type: Boolean, default: false },
    /** If true, coupon is only valid on the customer's first order. */
    firstOrderOnly: { type: Boolean, default: false },
    valueType: {
      type: String,
      enum: ["percent", "fixed"],
      required: true,
      default: "percent",
    },
    discountValue: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
    usageCount: { type: Number, default: 0 },
    totalDiscountGiven: { type: Number, default: 0 },
    /** When set and in the past, coupon is treated as invalid (same as inactive). */
    expiresAt: { type: Date, default: null },
    description: { type: String, default: "" },
  },
  { timestamps: true },
);

const Coupon =
  mongoose.models.Coupon || mongoose.model("Coupon", couponSchema);

export default Coupon;

import mongoose from "mongoose";

const areaSchema = new mongoose.Schema({
  name: { type: String, required: true },
  deliveryFee: { type: Number, default: 0 },
  deliveryDiscountExceptFirstOrder: { type: Number, default: 0 },
  deliveryDiscountFirstOrder: { type: Number, default: 0 },
  firstOrderDiscountOnItems: { type: Number, default: 0 },
  discountOnAllItemsExceptFirstOrder: { type: Number, default: 0 },

  /** Legacy / fallback when meal-specific slots are empty */
  deliveryTime: { type: String, required: true },

  /** Optional: shown for dinner checkout when set; otherwise falls back to deliveryTime */
  deliveryTimeDinner: { type: String, default: "" },

  /** Optional: shown for lunch checkout when set; otherwise falls back to deliveryTime */
  deliveryTimeLunch: { type: String, default: "" },

  isBlocked: { type: Boolean, default: false },
  announcement: {
    message: { type: String, default: "" },
    isActive: { type: Boolean, default: false },
  },
});

export default mongoose.model("Area", areaSchema);

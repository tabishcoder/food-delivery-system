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

  /** ─── Dinner ordering window (Pakistan-local hour 0–23) ─── */
  orderClosingHour: { type: Number, default: 13 },
  nextDinnerDisplayHour: { type: Number, default: 15 },
  showCurrDinner: { type: Boolean, default: true },
  /** When showing tomorrow's dinner preview, close orders today instead of tomorrow. */
  dinnerPreviewClosesSameDay: { type: Boolean, default: false },

  /** ─── Lunch ordering window — independent from dinner ─── */
  lunchOrderClosingHour: { type: Number, default: 11 },
  nextLunchDisplayHour: { type: Number, default: 13 },
  showCurrLunch: { type: Boolean, default: true },
  /** When showing tomorrow's lunch preview, close orders today instead of tomorrow. */
  lunchPreviewClosesSameDay: { type: Boolean, default: false },

  isBlocked: { type: Boolean, default: false },
  announcement: {
    message: { type: String, default: "" },
    isActive: { type: Boolean, default: false },
  },
});

export default mongoose.model("Area", areaSchema);

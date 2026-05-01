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

  /** ─── Dinner ordering window (Pakistan-local time) ─── */
  orderClosingHour: { type: Number, default: 13 },
  /** 0–59; order closes at hour:minute Pakistan time */
  orderClosingMinute: { type: Number, default: 0 },
  nextDinnerDisplayHour: { type: Number, default: 15 },
  nextDinnerDisplayMinute: { type: Number, default: 0 },
  showCurrDinner: { type: Boolean, default: true },
  /** When showing tomorrow's dinner preview, close orders today instead of tomorrow. */
  dinnerPreviewClosesSameDay: { type: Boolean, default: false },
  /** If true, next dinner preview hour is same PK day after close; if false, preview opens on the next PK calendar day at that hour. */
  dinnerPreviewOpensSameDay: { type: Boolean, default: true },

  /** ─── Lunch ordering window — independent from dinner ─── */
  lunchOrderClosingHour: { type: Number, default: 11 },
  lunchOrderClosingMinute: { type: Number, default: 0 },
  nextLunchDisplayHour: { type: Number, default: 13 },
  nextLunchDisplayMinute: { type: Number, default: 0 },
  showCurrLunch: { type: Boolean, default: true },
  /** When showing tomorrow's lunch preview, close orders today instead of tomorrow. */
  lunchPreviewClosesSameDay: { type: Boolean, default: false },
  /** If true, next lunch preview hour is same PK day after close; if false, preview opens on the next PK calendar day at that hour. */
  lunchPreviewOpensSameDay: { type: Boolean, default: true },

  isBlocked: { type: Boolean, default: false },
  announcement: {
    message: { type: String, default: "" },
    isActive: { type: Boolean, default: false },
  },
});

export default mongoose.model("Area", areaSchema);

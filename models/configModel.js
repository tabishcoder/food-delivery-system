import mongoose from "mongoose";

const configSchema = new mongoose.Schema({
  /** ─── Dinner ordering window (Pakistan-local hour 0–23) ─── */
  orderClosingHour: { type: Number, default: 13 },
  nextDinnerDisplayHour: { type: Number, default: 15 },
  showCurrDinner: { type: Boolean, default: true },

  /** ─── Lunch ordering window — independent from dinner ─── */
  lunchOrderClosingHour: { type: Number, default: 11 },
  nextLunchDisplayHour: { type: Number, default: 13 },
  showCurrLunch: { type: Boolean, default: true },
});

export default mongoose.model("Config", configSchema);

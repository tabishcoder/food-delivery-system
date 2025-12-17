import mongoose from "mongoose";

const configSchema = new mongoose.Schema({
  orderClosingHour: { type: Number, default: 13 },
  nextDinnerDisplayHour: { type: Number, default: 13 },
  showCurrDinner: { type: Boolean, default: true },
});

export default mongoose.model("Config", configSchema);
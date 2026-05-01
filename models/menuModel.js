import mongoose from "mongoose";

const itemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  description: String,
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category",
    default: null,
  },
  imageUrl: {
    type: String, // Cloudinary URL
    default: "",
    required: false,
  },
  order: {
    type: Number,
    default: 0,
  },
});

const menuSchema = new mongoose.Schema({
  day: { type: String, required: true }, // Monday–Sunday
  meal: { type: String, required: true }, // breakfast/lunch/dinner
  items: [itemSchema], // Array of items
  /** When false, customer “current lunch” hides this day’s lunch (admin control). Dinner ignores this field. */
  orderingEnabled: { type: Boolean, default: true },
});

export default mongoose.model("Menu", menuSchema);

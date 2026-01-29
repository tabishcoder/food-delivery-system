import mongoose from "mongoose";

// Hardcoded categories
export const CATEGORIES = [
  "Beverages",
  "Dishes",
  "Desserts",
  "Salads",
  "Sides",
  "Others",
];

const itemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  description: String,
  category: {
    type: String,
    enum: CATEGORIES,
    default: "Others",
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
});

export default mongoose.model("Menu", menuSchema);

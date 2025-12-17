import mongoose from "mongoose";

const itemSchema = new mongoose.Schema({
  name: String,
  price: Number,
  description: String,
});

const menuSchema = new mongoose.Schema({
  day: { type: String, required: true }, // Monday–Sunday
  meal: { type: String, required: true }, // breakfast/lunch/dinner
  items: [itemSchema], // Array of items
});

export default mongoose.model("Menu", menuSchema);

import mongoose from "mongoose";

const areaSchema = new mongoose.Schema({
  name: { type: String, required: true },
  deliveryFee: { type: Number, default: 0 },
  deliveryDiscountExceptFirstOrder: { type: Number, default: 0 },
  deliveryDiscountFirstOrder: { type: Number, default: 0 },
  firstOrderDiscountOnItems: { type: Number, default: 0 },
  discountOnAllItemsExceptFirstOrder: { type: Number, default: 0 },
  deliveryTime: { type: String, required: true },
  isBlocked: { type: Boolean, default: false },
  announcement: {
    message: { type: String, default: "" },
    isActive: { type: Boolean, default: false },
  },
});

export default mongoose.model("Area", areaSchema);
import mongoose from "mongoose";
const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user", // OK because your model name is "user"
      required: true,
    },

    items: [
      {
        _id: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "food", // make sure food model name is "food"
          required: true,
        },
        name: { type: String, required: true },
        size: {
          type: String,
          enum: ["half", "full"],
          default: "full",
        },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true },
        deal: { type: String, default: null },
      },
    ],

    totalAmount: { type: Number, required: true },
    deliveryTime: { type: String },
    deliveryDate: { type: String, required: true },

    mealType: {
      type: String,
      enum: ["lunch", "dinner"],
      default: "dinner",
    },

    status: {
      type: String,
      enum: ["placed", "approved", "rejected", "delivered"],
      default: "placed",
    },
    rejectionReason: { type: String, default: "" },

    /** Display reference per delivery calendar day (ORD-1, ORD-2, …); may repeat on other dates. */
    orderNumber: { type: String },

    /** Optional marketing coupon (older orders omit these fields). */
    couponCode: { type: String },
    discountApplied: { type: Number },
    finalPriceAfterDiscount: { type: Number },
  },
  { timestamps: true }
);

orderSchema.index({ deliveryDate: 1, orderNumber: 1 });

const orderModel =
  mongoose.models.order || mongoose.model("order", orderSchema);

export default orderModel;

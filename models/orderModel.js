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

    /** Optional marketing coupon (older orders omit these fields). */
    couponCode: { type: String },
    discountApplied: { type: Number },
    finalPriceAfterDiscount: { type: Number },
  },
  { timestamps: true }
);

const orderModel =
  mongoose.models.order || mongoose.model("order", orderSchema);

export default orderModel;

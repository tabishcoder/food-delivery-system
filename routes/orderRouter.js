import express from "express";
import authMiddleware from "../middleware/auth.js";
import { placeOrder, getUserOrders, calculateCartTotal } from "../controllers/orderController.js";
import { deleteOrder } from "../controllers/adminController.js";
import { getDeliveryTimeOfArea } from "../controllers/areaController.js";

const orderRouter = express.Router();

// Place an order
orderRouter.post("/place", authMiddleware, placeOrder);

// Get orders of logged-in user

orderRouter.get("/delivery-time",authMiddleware, getDeliveryTimeOfArea);
orderRouter.get("/my-orders", authMiddleware, getUserOrders);
orderRouter.delete("/:id", authMiddleware, deleteOrder);
orderRouter.post("/calculate",authMiddleware, calculateCartTotal)
export default orderRouter;

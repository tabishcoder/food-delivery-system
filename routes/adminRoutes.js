import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import {
  addMenu,
  updateMenu,
  deleteMenu,
  listMenu,
  listOrders,
  updateOrderStatus,
  loginAdmin,
  bulkUpdateOrderStatus,
  getUserOrderHistory,
  toggleBlockUser,
  getAllUsers,
  getDashboardStats,
} from "../controllers/adminController.js";
import { updateDinnerConfig } from "../controllers/configController.js";

const adminRouter = express.Router();


adminRouter.post("/login", loginAdmin);
adminRouter.get("/all-users", adminAuth, getAllUsers);
adminRouter.get("/dashboard-stats", adminAuth, getDashboardStats);
// Menu management
adminRouter.post("/menu", adminAuth, addMenu);
adminRouter.patch("/menu/:id", adminAuth, updateMenu);
adminRouter.delete("/menu/:id", adminAuth, deleteMenu);
adminRouter.get("/menu", adminAuth, listMenu);

// Orders management
adminRouter.get("/orders", adminAuth, listOrders);


// Change this line to match the frontend call structure
adminRouter.put("/orders/status/:orderId", adminAuth, updateOrderStatus); 
// Add this with your other protected routes
adminRouter.post("/user/toggle-block/:userId", adminAuth, toggleBlockUser);
// Add these missing routes
adminRouter.post("/orders/bulk-update", adminAuth, bulkUpdateOrderStatus);
adminRouter.get("/user-history/:userId", adminAuth, getUserOrderHistory);


//Config Routes
adminRouter.put("/dinner-config", adminAuth, updateDinnerConfig);


export default adminRouter;

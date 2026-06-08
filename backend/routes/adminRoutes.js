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
  revokeAllAdminTokens,
} from "../controllers/adminController.js";
import { updateDinnerConfig } from "../controllers/configController.js";
import {
  listCoupons,
  createCoupon,
  patchCoupon,
} from "../controllers/couponAdminController.js";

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
// Revoke all admin tokens
adminRouter.post("/revoke-all-tokens", adminAuth, revokeAllAdminTokens);
// Add these missing routes
adminRouter.post("/orders/bulk-update", adminAuth, bulkUpdateOrderStatus);
adminRouter.get("/user-history/:userId", adminAuth, getUserOrderHistory);


/**
 * Config updates (lunch + dinner timings + visibility).
 * Prefer PATCH /api/config (see configRoutes) for the admin panel; this route
 * remains for backward compatibility and accepts the same body as updateDinnerConfig.
 */
adminRouter.put("/dinner-config", adminAuth, updateDinnerConfig);

// Coupons (no permanent delete — disable via PATCH)
adminRouter.get("/coupons", adminAuth, listCoupons);
adminRouter.post("/coupons", adminAuth, createCoupon);
adminRouter.patch("/coupons/:id", adminAuth, patchCoupon);

export default adminRouter;

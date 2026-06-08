import express from "express";
import {
  addArea,
  updateArea,
  toggleBlockArea,
  getBlockedAreas,
} from "../controllers/areaController.js";
import adminAuth from "../middleware/adminAuth.js";

const router = express.Router();

// CRUD routes
router.post("/", adminAuth, addArea); // POST /api/areas
router.patch("/:id", adminAuth, updateArea); // PATCH /api/areas/:id

// Block/Unblock area
router.patch("/:id/block", adminAuth, toggleBlockArea); // PATCH /api/areas/:id/block

router.get("/blocked", adminAuth, getBlockedAreas);
export default router;

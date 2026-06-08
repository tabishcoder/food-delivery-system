import express from "express";
import {
  getConfig,
  updateDinnerConfig,
} from "../controllers/configController.js";
import adminAuth from "../middleware/adminAuth.js";

const router = express.Router();

router.get("/", adminAuth, getConfig);
/** Lunch + dinner fields; partial PATCH supported. Legacy: PUT /api/admin/dinner-config */
router.patch("/", adminAuth, updateDinnerConfig);

export default router;

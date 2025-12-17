import express from "express";
import {
  getConfig,
  updateDinnerConfig,
} from "../controllers/configController.js";
import adminAuth from "../middleware/adminAuth.js";

const router = express.Router();

router.get("/",adminAuth, getConfig);
router.patch("/",adminAuth, updateDinnerConfig);

export default router;

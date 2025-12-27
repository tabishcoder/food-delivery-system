import express from "express";
import {
  addArea,
  updateArea,
  deleteArea,
} from "../controllers/areaController.js";
import adminAuth from "../middleware/adminAuth.js";

const router = express.Router();





router.post("/", adminAuth,addArea); // POST /api/areas
router.patch("/:id", adminAuth,updateArea); // PATCH /api/areas/:id
router.delete("/:id",adminAuth ,deleteArea); // DELETE /api/areas/:id

export default router;
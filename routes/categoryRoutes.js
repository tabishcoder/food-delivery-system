import express from "express";
import {
  getCategories,
  addCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";
import adminAuth from "../middleware/adminAuth.js";


const router = express.Router();

// ================= ADMIN CATEGORY ROUTES =================

// Get all categories
router.get("/", getCategories);

// Add a new category
router.post("/", adminAuth,addCategory);

// Update an existing category by ID
router.put("/:id",adminAuth, updateCategory);

// Delete a category by ID
router.delete("/:id",adminAuth, deleteCategory);

export default router;

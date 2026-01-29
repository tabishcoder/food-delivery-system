import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import {
  getMenuByDay,
  getMealItems,
  addMealItem,
  updateMealItem,
  deleteMealItem,
  getAllMenus,
  getCurrentDinner,
  getCategories,
  updateMealItemsOrder,
} from "../controllers/menuController.js";

const router = express.Router();


// USER-FACING (no auth)
router.get("/currentDinner", getCurrentDinner);
router.get("/allMenus", getAllMenus);


router.get("/categories", getCategories);


// FULL DAY MENU
router.get("/:day", adminAuth, getMenuByDay);

// SPECIFIC MEAL
router.get("/:day/:meal", adminAuth, getMealItems);

// ADD ITEM
router.post("/:day/:meal", adminAuth, addMealItem);

//update order of menu items(a common error was here as express was considering this /reorder a diff and /:index was called. so this should be placed first.)
router.put("/:day/:meal/reorder", adminAuth, updateMealItemsOrder);

// UPDATE ITEM
router.put("/:day/:meal/:index", adminAuth, updateMealItem);

// DELETE ITEM
router.delete("/:day/:meal/:index", adminAuth, deleteMealItem);


export default router;


import Config from "../models/configModel.js";
// Load full day menu
import Menu, { CATEGORIES } from "../models/menuModel.js";

// Get all categories
export const getCategories = async (req, res) => {
  try {
    res.json({ success: true, data: CATEGORIES });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch categories" });
  }
};
export const getConfig = async (req, res) => {
  try {
    let config = await Config.findOne();

    if (!config) {
      config = new Config();
      await config.save();
    }
    const {deliveryTime } = config;

    res.json({ success: true, deliveryTime });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to fetch config" });
  }
};

// Load full day menu
export const getMenuByDay = async (req, res) => {
  try {
    const { day } = req.params;
    const menu = await Menu.find({ day });
    res.json({ success: true, data: menu });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch menu" });
  }
};

// Load only a specific meal of a day
export const getMealItems = async (req, res) => {
  try {
    const { day, meal } = req.params;
    const menu = await Menu.findOne({ day, meal });
    res.json({ success: true, data: menu || { items: [] } });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Failed to load meal items" });
  }
};

// Add a new item
export const addMealItem = async (req, res) => {
  try {
    const { day, meal } = req.params;
    const { name, price, description, category, imageUrl } = req.body;

    if (!CATEGORIES.includes(category)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid category" });
    }

    let menu = await Menu.findOne({ day, meal });
    if (!menu) {
      menu = new Menu({ day, meal, items: [] });
    }

    menu.items.push({ name, price, description, category, imageUrl });
    await menu.save();

    res.json({ success: true, message: "Item added", data: menu });
  } catch (err) {
    res.status(500).json({ success: false, message: "Add failed" });
  }
};

// Update item at index
export const updateMealItem = async (req, res) => {
  try {
    const { day, meal, index } = req.params;
    const { name, price, description, category, imageUrl } = req.body;

    if (!CATEGORIES.includes(category)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid category" });
    }

    const menu = await Menu.findOne({ day, meal });
    if (!menu)
      return res
        .status(404)
        .json({ success: false, message: "Meal not found" });

    menu.items[index] = { name, price, description, category, imageUrl };
    await menu.save();

    res.json({ success: true, message: "Item updated", data: menu });
  } catch (err) {
    res.status(500).json({ success: false, message: "Update failed" });
  }
};

// Delete item
export const deleteMealItem = async (req, res) => {
  try {
    const { day, meal, index } = req.params;

    const menu = await Menu.findOne({ day, meal });
    if (!menu)
      return res
        .status(404)
        .json({ success: false, message: "Meal not found" });

    menu.items.splice(index, 1);
    await menu.save();

    res.json({ success: true, message: "Item deleted", data: menu });
  } catch (err) {
    res.status(500).json({ success: false, message: "Delete failed" });
  }
};


// =================== USER-FACING API ===================
export const getCurrentDinner = async (req, res) => {
  try {
    /* ---------------- TIME (PAKISTAN — SAFE) ---------------- */
    const pkNow = new Date();
    const pkHour = Number(
      pkNow.toLocaleString("en-US", {
        timeZone: "Asia/Karachi",
        hour: "2-digit",
        hour12: false,
      })
    );

    const pkDayIndex = Number(
      pkNow.toLocaleString("en-US", {
        timeZone: "Asia/Karachi",
        weekday: "short",
      })
    );

    /* ---------------- CONFIG ---------------- */
    let config = await Config.findOne();
    if (!config) {
      config = {
        orderClosingHour: 13,
        nextDinnerDisplayHour: 15,
        showCurrDinner: true,
      };
    }

    const { orderClosingHour, nextDinnerDisplayHour, showCurrDinner } = config;

    /* ---------------- ADMIN HIDE ---------------- */
    if (!showCurrDinner) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        status: "HIDDEN_BY_ADMIN",
        message: "Dinner is currently unavailable.",
      });
    }

    /* ---------------- DAY OFFSET LOGIC (KEY FIX) ---------------- */
    let dayOffset = 0;
    let status;
    let message;

    if (pkHour < orderClosingHour) {
      dayOffset = 0;
      status = "TODAY";
      message = "Today's dinner is available.";
    } else if (pkHour < nextDinnerDisplayHour) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        status: "ORDERS_CLOSED",
        message: "Orders are closed for today. Please check back later.",
      });
    } else {
      dayOffset = 1;
      status = "NEXT_DAY_PREVIEW";
      message = "Tomorrow's dinner is now available.";
    }

    /* ---------------- DAY NAME (NO DATE MUTATION) ---------------- */
    const days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];

    const todayIndex = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" })
    ).getDay();

    const dinnerDayIndex = (todayIndex + dayOffset) % 7;
    const dayName = days[dinnerDayIndex];

    /* ---------------- FETCH MENU ---------------- */
    const menu = await Menu.findOne({
      day: dayName,
      meal: "dinner",
    });

    /* ---------------- RESPONSE ---------------- */
    return res.json({
      success: true,
      data: menu?.items || [],
      dinnerDay: dayName,
      status,
      message,
    });
  } catch (err) {
    console.error("❌ getCurrentDinner error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch dinner menu",
    });
  }
};



// 2. Get all menus (all days, all meals)
export const getAllMenus = async (req, res) => {
  try {
    const menus = await Menu.find({});
    res.json({ success: true, data: menus });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch all menus" });
  }
};
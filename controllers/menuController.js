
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
// =================== USER-FACING API ===================
export const getCurrentDinner = async (req, res) => {
  try {
    /* ---------------- TIME (PAKISTAN) ---------------- */
    const now = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" })
    );
    const currentHour = now.getHours();

    /* ---------------- CONFIG ---------------- */
    let config = await Config.findOne();

    // fallback (safety)
    if (!config) {
      config = {
        orderClosingHour: 13,
        nextDinnerDisplayHour: 15,
        showCurrDinner: true,
      };
    }

    const {
      orderClosingHour,
      nextDinnerDisplayHour,
      showCurrDinner,
    } = config;

    /* ---------------- ADMIN DISABLED ---------------- */
    if (!showCurrDinner) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        status: "HIDDEN_BY_ADMIN",
        message: "Dinner is currently unavailable.",
      });
    }

    /* ---------------- DINNER LOGIC ---------------- */
    let dinnerDate;
    let status;
    let message;

    // 🟢 Today's dinner
    if (currentHour < orderClosingHour) {
      dinnerDate = new Date(now);
      status = "TODAY";
      message = "Today's dinner is available.";
    }

    // 🟡 Orders closed gap
    else if (
      currentHour >= orderClosingHour &&
      currentHour < nextDinnerDisplayHour
    ) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        status: "ORDERS_CLOSED",
        message: "Orders are closed for today. Please check back later.",
      });
    }

    // 🔵 Tomorrow's dinner
    else {
      dinnerDate = new Date(now);
      dinnerDate.setDate(dinnerDate.getDate() + 1);
      status = "NEXT_DAY";
      message = "Tomorrow's dinner is now available.";
    }

    /* ---------------- DAY NAME ---------------- */
    const days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];

    const dayName = days[dinnerDate.getDay()];

    /* ---------------- FETCH MENU ---------------- */
    const menu = await Menu.findOne({
      day: dayName,
      meal: "dinner",
    });

    /* ---------------- FORMAT DATE ---------------- */
    const formattedDate = dinnerDate.toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Karachi",
    });

    /* ---------------- RESPONSE ---------------- */
    return res.json({
      success: true,
      data: menu?.items || [],
      dinnerDate: formattedDate,
      orderClosingHour,
      nextDinnerDisplayHour,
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
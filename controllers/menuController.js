
import Config from "../models/configModel.js";
// Load full day menu
import Menu from "../models/menuModel.js";
import Category from "../models/categoryModel.js";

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

    const menu = await Menu.findOne({ day, meal }).populate("items.category");

    if (!menu) {
      return res.json({ success: true, data: { items: [] } });
    }

    menu.items.sort((a, b) => (a.order || 0) - (b.order || 0));

    res.json({ success: true, data: menu });
  } catch (err) {
    console.error(err);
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

    if (category) {
      const exists = await Category.findById(category);
      if (!exists) {
        return res.status(400).json({
          success: false,
          message: "Invalid category",
        });
      }
    }

    let menu = await Menu.findOne({ day, meal });
    if (!menu) {
      menu = new Menu({ day, meal, items: [] });
    }

    menu.items.push({ name, price, description, category, imageUrl });
    await menu.save();

    res.json({ success: true, message: "Item added", data: menu });
  } catch (err) {
    console.log(err)
    res.status(500).json({ success: false, message: "Add failed" });
  }
};

// Update item at index
export const updateMealItem = async (req, res) => {
  try {
    const { day, meal, id } = req.params; // ⚡ use id
    const { name, price, description, category, imageUrl } = req.body;

    const menu = await Menu.findOne({ day, meal });
    if (!menu)
      return res
        .status(404)
        .json({ success: false, message: "Meal not found" });

    const item = menu.items.id(id);
    if (!item)
      return res
        .status(404)
        .json({ success: false, message: "Item not found" });

    item.name = name;
    item.price = price;
    item.description = description || "";
    item.category = category || null;
    item.imageUrl = imageUrl;

    await menu.save();

    res.json({ success: true, message: "Item updated", data: menu });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Update failed" });
  }
};

//Update Meal Item's Order
export const updateMealItemsOrder = async (req, res) => {
  try {
    const { day, meal } = req.params;
    const { items } = req.body;
    // items = [{ _id, order }]

    const menu = await Menu.findOne({ day, meal });
    if (!menu) {
      return res
        .status(404)
        .json({ success: false, message: "Menu not found" });
    }

    items.forEach(({ _id, order }) => {
      const item = menu.items.id(_id);
      if (item) item.order = order;
    });

    await menu.save();

    res.json({ success: true, message: "Order updated" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Order update failed" });
  }
};


// Delete item
export const deleteMealItem = async (req, res) => {
  try {
    const { day, meal, id } = req.params;

    const menu = await Menu.findOne({ day, meal });
    if (!menu)
      return res
        .status(404)
        .json({ success: false, message: "Meal not found" });

    // ⚡ Find subdocument by _id
    const item = menu.items.id(id);
    if (!item)
      return res
        .status(404)
        .json({ success: false, message: "Item not found" });

    // ⚡ Remove subdocument from array
    menu.items.pull(item._id);

    await menu.save();

    res.json({ success: true, message: "Item deleted", data: menu });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Delete failed" });
  }
};


// =================== USER-FACING API ===================
// =================== USER-FACING API ===================
export const getCurrentDinner = async (req, res) => {
  try {
    /* ---------------- TIME (PAKISTAN) ---------------- */
    const pkNow = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" }),
    );
    const currentHour = pkNow.getHours();
    const currentMinute = pkNow.getMinutes();
    const currentSecond = pkNow.getSeconds();

    /* ---------------- CONFIG ---------------- */
    let config = await Config.findOne();

    // fallback (safety)
    if (!config) {
      config = {
        orderClosingHour: 13, // 1 PM
        nextDinnerDisplayHour: 15, // 3 PM
        showCurrDinner: true,
      };
    }

    const { orderClosingHour, nextDinnerDisplayHour, showCurrDinner } = config;

    /* ---------------- ADMIN DISABLED (HIGHEST PRIORITY) ---------------- */
    if (!showCurrDinner) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        status: "HIDDEN_BY_ADMIN",
        message: "Dinner is currently unavailable.",
        serverTime: {
          hour: currentHour,
          minute: currentMinute,
          second: currentSecond,
        },
      });
    }

    /* ---------------- DINNER LOGIC ---------------- */
    let status;
    let message;
    let dayOffset = 0;

    // 🟢 From 12:00 AM → order closing hour → TODAY
    if (currentHour < orderClosingHour) {
      dayOffset = 0;
      status = "TODAY";
      message = "Today's dinner is available.";
    }

    // 🟡 Orders closed window
    else if (currentHour < nextDinnerDisplayHour) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        status: "ORDERS_CLOSED",
        message: "Orders are closed for today. Please check back later.",
        serverTime: {
          hour: currentHour,
          minute: currentMinute,
          second: currentSecond,
        },
      });
    }

    // 🔵 Same-day preview of tomorrow’s dinner (until midnight PK time)
    else {
      dayOffset = 1;
      status = "NEXT_DAY_PREVIEW";
      message = "Tomorrow's dinner is now available.";
    }

    /* ---------------- SAFE DINNER DATE (NO MUTATION) ---------------- */
    const baseDate = new Date(pkNow);
    baseDate.setHours(0, 0, 0, 0);

    const dinnerDate = new Date(
      baseDate.getTime() + dayOffset * 24 * 60 * 60 * 1000,
    );

    /* ---------------- DAY NAME (WEEKLY MENU) ---------------- */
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

    /* ---------------- SORT ITEMS BY ORDER ---------------- */
    const sortedItems = menu?.items
      ? [...menu.items].sort((a, b) => (a.order || 0) - (b.order || 0))
      : [];
    /* ---------------- FORMAT DATE (FOR UI ONLY) ---------------- */
    const formattedDate = dinnerDate.toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Karachi",
    });

    /* ---------------- RESPONSE (UNCHANGED) + SERVER TIME ---------------- */
    return res.json({
      success: true,
      data: sortedItems,
      dinnerDate: formattedDate,
      orderClosingHour,
      nextDinnerDisplayHour,
      status,
      message,
      serverTime: {
        hour: currentHour,
        minute: currentMinute,
        second: currentSecond,
      },
    });
  } catch (err) {
    console.error("❌ getCurrentDinner error:", err);
    return res.status(500).json({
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
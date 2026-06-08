import Config from "../models/configModel.js";
// Load full day menu
import Menu from "../models/menuModel.js";
import Category from "../models/categoryModel.js";
import Area from "../models/areaModel.js";
import mongoose from "mongoose";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  getPakistanWallClockHMS,
  resolveDinnerSchedule,
  resolveLunchSchedule,
  computeServiceDayOffsetFromInstant,
  computeServiceDeliveryMeta,
  getPkServiceCalendarParts,
  pickDinnerScheduleConfig,
  pickLunchScheduleConfig,
} from "../utils/mealSchedule.js";

const AGENT_DEBUG_LOG = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "debug-c737a2.log",
);

const WEEKDAYS_PK = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const getConfig = async (req, res) => {
  try {
    let config = await Config.findOne();

    if (!config) {
      config = new Config();
      await config.save();
    }

    res.json({ success: true, config });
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
      return res.json({
        success: true,
        data: { items: [], orderingEnabled: true },
      });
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
    const { name, price, priceFull, priceHalf, description, category, imageUrl } =
      req.body;

    const full = Number(priceFull ?? price);
    const half =
      priceHalf === undefined || priceHalf === null || priceHalf === ""
        ? null
        : Number(priceHalf);

    if (!Number.isFinite(full) || full <= 0) {
      return res.status(400).json({
        success: false,
        message: "Full price is required and must be a valid number",
      });
    }
    if (half !== null && (!Number.isFinite(half) || half <= 0)) {
      return res.status(400).json({
        success: false,
        message: "Half price must be a valid number",
      });
    }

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

    menu.items.push({
      name,
      // keep legacy field populated for older clients/admin
      price: full,
      priceFull: full,
      priceHalf: half,
      description,
      category,
      imageUrl,
    });
    await menu.save();

    res.json({ success: true, message: "Item added", data: menu });
  } catch (err) {
    console.log(err);
    res.status(500).json({ success: false, message: "Add failed" });
  }
};

// Update item at index
export const updateMealItem = async (req, res) => {
  try {
    const { day, meal, id } = req.params; // ⚡ use id
    const { name, price, priceFull, priceHalf, description, category, imageUrl } =
      req.body;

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

    const full = Number(priceFull ?? price ?? item.priceFull ?? item.price);
    const half =
      priceHalf === undefined
        ? item.priceHalf ?? null
        : priceHalf === null || priceHalf === ""
          ? null
          : Number(priceHalf);

    if (!Number.isFinite(full) || full <= 0) {
      return res.status(400).json({
        success: false,
        message: "Full price must be a valid number",
      });
    }
    if (half !== null && (!Number.isFinite(half) || half <= 0)) {
      return res.status(400).json({
        success: false,
        message: "Half price must be a valid number",
      });
    }

    item.name = name;
    item.price = full;
    item.priceFull = full;
    item.priceHalf = half;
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
    const areaId = req.query.areaId;
    if (!areaId || !mongoose.Types.ObjectId.isValid(areaId)) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        status: "AREA_REQUIRED",
        message: "Please select a delivery area to view dinner.",
        mealType: "dinner",
      });
    }

    const area = await Area.findById(areaId);
    if (!area) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        status: "AREA_INVALID",
        message: "Selected delivery area is invalid.",
        mealType: "dinner",
        areaId,
      });
    }
    if (area.isBlocked) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        status: "AREA_BLOCKED",
        message: "Service is currently unavailable in your area.",
        mealType: "dinner",
        areaId,
        area: area.name,
      });
    }

    const instant = new Date();
    const { hour: currentHour, minute: currentMinute, second: currentSecond } =
      getPakistanWallClockHMS(instant);

    if (!area.showCurrDinner) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        status: "HIDDEN_BY_ADMIN",
        message: "Dinner is currently unavailable.",
        mealType: "dinner",
        areaId,
        area: area.name,
        serverTime: {
          hour: currentHour,
          minute: currentMinute,
          second: currentSecond,
        },
      });
    }

    const dinnerOpensSameDay = area.dinnerPreviewOpensSameDay !== false;
    const dinnerSched = resolveDinnerSchedule(
      pickDinnerScheduleConfig(area),
      dinnerOpensSameDay,
    );
    const orderClosingHour = dinnerSched.orderClosingHour;
    const orderClosingMinute = dinnerSched.orderClosingMinute;
    const nextDisplayHour = dinnerSched.nextDisplayHour;
    const nextDisplayMinute = dinnerSched.nextDisplayMinute;

    const win = computeServiceDayOffsetFromInstant(
      instant,
      orderClosingHour,
      orderClosingMinute,
      nextDisplayHour,
      nextDisplayMinute,
      dinnerOpensSameDay,
    );

    // #region agent log
    try {
      fs.appendFileSync(
        AGENT_DEBUG_LOG,
        JSON.stringify({
          sessionId: "c737a2",
          runId: "pre-fix",
          hypothesisId: "H2-H3",
          location: "menuController.js:getCurrentDinner",
          message: "dinner win after compute",
          data: {
            areaId: String(area._id),
            mode: win.mode,
            dayOffset: win.dayOffset,
            dinnerPreviewOpensSameDay: area.dinnerPreviewOpensSameDay,
            dinnerPreviewClosesSameDay: area.dinnerPreviewClosesSameDay,
            sched: {
              orderClosingHour,
              orderClosingMinute,
              nextDisplayHour,
              nextDisplayMinute,
            },
          },
          timestamp: Date.now(),
        }) + "\n",
      );
    } catch (_) {}
    // #endregion

    if (win.mode === "ORDERS_CLOSED_GAP") {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        status: "ORDERS_CLOSED",
        message:
          "Dinner orders are closed for this window. The next dinner menu opens after the preview time configured for dinner.",
        mealType: "dinner",
        orderClosingHour,
        orderClosingMinute,
        nextDinnerDisplayHour: nextDisplayHour,
        nextDinnerDisplayMinute: nextDisplayMinute,
        previewOpensSameDay: dinnerOpensSameDay,
        areaId,
        area: area.name,
        serverTime: {
          hour: currentHour,
          minute: currentMinute,
          second: currentSecond,
        },
      });
    }

    const dayOffset = win.dayOffset;
    const status = win.dayOffset === 0 ? "TODAY" : "NEXT_DAY_PREVIEW";
    const message =
      win.dayOffset === 0
        ? "Today's dinner is available."
        : "Tomorrow's dinner is now available.";
    const previewClosesSameDay =
      status === "NEXT_DAY_PREVIEW" && area.dinnerPreviewClosesSameDay === true;

    const { weekdayIndex, formattedDate: menuServiceDate } =
      getPkServiceCalendarParts(instant, dayOffset);
    const dayName = WEEKDAYS_PK[weekdayIndex];

    const menu = await Menu.findOne({
      day: dayName,
      meal: "dinner",
    }).populate("items.category");

    if (menu && menu.orderingEnabled === false) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        status: "DINNER_DISABLED_FOR_DAY",
        message:
          "Dinner ordering is turned off for this day. Try another day or check back later.",
        mealType: "dinner",
        orderClosingHour,
        orderClosingMinute,
        nextDinnerDisplayHour: nextDisplayHour,
        nextDinnerDisplayMinute: nextDisplayMinute,
        areaId,
        area: area.name,
        serverTime: {
          hour: currentHour,
          minute: currentMinute,
          second: currentSecond,
        },
      });
    }

    const sortedItems = menu?.items
      ? [...menu.items].sort((a, b) => (a.order || 0) - (b.order || 0))
      : [];

    const dayOffsetForClose =
      status === "NEXT_DAY_PREVIEW" && area.dinnerPreviewClosesSameDay === true
        ? 0
        : dayOffset;
    const { closingAtIso } = computeServiceDeliveryMeta(
      instant,
      dayOffsetForClose,
      orderClosingHour,
      orderClosingMinute,
    );

    return res.json({
      success: true,
      data: sortedItems,
      dinnerDate: menuServiceDate,
      orderClosingHour,
      orderClosingMinute,
      dinnerOrderClosingHour: orderClosingHour,
      dinnerOrderClosingMinute: orderClosingMinute,
      nextDinnerDisplayHour: nextDisplayHour,
      nextDinnerDisplayMinute: nextDisplayMinute,
      closingAtIso,
      dinnerClosingAtIso: closingAtIso,
      mealType: "dinner",
      status,
      message,
      previewClosesSameDay,
      previewOpensSameDay: dinnerOpensSameDay,
      areaId,
      area: area.name,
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

/** Lunch uses only lunchOrderClosingHour / nextLunchDisplayHour — independent from dinner. */
export const getCurrentLunch = async (req, res) => {
  try {
    const areaId = req.query.areaId;
    if (!areaId || !mongoose.Types.ObjectId.isValid(areaId)) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        lunchDate: null,
        status: "AREA_REQUIRED",
        message: "Please select a delivery area to view lunch.",
        mealType: "lunch",
      });
    }

    const area = await Area.findById(areaId);
    if (!area) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        lunchDate: null,
        status: "AREA_INVALID",
        message: "Selected delivery area is invalid.",
        mealType: "lunch",
        areaId,
      });
    }
    if (area.isBlocked) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        lunchDate: null,
        status: "AREA_BLOCKED",
        message: "Service is currently unavailable in your area.",
        mealType: "lunch",
        areaId,
        area: area.name,
      });
    }

    const instant = new Date();
    const { hour: currentHour, minute: currentMinute, second: currentSecond } =
      getPakistanWallClockHMS(instant);

    const showLunch =
      area.showCurrLunch !== undefined ? area.showCurrLunch : true;

    if (!showLunch) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        lunchDate: null,
        status: "HIDDEN_BY_ADMIN",
        message: "Lunch is currently unavailable.",
        mealType: "lunch",
        areaId,
        area: area.name,
        serverTime: {
          hour: currentHour,
          minute: currentMinute,
          second: currentSecond,
        },
      });
    }

    const lunchOpensSameDay = area.lunchPreviewOpensSameDay !== false;
    const lunchSched = resolveLunchSchedule(
      pickLunchScheduleConfig(area),
      lunchOpensSameDay,
    );
    const lunchCloseHour = lunchSched.orderClosingHour;
    const lunchCloseMinute = lunchSched.orderClosingMinute;
    const lunchNextDisplayHr = lunchSched.nextDisplayHour;
    const lunchNextDisplayMin = lunchSched.nextDisplayMinute;

    const win = computeServiceDayOffsetFromInstant(
      instant,
      lunchCloseHour,
      lunchCloseMinute,
      lunchNextDisplayHr,
      lunchNextDisplayMin,
      lunchOpensSameDay,
    );

    if (win.mode === "ORDERS_CLOSED_GAP") {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        lunchDate: null,
        status: "ORDERS_CLOSED",
        message:
          "Lunch orders are closed for this window. The next lunch menu opens after the preview time configured for lunch.",
        mealType: "lunch",
        lunchOrderClosingHour: lunchCloseHour,
        lunchOrderClosingMinute: lunchCloseMinute,
        nextLunchDisplayHour: lunchNextDisplayHr,
        nextLunchDisplayMinute: lunchNextDisplayMin,
        lunchNextDisplayHour: lunchNextDisplayHr,
        lunchNextDisplayMinute: lunchNextDisplayMin,
        previewOpensSameDay: lunchOpensSameDay,
        areaId,
        area: area.name,
        serverTime: {
          hour: currentHour,
          minute: currentMinute,
          second: currentSecond,
        },
      });
    }

    const dayOffset = win.dayOffset;
    const status = win.dayOffset === 0 ? "TODAY" : "NEXT_DAY_PREVIEW";
    const message =
      win.dayOffset === 0
        ? "Today's lunch is available."
        : "Tomorrow's lunch is now available.";
    const previewClosesSameDay =
      status === "NEXT_DAY_PREVIEW" && area.lunchPreviewClosesSameDay === true;

    const { weekdayIndex, formattedDate: menuServiceDate } =
      getPkServiceCalendarParts(instant, dayOffset);
    const dayName = WEEKDAYS_PK[weekdayIndex];

    const menu = await Menu.findOne({
      day: dayName,
      meal: "lunch",
    }).populate("items.category");

    if (menu && menu.orderingEnabled === false) {
      return res.json({
        success: true,
        data: [],
        dinnerDate: null,
        lunchDate: null,
        status: "LUNCH_DISABLED_FOR_DAY",
        message:
          "Lunch ordering is turned off for this day. Try another day or check back later.",
        mealType: "lunch",
        lunchOrderClosingHour: lunchCloseHour,
        lunchOrderClosingMinute: lunchCloseMinute,
        nextLunchDisplayHour: lunchNextDisplayHr,
        nextLunchDisplayMinute: lunchNextDisplayMin,
        lunchNextDisplayHour: lunchNextDisplayHr,
        lunchNextDisplayMinute: lunchNextDisplayMin,
        areaId,
        area: area.name,
        serverTime: {
          hour: currentHour,
          minute: currentMinute,
          second: currentSecond,
        },
      });
    }

    const sortedItems = menu?.items
      ? [...menu.items].sort((a, b) => (a.order || 0) - (b.order || 0))
      : [];

    const dayOffsetForClose =
      status === "NEXT_DAY_PREVIEW" && area.lunchPreviewClosesSameDay === true
        ? 0
        : dayOffset;
    const { closingAtIso: lunchClosingAtIso } = computeServiceDeliveryMeta(
      instant,
      dayOffsetForClose,
      lunchCloseHour,
      lunchCloseMinute,
    );

    return res.json({
      success: true,
      data: sortedItems,
      dinnerDate: menuServiceDate,
      lunchDate: menuServiceDate,
      lunchOrderClosingHour: lunchCloseHour,
      lunchOrderClosingMinute: lunchCloseMinute,
      nextLunchDisplayHour: lunchNextDisplayHr,
      nextLunchDisplayMinute: lunchNextDisplayMin,
      lunchNextDisplayHour: lunchNextDisplayHr,
      lunchNextDisplayMinute: lunchNextDisplayMin,
      lunchClosingAtIso,
      mealType: "lunch",
      status,
      message,
      previewClosesSameDay,
      previewOpensSameDay: lunchOpensSameDay,
      areaId,
      area: area.name,
      serverTime: {
        hour: currentHour,
        minute: currentMinute,
        second: currentSecond,
      },
    });
  } catch (err) {
    console.error("❌ getCurrentLunch error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch lunch menu",
    });
  }
};

// 2. Get all menus (all days, all meals)
export const getAllMenus = async (req, res) => {
  try {
    const menus = await Menu.find({});
    res.json({ success: true, data: menus });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch all menus" });
  }
};

/** Toggle whether customers can order this day’s lunch or dinner (items stay in DB). */
export const setMealOrderingEnabled = async (req, res) => {
  try {
    const { day, meal } = req.params;
    const { orderingEnabled } = req.body;

    if (meal !== "lunch" && meal !== "dinner") {
      return res.status(400).json({
        success: false,
        message:
          "Per-day ordering toggle is only supported for lunch or dinner.",
      });
    }

    let menu = await Menu.findOne({ day, meal });
    const enabled = orderingEnabled !== false;

    if (!menu) {
      menu = new Menu({
        day,
        meal,
        items: [],
        orderingEnabled: enabled,
      });
    } else {
      menu.orderingEnabled = enabled;
    }

    await menu.save();

    const label = meal === "lunch" ? "Lunch" : "Dinner";
    res.json({
      success: true,
      message: enabled
        ? `${label} ordering enabled for this day`
        : `${label} ordering disabled for this day`,
      data: menu,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Failed to update meal ordering",
    });
  }
};

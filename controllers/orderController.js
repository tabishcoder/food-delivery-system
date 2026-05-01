import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import Menu from "../models/menuModel.js";
import Config from "../models/configModel.js";
import {
  getPakistanWallDate,
  resolveDinnerSchedule,
  resolveLunchSchedule,
  computeServiceDayOffset,
  computeServiceDeliveryMeta,
  getPkServiceCalendarParts,
  pickDinnerScheduleConfig,
  pickLunchScheduleConfig,
} from "../utils/mealSchedule.js";
import { computeUserOrderBill } from "../utils/orderBilling.js";
import Coupon from "../models/couponModel.js";

const WEEKDAYS_ORDER = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const placeOrder = async (req, res) => {
  try {
    const { items, deliveryDate, mealType: mealTypeBody, couponCode } = req.body;
    const mealType = mealTypeBody === "lunch" ? "lunch" : "dinner";

    // 1. ================= CHECK IF USER IS BLOCKED =================
    const userData = await userModel.findById(req.user._id);
    if (!userData) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    if (userData.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account is restricted. You cannot place new orders.",
      });
    }

    // 2. ================= BASIC VALIDATION =================
    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: "Cart is empty" });
    }
    if (!deliveryDate) {
      return res
        .status(400)
        .json({ success: false, message: "deliveryDate is required" });
    }

    // 3. ================= CONFIG & PAKISTAN TIME =================
    let configDoc = await Config.findOne();
    if (!configDoc) {
      configDoc = new Config();
      await configDoc.save();
    }
    const config = configDoc.toObject?.() ?? configDoc;

    const pkNow = getPakistanWallDate();
    const currentHour = pkNow.getHours();

    if (mealType === "dinner" && !configDoc.showCurrDinner) {
      return res
        .status(400)
        .json({ success: false, message: "Dinner is currently unavailable" });
    }
    if (mealType === "lunch" && configDoc.showCurrLunch === false) {
      return res
        .status(400)
        .json({ success: false, message: "Lunch is currently unavailable" });
    }

    const sched =
      mealType === "lunch"
        ? resolveLunchSchedule(pickLunchScheduleConfig(config))
        : resolveDinnerSchedule(pickDinnerScheduleConfig(config));

    const serviceWin = computeServiceDayOffset(
      currentHour,
      sched.orderClosingHour,
      sched.nextDisplayHour,
    );

    if (serviceWin.mode === "ORDERS_CLOSED_GAP") {
      return res.status(400).json({
        success: false,
        message:
          mealType === "lunch"
            ? "Lunch orders are closed for this service window."
            : "Dinner orders are closed for this service window.",
      });
    }

    const dayOffset = serviceWin.dayOffset;
    const { weekdayIndex } = getPkServiceCalendarParts(pkNow, dayOffset);
    const dayName = WEEKDAYS_ORDER[weekdayIndex];

    const menu = await Menu.findOne({ day: dayName, meal: mealType });
    if (menu && menu.orderingEnabled === false) {
      return res.status(400).json({
        success: false,
        message:
          mealType === "lunch"
            ? "Lunch ordering is disabled for this day."
            : "Dinner ordering is disabled for this day.",
      });
    }
    if (!menu || !menu.items || menu.items.length === 0) {
      return res.status(400).json({
        success: false,
        message:
          mealType === "lunch"
            ? "Lunch is no longer available"
            : "Dinner is no longer available",
      });
    }

    // 5. ================= PROCESS CART =================
    const mealItemMap = new Map(
      menu.items.map((item) => [item._id.toString(), item])
    );
    const cleanedItems = [];

    for (const cartItem of items) {
      const validItem = mealItemMap.get(cartItem._id);
      if (!validItem) continue; // simply skip unavailable items

      const quantity = Number(cartItem.quantity) || 1; // default to 1 if invalid

      cleanedItems.push({
        _id: validItem._id,
        name: validItem.name,
        price: validItem.price,
        quantity,
        deal: cartItem.deal || null,
      });
    }

    if (cleanedItems.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "No valid items to order" });
    }

    const cartItems = Object.fromEntries(
      cleanedItems.map((row) => [row._id.toString(), row.quantity]),
    );

    const billResult = await computeUserOrderBill({
      userId: req.user._id,
      cartItems,
      mealType,
      couponCode,
    });

    if (!billResult.ok) {
      return res.status(billResult.status).json({
        success: false,
        message: billResult.message,
      });
    }

    const { bill, couponMongoId, couponDiscountAmount } = billResult;

    const { formattedDate: serverDeliveryDate } = computeServiceDeliveryMeta(
      pkNow,
      dayOffset,
      sched.orderClosingHour,
    );
    if (
      typeof deliveryDate === "string" &&
      deliveryDate.trim() !== serverDeliveryDate.trim()
    ) {
      console.warn("placeOrder deliveryDate normalized to server PK label", {
        client: deliveryDate,
        server: serverDeliveryDate,
        mealType,
      });
    }

    // 6. ================= SAVE ORDER =================
    const orderDoc = {
      user: req.user._id,
      items: cleanedItems,
      totalAmount: bill.total,
      deliveryDate: serverDeliveryDate,
      mealType,
      status: "placed",
    };

    if (bill.coupon && bill.coupon.amount > 0) {
      orderDoc.couponCode = bill.coupon.code;
      orderDoc.discountApplied = bill.coupon.amount;
      orderDoc.finalPriceAfterDiscount = bill.total;
    }

    const order = new orderModel(orderDoc);

    await order.save();

    if (couponMongoId && couponDiscountAmount > 0) {
      await Coupon.updateOne(
        { _id: couponMongoId },
        {
          $inc: {
            usageCount: 1,
            totalDiscountGiven: couponDiscountAmount,
          },
        },
      );
    }

    return res.json({
      success: true,
      message: "Order placed successfully",
      data: order,
    });
  } catch (error) {
    console.error("placeOrder error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to place order" });
  }
};


// Get all orders of logged-in user
export const getUserOrders = async (req, res) => {
  try {
    const orders = await orderModel
      .find({ user: req.user._id })
      .sort({ createdAt: -1 });

    res.json({ success: true, data: orders });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to fetch orders" });
  }
};

// POST /api/orders/calculate
export const calculateCartTotal = async (req, res) => {
  try {
    const { cartItems, mealType: calcMealType, couponCode } = req.body;

    const meal = calcMealType === "lunch" ? "lunch" : "dinner";
    const result = await computeUserOrderBill({
      userId: req.user._id,
      cartItems,
      mealType: meal,
      couponCode,
    });

    if (!result.ok) {
      return res.status(result.status).json({
        success: false,
        message: result.message,
      });
    }

    return res.json({
      success: true,
      bill: result.bill,
    });
  } catch (error) {
    console.error("calculateCartTotal error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to calculate bill",
    });
  }
};


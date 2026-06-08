import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import Menu from "../models/menuModel.js";
import Area from "../models/areaModel.js";
import {
  resolveDinnerSchedule,
  resolveLunchSchedule,
  computeServiceDayOffsetFromInstant,
  computeServiceDeliveryMeta,
  getPkServiceCalendarParts,
  pickDinnerScheduleConfig,
  pickLunchScheduleConfig,
} from "../utils/mealSchedule.js";
import { computeUserOrderBill } from "../utils/orderBilling.js";
import Coupon from "../models/couponModel.js";
import { allocateOrderNumber } from "../utils/allocateOrderNumber.js";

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
    if (!userData.areaId) {
      return res
        .status(400)
        .json({ success: false, message: "Delivery area not set" });
    }
    const area = await Area.findById(userData.areaId);
    if (!area) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid delivery area" });
    }
    if (area.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Service is currently unavailable in your area",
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

    // 3. ================= AREA SCHEDULE & PAKISTAN TIME =================
    const instant = new Date();

    if (mealType === "dinner" && !area.showCurrDinner) {
      return res
        .status(400)
        .json({ success: false, message: "Dinner is currently unavailable" });
    }
    if (mealType === "lunch" && area.showCurrLunch === false) {
      return res
        .status(400)
        .json({ success: false, message: "Lunch is currently unavailable" });
    }

    const previewOpensSameDay =
      mealType === "lunch"
        ? area.lunchPreviewOpensSameDay !== false
        : area.dinnerPreviewOpensSameDay !== false;
    const sched =
      mealType === "lunch"
        ? resolveLunchSchedule(pickLunchScheduleConfig(area), previewOpensSameDay)
        : resolveDinnerSchedule(pickDinnerScheduleConfig(area), previewOpensSameDay);

    const serviceWin = computeServiceDayOffsetFromInstant(
      instant,
      sched.orderClosingHour,
      sched.orderClosingMinute,
      sched.nextDisplayHour,
      sched.nextDisplayMinute,
      previewOpensSameDay,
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

    const previewClosesSameDay =
      serviceWin.mode === "NEXT_DAY_PREVIEW" &&
      (mealType === "lunch"
        ? area.lunchPreviewClosesSameDay === true
        : area.dinnerPreviewClosesSameDay === true);

    if (previewClosesSameDay) {
      const { closingAtIso } = computeServiceDeliveryMeta(
        instant,
        0,
        sched.orderClosingHour,
        sched.orderClosingMinute,
      );
      const closeEnd = Date.parse(closingAtIso);
      if (Number.isFinite(closeEnd) && Date.now() >= closeEnd) {
        return res.status(400).json({
          success: false,
          message:
            mealType === "lunch"
              ? "Lunch orders are closed for this service window."
              : "Dinner orders are closed for this service window.",
        });
      }
    }

    const dayOffset = serviceWin.dayOffset;
    const { weekdayIndex } = getPkServiceCalendarParts(instant, dayOffset);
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

    const getUnitPrice = (menuItem, size) => {
      const full = Number(menuItem.priceFull ?? menuItem.price);
      const half =
        menuItem.priceHalf === undefined || menuItem.priceHalf === null
          ? null
          : Number(menuItem.priceHalf);
      if (size === "half") {
        return Number.isFinite(half) && half > 0 ? half : NaN;
      }
      return Number.isFinite(full) && full > 0 ? full : NaN;
    };

    for (const cartItem of items) {
      const validItem = mealItemMap.get(cartItem._id);
      if (!validItem) continue; // simply skip unavailable items

      const quantity = Number(cartItem.quantity) || 1; // default to 1 if invalid
      const size = cartItem.size === "half" ? "half" : "full";
      const unitPrice = getUnitPrice(validItem, size);
      if (!Number.isFinite(unitPrice)) continue;

      cleanedItems.push({
        _id: validItem._id,
        name: validItem.name,
        size,
        price: unitPrice,
        quantity,
        deal: cartItem.deal || null,
      });
    }

    if (cleanedItems.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "No valid items to order" });
    }

    const cartLines = cleanedItems.map((row) => ({
      itemId: row._id.toString(),
      size: row.size === "half" ? "half" : "full",
      qty: Number(row.quantity) || 0,
    }));

    const billResult = await computeUserOrderBill({
      userId: req.user._id,
      cartLines,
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

    const { formattedDate: serverDeliveryDate, serviceDateKey } =
      computeServiceDeliveryMeta(
        instant,
        dayOffset,
        sched.orderClosingHour,
        sched.orderClosingMinute,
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

    orderDoc.orderNumber = await allocateOrderNumber(serviceDateKey);

    const order = new orderModel(orderDoc);

    // #region agent log
    fetch("http://127.0.0.1:7522/ingest/cde3bf43-46fc-41c1-8ad8-9fdafce003c7", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "724ba9",
      },
      body: JSON.stringify({
        sessionId: "724ba9",
        runId: "post-fix",
        hypothesisId: "H1",
        location: "orderController.js:placeOrder:beforeSave",
        message: "about to save order",
        data: {
          orderNumber: orderDoc.orderNumber,
          serviceDateKey,
          deliveryDateLen: String(serverDeliveryDate || "").length,
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion

    await order.save();

    // #region agent log
    fetch("http://127.0.0.1:7522/ingest/cde3bf43-46fc-41c1-8ad8-9fdafce003c7", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "724ba9",
      },
      body: JSON.stringify({
        sessionId: "724ba9",
        runId: "post-fix",
        hypothesisId: "H1",
        location: "orderController.js:placeOrder:afterSave",
        message: "order saved OK",
        data: { orderId: String(order._id), orderNumber: order.orderNumber },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion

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
    const { cartItems, cartLines, mealType: calcMealType, couponCode } = req.body;

    const meal = calcMealType === "lunch" ? "lunch" : "dinner";
    const result = await computeUserOrderBill({
      userId: req.user._id,
      cartItems,
      cartLines,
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


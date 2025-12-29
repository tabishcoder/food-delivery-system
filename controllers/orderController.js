import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import menuModel from "../models/menuModel.js";
import Area from "../models/areaModel.js";

import Menu from "../models/menuModel.js";
import Config from "../models/configModel.js";

export const placeOrder = async (req, res) => {
  try {
    const { items, deliveryDate } = req.body;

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
    let config = await Config.findOne();
    if (!config) {
      config = {
        orderClosingHour: 13,
        nextDinnerDisplayHour: 15,
        showCurrDinner: true,
      };
    }

    const pkNow = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" })
    );
    const currentHour = pkNow.getHours();

    if (!config.showCurrDinner) {
      return res
        .status(400)
        .json({ success: false, message: "Dinner is currently unavailable" });
    }
    if (
      currentHour >= config.orderClosingHour &&
      currentHour < config.nextDinnerDisplayHour
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Orders are closed for now" });
    }

    // 4. ================= DETERMINE MENU =================
    let dayOffset = currentHour >= config.nextDinnerDisplayHour ? 1 : 0;
    const baseDate = new Date(pkNow);
    baseDate.setHours(0, 0, 0, 0);
    const dinnerDateObj = new Date(
      baseDate.getTime() + dayOffset * 24 * 60 * 60 * 1000
    );

    const days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    const dayName = days[dinnerDateObj.getDay()];

    const menu = await Menu.findOne({ day: dayName, meal: "dinner" });
    if (!menu || !menu.items || menu.items.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "Dinner is no longer available" });
    }

    // 5. ================= PROCESS CART =================
    const dinnerItemMap = new Map(
      menu.items.map((item) => [item._id.toString(), item])
    );
    let totalAmount = 0;
    const cleanedItems = [];

    for (const cartItem of items) {
      const validItem = dinnerItemMap.get(cartItem._id);
      if (!validItem) continue; // simply skip unavailable items

      const quantity = Number(cartItem.quantity) || 1; // default to 1 if invalid
      totalAmount += validItem.price * quantity;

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

    // 6. ================= SAVE ORDER =================
    const order = new orderModel({
      user: req.user._id,
      items: cleanedItems,
      totalAmount,
      deliveryDate,
      status: "placed",
    });

    await order.save();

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
    const { cartItems } = req.body;

    // ================= VALIDATION =================
    if (!cartItems || Object.keys(cartItems).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Cart is empty",
      });
    }

    const user = await userModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.areaId) {
      return res.status(400).json({
        success: false,
        message: "Delivery area not set",
      });
    }

    const areaConfig = await Area.findById(user.areaId);
    if (!areaConfig) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery area",
      });
    }

    // ================= FIRST ORDER CHECK =================
    const userOrdersCount = await orderModel.countDocuments({
      user: user._id,
    });

    const isFirstOrder = userOrdersCount === 0;

    // ================= FETCH MENU ITEMS =================
    const menus = await menuModel.find();

    // Build item lookup map
    const itemMap = new Map();
    for (const menu of menus) {
      for (const item of menu.items) {
        itemMap.set(item._id.toString(), item);
      }
    }

    // ================= SUBTOTAL =================
    let subtotal = 0;

    for (const [itemId, qty] of Object.entries(cartItems)) {
      const item = itemMap.get(itemId);
      if (!item) continue; // ignore invalid items safely

      subtotal += item.price * qty;
    }

    // ================= ITEM DISCOUNT =================
    const itemDiscountPercentage = isFirstOrder
      ? areaConfig.firstOrderDiscountOnItems
      : areaConfig.discountOnAllItemsExceptFirstOrder;

    const itemsDiscountAmount =
      (subtotal * itemDiscountPercentage) / 100;

    // ================= DELIVERY =================
    const originalDeliveryFee = areaConfig.deliveryFee;

    let deliveryDiscountAmount = isFirstOrder
      ? areaConfig.deliveryDiscountFirstOrder
      : areaConfig.deliveryDiscountExceptFirstOrder;

    deliveryDiscountAmount = Math.min(
      deliveryDiscountAmount,
      originalDeliveryFee
    );

    const finalDeliveryFee =
      originalDeliveryFee - deliveryDiscountAmount;

    // ================= FINAL TOTAL =================
    const total = Math.max(
      subtotal - itemsDiscountAmount + finalDeliveryFee,
      0
    );

    // ================= RESPONSE =================
    return res.json({
      success: true,
      bill: {
        subtotal,
        discounts: {
          items: {
            percentage: itemDiscountPercentage,
            amount: itemsDiscountAmount,
            label: isFirstOrder
              ? "First Order Item Discount 🎉"
              : "Item Discount",
          },
          delivery: {
            originalFee: originalDeliveryFee,
            discountAmount: deliveryDiscountAmount,
            finalFee: finalDeliveryFee,
            label: isFirstOrder
              ? "First Order Delivery Discount 🚚"
              : "Delivery Discount",
          },
        },
        total,
        appliedOffers: isFirstOrder
          ? [
              "First Order Item Discount Applied 🎉",
              "First Order Delivery Discount Applied 🚚",
            ]
          : ["Standard Discounts Applied"],
      },
    });
  } catch (error) {
    console.error("calculateCartTotal error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to calculate bill",
    });
  }
};

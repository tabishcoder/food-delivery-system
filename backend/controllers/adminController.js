import menuModel from "../models/menuModel.js";
import orderModel from "../models/orderModel.js";
import { ORDER_STATUSES, isValidTransition } from "../utils/orderStatus.js";

// controllers/adminController.js
import userModel from "../models/userModel.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import Review from "../models/reviewModel.js";
import Config from "../models/configModel.js";
import { getPakistanWallClockHMS, getPkServiceCalendarParts } from "../utils/mealSchedule.js";

/** Pakistan-local calendar date key YYYY-MM-DD */
function dateKeyPK(d) {
  return new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
}

/** Readable delivery date string matching customer orders & listOrders filter */
async function resolveFocusDeliveryDateString() {
  let config = await Config.findOne().lean();
  if (!config) {
    config = {
      orderClosingHour: 13,
      nextDinnerDisplayHour: 15,
      showCurrDinner: true,
    };
  }
  const instant = new Date();
  const currentHour = getPakistanWallClockHMS(instant).hour;
  let dayOffset = currentHour >= config.nextDinnerDisplayHour ? 1 : 0;
  if (!config.showCurrDinner) {
    dayOffset = 0;
  }
  const { formattedDate } = getPkServiceCalendarParts(instant, dayOffset);
  return formattedDate;
}



// Admin login
export const loginAdmin = async (req, res) => {
  const { email, password } = req.body;

  try {
    const admin = await userModel.findOne({ email });

    if (!admin)
      return res.status(400).json({ success: false, message: "Admin not found" });

    if (admin.role !== "admin")
      return res.status(403).json({ success: false, message: "Access denied" });

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch)
      return res.status(400).json({ success: false, message: "Incorrect password" });

    // 🔥 INCLUDE tokenVersion
    const token = jwt.sign(
      {
        id: admin._id,
        tv: admin.tokenVersion,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      success: true,
      message: "Login successful",
      data: { token, admin: true },
    });

  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getAllUsers = async(req, res)=>{
  try {
      const users = await userModel.find().select("-password");
      res.json({success: true, data: users});
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch users" });
  }
}

/**
 * Single endpoint for admin Home dashboard — uses existing collections only.
 */
export const getDashboardStats = async (req, res) => {
  try {
    const focusDeliveryDate = await resolveFocusDeliveryDateString();

    const todayOrders = await orderModel
      .find({ deliveryDate: focusDeliveryDate })
      .lean();

    const ordersToday = todayOrders.length;
    const revenueToday = todayOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const activeOrders = todayOrders.filter((o) =>
      ["placed", "approved"].includes(o.status),
    ).length;
    const avgOrderValue =
      ordersToday > 0 ? Math.round(revenueToday / ordersToday) : 0;

    const terminalToday = todayOrders.filter((o) =>
      ["delivered", "rejected"].includes(o.status),
    );
    const deliveredToday = terminalToday.filter((o) => o.status === "delivered").length;
    const rejectedToday = terminalToday.filter((o) => o.status === "rejected").length;
    const fulfillmentRateToday =
      deliveredToday + rejectedToday > 0
        ? Math.round(
            (100 * deliveredToday) / (deliveredToday + rejectedToday),
          )
        : null;

    const totalCustomers = await userModel.countDocuments({ role: "user" });

    const [reviewAgg] = await Review.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          avgRating: { $avg: "$rating" },
        },
      },
    ]);
    const reviewsTotal = reviewAgg?.total ?? 0;
    const avgRating = reviewAgg?.avgRating
      ? Math.round(reviewAgg.avgRating * 10) / 10
      : 0;

    const pkNow = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" }),
    );
    pkNow.setHours(12, 0, 0, 0);
    const dayKeys = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(pkNow);
      d.setDate(d.getDate() - i);
      dayKeys.push(
        d.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" }),
      );
    }

    const weekStart = new Date(pkNow);
    weekStart.setDate(weekStart.getDate() - 7);
    weekStart.setHours(0, 0, 0, 0);

    const ordersForWeek = await orderModel
      .find({ createdAt: { $gte: weekStart } })
      .select("totalAmount createdAt")
      .lean();

    const revenueByKey = Object.fromEntries(dayKeys.map((k) => [k, 0]));
    for (const o of ordersForWeek) {
      const k = dateKeyPK(o.createdAt);
      if (revenueByKey[k] !== undefined) {
        revenueByKey[k] += o.totalAmount || 0;
      }
    }
    const revenueLast7Days = {
      labels: dayKeys.map((k) => {
        const [y, m, d] = k.split("-").map(Number);
        const local = new Date(y, m - 1, d);
        return local.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        });
      }),
      values: dayKeys.map((k) => revenueByKey[k]),
    };

    const ordersByStatusToday = {
      placed: todayOrders.filter((o) => o.status === "placed").length,
      approved: todayOrders.filter((o) => o.status === "approved").length,
      delivered: todayOrders.filter((o) => o.status === "delivered").length,
      rejected: todayOrders.filter((o) => o.status === "rejected").length,
    };

    const itemHorizon = new Date();
    itemHorizon.setDate(itemHorizon.getDate() - 30);
    const itemOrders = await orderModel
      .find({ createdAt: { $gte: itemHorizon } })
      .select("items")
      .lean();

    const itemCounts = {};
    for (const o of itemOrders) {
      for (const it of o.items || []) {
        const name = it.name || "Item";
        const qty = Number(it.quantity) || 0;
        itemCounts[name] = (itemCounts[name] || 0) + qty;
      }
    }
    const topItems = Object.entries(itemCounts)
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 8);

    const recentOrdersRaw = await orderModel
      .find()
      .populate("user", "name email phone")
      .sort({ createdAt: -1 })
      .limit(12)
      .lean();

    const recentOrders = recentOrdersRaw.map((o) => ({
      id: o._id.toString(),
      shortId: o._id.toString().slice(-6),
      customer: o.user?.name || "—",
      total: o.totalAmount,
      status: o.status,
      deliveryDate: o.deliveryDate,
      createdAt: o.createdAt,
    }));

    const recentReviews = await Review.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .populate("userId", "name")
      .lean();

    const activity = [
      ...recentOrdersRaw.slice(0, 6).map((o) => ({
        type: "order",
        at: o.createdAt,
        text: `Order …${o._id.toString().slice(-6)} — ${
          o.user?.name || "Customer"
        } — ${o.status}`,
      })),
      ...recentReviews.map((r) => ({
        type: "review",
        at: r.createdAt,
        text: `Review ${r.rating}★ — ${
          r.userId?.name || "Customer"
        }${r.comment ? `: ${String(r.comment).slice(0, 60)}${r.comment.length > 60 ? "…" : ""}` : ""}`,
      })),
    ]
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, 10);

    const thirtyAgo = new Date();
    thirtyAgo.setDate(thirtyAgo.getDate() - 30);
    const terminalMonth = await orderModel
      .find({
        createdAt: { $gte: thirtyAgo },
        status: { $in: ["delivered", "rejected"] },
      })
      .select("status")
      .lean();
    const delM = terminalMonth.filter((o) => o.status === "delivered").length;
    const rejM = terminalMonth.filter((o) => o.status === "rejected").length;
    const fulfillmentRate30d =
      delM + rejM > 0 ? Math.round((100 * delM) / (delM + rejM)) : null;

    res.json({
      success: true,
      data: {
        asOf: new Date().toISOString(),
        focusDeliveryDate,
        kpis: {
          ordersToday,
          revenueToday,
          activeOrders,
          avgOrderValue,
          totalCustomers,
          fulfillmentRateToday,
          fulfillmentRate30d,
          reviewsTotal,
          avgRating,
          deliveredToday,
          rejectedToday,
        },
        charts: {
          revenueLast7Days,
          ordersByStatusToday,
          topItems,
        },
        recentOrders,
        activity,
      },
    });
  } catch (error) {
    console.error("getDashboardStats", error);
    res.status(500).json({
      success: false,
      message: "Failed to load dashboard stats",
    });
  }
};



// ===== Menu Management =====
export const addMenu = async (req, res) => {
  try {
    const menu = new menuModel(req.body);
    await menu.save();
    res.json({ success: true, message: "Menu added successfully", data: menu });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Failed to add menu" });
  }
};

export const updateMenu = async (req, res) => {
  try {
    const updatedMenu = await menuModel.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    res.json({ success: true, message: "Menu updated", data: updatedMenu });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Failed to update menu" });
  }
};

export const deleteMenu = async (req, res) => {
  try {
    await menuModel.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Menu deleted" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Failed to delete menu" });
  }
};

export const listMenu = async (req, res) => {
  try {
    const menus = await menuModel.find();
    res.json({ success: true, data: menus });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Failed to fetch menus" });
  }
};


// ===== Orders Management =====
export const listOrders = async (req, res) => {
  try {
    const { status, areaId, deliveryDate, mealType } = req.query;

    const filter = {};
    if (!deliveryDate) {
      return res.status(400).json({ success: false, message: "Please provide a delivery date" });
    }
    // 1️⃣ Status filter
    if (status) {
      filter.status = status;
    }

    if (mealType === "lunch") {
      filter.mealType = "lunch";
    } else if (mealType === "dinner") {
      filter.$or = [
        { mealType: "dinner" },
        { mealType: { $exists: false } },
        { mealType: null },
      ];
    }

    // 2️⃣ Delivery date filter (STRING MATCH)
    if (deliveryDate) {
      const dateObj = new Date(deliveryDate);

      const readableDate = dateObj.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });

      filter.deliveryDate = { $regex: readableDate };
    }


    // 3️⃣ Fetch orders
    let orders = await orderModel
      .find(filter)
      .populate({
        path: "user",
        select: "name phone email address areaId",
        populate: {
          path: "areaId",
          select: "name deliveryFee",
        },
      })
      .sort({ createdAt: -1 });

    // 4️⃣ Area filter (because area is inside user)
    if (areaId) {
      orders = orders.filter(
        (order) =>
          order.user &&
          order.user.areaId &&
          order.user.areaId._id.toString() === areaId,
      );
    }

    res.json({
      success: true,
      data: orders,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
};




export const updateOrderStatus = async (req, res) => {
  try {
    const { status, reason } = req.body;
    const { orderId } = req.params;

    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const order = await orderModel.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (!isValidTransition(order.status, status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status from ${order.status} to ${status}`,
      });
    }

    order.status = status;

    if (status === "rejected" && reason) {
      order.rejectionReason = reason;
    }

    await order.save();

    res.json({
      success: true,
      message: "Order status updated",
      data: order,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to update order status",
    });
  }
};


export const bulkUpdateOrderStatus = async (req, res) => {
  try {
    const {
      areaId,
      fromStatus,
      toStatus,
      deliveryDate,
      mealType: bulkMealType,
    } = req.body;

    if (!areaId || !fromStatus || !toStatus || !deliveryDate) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    // Convert deliveryDate to readable string (matches stored format)
    const dateObj = new Date(deliveryDate);
    const readableDate = dateObj.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    // First, find user IDs that belong to this area
    const usersInArea = await userModel.find({ areaId }).select("_id");

    if (!usersInArea.length) {
      return res.json({
        success: true,
        message: "No users found in this area",
        updatedCount: 0,
      });
    }

    const userIds = usersInArea.map((u) => u._id);

    // Update all orders at once
    const query = {
      user: { $in: userIds },
      status: fromStatus,
      deliveryDate: { $regex: readableDate },
    };

    if (bulkMealType === "lunch") {
      query.mealType = "lunch";
    } else if (bulkMealType === "dinner") {
      query.$or = [
        { mealType: "dinner" },
        { mealType: { $exists: false } },
      ];
    }

    const result = await orderModel.updateMany(query, { status: toStatus });

    res.json({
      success: true,
      message: "Bulk update successful",
      updatedCount: result.modifiedCount, // number of orders updated
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server error during bulk update",
    });
  }
};



export const deleteOrder = async (req, res) => {
  try {
    const order = await orderModel.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    await orderModel.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Order deleted successfully",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to delete order",
    });
  }
};


// Get all orders for a specific user (History)
export const getUserOrderHistory = async (req, res) => {
  try {
    const { userId } = req.params;

    // Use .populate() to get user details from the user collection
    const orders = await orderModel
      .find({ user: userId })
      .populate("user", "name email phone isBlocked") // Specify the fields you want
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: orders
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Error fetching user history" });
  }
};

// Toggle Block/Unblock User
export const toggleBlockUser = async (req, res) => {
  try {
    const { userId } = req.params;
    
    // 1. Find the user
    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // 2. Toggle the boolean (if it doesn't exist, it will become true)
    user.isBlocked = !user.isBlocked;
    await user.save();

    res.json({ 
      success: true, 
      message: user.isBlocked ? "User has been blocked" : "User has been unblocked",
      isBlocked: user.isBlocked 
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Server error toggling block status" });
  }
};

// Revoke all admin tokens
export const revokeAllAdminTokens = async (req, res) => {
  try {
    const result = await userModel.updateMany(
      { role: "admin" },
      { $inc: { tokenVersion: 1 } }
    );

    res.json({
      success: true,
      message: "All admin tokens revoked successfully",
      adminsAffected: result.modifiedCount,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to revoke admin tokens",
    });
  }
};
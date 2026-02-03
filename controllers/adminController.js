import menuModel from "../models/menuModel.js";
import orderModel from "../models/orderModel.js";
import { ORDER_STATUSES, isValidTransition } from "../utils/orderStatus.js";

// controllers/adminController.js
import userModel from "../models/userModel.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";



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

    // generate token
    const token = jwt.sign({ id: admin._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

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
      const users = await userModel.find();
      res.json({success: true, data: users});
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch users" });
  }
}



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
    const { status, areaId, deliveryDate } = req.query;

    const filter = {};
    if(! deliveryDate){
       return "please Enter Delivery Date";
    }
    // 1️⃣ Status filter
    if (status) {
      filter.status = status;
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
    const { areaId, fromStatus, toStatus, deliveryDate } = req.body;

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
    const result = await orderModel.updateMany(
      {
        user: { $in: userIds },
        status: fromStatus,
        deliveryDate: { $regex: readableDate },
      },
      { status: toStatus },
    );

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
import userModel from "../models/userModel.js";
import areaModel from "../models/areaModel.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import nodemailer from "nodemailer";
import { sendEmail, generateOTP } from "../utils/email.js";
// ================= EMAIL SETUP ===================

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ================= TEMPORARY OTP STORE ===================
const otpStore = {};
// Structure: otpStore[email] = { otp, name, password, expires, action }

// ====================== LOGIN ======================
export const loginUser = async (req, res) => {
  const { email, password} = req.body;

  try {
    const user = await userModel.findOne({ email });
    if (!user) return res.json({ success: false, message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.json({ success: false, message: "Incorrect password" });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

    res.json({
      success: true,
      token,
      role: user.role,
      name: user.name,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Login error" });
  }
};

// ====================== SIGNUP — SEND OTP ======================
export const sendOtp = async (req, res) => {
  const { name, email, phone, area, areaId, password } = req.body;

  try {
    const exists = await userModel.findOne({ email });
    const exists2 = await userModel.findOne({phone});
    if (exists)
      return res.json({ success: false, message: "Email already registered" });

    if (exists2)
      return res.json({ success: false, message: "Phone Number already registered" });

    const otp = generateOTP();

    otpStore[email] = {
      name,
      email,
      phone,
      area,
      areaId, // ✅ STORE IT
      password,
      otp,
      action: "SIGNUP",
      expires: Date.now() + 10 * 60 * 1000,
    };

    await sendEmail(email, otp);

    res.json({ success: true, message: "OTP sent to your email" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "OTP sending failed" });
  }
};


// ====================== SIGNUP — VERIFY OTP ======================
export const verifyOtp = async (req, res) => {
  const { email, otp } = req.body;

  try {
    const record = otpStore[email];
    if (!record)
      return res.json({ success: false, message: "OTP expired or invalid" });

    if (record.expires < Date.now())
      return res.json({ success: false, message: "OTP expired" });

    if (String(record.otp) !== String(otp))
      return res.json({ success: false, message: "Invalid OTP" });

    // Create user
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(record.password, salt);

    const user = await userModel.create({
      name: record.name,
      email: record.email,
      phone: record.phone,
      area:  record.area,
      areaId: record.areaId,
      password: hashedPassword,
    });

    delete otpStore[email];

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

    res.json({
      success: true,
      token,
      role: user.role,
      name: user.name,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "OTP verification failed" });
  }
};

// ====================== FORGOT PASSWORD — SEND OTP ======================
export const sendForgotOtp = async (req, res) => {
  const { email } = req.body;

  try {
    const user = await userModel.findOne({ email });
    if (!user)
      return res.json({ success: false, message: "Email not registered" });

    const otp = Math.floor(100000 + Math.random() * 900000);

    otpStore[email] = {
      otp,
      action: "RESET_PASSWORD",
      expires: Date.now() + 5 * 60 * 1000,
    };

    await sendEmail(email, otp, "Password Reset OTP");



    res.json({ success: true, message: "OTP sent to email" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Failed sending OTP" });
  }
};

// ====================== FORGOT PASSWORD — VERIFY OTP ======================
export const verifyForgotOtp = async (req, res) => {
  const { email, otp, newPassword } = req.body;

  try {
    const record = otpStore[email];
    if (!record || record.action !== "RESET_PASSWORD")
      return res.json({ success: false, message: "Invalid OTP request" });

    if (record.expires < Date.now())
      return res.json({ success: false, message: "OTP expired" });

    if (String(record.otp) !== String(otp))
      return res.json({ success: false, message: "Incorrect OTP" });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await userModel.findOneAndUpdate({ email }, { password: hashedPassword });

    delete otpStore[email];

    res.json({ success: true, message: "Password reset successful" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "OTP verification failed" });
  }
};


// controllers/userController.js
export const getProfile = async (req, res) => {
  try {
    // fetch user from DB using ID from JWT
    const user = await userModel.findById(req.user.id).select("-password"); // exclude password

    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }

    res.json({
      success: true,
      data: {
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        address:user.address,
        areaId: user.areaId, 
        area: user.area,
      },
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Failed to fetch profile" });
  }
};


// ================= UPDATE PROFILE ===================
export const updateProfile = async (req, res) => {
  const { name, phone, oldPassword, newPassword, address, areaId } = req.body;

  try {
    const updates = {};
    let newToken = null;

    // Fetch the full user (because req.user does NOT contain password)
    const user = await userModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // ----- Update normal fields -----
    if (name) updates.name = name;
    if (phone) updates.phone = phone;
    if (address) updates.address = address;
    if (areaId) {
      const areaDoc = await areaModel.findById(areaId);

      if (!areaDoc) {
        return res.status(400).json({
          success: false,
          message: "Invalid area selected",
        });
      }

      updates.areaId = areaDoc._id;
      updates.area = areaDoc.name; // snapshot name
    }


    // ----- Update password if provided -----
    if (newPassword) {
      if (!oldPassword) {
        return res.status(400).json({
          success: false,
          message: "Old password is required",
        });
      }

      // Verify old password
      const isMatch = await bcrypt.compare(oldPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          message: "Old password is incorrect",
        });
      }

      // Hash new password
      const salt = await bcrypt.genSalt(10);
      updates.password = await bcrypt.hash(newPassword, salt);

      // Generate new token since password changed
      newToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
        expiresIn: "60d",
      });
    }

    // If nothing to update
    if (!name && !phone && !newPassword && !address && !areaId) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided to update",
      });
    }

    // Save updates
    const updatedUser = await userModel.findByIdAndUpdate(
      user._id,
      { $set: updates },
      { new: true, select: "-password" }
    );

    res.json({
      success: true,
      message: "Profile updated successfully",
      data: {
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        role: updatedUser.role,
        address: updatedUser.address,
        area: updatedUser.area,
      },
      token: newToken, // null if password not updated
    });

  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to update profile",
    });
  }
};


export const getUserAnnouncement = async (req, res) => {
  try {
    const userAreaId = req.user.areaId;

    if (!userAreaId) {
      return res.json({ show: false });
    }

    const area = await areaModel.findById(userAreaId);

    if (!area) {
      return res.json({ show: false });
    }

    const messages = [];

    // 🚫 Area Blocked Message
    if (area.isBlocked) {
      messages.push({
        type: "blocked",
        message: "Service is currently unavailable in your area",
      });
    }

    // 📢 Admin Announcement Message
    if (
      area.announcement?.isActive &&
      area.announcement.message &&
      area.announcement.message.trim()
    ) {
      messages.push({
        type: "announcement",
        message: area.announcement.message,
      });
    }

    // ❌ Nothing to show
    if (messages.length === 0) {
      return res.json({ show: false });
    }

    // ✅ Send all applicable messages
    return res.json({
      show: true,
      messages,
    });
  } catch (error) {
    console.error("Announcement error:", error);
    res.status(500).json({ show: false });
  }
};

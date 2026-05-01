import jwt from "jsonwebtoken";
import userModel from "../models/userModel.js";

const adminAuth = async (req, res, next) => {
  const { token } = req.headers;

  if (!token) {
    return res.status(401).json({ success: false, message: "Not authorized" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await userModel.findById(decoded.id);

   

    if (!user)
      return res.status(401).json({ success: false, message: "User not found" });

    // Check if user is admin
    if (user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Admin access required" });
    }

    // 🔥 QUICK SAFE FIX (handles old + new tokens)
    const tokenVersionFromToken = decoded.tv ?? 0;

    if (user.tokenVersion !== tokenVersionFromToken) {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please login again",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.log(error);
    return res.status(401).json({ success: false, message: "Token invalid" });
  }
};

export default adminAuth;
import express from "express";
import {
  loginUser,
  sendOtp,
  verifyOtp,
  sendForgotOtp,
  verifyForgotOtp,
  getProfile,
  updateProfile,
  getUserAnnouncement,
} from "../controllers/userController.js";
import authMiddleware from "../middleware/auth.js";
import  {getAreas}  from "../controllers/areaController.js";


const userRouter = express.Router();

// LOGIN
userRouter.post("/login", loginUser);

// SIGNUP
userRouter.post("/send-otp", sendOtp);
userRouter.post("/verify-otp", verifyOtp);

// FORGOT PASSWORD
userRouter.post("/forgot-password/send-otp", sendForgotOtp);
userRouter.post("/forgot-password/verify-otp", verifyForgotOtp);
userRouter.get("/me", authMiddleware, getProfile);
userRouter.patch("/update",authMiddleware, updateProfile)
userRouter.get("/areas",getAreas);

userRouter.get("/announcements", authMiddleware, getUserAnnouncement);
export default userRouter;

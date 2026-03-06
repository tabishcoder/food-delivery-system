import express from "express";
import {
  submitGeneralFeedback,
  getAllReviews,
  getReviewsByUser,
  getReviewsByDate,
  getReviewAnalytics,
} from "../controllers/reviewController.js";
import auth from "../middleware/auth.js";
import adminAuth from "../middleware/adminAuth.js" 

const router = express.Router();

router.post("/", auth, submitGeneralFeedback); // only logged-in users can submit


router.get("/all", adminAuth, getAllReviews);

router.get("/user/:userId", adminAuth, getReviewsByUser);

router.get("/date", adminAuth, getReviewsByDate);
// example
// /api/admin/reviews/date?startDate=2026-03-01&endDate=2026-03-05

router.get("/analytics", adminAuth, getReviewAnalytics);


export default router;

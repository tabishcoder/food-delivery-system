import Review from "../models/reviewModel.js";
import User from "../models/userModel.js";

export const submitGeneralFeedback = async (req, res) => {
  const userId = req.user.id;
  const { comment, rating } = req.body;

  if (!comment || !rating) {
    return res.status(400).json({ message: "Comment and rating are required" });
  }

  try {
    const review = await Review.create({ userId, comment, rating });
    res.status(201).json({ message: "Feedback submitted", review });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// Get all reviews
export const getAllReviews = async (req, res) => {
  try {
    const reviews = await Review.find()
      .populate("userId", "name email")
      .sort({ createdAt: -1 })
      .lean(); // safer

    console.log(reviews)

    res.json({ success: true, reviews });
  } catch (error) {
    console.error("getAllReviews error:", error);
    res
      .status(500)
      .json({ success: false, message: "Server error while fetching reviews" });
  }
};

// Get reviews by USER ID
export const getReviewsByUser = async (req, res) => {
  const { userId } = req.params;

  try {
    const reviews = await Review.find({ userId })
      .populate("userId", "name email")
      .sort({ createdAt: -1 });

    res.json({ total: reviews.length, reviews });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// Get reviews by DATE RANGE
export const getReviewsByDate = async (req, res) => {
  const { startDate, endDate } = req.query;

  try {
    const reviews = await Review.find({
      createdAt: {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      },
    })
      .populate("userId", "name email")
      .sort({ createdAt: -1 });

    res.json({ total: reviews.length, reviews });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// Review analytics
export const getReviewAnalytics = async (req, res) => {
  try {
    const totalReviews = await Review.countDocuments();

    const avg = await Review.aggregate([
      { $group: { _id: null, avgRating: { $avg: "$rating" } } },
    ]);

    const ratingBreakdown = await Review.aggregate([
      { $group: { _id: "$rating", count: { $sum: 1 } } },
    ]);

    res.json({
      totalReviews,
      averageRating: avg.length ? avg[0].avgRating : 0,
      ratingBreakdown: ratingBreakdown || [],
    });
  } catch (err) {
    console.error("getReviewAnalytics error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
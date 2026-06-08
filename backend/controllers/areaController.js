import Area from "../models/areaModel.js";
import { getDeliveryClockForMeal } from "../utils/areaDelivery.js";

// Get all areas (only unblocked)
export const getAreas = async (req, res) => {
  try {
    const areas = await Area.find({ isBlocked: false }); // filter out blocked areas
    res.json({ success: true, areas });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to fetch areas" });
  }
};

export const getBlockedAreas = async (req, res) => {
  try {
    const areas = await Area.find({ isBlocked: true }); // filter out blocked areas
    res.json({ success: true, areas });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to fetch areas" });
  }
};
// Get delivery time of a user's area
export const getDeliveryTimeOfArea = async (req, res) => {
  try {
    const user = req.user; // from auth middleware

    if (!user.areaId) {
      return res.status(400).json({
        success: false,
        message: "User area is not set",
      });
    }

    const area = await Area.findById(user.areaId);

    if (!area) {
      return res.status(404).json({
        success: false,
        message: "Area not found",
      });
    }

    // Check if area is blocked
    if (area.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "This area is currently disabled",
      });
    }

    const meal = req.query.meal === "lunch" ? "lunch" : "dinner";
    const deliveryTime = getDeliveryClockForMeal(area, meal);

    res.json({
      success: true,
      deliveryTime,
      mealType: meal,
      area: area.name,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch delivery time, try again",
    });
  }
};

export const addArea = async (req, res) => {
  try {
    const data = req.body;

    // Ensure announcement is a proper object
    data.announcement = {
      message: data.announcementMessage || "",
      isActive: data.announcementActive || false,
    };

    const existing = await Area.findOne({ name: data.name });
    if (existing)
      return res
        .status(400)
        .json({ success: false, message: "Area already exists" });

    const area = await Area.create(data);
    res.json({ success: true, message: "Area added successfully", area });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to add area" });
  }
};

// Update existing area
export const updateArea = async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;

    // Ensure announcement object is updated
    if (
      data.announcementMessage !== undefined ||
      data.announcementActive !== undefined
    ) {
      data.announcement = {
        message: data.announcementMessage || "",
        isActive: data.announcementActive || false,
      };
    }

    const updatedArea = await Area.findByIdAndUpdate(id, data, { new: true });
    if (!updatedArea)
      return res
        .status(404)
        .json({ success: false, message: "Area not found" });

    res.json({ success: true, message: "Area updated", area: updatedArea });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to update area" });
  }
};

// Block / Unblock area
export const toggleBlockArea = async (req, res) => {
  try {
    const { id } = req.params;
    const { block } = req.body; // boolean: true = block, false = unblock

    const area = await Area.findById(id);
    if (!area)
      return res
        .status(404)
        .json({ success: false, message: "Area not found" });

    area.isBlocked = block;
    await area.save();

    res.json({
      success: true,
      message: block
        ? "Area blocked successfully"
        : "Area unblocked successfully",
      area,
    });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ success: false, message: "Failed to update area status" });
  }
};

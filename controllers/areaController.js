import Area from "../models/areaModel.js";

// Get all areas
export const getAreas = async (req, res) => {
  try {
    const areas = await Area.find();
    res.json({ success: true, areas });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to fetch areas" });
  }
};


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

    res.json({
      success: true,
      deliveryTime: area.deliveryTime,
      area: area.name // e.g. "7:30 PM"
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch delivery time",
    });
  }
};


// Add new area
export const addArea = async (req, res) => {
  try {
    const data = req.body;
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

// Delete area
export const deleteArea = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Area.findByIdAndDelete(id);
    if (!deleted)
      return res
        .status(404)
        .json({ success: false, message: "Area not found" });

    res.json({ success: true, message: "Area deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to delete area" });
  }
};

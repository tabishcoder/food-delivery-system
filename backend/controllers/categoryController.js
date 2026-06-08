import Category from "../models/categoryModel.js";
import Menu from "../models/menuModel.js";

/* Get All Categories */
export const getCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ createdAt: -1 });
    res.json({ success: true, data: categories });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch categories" });
  }
};

/* Add Category */
export const addCategory = async (req, res) => {
  try {
    const { name } = req.body;

    const category = await Category.create({ name });

    res.json({ success: true, message: "Category added", data: category });
  } catch (err) {
    res.status(500).json({ success: false, message: "Add failed" });
  }
};

/* Update Category */
export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    const updated = await Category.findByIdAndUpdate(
      id,
      { name },
      { new: true },
    );

    res.json({ success: true, message: "Category updated", data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: "Update failed" });
  }
};

/* Delete Category */
export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    // 1️⃣ Remove category document
    await Category.findByIdAndDelete(id);

    // 2️⃣ Remove category from all menu items (set to null)
    await Menu.updateMany(
      { "items.category": id },
      { $set: { "items.$[elem].category": null } },
      {
        arrayFilters: [{ "elem.category": id }],
      },
    );

    res.json({ success: true, message: "Category deleted & items updated" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Delete failed" });
  }
};

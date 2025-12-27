import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import "./ManageMenu.css";

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

const DEFAULT_IMAGE =
  "https://img.icons8.com/emoji/96/shallow-pan-of-food-emoji.png";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const meals = ["breakfast", "lunch", "dinner"];

const ManageMenu = ({ url }) => {
  const { token } = useContext(StoreContext);

  const [selectedDay, setSelectedDay] = useState(days[0]);
  const [selectedMeal, setSelectedMeal] = useState("dinner");
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);

  const [newItem, setNewItem] = useState({
    name: "",
    price: "",
    description: "",
    category: "",
    imageUrl: DEFAULT_IMAGE,
  });

  const config = { headers: { token } };

  /* ---------------- CLOUDINARY ---------------- */
  const uploadImage = async (file) => {
    const form = new FormData();
    form.append("file", file);
    form.append("upload_preset", UPLOAD_PRESET);

    const res = await axios.post(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
      form
    );
    return res.data.secure_url;
  };

  /* ---------------- FETCH DATA ---------------- */
  const fetchMenu = async () => {
    const res = await axios.get(
      `${url}/api/menu/${selectedDay}/${selectedMeal}`,
      config
    );
    setMenuItems(res.data.data.items || []);
  };

  const fetchCategories = async () => {
    const res = await axios.get(`${url}/api/menu/categories`);
    setCategories(res.data.data);
    setNewItem((p) => ({ ...p, category: res.data.data[0] }));
  };

  useEffect(() => {
    fetchCategories();
    fetchMenu();
  }, [selectedDay, selectedMeal]);

  /* ---------------- IMAGE HANDLING ---------------- */
  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Only images allowed");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      toast.error("Max image size is 2MB");
      return;
    }

    setImageFile(file);
    setPreview(URL.createObjectURL(file));
  };

  /* ---------------- ADD ITEM ---------------- */
  const handleAddItem = async () => {
    if (!newItem.name || !newItem.price || !newItem.category) {
      toast.error("Required fields missing");
      return;
    }

    try {
      setLoading(true);
      let imageUrl = DEFAULT_IMAGE;

      if (imageFile) {
        imageUrl = await uploadImage(imageFile);
      }

      const res = await axios.post(
        `${url}/api/menu/${selectedDay}/${selectedMeal}`,
        { ...newItem, imageUrl },
        config
      );

      setMenuItems(res.data.data.items);
      setNewItem({
        name: "",
        price: "",
        description: "",
        category: categories[0],
        imageUrl: DEFAULT_IMAGE,
      });
      setImageFile(null);
      setPreview(null);

      toast.success("Item added");
    } catch {
      toast.error("Add failed");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- UPDATE ---------------- */
  const handleUpdateItem = async (index) => {
    await axios.put(
      `${url}/api/menu/${selectedDay}/${selectedMeal}/${index}`,
      menuItems[index],
      config
    );
    toast.success("Updated");
  };

  /* ---------------- DELETE ---------------- */
  const handleDeleteItem = async (index) => {
    await axios.delete(
      `${url}/api/menu/${selectedDay}/${selectedMeal}/${index}`,
      config
    );
    fetchMenu();
    toast.success("Deleted");
  };

  return (
    <div className="manage-menu">
      <h2>Weekly Menu Management</h2>

      {/* Selectors */}
      <div className="selectors">
        <select
          value={selectedDay}
          onChange={(e) => setSelectedDay(e.target.value)}
        >
          {days.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>

        <select
          value={selectedMeal}
          onChange={(e) => setSelectedMeal(e.target.value)}
        >
          {meals.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </div>

      {/* Add Item */}
      <div className="add-form">
        <input
          placeholder="Name"
          value={newItem.name}
          onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
        />

        <input
          type="number"
          placeholder="Price"
          value={newItem.price}
          onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
        />

        <input
          placeholder="Description"
          value={newItem.description}
          onChange={(e) =>
            setNewItem({ ...newItem, description: e.target.value })
          }
        />

        <select
          value={newItem.category}
          onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
        >
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <input type="file" accept="image/*" onChange={handleImageSelect} />

        {preview && <img className="preview" src={preview} />}

        <button onClick={handleAddItem} disabled={loading}>
          {loading ? "Uploading..." : "Add Item"}
        </button>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Image</th>
              <th>Name</th>
              <th>Price</th>
              <th>Category</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {menuItems.map((item, i) => (
              <tr key={i}>
                <td>
                  <img src={item.imageUrl || DEFAULT_IMAGE} />
                </td>
                <td>{item.name}</td>
                <td>Rs.{item.price}</td>
                <td>{item.category}</td>
                <td>
                  {/* <button onClick={() => handleUpdateItem(i)}>Update</button> */}
                  <button
                    className="danger"
                    onClick={() => handleDeleteItem(i)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {menuItems.length === 0 && (
              <tr>
                <td colSpan="5">No items</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ManageMenu;

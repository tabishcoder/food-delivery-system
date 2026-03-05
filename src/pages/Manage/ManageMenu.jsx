import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import "./ManageMenu.css";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";
import HandleCategories from "./HandleCategories";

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
  const [editId, setEditId] = useState(null); // store _id for update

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
      form,
    );
    return res.data.secure_url;
  };

  /* ---------------- FETCH DATA ---------------- */
  const fetchMenu = async () => {
    const res = await axios.get(
      `${url}/api/menu/${selectedDay}/${selectedMeal}`,
      config,
    );
    setMenuItems(res.data.data.items || []);
  };

  const fetchCategories = async () => {
    const res = await axios.get(`${url}/api/categories`, config);
    setCategories(res.data.data);
    setNewItem((p) => ({ ...p, category: res.data.data[0]?._id || "" }));
  };

  useEffect(() => {
    fetchCategories();
    fetchMenu();
  }, [selectedDay, selectedMeal]);

  /* ---------------- IMAGE HANDLING ---------------- */
  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/"))
      return toast.error("Only images allowed");
    if (file.size > MAX_IMAGE_SIZE) return toast.error("Max image size is 5MB");

    setImageFile(file);
    setPreview(URL.createObjectURL(file));
    e.target.value = null;
  };

  /* ---------------- ADD / UPDATE ITEM ---------------- */
  const handleSubmitItem = async () => {
    if (!newItem.name || !newItem.price)
      return toast.error("Name and Price are required");

    try {
      setLoading(true);
      let imageUrl = newItem.imageUrl || DEFAULT_IMAGE;
      if (imageFile) imageUrl = await uploadImage(imageFile);

      const payload = {
        name: newItem.name,
        price: newItem.price,
        description: newItem.description || "",
        category: newItem.category || null,
        imageUrl,
      };

      if (editId) {
        // UPDATE MODE
        await axios.put(
          `${url}/api/menu/${selectedDay}/${selectedMeal}/${editId}`,
          payload,
          config,
        );
        toast.success("Item updated");
      } else {
        // ADD MODE
        const res = await axios.post(
          `${url}/api/menu/${selectedDay}/${selectedMeal}`,
          payload,
          config,
        );
        setMenuItems(res.data.data.items);
        toast.success("Item added");
      }

      // Reset form
      setNewItem({
        name: "",
        price: "",
        description: "",
        category: categories[0]?._id || "",
        imageUrl: DEFAULT_IMAGE,
      });
      setImageFile(null);
      setPreview(null);
      setEditId(null);
      fetchMenu(); // refresh menu
    } catch (err) {
      console.error(err);
      toast.error("Operation failed");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- DELETE ---------------- */
  const handleDeleteItem = async (itemId) => {
    if (!window.confirm("Are you sure you want to delete this item?")) return;
    await axios.delete(
      `${url}/api/menu/${selectedDay}/${selectedMeal}/${itemId}`,
      config,
    );
    fetchMenu();
    toast.success("Deleted");
  };

  /* ---------------- EDIT BUTTON ---------------- */
  const handleEditClick = (item) => {
    const categoryId =
      typeof item.category === "string"
        ? item.category
        : item.category?._id || "";
    setNewItem({
      name: item.name,
      price: item.price,
      description: item.description || "",
      category: categoryId,
      imageUrl: item.imageUrl || DEFAULT_IMAGE,
    });
    setPreview(item.imageUrl || null);
    setImageFile(null);
    setEditId(item._id); // store _id for update
  };

  /* ---------------- DRAG & DROP ---------------- */
  const handleDragEnd = async (result) => {
    if (!result.destination) return;

    const items = Array.from(menuItems);
    const [moved] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, moved);

    const updated = items.map((item, index) => ({ ...item, order: index + 1 }));
    setMenuItems(updated);

    await axios.put(
      `${url}/api/menu/${selectedDay}/${selectedMeal}/reorder`,
      {
        items: updated.map((i) => ({ _id: i._id, order: i.order })),
      },
      config,
    );

    toast.success("Order updated");
  };

  return (
    <div className="manage-menu">
      <h2>Weekly Menu Management</h2>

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
          <option value="">-- No Category --</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>

        <input type="file" accept="image/*" onChange={handleImageSelect} />
        {preview && <img className="preview" src={preview} />}

        <button onClick={handleSubmitItem} disabled={loading}>
          {loading ? "Saving..." : editId ? "Update Item" : "Add Item"}
        </button>
      </div>

      <div className="table-wrap">
        <DragDropContext onDragEnd={handleDragEnd}>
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
            <Droppable droppableId="menu">
              {(provided) => (
                <tbody ref={provided.innerRef} {...provided.droppableProps}>
                  {menuItems.map((item, i) => (
                    <Draggable key={item._id} draggableId={item._id} index={i}>
                      {(provided) => (
                        <tr
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          style={{
                            cursor: "grab",
                            ...provided.draggableProps.style,
                          }}
                        >
                          <td>
                            <img src={item.imageUrl || DEFAULT_IMAGE} />
                          </td>
                          <td>{item.name}</td>
                          <td>Rs.{item.price}</td>
                          <td>
                            {item.category
                              ? typeof item.category === "string"
                                ? categories.find(
                                    (c) => c._id === item.category,
                                  )?.name || "-"
                                : item.category.name || "-"
                              : "-"}
                          </td>
                          <td>
                            <button onClick={() => handleEditClick(item)}>
                              Update
                            </button>
                            <button
                              className="danger"
                              onClick={() => handleDeleteItem(item._id)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                  {menuItems.length === 0 && (
                    <tr>
                      <td colSpan="5">No items</td>
                    </tr>
                  )}
                </tbody>
              )}
            </Droppable>
          </table>
        </DragDropContext>
      </div>

      <div className="tips-block">
        <div>📅 All the Weeks Menu</div>
        <div>🖐️ Drag and Drop</div>
        <div>✏️ Add or Update Items</div>
        <div>🎉 Best Wishes</div>
      </div>

      <HandleCategories
        url={url}
        onCategoriesChange={() => {
          fetchCategories(); // refresh dropdown
          fetchMenu(); // refresh menu items if needed
        }}
      />

      
    </div>
  );
};

export default ManageMenu;

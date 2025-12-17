// src/components/Admin/ManageMenu.jsx
import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import "./ManageMenu.css";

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
  const [selectedMeal, setSelectedMeal] = useState(meals[2]); // default dinner
  const [menuItems, setMenuItems] = useState([]);
  const [newItem, setNewItem] = useState({
    name: "",
    price: "",
    description: "",
  });
  const [loading, setLoading] = useState(false);

  const config = {
    headers: {
      token: token,
    },
  };

  // Centralized API call wrapper
  const callApi = async (apiFunc) => {
    try {
      setLoading(true);
      await apiFunc();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMenu = async () => {
    if (!token) return;
    try {
      const res = await axios.get(
        `${url}/api/menu/${selectedDay}/${selectedMeal}`,
        config
      );
      setMenuItems(res.data.data.items || []);
    } catch (err) {
      toast.error("Failed to fetch menu");
    }
  };

  useEffect(() => {
    callApi(fetchMenu);
  }, [selectedDay, selectedMeal, token]);

  const handleAddItem = async () => {
    if (!newItem.name || !newItem.price) {
      toast.error("Name and Price are required");
      return;
    }
    await callApi(async () => {
      const res = await axios.post(
        `${url}/api/menu/${selectedDay}/${selectedMeal}`,
        newItem,
        config
      );
      setMenuItems(res.data.data.items);
      setNewItem({ name: "", price: "", description: "" });
      toast.success("Item added");
    });
  };

  const handleUpdateItem = async (index) => {
    await callApi(async () => {
      const res = await axios.put(
        `${url}/api/menu/${selectedDay}/${selectedMeal}/${index}`,
        menuItems[index],
        config
      );
      setMenuItems(res.data.data.items);
      toast.success("Item updated");
    });
  };

  const handleDeleteItem = async (index) => {
    await callApi(async () => {
      const res = await axios.delete(
        `${url}/api/menu/${selectedDay}/${selectedMeal}/${index}`,
        config
      );
      setMenuItems(res.data.data.items);
      toast.success("Item deleted");
    });
  };

  return (
    <div className="manage-menu-container">
      {loading && (
        <div className="loading-overlay">
          <div className="spinner"></div>
        </div>
      )}

      <h1>Menu Management Dashboard</h1>

      <div className="manage-menu-selects">
        <select
          value={selectedDay}
          onChange={(e) => setSelectedDay(e.target.value)}
        >
          {days.map((day) => (
            <option key={day} value={day}>
              {day}
            </option>
          ))}
        </select>

        <select
          value={selectedMeal}
          onChange={(e) => setSelectedMeal(e.target.value)}
        >
          {meals.map((meal) => (
            <option key={meal} value={meal}>
              {meal}
            </option>
          ))}
        </select>
      </div>

      <div className="add-item-form">
        <input
          type="text"
          placeholder="Item Name"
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
          type="text"
          placeholder="Description"
          value={newItem.description}
          onChange={(e) =>
            setNewItem({ ...newItem, description: e.target.value })
          }
        />
        <button onClick={handleAddItem}>Add</button>
      </div>

      <div className="menu-table-container">
        <table className="menu-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Name</th>
              <th>Price</th>
              <th>Description</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {menuItems.length === 0 && (
              <tr>
                <td colSpan="5">No items found</td>
              </tr>
            )}
            {menuItems.map((item, index) => (
              <tr key={index}>
                <td>{index + 1}</td>
                <td>
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => {
                      const updated = [...menuItems];
                      updated[index].name = e.target.value;
                      setMenuItems(updated);
                    }}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    value={item.price}
                    onChange={(e) => {
                      const updated = [...menuItems];
                      updated[index].price = e.target.value;
                      setMenuItems(updated);
                    }}
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => {
                      const updated = [...menuItems];
                      updated[index].description = e.target.value;
                      setMenuItems(updated);
                    }}
                  />
                </td>
                <td className="flex gap-2">
                  <button
                    className="action-btn update"
                    onClick={() => handleUpdateItem(index)}
                  >
                    Update
                  </button>
                  <button
                    className="action-btn delete"
                    onClick={() => handleDeleteItem(index)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ height: "400px", clear: "both", display: "block" }}>
        &nbsp;
      </div>
    </div>
  );
};

export default ManageMenu;

import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import './HandleCategories.css';
const HandleCategories = ({ url, onCategoriesChange }) => {
  const { token } = useContext(StoreContext);
  const [categories, setCategories] = useState([]);
  const [newName, setNewName] = useState("");
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState("");

  const config = { headers: { token } };

  // Fetch categories
  const fetchCategories = async () => {
    try {
      const res = await axios.get(`${url}/api/categories`, config);
      setCategories(res.data.data);
    } catch {
      toast.error("Failed to fetch categories");
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Add category
  const handleAdd = async () => {
    if (!newName.trim()) return toast.error("Category name required");
    try {
      await axios.post(`${url}/api/categories`, { name: newName }, config);
      setNewName("");
      fetchCategories();
      onCategoriesChange?.(); // ⚡ notify parent
      toast.success("Category added");
    } catch {
      toast.error("Add failed");
    }
  };

  // Edit category
  const handleEdit = async (id) => {
    if (!editName.trim()) return toast.error("Name required");
    try {
      await axios.put(
        `${url}/api/categories/${id}`,
        { name: editName },
        config,
      );
      setEditId(null);
      setEditName("");
      fetchCategories();
      onCategoriesChange?.(); // ⚡ notify parent
      toast.success("Updated");
    } catch {
      toast.error("Update failed");
    }
  };

  // Delete category
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this category?")) return;
    try {
      await axios.delete(`${url}/api/categories/${id}`, config);
      fetchCategories();
      onCategoriesChange?.(); // ⚡ notify parent
      toast.success("Deleted");
    } catch {
      toast.error("Delete failed");
    }
  };

  return (
    <div className="handle-categories">
      <h3>Manage Categories</h3>
      <div className="category-add">
        <input
          placeholder="New Category"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button onClick={handleAdd}>Add</button>
      </div>

      <ul>
        {categories.map((c) => (
          <li key={c._id}>
            {editId === c._id ? (
              <>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
                <button onClick={() => handleEdit(c._id)}>Save</button>
                <button onClick={() => setEditId(null)}>Cancel</button>
              </>
            ) : (
              <>
                {c.name}
                <button
                  onClick={() => {
                    setEditId(c._id);
                    setEditName(c.name);
                  }}
                >
                  Edit
                </button>
                <button onClick={() => handleDelete(c._id)} className="danger">
                  Delete
                </button>
              </>
            )}
          </li>
        ))}
        {categories.length === 0 && <li>No categories yet</li>}
      </ul>
    </div>
  );
};

export default HandleCategories;

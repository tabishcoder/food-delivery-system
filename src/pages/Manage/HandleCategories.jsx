import React, { useEffect, useState, useContext, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import "./HandleCategories.css";
import { ConfirmDialog } from "../../components/ConfirmDialog/ConfirmDialog";

const HandleCategories = ({ url, onCategoriesChange }) => {
  const { token } = useContext(StoreContext);
  const [categories, setCategories] = useState([]);
  const [newName, setNewName] = useState("");
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const config = { headers: { token } };

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${url}/api/categories`, config);
      setCategories(res.data.data || []);
    } catch {
      toast.error("Failed to fetch categories");
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, [url, token]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleAdd = async () => {
    if (saving) return;
    if (!newName.trim()) return toast.error("Category name required");
    try {
      setSaving(true);
      await axios.post(`${url}/api/categories`, { name: newName.trim() }, config);
      setNewName("");
      await fetchCategories();
      onCategoriesChange?.();
      toast.success("Category added");
    } catch {
      toast.error("Add failed");
    } finally {
      setSaving(false);
    }
  };

  const onAddKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAdd();
    }
  };

  const handleEdit = async (id) => {
    if (!editName.trim()) return toast.error("Name required");
    try {
      setSaving(true);
      await axios.put(
        `${url}/api/categories/${id}`,
        { name: editName.trim() },
        config,
      );
      setEditId(null);
      setEditName("");
      await fetchCategories();
      onCategoriesChange?.();
      toast.success("Updated");
    } catch {
      toast.error("Update failed");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    try {
      setSaving(true);
      await axios.delete(`${url}/api/categories/${id}`, config);
      await fetchCategories();
      onCategoriesChange?.();
      toast.success("Deleted");
      if (editId === id) {
        setEditId(null);
        setEditName("");
      }
    } catch {
      toast.error("Delete failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="handle-categories" aria-labelledby="categories-heading">
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete category"
        message={
          deleteTarget
            ? `Remove “${deleteTarget.name}”? Items using it may need to be reassigned.`
            : ""
        }
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        confirmDisabled={saving}
      />

      <h2 id="categories-heading" className="handle-categories__title">
        Categories
      </h2>
      <p className="handle-categories__lede">
        Categories appear in the menu form and help group dishes for customers.
      </p>

      <div className="handle-categories__add">
        <label htmlFor="new-category-name" className="visually-hidden">
          New category name
        </label>
        <input
          id="new-category-name"
          className="handle-categories__input"
          placeholder="e.g. Curries, Rice, Desserts"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={onAddKeyDown}
          disabled={saving}
        />
        <button
          type="button"
          className="handle-categories__btn handle-categories__btn--primary"
          onClick={handleAdd}
          disabled={saving || !newName.trim()}
        >
          {saving ? "Adding…" : "Add"}
        </button>
      </div>

      {loading ? (
        <div className="handle-categories__skeleton" aria-busy="true">
          <div className="handle-categories__skeleton-row" />
          <div className="handle-categories__skeleton-row" />
          <div className="handle-categories__skeleton-row" />
        </div>
      ) : categories.length === 0 ? (
        <div className="handle-categories__empty" role="status">
          <p className="handle-categories__empty-title">No categories yet</p>
          <p className="handle-categories__empty-text">
            Add one above to tag menu items.
          </p>
        </div>
      ) : (
        <ul className="handle-categories__list">
          {categories.map((c) => (
            <li key={c._id} className="handle-categories__item">
              {editId === c._id ? (
                <div className="handle-categories__edit">
                  <label htmlFor={`edit-cat-${c._id}`} className="visually-hidden">
                    Edit name
                  </label>
                  <input
                    id={`edit-cat-${c._id}`}
                    className="handle-categories__input"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleEdit(c._id);
                      }
                      if (e.key === "Escape") {
                        setEditId(null);
                        setEditName("");
                      }
                    }}
                    disabled={saving}
                  />
                  <div className="handle-categories__edit-actions">
                    <button
                      type="button"
                      className="handle-categories__btn handle-categories__btn--primary"
                      onClick={() => handleEdit(c._id)}
                      disabled={saving}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="handle-categories__btn handle-categories__btn--ghost"
                      onClick={() => {
                        setEditId(null);
                        setEditName("");
                      }}
                      disabled={saving}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <span className="handle-categories__name">{c.name}</span>
                  <div className="handle-categories__actions">
                    <button
                      type="button"
                      className="handle-categories__btn handle-categories__btn--ghost"
                      onClick={() => {
                        setEditId(c._id);
                        setEditName(c.name);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="handle-categories__btn handle-categories__btn--danger"
                      onClick={() =>
                        setDeleteTarget({ id: c._id, name: c.name })
                      }
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default HandleCategories;

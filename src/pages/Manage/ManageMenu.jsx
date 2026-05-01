import React, { useEffect, useState, useContext, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import "./ManageMenu.css";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";
import HandleCategories from "./HandleCategories";
import { ConfirmDialog } from "../../components/ConfirmDialog/ConfirmDialog";

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

const DEFAULT_IMAGE =
  "https://img.icons8.com/emoji/96/shallow-pan-of-food-emoji.png";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const meals = ["lunch", "dinner"];

const labelMeal = (m) => m.charAt(0).toUpperCase() + m.slice(1);

const ManageMenu = ({ url }) => {
  const { token } = useContext(StoreContext);

  const [selectedDay, setSelectedDay] = useState(days[0]);
  const [selectedMeal, setSelectedMeal] = useState("dinner");
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [savingItem, setSavingItem] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [editId, setEditId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingItem, setDeletingItem] = useState(false);
  const [slotOrderingEnabled, setSlotOrderingEnabled] = useState(true);
  const [mealOrderingSaving, setMealOrderingSaving] = useState(false);

  const [newItem, setNewItem] = useState({
    name: "",
    priceFull: "",
    priceHalf: "",
    description: "",
    category: "",
    imageUrl: DEFAULT_IMAGE,
  });

  const config = { headers: { token } };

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

  const fetchMenu = useCallback(async () => {
    try {
      setListLoading(true);
      const res = await axios.get(
        `${url}/api/menu/${selectedDay}/${selectedMeal}`,
        config,
      );
      const payload = res.data.data;
      const rawItems =
        payload && Array.isArray(payload.items) ? payload.items : [];

      setMenuItems(rawItems);
      if (selectedMeal === "lunch" || selectedMeal === "dinner") {
        setSlotOrderingEnabled(payload?.orderingEnabled !== false);
      }
    } catch (err) {
      console.error(err);
      toast.error("Could not load menu for this slot");
      setMenuItems([]);
    } finally {
      setListLoading(false);
    }
  }, [url, selectedDay, selectedMeal, token]);

  const fetchCategories = useCallback(async () => {
    try {
      setCategoriesLoading(true);
      const res = await axios.get(`${url}/api/categories`, config);
      const list = res.data.data || [];
      setCategories(list);
      setNewItem((p) => {
        if (!list.length) return { ...p, category: "" };
        const stillValid = list.some((c) => c._id === p.category);
        if (stillValid) return { ...p };
        if (p.category === "") return { ...p };
        return { ...p, category: list[0]._id };
      });
    } catch (err) {
      console.error(err);
      toast.error("Could not load categories");
      setCategories([]);
    } finally {
      setCategoriesLoading(false);
    }
  }, [url, token]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchMenu();
  }, [fetchMenu]);

  const saveMealSlotOrdering = async (enabled) => {
    if (selectedMeal !== "lunch" && selectedMeal !== "dinner") return;
    try {
      setMealOrderingSaving(true);
      await axios.patch(
        `${url}/api/menu/${selectedDay}/${selectedMeal}/ordering`,
        { orderingEnabled: enabled },
        config,
      );
      setSlotOrderingEnabled(enabled);
      const label = labelMeal(selectedMeal);
      toast.success(
        enabled
          ? `Customers can order ${label.toLowerCase()} on ${selectedDay}.`
          : `${label} ordering is off for ${selectedDay} (menu items kept).`,
      );
    } catch (err) {
      console.error(err);
      toast.error("Could not update meal ordering");
      await fetchMenu();
    } finally {
      setMealOrderingSaving(false);
    }
  };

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

  const resetForm = () => {
    setNewItem({
      name: "",
      priceFull: "",
      priceHalf: "",
      description: "",
      category: categories[0]?._id || "",
      imageUrl: DEFAULT_IMAGE,
    });
    setImageFile(null);
    setPreview(null);
    setEditId(null);
  };

  const handleSubmitItem = async () => {
    if (!newItem.name || !newItem.priceFull)
      return toast.error("Name and full price are required");

    try {
      setSavingItem(true);
      let imageUrl = newItem.imageUrl || DEFAULT_IMAGE;
      if (imageFile) imageUrl = await uploadImage(imageFile);

      const payload = {
        name: newItem.name,
        priceFull: newItem.priceFull,
        priceHalf: newItem.priceHalf || null,
        // keep legacy field for older server paths
        price: newItem.priceFull,
        description: newItem.description || "",
        category: newItem.category || null,
        imageUrl,
      };

      if (editId) {
        await axios.put(
          `${url}/api/menu/${selectedDay}/${selectedMeal}/${editId}`,
          payload,
          config,
        );
        toast.success("Item updated");
      } else {
        const res = await axios.post(
          `${url}/api/menu/${selectedDay}/${selectedMeal}`,
          payload,
          config,
        );
        setMenuItems(res.data.data.items);
        toast.success("Item added");
      }

      resetForm();
      fetchMenu();
    } catch (err) {
      console.error(err);
      toast.error("Operation failed");
    } finally {
      setSavingItem(false);
    }
  };

  const confirmDeleteItem = async () => {
    if (!deleteTarget) return;
    const itemId = deleteTarget.id;
    try {
      setDeletingItem(true);
      await axios.delete(
        `${url}/api/menu/${selectedDay}/${selectedMeal}/${itemId}`,
        config,
      );
      setDeleteTarget(null);
      await fetchMenu();
      toast.success("Deleted");
      if (editId === itemId) resetForm();
    } catch (err) {
      console.error(err);
      toast.error("Delete failed");
    } finally {
      setDeletingItem(false);
    }
  };

  const handleEditClick = (item) => {
    const categoryId =
      typeof item.category === "string"
        ? item.category
        : item.category?._id || "";
    const full = item.priceFull ?? item.price ?? "";
    const half = item.priceHalf ?? "";
    setNewItem({
      name: item.name,
      priceFull: full,
      priceHalf: half,
      description: item.description || "",
      category: categoryId,
      imageUrl: item.imageUrl || DEFAULT_IMAGE,
    });
    setPreview(item.imageUrl || null);
    setImageFile(null);
    setEditId(item._id);
  };

  const handleDragEnd = async (result) => {
    if (!result.destination) return;

    const previous = menuItems;
    const items = Array.from(menuItems);
    const [moved] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, moved);

    const updated = items.map((item, index) => ({ ...item, order: index + 1 }));
    setMenuItems(updated);

    try {
      await axios.put(
        `${url}/api/menu/${selectedDay}/${selectedMeal}/reorder`,
        {
          items: updated.map((i) => ({ _id: i._id, order: i.order })),
        },
        config,
      );
      toast.success("Order updated");
    } catch (err) {
      console.error(err);
      setMenuItems(previous);
      toast.error("Could not save order");
    }
  };

  const categoryNameForItem = (item) => {
    if (!item.category) return "—";
    if (typeof item.category === "string")
      return categories.find((c) => c._id === item.category)?.name || "—";
    return item.category.name || "—";
  };

  return (
    <div className="manage-menu">
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete menu item"
        message={
          deleteTarget
            ? `Remove “${deleteTarget.name}” from ${selectedDay} · ${labelMeal(selectedMeal)}? This cannot be undone.`
            : ""
        }
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        onCancel={() => !deletingItem && setDeleteTarget(null)}
        onConfirm={confirmDeleteItem}
        confirmDisabled={deletingItem}
      />

      <header className="manage-menu__header">
        <div>
          <h1 className="manage-menu__title">Weekly menu</h1>
          <p className="manage-menu__lede">
            Pick a day and meal, then add items or drag rows to reorder how
            customers see them.
          </p>
        </div>
      </header>

      <section
        className="manage-menu__toolbar"
        aria-label="Day and meal"
      >
        <div className="manage-menu__field">
          <label htmlFor="menu-day">Day</label>
          <select
            id="menu-day"
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
          >
            {days.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div className="manage-menu__field">
          <label htmlFor="menu-meal">Meal</label>
          <select
            id="menu-meal"
            value={selectedMeal}
            onChange={(e) => setSelectedMeal(e.target.value)}
          >
            {meals.map((m) => (
              <option key={m} value={m}>
                {labelMeal(m)}
              </option>
            ))}
          </select>
        </div>
      </section>

      {selectedMeal === "lunch" || selectedMeal === "dinner" ? (
        <section
          className="manage-menu__lunch-slot"
          aria-label={`${labelMeal(selectedMeal)} availability for this weekday`}
        >
          <h3 className="manage-menu__lunch-slot-title">
            {labelMeal(selectedMeal)} for {selectedDay}
          </h3>
          <label className="manage-menu__lunch-slot-label">
            <input
              type="checkbox"
              checked={slotOrderingEnabled}
              disabled={mealOrderingSaving}
              onChange={(e) => saveMealSlotOrdering(e.target.checked)}
            />
            <span>
              Allow customers to see and order this day&apos;s{" "}
              {labelMeal(selectedMeal).toLowerCase()} in the app
            </span>
          </label>
          <p className="manage-menu__lunch-slot-hint">
            When off, this meal slot is hidden for that delivery day without
            deleting your dishes. The other meal is unchanged.
          </p>
        </section>
      ) : null}

      <div className="manage-menu__layout">
        <section
          className="manage-menu__form-panel"
          aria-labelledby="menu-form-heading"
        >
          <h2 id="menu-form-heading" className="manage-menu__panel-title">
            {editId ? "Edit item" : "Add item"}
          </h2>
          {editId ? (
            <p className="manage-menu__edit-hint">
              Updating this slot.{" "}
              <button
                type="button"
                className="manage-menu__link-btn"
                onClick={resetForm}
              >
                Cancel edit
              </button>
            </p>
          ) : null}

          <div className="manage-menu__form">
            <div className="manage-menu__field">
              <label htmlFor="item-name">Name</label>
              <input
                id="item-name"
                placeholder="e.g. Chicken karahi"
                value={newItem.name}
                onChange={(e) =>
                  setNewItem({ ...newItem, name: e.target.value })
                }
                autoComplete="off"
              />
            </div>
            <div className="manage-menu__field">
              <label htmlFor="item-price-full">Full price (Rs)</label>
              <input
                id="item-price-full"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                placeholder="0"
                value={newItem.priceFull}
                onChange={(e) =>
                  setNewItem({ ...newItem, priceFull: e.target.value })
                }
              />
            </div>
            <div className="manage-menu__field">
              <label htmlFor="item-price-half">
                Half price (Rs) <span style={{ opacity: 0.7 }}>(optional)</span>
              </label>
              <input
                id="item-price-half"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                placeholder="—"
                value={newItem.priceHalf}
                onChange={(e) =>
                  setNewItem({ ...newItem, priceHalf: e.target.value })
                }
              />
            </div>
            <div className="manage-menu__field manage-menu__field--full">
              <label htmlFor="item-desc">Description</label>
              <input
                id="item-desc"
                placeholder="Optional short description"
                value={newItem.description}
                onChange={(e) =>
                  setNewItem({ ...newItem, description: e.target.value })
                }
              />
            </div>
            <div className="manage-menu__field manage-menu__field--full">
              <label htmlFor="item-category">Category</label>
              <select
                id="item-category"
                value={newItem.category}
                onChange={(e) =>
                  setNewItem({ ...newItem, category: e.target.value })
                }
                disabled={categoriesLoading}
              >
                <option value="">No category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {categories.length === 0 && !categoriesLoading ? (
                <p className="manage-menu__field-hint">
                  Add categories in the section below first.
                </p>
              ) : null}
            </div>

            <div className="manage-menu__field manage-menu__field--full">
              <span className="manage-menu__label-static" id="photo-label">
                Photo
              </span>
              <div className="manage-menu__upload-row">
                <label className="manage-menu__file-btn">
                  <input
                    type="file"
                    accept="image/*"
                    className="visually-hidden"
                    onChange={handleImageSelect}
                    aria-labelledby="photo-label"
                  />
                  Choose image
                </label>
                {preview ? (
                  <img
                    className="manage-menu__preview"
                    src={preview}
                    alt=""
                  />
                ) : (
                  <span className="manage-menu__upload-hint">
                    PNG or JPG, max 5 MB
                  </span>
                )}
              </div>
            </div>

            <div className="manage-menu__form-actions">
              <button
                type="button"
                className="manage-menu__btn manage-menu__btn--primary"
                onClick={handleSubmitItem}
                disabled={savingItem || categoriesLoading}
              >
                {savingItem
                  ? "Saving…"
                  : editId
                    ? "Save changes"
                    : "Add to menu"}
              </button>
            </div>
          </div>
        </section>

        <section
          className="manage-menu__list-panel"
          aria-labelledby="menu-list-heading"
        >
          <div className="manage-menu__list-head">
            <h2 id="menu-list-heading" className="manage-menu__panel-title">
              Items for {selectedDay} · {labelMeal(selectedMeal)}
            </h2>
            <p className="manage-menu__list-hint">
              Drag the handle column to reorder. Use actions to edit or remove.
            </p>
          </div>

          {listLoading ? (
            <div className="manage-menu__skeleton" aria-busy="true">
              <div className="manage-menu__skeleton-row" />
              <div className="manage-menu__skeleton-row" />
              <div className="manage-menu__skeleton-row" />
            </div>
          ) : menuItems.length === 0 ? (
            <div className="manage-menu__empty" role="status">
              <p className="manage-menu__empty-title">No items yet</p>
              <p className="manage-menu__empty-text">
                Add your first dish for this day and meal using the form on the
                left.
              </p>
            </div>
          ) : (
            <div className="manage-menu__table-wrap">
              <DragDropContext onDragEnd={handleDragEnd}>
                <table className="manage-menu__table">
                  <thead>
                    <tr>
                      <th className="manage-menu__th--drag" scope="col">
                        <span className="visually-hidden">Reorder</span>
                      </th>
                      <th scope="col">Image</th>
                      <th scope="col">Name</th>
                      <th scope="col">Pricing</th>
                      <th scope="col">Category</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <Droppable droppableId="menu">
                    {(provided) => (
                      <tbody
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                      >
                        {menuItems.map((item, i) => (
                          <Draggable
                            key={item._id}
                            draggableId={String(item._id)}
                            index={i}
                          >
                            {(dragProvided) => (
                              <tr
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                className="manage-menu__row"
                              >
                                <td
                                  className="manage-menu__drag-cell"
                                  {...dragProvided.dragHandleProps}
                                >
                                  <span
                                    className="manage-menu__drag-handle"
                                    aria-hidden
                                  >
                                    ⋮⋮
                                  </span>
                                  <span className="visually-hidden">
                                    Drag to reorder
                                  </span>
                                </td>
                                <td>
                                  <img
                                    className="manage-menu__thumb"
                                    src={item.imageUrl || DEFAULT_IMAGE}
                                    alt=""
                                  />
                                </td>
                                <td className="manage-menu__cell-name">
                                  {item.name}
                                </td>
                                <td>
                                  <div style={{ display: "grid", gap: 2 }}>
                                    {item.priceHalf != null && Number(item.priceHalf) > 0 ? (
                                      <span>
                                        Half: <strong>Rs {item.priceHalf}</strong>
                                      </span>
                                    ) : null}
                                    <span>
                                      {item.priceHalf != null && Number(item.priceHalf) > 0 ? "Full:" : "Price:"}{" "}
                                      <strong>
                                        Rs {item.priceFull ?? item.price}
                                      </strong>
                                    </span>
                                  </div>
                                </td>
                                <td>{categoryNameForItem(item)}</td>
                                <td>
                                  <div className="manage-menu__row-actions">
                                    <button
                                      type="button"
                                      className="manage-menu__btn manage-menu__btn--ghost"
                                      onClick={() => handleEditClick(item)}
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      className="manage-menu__btn manage-menu__btn--danger"
                                      onClick={() =>
                                        setDeleteTarget({
                                          id: item._id,
                                          name: item.name,
                                        })
                                      }
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </tbody>
                    )}
                  </Droppable>
                </table>
              </DragDropContext>
            </div>
          )}

          <ul className="manage-menu__tips">
            <li>Menus are per day and meal type.</li>
            <li>Reorder saves automatically after you drop a row.</li>
            <li>Categories are shared across all menu slots.</li>
          </ul>
        </section>
      </div>

      <HandleCategories
        url={url}
        onCategoriesChange={() => {
          fetchCategories();
          fetchMenu();
        }}
      />
    </div>
  );
};

export default ManageMenu;

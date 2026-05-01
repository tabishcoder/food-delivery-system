// src/redux/slices/cartSlice.js
import { createSlice } from "@reduxjs/toolkit";

const CART_SIZE_KEY_SEP = "|";
const normalizeCartStorage = (raw) => {
  const obj = raw && typeof raw === "object" ? raw : {};
  // Legacy shape: { [itemId]: qty } (no size) => treat as full.
  const hasCompositeKeys = Object.keys(obj).some((k) => String(k).includes(CART_SIZE_KEY_SEP));
  if (hasCompositeKeys) return obj;
  const next = {};
  for (const [id, qty] of Object.entries(obj)) {
    const n = Number(qty) || 0;
    if (!id || n <= 0) continue;
    next[`${id}${CART_SIZE_KEY_SEP}full`] = n;
  }
  return next;
};

const localCart = normalizeCartStorage(
  JSON.parse(localStorage.getItem("cart") || "null")
);
const localLunchCart = normalizeCartStorage(
  JSON.parse(localStorage.getItem("cart_lunch") || "null")
);

const initialState = {
  cartItems: localCart,
  lunchCartItems: localLunchCart,
};

const makeKey = (id, size) => `${id}${CART_SIZE_KEY_SEP}${size === "half" ? "half" : "full"}`;
const parseKey = (key) => {
  const s = String(key);
  const idx = s.lastIndexOf(CART_SIZE_KEY_SEP);
  if (idx <= 0) return { id: s, size: "full" };
  const id = s.slice(0, idx);
  const size = s.slice(idx + 1) === "half" ? "half" : "full";
  return { id, size };
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addToCart: (state, action) => {
      const { id, size } =
        typeof action.payload === "string"
          ? { id: action.payload, size: "full" }
          : action.payload || {};
      const key = makeKey(id, size);
      state.cartItems[key] = (state.cartItems[key] || 0) + 1;
      localStorage.setItem("cart", JSON.stringify(state.cartItems));
    },
    removeFromCart: (state, action) => {
      const { id, size } =
        typeof action.payload === "string"
          ? { id: action.payload, size: "full" }
          : action.payload || {};
      const key = makeKey(id, size);
      state.cartItems[key] = Math.max((state.cartItems[key] || 0) - 1, 0);
      if (state.cartItems[key] === 0) delete state.cartItems[key];
      localStorage.setItem("cart", JSON.stringify(state.cartItems));
    },
    clearCart: (state) => {
      state.cartItems = {};
      localStorage.removeItem("cart");
    },
    setCartItems: (state, action) => {
      state.cartItems = {};

      action.payload.forEach((item) => {
        const pid = item.productId; // REAL PRODUCT ID
        if (!pid) return;

        // Backward compat: if size missing, treat as full.
        const size = item.size === "half" ? "half" : "full";
        state.cartItems[makeKey(pid, size)] = item.quantity;
      });

      localStorage.setItem("cart", JSON.stringify(state.cartItems));
    },
    addToLunchCart: (state, action) => {
      const { id, size } =
        typeof action.payload === "string"
          ? { id: action.payload, size: "full" }
          : action.payload || {};
      const key = makeKey(id, size);
      state.lunchCartItems[key] = (state.lunchCartItems[key] || 0) + 1;
      localStorage.setItem("cart_lunch", JSON.stringify(state.lunchCartItems));
    },
    removeFromLunchCart: (state, action) => {
      const { id, size } =
        typeof action.payload === "string"
          ? { id: action.payload, size: "full" }
          : action.payload || {};
      const key = makeKey(id, size);
      state.lunchCartItems[key] = Math.max(
        (state.lunchCartItems[key] || 0) - 1,
        0
      );
      if (state.lunchCartItems[key] === 0) delete state.lunchCartItems[key];
      localStorage.setItem("cart_lunch", JSON.stringify(state.lunchCartItems));
    },
    clearLunchCart: (state) => {
      state.lunchCartItems = {};
      localStorage.removeItem("cart_lunch");
    },
    setLunchCartItems: (state, action) => {
      state.lunchCartItems = {};
      action.payload.forEach((item) => {
        const pid = item.productId;
        if (!pid) return;
        const size = item.size === "half" ? "half" : "full";
        state.lunchCartItems[makeKey(pid, size)] = item.quantity;
      });
      localStorage.setItem("cart_lunch", JSON.stringify(state.lunchCartItems));
    },
  },
});

export const {
  addToCart,
  removeFromCart,
  clearCart,
  setCartItems,
  addToLunchCart,
  removeFromLunchCart,
  clearLunchCart,
  setLunchCartItems,
} = cartSlice.actions;
export default cartSlice.reducer;

// Selector: calculate total cart amount (dinner cart)
export const selectTotalCartAmount = (state) => {
  const cart = state.cart.cartItems;
  const food = state.food.food_list;
  const dinner = state.food.currentDinner || [];

  let total = 0;

  const itemsById = new Map([...food, ...dinner].map((i) => [String(i._id), i]));
  for (const [key, qty] of Object.entries(cart || {})) {
    const { id, size } = parseKey(key);
    const item = itemsById.get(String(id));
    if (!item) continue;
    const full = Number(item.priceFull ?? item.price);
    const half =
      item.priceHalf === undefined || item.priceHalf === null
        ? null
        : Number(item.priceHalf);
    const unit = size === "half" ? half : full;
    if (!Number.isFinite(unit)) continue;
    total += (Number(qty) || 0) * unit;
  }

  return total;
};

export const selectTotalLunchCartAmount = (state) => {
  const cart = state.cart.lunchCartItems;
  const food = state.food.food_list;
  const lunch = state.food.currentLunch || [];

  let total = 0;
  const itemsById = new Map([...food, ...lunch].map((i) => [String(i._id), i]));
  for (const [key, qty] of Object.entries(cart || {})) {
    const { id, size } = parseKey(key);
    const item = itemsById.get(String(id));
    if (!item) continue;
    const full = Number(item.priceFull ?? item.price);
    const half =
      item.priceHalf === undefined || item.priceHalf === null
        ? null
        : Number(item.priceHalf);
    const unit = size === "half" ? half : full;
    if (!Number.isFinite(unit)) continue;
    total += (Number(qty) || 0) * unit;
  }
  return total;
};

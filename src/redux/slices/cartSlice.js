// src/redux/slices/cartSlice.js
import { createSlice } from "@reduxjs/toolkit";

const localCart = JSON.parse(localStorage.getItem("cart")) || {};
const localLunchCart =
  JSON.parse(localStorage.getItem("cart_lunch") || "null") || {};

const initialState = {
  cartItems: localCart,
  lunchCartItems: localLunchCart,
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addToCart: (state, action) => {
      const id = action.payload;
      state.cartItems[id] = (state.cartItems[id] || 0) + 1;
      localStorage.setItem("cart", JSON.stringify(state.cartItems));
    },
    removeFromCart: (state, action) => {
      const id = action.payload;
      state.cartItems[id] = Math.max((state.cartItems[id] || 0) - 1, 0);
      if (state.cartItems[id] === 0) delete state.cartItems[id];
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

        state.cartItems[pid] = item.quantity;
      });

      localStorage.setItem("cart", JSON.stringify(state.cartItems));
    },
    addToLunchCart: (state, action) => {
      const id = action.payload;
      state.lunchCartItems[id] = (state.lunchCartItems[id] || 0) + 1;
      localStorage.setItem("cart_lunch", JSON.stringify(state.lunchCartItems));
    },
    removeFromLunchCart: (state, action) => {
      const id = action.payload;
      state.lunchCartItems[id] = Math.max(
        (state.lunchCartItems[id] || 0) - 1,
        0
      );
      if (state.lunchCartItems[id] === 0) delete state.lunchCartItems[id];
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
        state.lunchCartItems[pid] = item.quantity;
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

  [...food, ...dinner].forEach((item) => {
    if (cart[item._id]) {
      total += cart[item._id] * item.price;
    }
  });

  return total;
};

export const selectTotalLunchCartAmount = (state) => {
  const cart = state.cart.lunchCartItems;
  const food = state.food.food_list;
  const lunch = state.food.currentLunch || [];

  let total = 0;
  [...food, ...lunch].forEach((item) => {
    if (cart[item._id]) {
      total += cart[item._id] * item.price;
    }
  });
  return total;
};

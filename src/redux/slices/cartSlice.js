// src/redux/slices/cartSlice.js
import { createSlice } from "@reduxjs/toolkit";

// Load initial cart from localStorage if exists
const localCart = JSON.parse(localStorage.getItem("cart")) || {};

const initialState = {
  cartItems: localCart,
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
    
  },
});

export const { addToCart, removeFromCart, clearCart } = cartSlice.actions;
export default cartSlice.reducer;

// Selector: calculate total cart amount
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

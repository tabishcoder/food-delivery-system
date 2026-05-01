// src/redux/slices/orderSlice.js
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  list: [], // All orders (if you store them)
  activeOrder: null, // { orderId, items, dinnerDate }
  activeLunchOrder: null,
};

const orderSlice = createSlice({
  name: "orders",
  initialState,
  reducers: {
    setOrders: (state, action) => {
      state.list = action.payload;
    },

    setActiveOrder: (state, action) => {
      state.activeOrder = action.payload; // can be null or order object
    },

    setActiveLunchOrder: (state, action) => {
      state.activeLunchOrder = action.payload;
    },

    removeOrder: (state, action) => {
      state.list = state.list.filter((o) => o._id !== action.payload);
    },
  },
});

export const { setOrders, setActiveOrder, setActiveLunchOrder, removeOrder } =
  orderSlice.actions;
export default orderSlice.reducer;

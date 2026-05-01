import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import areaReducer from "./slices/areaSlice";
import cartReducer from "./slices/cartSlice";
import foodReducer from "./slices/foodSlice";
import orderReducer from "./slices/orderSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    area: areaReducer,
    cart: cartReducer,
    food: foodReducer,
    orders: orderReducer,
  },
});

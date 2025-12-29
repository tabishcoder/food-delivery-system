import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  token: localStorage.getItem("token"), // <-- FIX
  backendUrl:
    "https://gharkaakhana-api-b6bdaaawcya9avhe.centralindia-01.azurewebsites.net",
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setToken: (state, action) => {
      state.token = action.payload;
      localStorage.setItem("token", action.payload);
    },
    logout: (state) => {
      state.token = null;
      localStorage.removeItem("token");
    },
  },
});

export const { setToken, logout } = authSlice.actions;
export default authSlice.reducer;

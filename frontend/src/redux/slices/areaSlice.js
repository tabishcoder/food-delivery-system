import { createSlice } from "@reduxjs/toolkit";

const STORAGE_KEY = "selectedAreaId";

const initialState = {
  selectedAreaId: localStorage.getItem(STORAGE_KEY) || "",
};

const areaSlice = createSlice({
  name: "area",
  initialState,
  reducers: {
    setSelectedAreaId: (state, action) => {
      const id = action.payload ? String(action.payload) : "";
      state.selectedAreaId = id;
      if (id) localStorage.setItem(STORAGE_KEY, id);
      else localStorage.removeItem(STORAGE_KEY);
    },
  },
});

export const { setSelectedAreaId } = areaSlice.actions;
export default areaSlice.reducer;


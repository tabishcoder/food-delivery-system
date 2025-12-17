import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  food_list: [],
  currentDinner: [],
  dinnerDate: "",
};

const foodSlice = createSlice({
  name: "food",
  initialState,
  reducers: {
    setFoodList: (state, action) => {
      state.food_list = action.payload;
    },
    setCurrentDinner: (state, action) => {
      state.currentDinner = action.payload;
    },
    setDinnerDate:(state, action)=>{
      state.dinnerDate = action.payload;
    }
  },
});

export const { setFoodList, setCurrentDinner, setDinnerDate } = foodSlice.actions;
export default foodSlice.reducer;

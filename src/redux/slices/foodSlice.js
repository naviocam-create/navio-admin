import { createSlice } from "@reduxjs/toolkit";

const foodSlice = createSlice({
  name: "food",
  initialState: {
    loading: false,
    food: null,
    singleFood: null,
    error: null,
    message: null,
  },
  reducers: {
    createFoodRequest: (state) => {
      state.loading = true;
      state.error = null;
      state.message = null;
    },
    createFoodSuccess: (state, action) => {
      state.loading = false;
      state.food = action.payload;
      state.message = "Food created successfully!";
    },
    createFoodFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },

    getFoodRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getFoodSuccess: (state, action) => {
      state.loading = false;
      state.food = action.payload;
    },
    getFoodFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },

    getSingleFoodRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getSingleFoodSuccess: (state, action) => {
      state.loading = false;
      state.singleFood = action.payload;
    },
    getSingleFoodFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
  },
});

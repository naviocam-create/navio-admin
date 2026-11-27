import { createSlice } from "@reduxjs/toolkit";

const foodsellerreqSlice = createSlice({
  name: "foodSellerReqSlice",
  initialState: {
    loading: false,
    foodselwithreqlist: null,
    pagination: null,
    error: null,
    message: null,
  },
  reducers: {
    getFoodSellerReqRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getFoodSellerReqSuccess: (state, action) => {
      state.loading = false;
      state.foodselwithreqlist = action.payload;
    },
    setFoodSellerReqPagination: (state, action) => {
      state.pagination = action.payload;
    },
    getFoodSellerReqFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
      updateFoodSellerReqRequest: (state) => {
        state.loading = true;
        state.error = null;
        state.message = null;
      },
      updateFoodSellerReqSuccess: (state, action) => {
        state.loading = false;
        state.singleFoodSellerReq = action.payload; 
        state.message = "Request updated successfully!";
      },
      updateFoodSellerReqFail: (state, action) => {
        state.loading = false;
        state.error = action.payload;
      },

  },
});

export const {
  getFoodSellerReqRequest,
  getFoodSellerReqSuccess,
  getFoodSellerReqFail,
  setFoodSellerReqPagination,
  updateFoodSellerReqRequest,
  updateFoodSellerReqSuccess,
  updateFoodSellerReqFail,
} = foodsellerreqSlice.actions;

export default foodsellerreqSlice.reducer;

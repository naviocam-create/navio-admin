import { createSlice } from "@reduxjs/toolkit";

const couponSlice = createSlice({
  name: "couponSlice",
  initialState: {
    loading: false,
    couponlist: null,
    error: null,
    message: null,
  },
  reducers: {
    createCouponRequest: (state) => {
      state.loading = true;
      state.error = null;
      state.message = null;
    },
    createCouponSuccess: (state, action) => {
      state.loading = false;
    //   state.coupon = action.payload;
      state.message = "Coupon created successfully!";
    },
    createCouponFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },

    getCouponRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getCouponSuccess: (state, action) => {
      state.loading = false;
      state.couponlist = action.payload;
    },
    getCouponFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    deleteCouponRequest: (state) => {
        state.loading = true;
        state.error = null;
        state.message = null;
      },
      deleteCouponSuccess: (state, action) => {
        state.loading = false;
        state.message = action.payload;
      },
      deleteCouponFail: (state, action) => {
        state.loading = false;
        state.error = action.payload;
      },
      updateCouponRequest: (state) => {
        state.loading = true;
        state.error = null;
        state.message = null;
      },
      updateCouponSuccess: (state, action) => {
        state.loading = false;
        state.message = "Coupon updated successfully!";
      },
      updateCouponFail: (state, action) => {
        state.loading = false;
        state.error = action.payload;
      },

    clearCouponErrors: (state) => {
      state.error = null;
    },
    clearCouponMessages: (state) => {
      state.message = null;
    },
  },
});

export const {
  createCouponRequest,
  createCouponSuccess,
  createCouponFail,
  getCouponRequest,
  getCouponSuccess,
  getCouponFail,
  deleteCouponRequest,
  deleteCouponSuccess,
  deleteCouponFail,
  updateCouponRequest,
  updateCouponSuccess,
  updateCouponFail,
  clearCouponErrors,
  clearCouponMessages,
} = couponSlice.actions;

export default couponSlice.reducer;

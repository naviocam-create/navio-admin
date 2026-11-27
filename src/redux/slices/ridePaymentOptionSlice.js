import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  paymentData: null,
  loading: false,
  error: null,
};

const ridePaymentOptionSlice = createSlice({
  name: "ridePaymentOption",
  initialState,
  reducers: {
    getRidePaymentOptionRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getRidePaymentOptionSuccess: (state, action) => {
      state.loading = false;
      state.paymentData = action.payload;
      state.error = null;
    },
    getRidePaymentOptionFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    createRidePaymentOptionRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    createRidePaymentOptionSuccess: (state, action) => {
      state.loading = false;
      state.paymentData = action.payload;
      state.error = null;
    },
    createRidePaymentOptionFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    updateRidePaymentOptionRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    updateRidePaymentOptionSuccess: (state, action) => {
      state.loading = false;
      state.paymentData = action.payload;
      state.error = null;
    },
    updateRidePaymentOptionFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
  },
});

export const {
  getRidePaymentOptionRequest,
  getRidePaymentOptionSuccess,
  getRidePaymentOptionFail,
  createRidePaymentOptionRequest,
  createRidePaymentOptionSuccess,
  createRidePaymentOptionFail,
  updateRidePaymentOptionRequest,
  updateRidePaymentOptionSuccess,
  updateRidePaymentOptionFail,
} = ridePaymentOptionSlice.actions;

export default ridePaymentOptionSlice.reducer; 
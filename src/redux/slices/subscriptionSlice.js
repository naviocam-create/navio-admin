import { createSlice } from "@reduxjs/toolkit";

const subscriptionSlice = createSlice({
  name: "subscription",
  initialState: {
    loading: false,
    subscription: null,
    singleSubscription: null,
    error: null,
    message: null,
  },
  reducers: {
    createSubscriptionRequest: (state) => {
      state.loading = true;
      state.error = null;
      state.message = null;
    },
    createSubscriptionSuccess: (state, action) => {
      state.loading = false;
      state.subscription = action.payload;
      state.message = "Subscription created successfully!";
    },
    createSubscriptionFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    updateSubscriptionRequest: (state) => {
      state.loading = true;
      state.error = null;
      state.message = null;
    },
    updateSubscriptionSuccess: (state, action) => {
      state.loading = false;
      state.message = "Subscription updated successfully!";
    },
    updateSubscriptionFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    getSubscriptionRequest: (state) => {
      state.loading = true;
      state.subscription = null;
      state.error = null;
    },
    getSubscriptionSuccess: (state, action) => {
      state.loading = false;
      state.subscription = action.payload;
    },
    getSubscriptionFail: (state, action) => {
      state.loading = false;
      state.subscription = null;
      state.error = action.payload;
    },
    getSingleSubscriptionRequest: (state) => {
      state.loading = true;
      state.singleSubscription = null;
      state.error = null;
    },
    getSingleSubscriptionSuccess: (state, action) => {
      state.loading = false;
      state.singleSubscription = action.payload;
    },
    getSingleSubscriptionFail: (state, action) => {
      state.loading = false;
      state.singleSubscription = null;
      state.error = action.payload;
    },
    deleteSubscriptionRequest: (state) => {
      state.loading = true;
      state.error = null;
      state.message = null;
    },
    deleteSubscriptionSuccess: (state, action) => {
      state.loading = false;
      state.message = action.payload;
    },
    deleteSubscriptionFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    clearErrors: (state) => {
      state.error = null;
    },
    clearMessages: (state) => {
      state.message = null;
    },
  },
});

export const {
  createSubscriptionRequest,
  createSubscriptionSuccess,
  createSubscriptionFail,
  getSubscriptionRequest,
  getSubscriptionSuccess,
  getSubscriptionFail,
  getSingleSubscriptionRequest,
  getSingleSubscriptionSuccess,
  getSingleSubscriptionFail,
  deleteSubscriptionRequest,
  deleteSubscriptionSuccess,
  deleteSubscriptionFail,
  updateSubscriptionSuccess,
  updateSubscriptionRequest,
  updateSubscriptionFail,
  clearErrors,
  clearMessages,
} = subscriptionSlice.actions;
export default subscriptionSlice.reducer;

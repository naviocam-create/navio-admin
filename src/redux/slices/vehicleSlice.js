import { createSlice } from "@reduxjs/toolkit";

const vehicleSlice = createSlice({
  name: "truck",
  initialState: {
    loading: false,
    truck: null,
    singleTruck: null,
    error: null,
    message: null,
  },
  reducers: {
    createTruckRequest: (state) => {
      state.loading = true;
      state.error = null;
      state.message = null;
    },
    createTruckSuccess: (state, action) => {
      state.loading = false;
      state.truck = action.payload;
      state.message = "Vehicle created successfully!";
    },
    createTruckFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },

    getTruckRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getTruckSuccess: (state, action) => {
      state.loading = false;
      state.truck = action.payload;
    },
    getTruckFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },

    getSingleTruckRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getSingleTruckSuccess: (state, action) => {
      state.loading = false;
      state.singleTruck = action.payload;
    },
    getSingleTruckFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    deleteTruckRequest: (state) => {
        state.loading = true;
        state.error = null;
        state.message = null;
      },
      deleteTruckSuccess: (state, action) => {
        state.loading = false;
        state.message = action.payload;
      },
      deleteTruckFail: (state, action) => {
        state.loading = false;
        state.error = action.payload;
      },
      updateTruckRequest: (state) => {
        state.loading = true;
        state.error = null;
        state.message = null;
      },
      updateTruckSuccess: (state, action) => {
        state.loading = false;
        state.singleTruck = action.payload; 
        state.message = "Vehicle updated successfully!";
      },
      updateTruckFail: (state, action) => {
        state.loading = false;
        state.error = action.payload;
      },

    clearTruckErrors: (state) => {
      state.error = null;
    },
    clearTruckMessages: (state) => {
      state.message = null;
    },
  },
});

export const {
  createTruckRequest,
  createTruckSuccess,
  createTruckFail,
  getTruckRequest,
  getTruckSuccess,
  getTruckFail,
  getSingleTruckRequest,
  getSingleTruckSuccess,
  deleteTruckRequest,
  deleteTruckSuccess,
  deleteTruckFail,
  updateTruckRequest,
  updateTruckSuccess,
  updateTruckFail,
  getSingleTruckFail,
  clearTruckErrors,
  clearTruckMessages,
} = vehicleSlice.actions;

export default vehicleSlice.reducer;

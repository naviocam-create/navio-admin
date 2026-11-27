import { createSlice } from "@reduxjs/toolkit";

const driverreqSlice = createSlice({
  name: "driverReqSlice",
  initialState: {
    loading: false,
    driverwithreqlist: null,
    error: null,
    message: null,
  },
  reducers: {
    getDriverReqRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getDriverReqSuccess: (state, action) => {
      state.loading = false;
      state.driverwithreqlist = action.payload;
    },
    getDriverReqFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
      updateDriverReqRequest: (state) => {
        state.loading = true;
        state.error = null;
        state.message = null;
      },
      updateDriverReqSuccess: (state, action) => {
        state.loading = false;
        state.singleDriverReq = action.payload; 
        state.message = "Request updated successfully!";
      },
      updateDriverReqFail: (state, action) => {
        state.loading = false;
        state.error = action.payload;
      },

  },
});

export const {
  getDriverReqRequest,
  getDriverReqSuccess,
  getDriverReqFail,
  updateDriverReqRequest,
  updateDriverReqSuccess,
  updateDriverReqFail,
} = driverreqSlice.actions;

export default driverreqSlice.reducer;

import { createSlice } from "@reduxjs/toolkit";

const deliveryriderreqSlice = createSlice({
  name: "deliveryriderReqSlice",
  initialState: {
    loading: false,
    deliveryridwithreqlist: null,
    pagination: null,
    error: null,
    message: null,
  },
  reducers: {
    getDeliRiderReqRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getDeliRiderReqSuccess: (state, action) => {
      state.loading = false;
      state.deliveryridwithreqlist = action.payload;
    },
    setDeliRiderReqPagination: (state, action) => {
      state.pagination = action.payload;
    },
    getDeliRiderReqFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
      updateDeliRiderReqRequest: (state) => {
        state.loading = true;
        state.error = null;
        state.message = null;
      },
      updateDeliRiderReqSuccess: (state, action) => {
        state.loading = false;
        state.singleDeliRiderReq = action.payload; 
        state.message = "Request updated successfully!";
      },
      updateDeliRiderReqFail: (state, action) => {
        state.loading = false;
        state.error = action.payload;
      },

  },
});

export const {
  getDeliRiderReqRequest,
  getDeliRiderReqSuccess,
  getDeliRiderReqFail,
  setDeliRiderReqPagination,
  updateDeliRiderReqRequest,
  updateDeliRiderReqSuccess,
  updateDeliRiderReqFail,
} = deliveryriderreqSlice.actions;

export default deliveryriderreqSlice.reducer;

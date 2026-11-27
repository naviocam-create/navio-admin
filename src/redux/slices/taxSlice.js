import { createSlice } from "@reduxjs/toolkit";

const taxSlice = createSlice({
  name: "taxSlice",
  initialState: {
    loading: false,
    taxlist: null,
    error: null,
    message: null,
  },
  reducers: {
    getTaxRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getTaxSuccess: (state, action) => {
      state.loading = false;
      state.taxlist = action.payload;
    },
    getTaxFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
      updateTaxRequest: (state) => {
        state.loading = true;
        state.error = null;
        state.message = null;
      },
      updateTaxSuccess: (state, action) => {
        state.loading = false;
        // state.singleTax = action.payload; 
        state.message = action?.payload?.message || "Updated successfully!";
      },
      updateTaxFail: (state, action) => {
        state.loading = false;
        state.error = action.payload;
      },

  },
});

export const {
  getTaxRequest,
  getTaxSuccess,
  getTaxFail,
  updateTaxRequest,
  updateTaxSuccess,
  updateTaxFail,
} = taxSlice.actions;

export default taxSlice.reducer;

import { createSlice } from '@reduxjs/toolkit';

const foodCategorySlice = createSlice({
  name: 'foodCategory',
  initialState: {
    loading: false,
    foodCategory: [],
    categories: [],
    singleFoodCategory: null,
    singleCategory: null,
    error: null,
    message: null,
  },
  reducers: {
    // CREATE
    createFoodCategoryRequest: (state) => {
      state.loading = true;
      state.error = null;
      state.message = null;
    },
    createFoodCategorySuccess: (state) => {
      state.loading = false;
      state.message = 'Food Category created successfully!';
    },
    createFoodCategoryFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },

    // READ (GET ALL)
    getFoodCategoryRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getFoodCategorySuccess: (state, action) => {
      state.loading = false;
      const payload = action.payload;
      const list = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
        ? payload.data
        : Array.isArray(payload?.foodCategory)
        ? payload.foodCategory
        : Array.isArray(payload?.categories)
        ? payload.categories
        : [];
      state.foodCategory = list;
      state.categories = list;
    },
    getFoodCategoryFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },

    // READ (GET ONE)
    getSingleFoodCategoryRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getSingleFoodCategorySuccess: (state, action) => {
      state.loading = false;
      const item = action.payload?.data !== undefined ? action.payload.data : action.payload;
      state.singleFoodCategory = item;
      state.singleCategory = item;
    },
    getSingleFoodCategoryFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },

    // UPDATE
    updateFoodCategoryRequest: (state) => {
      state.loading = true;
      state.error = null;
      state.message = null;
    },
    updateFoodCategorySuccess: (state, action) => {
      state.loading = false;
      state.message = 'Food Category updated successfully!';
    },
    updateFoodCategoryFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },

    // DELETE
    deleteFoodCategoryRequest: (state) => {
      state.loading = true;
      state.error = null;
      state.message = null;
    },
    deleteFoodCategorySuccess: (state, action) => {
      state.loading = false;
      state.message = 'Food Category deleted successfully!';
    },
    deleteFoodCategoryFail: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },

    clearMessages: (state) => {
      state.message = null;
    },
    clearErrors: (state) => {
      state.error = null;
    },
  },
});

export const {
  createFoodCategoryRequest,
  createFoodCategorySuccess,
  createFoodCategoryFail,
  getFoodCategoryRequest,
  getFoodCategorySuccess,
  getFoodCategoryFail,
  getSingleFoodCategoryRequest,
  getSingleFoodCategorySuccess,
  getSingleFoodCategoryFail,
  updateFoodCategoryRequest,
  updateFoodCategorySuccess,
  updateFoodCategoryFail,
  deleteFoodCategoryRequest,
  deleteFoodCategorySuccess,
  deleteFoodCategoryFail,
  clearMessages,
  clearErrors,
} = foodCategorySlice.actions;

export default foodCategorySlice.reducer;

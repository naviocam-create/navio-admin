import {createSlice} from '@reduxjs/toolkit';

const foodSellerSlice = createSlice({
    name: 'foodSeller',
    initialState: {
        loading: false,
        foodSellers: [],
        pagination: [],
        singleFoodSeller: null,
        error: null,
        message: null,
    },
    reducers: {
        // CREATE
        createFoodSellerRequest: (state) => {
        state.loading = true;
        state.error = null;
        state.message = null;
        },
        createFoodSellerSuccess: (state, action) => {
        state.loading = false;
        state.foodSellers = [
          action.payload,
          ...(Array.isArray(state.foodSellers) ? state.foodSellers : []),
        ];
        state.message = 'Food Seller created successfully!';
        },
        createFoodSellerFail: (state, action) => {
        state.loading = false;
        state.error = action.payload;
        },
    
        // READ (GET ALL)
        getFoodSellersRequest: (state) => {
        state.loading = true;
        state.error = null;
        },
        getFoodSellersSuccess: (state, action) => {
        state.loading = false;
        state.foodSellers = action.payload.foodSellers;
        state.pagination = action.payload.pagination;
        },
        getFoodSellersFail: (state, action) => {
        state.loading = false;
        state.error = action.payload;
        },
    
        // READ (GET ONE)
        getSingleFoodSellerRequest: (state) => {
        state.loading = true;
        state.error = null;
        },
        getSingleFoodSellerSuccess: (state, action) => {
        state.loading = false;
        state.singleFoodSeller = action.payload;
        },
        getSingleFoodSellerFail: (state, action) => {
        state.loading = false;
        state.error = action.payload;
        },
    
        // UPDATE
        updateFoodSellerRequest: (state) => {
        state.loading = true;
        state.error = null;
        state.message = null;
        },
        updateFoodSellerSuccess: (state, action) => {
          state.loading = false;
          const updated = action.payload;
          if (Array.isArray(updated)) {
            state.foodSellers = updated;
          } else if (updated && (updated.id || updated._id)) {
            const id = updated.id || updated._id;
            state.foodSellers = (Array.isArray(state.foodSellers) ? state.foodSellers : []).map(
              (seller) =>
                (seller.id || seller._id) === id ? { ...seller, ...updated } : seller
            );
            if (
              state.singleFoodSeller &&
              (state.singleFoodSeller.id || state.singleFoodSeller._id) === id
            ) {
              state.singleFoodSeller = { ...state.singleFoodSeller, ...updated };
            }
          }
          state.message = 'Food Seller updated successfully!';
        },
        updateFoodSellerFail: (state, action) => {
        state.loading = false;
        state.error = action.payload;
        },

        // DELETE
        deleteFoodSellerRequest: (state) => {
        state.loading = true;
        state.error = null;
        },
        deleteFoodSellerSuccess: (state, action) => {
        state.loading = false;
        // payload is the deleted seller's id — filter it out of the current
        // list rather than expecting a full replacement list from the caller.
        state.foodSellers = (state.foodSellers || []).filter(
          (seller) => (seller.id || seller._id) !== action.payload
        );
        state.message = 'Food Seller deleted successfully!';
        },
        deleteFoodSellerFail: (state, action) => {
        state.loading = false;
        state.error = action.payload;
        },
    },
});

export const {
    createFoodSellerRequest,
    createFoodSellerSuccess,
    createFoodSellerFail,
    getFoodSellersRequest,
    getFoodSellersSuccess,
    getFoodSellersFail,
    getSingleFoodSellerRequest,
    getSingleFoodSellerSuccess,
    getSingleFoodSellerFail,
    updateFoodSellerRequest,
    updateFoodSellerSuccess,
    updateFoodSellerFail,
    deleteFoodSellerRequest,
    deleteFoodSellerSuccess,
    deleteFoodSellerFail
} = foodSellerSlice.actions;

export default foodSellerSlice.reducer;
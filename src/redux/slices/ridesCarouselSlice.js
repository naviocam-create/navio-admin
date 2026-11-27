import {createSlice} from '@reduxjs/toolkit';

const ridesCarouselSlice = createSlice({
    name: 'ridesCarousel',
    initialState: {
        loading: false,
        ridesCarousel: [],
        error: null,
        message: null,
    },
    reducers: {
        getRidesCarouselRequest: (state) => {
        state.loading = true;
        state.error = null;
        },
        getRidesCarouselSuccess: (state, action) => {
        state.loading = false;
        state.ridesCarousel = action.payload;
        },
        getRidesCarouselFail: (state, action) => {
        state.loading = false;
        state.error = action.payload;
        },

        updateRidesCarouselRequest: (state) => {
        state.loading = true;
        state.error = null;
        state.message = null;
        },
        updateRidesCarouselSuccess: (state, action) => {
        state.loading = false;
        state.ridesCarousel = action.payload;
        state.message = 'Rides Carousel updated successfully!';
        },
        updateRidesCarouselFail: (state, action) => {
        state.loading = false;
        state.error = action.payload;
        },
    },
});

export const {
    getRidesCarouselRequest,
    getRidesCarouselSuccess,
    getRidesCarouselFail,
    updateRidesCarouselRequest,
    updateRidesCarouselSuccess,
    updateRidesCarouselFail
} = ridesCarouselSlice.actions;

export default ridesCarouselSlice.reducer;

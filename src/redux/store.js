import { configureStore } from "@reduxjs/toolkit";
import userReducer from "./slices/userSlice";
import driverReducer from "./slices/driverSlice";
import vehicleReducer from "./slices/vehicleSlice";
import foodCategoryReducer from "./slices/foodCategorySlice";
import moduleReducer from "./slices/moduleSlice";
import loadingReducer from "./slices/loadingSlice";
import foodSellerReducer from "./slices/foodSellerSlice";
import subscriptionReducer from "./slices/subscriptionSlice";
import ridedriverReducer from "./slices/ridedriverSlice";
import coupon from "./slices/couponSlice";
import foodwithreq from "./slices/foodSellerReqSlice";
import riderwithreq from "./slices/riderReqSlice";
import driverwithreq from "./slices/driverReqSlice";
import ridePaymentOptionSlice from './slices/ridePaymentOptionSlice'
import taxSlice from './slices/taxSlice'
import ridesCarouselReducer from './slices/ridesCarouselSlice'

export const store = configureStore({
  reducer: {
    user: userReducer,
    drivers: driverReducer,
    vehicle: vehicleReducer,
    foodCategory: foodCategoryReducer,
    module: moduleReducer,
    loading: loadingReducer,
    foodSellers: foodSellerReducer,
    subscription: subscriptionReducer,
    rideDrivers: ridedriverReducer,
    foodCoupons: coupon,
    foodSellerwithreq: foodwithreq,
    deliverRiderwithreq: riderwithreq,
    driverwithreqwithreq: driverwithreq,
    ridePaymentOption:ridePaymentOptionSlice,
    taxSlice:taxSlice,
    ridesCarousel: ridesCarouselReducer,
  },
});

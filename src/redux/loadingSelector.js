export const selectGlobalLoading = (state) =>
  state.loading.loading ||
  state.foodCategory?.loading ||
  state.foodSellers?.loading ||
  state.drivers?.loading ||
  state.vehicle?.loading ||
  state.module?.loading ||
  state.subscription?.loading ||
  state.user?.loading ||
  state.rideDrivers?.loading ||
  state.foodCoupons?.loading ||
  state.foodSellerwithreq?.loading ||
  state.deliverRiderwithreq?.loading ||
  state.driverwithreqwithreq?.loading ||
  state.ridePaymentOption?.loading ||
  state.taxSlice?.loading ||
  state.ridesCarousel?.loading ||
  false;

// clear loading state action
export const clearLoading = () => (dispatch) => {
  dispatch({ type: "CLEAR_LOADING" });
};

import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";
import { getFoodSellerReqRequest, getFoodSellerReqSuccess, getFoodSellerReqFail, setFoodSellerReqPagination, updateFoodSellerReqRequest, updateFoodSellerReqSuccess, updateFoodSellerReqFail } from "./slices/foodSellerReqSlice";

// page is 0-based here; the backend's is 1-based and takes `limit`.
export const getPendingTransaction = (page = 0, rowsPerPage = 8) => async (dispatch) => {
  try {
    dispatch(getFoodSellerReqRequest());

    const res = await apiCall({ method: "GET", url: "/getPendingTransaction?reqtype=food_seller" ,params: { page: page + 1, limit: rowsPerPage } });
    dispatch(getFoodSellerReqSuccess(res?.data));
    dispatch(setFoodSellerReqPagination(res?.pagination || null));
  } catch (error) {
    const msg = error.message || "Failed to fetch request";
    dispatch(getFoodSellerReqFail(msg));
    toast.error(msg);
  }
};


export const updateTransaction = (id, action) => async (dispatch) => {
  try {
    dispatch(updateFoodSellerReqRequest());

    const res = await apiCall({
      method: "POST",
      url: `/updateTransaction/${id}`,
      data:action
    });

    dispatch(
      updateFoodSellerReqSuccess(res?.data)
    );

    dispatch(getPendingTransaction());

  } catch (error) {
    const msg = error.message || `Failed to update coupon`;
    dispatch(updateFoodSellerReqFail(msg));
    toast.error(msg);
  }
};

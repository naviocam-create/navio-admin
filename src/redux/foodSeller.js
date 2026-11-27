import {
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
  deleteFoodSellerFail,
} from "./slices/foodSellerSlice";
import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";

export const createFoodSeller = (formData) => async (dispatch) => {
  try {
    dispatch(createFoodSellerRequest());

    const data = await apiCall({
      method: "POST",
      url: "/createFoodSeller",
      data: formData,
    });

    const newSeller = data?.data?.newresponse || data?.data || data;
    dispatch(createFoodSellerSuccess(newSeller));
    toast.success("Restaurant created successfully!");
    return newSeller;
  } catch (error) {
    const errorMsg = error.message || "Something went wrong!";
    dispatch(createFoodSellerFail(errorMsg));
    toast.error(errorMsg);
    throw error;
  }
};

export const getAllFoodSellers = (page, rowsPerPage) => async (dispatch) => {
  try {
    dispatch(getFoodSellersRequest());

    const res = await apiCall({
      method: "GET",
      url: "/getAllfoodseller",
      params: { page, rowsPerPage },
    });

    // dispatch(getFoodSellersSuccess(data));
    dispatch(
      getFoodSellersSuccess({
        foodSellers: res.data,
        pagination: res.pagination,
      })
    );
  } catch (error) {
    const errorMsg =
      error.message || "Unable to fetch restaurants";
    dispatch(getFoodSellersFail(errorMsg));
    toast.error(errorMsg);
  }
};

export const getFoodSellerById = (id) => async (dispatch) => {
  try {
    dispatch(getSingleFoodSellerRequest());

    // /getFoodSellerById never existed on the backend (always 404'd) — this
    // now uses the same generic, role-aware profile endpoint the driver
    // popups use, which also computes a real totalEarnings for seller roles.
    const res = await apiCall({
      method: "GET",
      url: `/getProfileById/${id}`,
    });

    dispatch(getSingleFoodSellerSuccess(res.data));
    return res.data;
  } catch (error) {
    const errorMsg = error.message || "Unable to fetch restaurant";
    dispatch(getSingleFoodSellerFail(errorMsg));
    toast.error(errorMsg);
  }
};

export const deleteSellerProfile = (id) => async (dispatch) => {
  try {
    dispatch(deleteFoodSellerRequest());

    await apiCall({
      method: "DELETE",
      url: `/deleteProfile/${id}`,
    });

    dispatch(deleteFoodSellerSuccess(id));
    toast.success("Restaurant deleted successfully!");
  } catch (error) {
    const errorMsg = error.message || "Unable to delete restaurant";
    dispatch(deleteFoodSellerFail(errorMsg));
    toast.error(errorMsg);
  }
};

export const updateStatus = (id, status) => async (dispatch) => {
  try {
    dispatch(updateFoodSellerRequest());

    const res = await apiCall({
      method: "POST",
      url: `/updateStatus/${id}`,
      data: { verified: status },
    });

    const updatedSeller =
      res?.data?.newresponse || res?.data || { _id: id, id, status };
    dispatch(updateFoodSellerSuccess(updatedSeller));
    toast.success(
      status === "VERIFIED"
        ? "Restaurant verified successfully!"
        : "Restaurant suspended successfully!"
    );
    return updatedSeller;
  } catch (error) {
    const errorMsg = error.message || "Something went wrong!";
    dispatch(updateFoodSellerFail(errorMsg));
    toast.error(errorMsg);
    throw error;
  }
};


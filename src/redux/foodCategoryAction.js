import { apiCall } from "@/lib/apiCall";
import {
  createFoodCategoryRequest,
  createFoodCategorySuccess,
  createFoodCategoryFail,
  getFoodCategoryRequest,
  getFoodCategorySuccess,
  getFoodCategoryFail,
  deleteFoodCategoryRequest,
  deleteFoodCategorySuccess,
  deleteFoodCategoryFail,
  updateFoodCategoryRequest,
  updateFoodCategorySuccess,
  updateFoodCategoryFail,
  getSingleFoodCategorySuccess,
  getSingleFoodCategoryRequest,
  getSingleFoodCategoryFail,
} from "./slices/foodCategorySlice";

import { toast } from "react-toastify";

export const createFoodCategory = (formData) => async (dispatch) => {
  try {
    dispatch(createFoodCategoryRequest());

    const res = await apiCall({
      method: "POST",
      url: "/createFoodCategory",
      data: formData,
    });

    dispatch(createFoodCategorySuccess(res?.data));
    return res;
  } catch (error) {
    const errorMsg = error.message || "Something went wrong!";
    dispatch(createFoodCategoryFail(errorMsg));
    toast.error(errorMsg);
    throw error;
  }
};

export const getAllFoodCategories = () => async (dispatch) => {
  try {
    dispatch(getFoodCategoryRequest());

    const res = await apiCall({
      method: "GET",
      url: "/getFoodCategory",
    });

    const payload = Array.isArray(res)
      ? res
      : res?.data !== undefined
      ? res.data
      : res;

    dispatch(getFoodCategorySuccess(payload));
    return res;
  } catch (error) {
    const errorMsg =
      error.message || "Unable to fetch Food Categories";
    dispatch(getFoodCategoryFail(errorMsg));
    toast.error(errorMsg);
    throw error;
  }
};

export const getFoodCategoryById = (id) => async (dispatch) => {
  try {
    dispatch(getSingleFoodCategoryRequest());

    const res = await apiCall({
      method: "GET",
      url: `/getFoodCategoryById/${id}`,
    });

    dispatch(getSingleFoodCategorySuccess(res?.data));
    return res;
  } catch (error) {
    const errorMsg =
      error.message || "Failed to fetch Food Category details";
    dispatch(getSingleFoodCategoryFail(errorMsg));
    throw error;
  }
};

export const deleteFoodCategoryById = (id) => async (dispatch) => {
  try {
    dispatch(deleteFoodCategoryRequest());

    const res = await apiCall({
      method: "DELETE",
      url: `/deleteFoodCategory/${id}`,
    });

    dispatch(deleteFoodCategorySuccess(res));
    return res;
  } catch (error) {
    const errorMsg =
      error.message || "Failed to delete Food Category";
    dispatch(deleteFoodCategoryFail(errorMsg));
    toast.error(errorMsg);
    throw error;
  }
};

export const updateFoodCategory = (id, formData) => async (dispatch) => {
  try {
    dispatch(updateFoodCategoryRequest());

    const res = await apiCall({
      method: "POST",
      url: `/updateFoodCategory/${id}`,
      data: formData,
    });

    dispatch(updateFoodCategorySuccess(res?.data));
    return res;
  } catch (error) {
    const errorMsg =
      error.message || "Failed to update Food Category";
    dispatch(updateFoodCategoryFail(errorMsg));
    toast.error(errorMsg);
    throw error;
  }
};

export const clearFoodCategoryErrors = () => async (dispatch) => {
  dispatch({ type: "clearErrors" });
};

export const clearFoodCategoryMessages = () => async (dispatch) => {
  dispatch({ type: "clearMessages" });
};

export const clearFoodCategory = () => async (dispatch) => {
  dispatch({ type: "clearFoodCategory" });
};

export const clearFoodCategoryState = () => async (dispatch) => {
  dispatch({ type: "clearFoodCategoryState" });
};

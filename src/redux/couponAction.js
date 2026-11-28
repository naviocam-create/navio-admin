import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";
import { createCouponFail, createCouponRequest, createCouponSuccess, deleteCouponFail, deleteCouponRequest, deleteCouponSuccess, getCouponFail, getCouponRequest, getCouponSuccess, updateCouponFail, updateCouponRequest, updateCouponSuccess } from "./slices/couponSlice";

export const fetchAllCoupons = (serviceOrParams) => async (dispatch) => {
  try {
    dispatch(getCouponRequest());

    let query = "";
    if (typeof serviceOrParams === "string" && serviceOrParams.trim()) {
      query = `?service=${encodeURIComponent(serviceOrParams.trim())}`;
    } else if (serviceOrParams && typeof serviceOrParams === "object" && serviceOrParams.service) {
      query = `?service=${encodeURIComponent(serviceOrParams.service)}`;
    }

    const res = await apiCall({ method: "GET", url: `/getallcoupon${query}` });
    dispatch(getCouponSuccess(res?.data));
  } catch (error) {
    const msg = error.message || "Failed to fetch coupons";
    dispatch(getCouponFail(msg));
    toast.error(msg);
  }
};


export const createcoupon = (payload) => async (dispatch) => {
  try {
    dispatch(createCouponRequest());

    const res = await apiCall({
      method: "POST",
      url: `/postcoupon`,
      data: payload,
    });

    dispatch(createCouponSuccess(res.data));
    return res;
  } catch (error) {
    const msg = error.message || "Failed to fetch coupon details";
    dispatch(createCouponFail(msg));
    toast.error(msg);
    throw error;
  }
};

export const updateCoupon = (id, action) => async (dispatch) => {
  try {
    dispatch(updateCouponRequest());

    const res = await apiCall({
      method: "PUT",
      url: `/updatecoupon/${id}`,
      data: action,
    });

    dispatch(
      updateCouponSuccess(res?.data)
    );
    return res;
  } catch (error) {
    const msg = error.message || `Failed to update coupon`;
    dispatch(updateCouponFail(msg));
    toast.error(msg);
    throw error;
  }
};

export const deleteCoupon = (id) => async (dispatch) => {
  try {
    dispatch(deleteCouponRequest());

    const res = await apiCall({
      method: "DELETE",
      url: `/deletecoupon/${id}`,
    });

    dispatch(deleteCouponSuccess(id));
    return res;
  } catch (error) {
    const msg = error.message || "Failed to delete coupon";
    dispatch(deleteCouponFail(msg));
    toast.error(msg);
    throw error;
  }
};

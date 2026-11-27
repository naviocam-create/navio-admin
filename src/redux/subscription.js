import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";
import {
  createSubscriptionRequest,
  createSubscriptionSuccess,
  createSubscriptionFail,
  getSubscriptionRequest,
  getSubscriptionSuccess,
  getSubscriptionFail,
  getSingleSubscriptionRequest,
  getSingleSubscriptionSuccess,
  getSingleSubscriptionFail,
  deleteSubscriptionRequest,
  deleteSubscriptionSuccess,
  deleteSubscriptionFail,
  clearErrors,
  clearMessages,
  updateSubscriptionSuccess,
} from "./slices/subscriptionSlice";

export const createSubscription = (formData) => async (dispatch) => {
  try {
    dispatch(createSubscriptionRequest());

    const data = await apiCall({
      method: "POST",
      url: "/createSubscription",
      data: formData,
    });

    dispatch(createSubscriptionSuccess(data.data.newresponse));
    toast.success("Subscription created successfully!");
  } catch (error) {
    const errorMsg = error.message || "Something went wrong!";
    dispatch(createSubscriptionFail(errorMsg));
    toast.error(errorMsg);
  }
};
export const getAllSubscriptions = () => async (dispatch) => {
  try {
    dispatch(getSubscriptionRequest());

    const { data } = await apiCall({
      method: "GET",
      url: "/getSubscription",
    });

    dispatch(getSubscriptionSuccess(data));
  } catch (error) {
    const errorMsg =
      error.message || "Unable to fetch subscriptions";
    dispatch(getSubscriptionFail(errorMsg));
    toast.error(errorMsg);
  }
};

export const getSubscriptionById = (id) => async (dispatch) => {
  try {
    dispatch(getSingleSubscriptionRequest());

    const { data } = await apiCall({
      method: "GET",
      url: `/getSubscriptionById/${id}`,
    });

    dispatch(getSingleSubscriptionSuccess(data));
  } catch (error) {
    const errorMsg =
      error.message || "Failed to fetch subscription details";
    dispatch(getSingleSubscriptionFail(errorMsg));
  }
};

export const deleteSubscriptionById = (id) => async (dispatch) => {
  try {
    dispatch(deleteSubscriptionRequest());

    const { data } = await apiCall({
      method: "DELETE",
      url: `/deleteSubscription/${id}`,
    });

    dispatch(deleteSubscriptionSuccess(data));
  } catch (error) {
    const errMsg =
      error.message || "Failed to delete subscription";
    dispatch(deleteSubscriptionFail(errMsg));
  }
};

export const updateSubscription = (id, updateData) => async (dispatch) => {
  try {
    dispatch(createSubscriptionRequest());

    const { data } = await apiCall({
      method: "PUT",
      url: `/updateSubscription/${id}`,
      data: updateData,
    });

    dispatch(updateSubscriptionSuccess(data));
    toast.success("Subscription updated successfully!");
  } catch (error) {
    const errorMsg = error.message || "Something went wrong!";
    dispatch(createSubscriptionFail(errorMsg));
    toast.error(errorMsg);
  }
};

export const changeSubscriptionStatus = (id, status) => async (dispatch) => {
  try {
    dispatch(createSubscriptionRequest());

    const { data } = await apiCall({
      method: "PATCH",
      url: "/changestatus" + `/${id}`,
      data: { status },
    });

    dispatch(updateSubscriptionSuccess());
    toast.success("Subscription status updated successfully!");
  } catch (error) {
    const errorMsg = error.message || "Something went wrong!";
    dispatch(createSubscriptionFail(errorMsg));
    toast.error(errorMsg);
  }
};

export const changeAllSubscriptionsStatus = (status) => async (dispatch) => {
  try {
    dispatch(createSubscriptionRequest());

    // Make API call
    const { data } = await apiCall({
      method: "POST",
      url: "/changeAllStatus",  // Ensure this URL matches your backend route
      data: { status },  // Pass status in the body
    });

    dispatch(updateSubscriptionSuccess(data));  // Dispatch success action
    toast.success("Subscription status updated successfully!");  // Show success toast
  } catch (error) {
    const errorMsg = error.message || "Something went wrong!";
    dispatch(createSubscriptionFail(errorMsg));  // Dispatch fail action
    toast.error(errorMsg);  // Show error toast
  }
};


export const clearSubscriptionErrors = () => async (dispatch) => {
  dispatch(clearErrors());
};
export const clearSubscriptionMessages = () => async (dispatch) => {
  dispatch(clearMessages());
};

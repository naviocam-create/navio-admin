import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";
import { 
  createRidePaymentOptionFail, 
  createRidePaymentOptionRequest, 
  createRidePaymentOptionSuccess, 
  getRidePaymentOptionFail, 
  getRidePaymentOptionRequest, 
  getRidePaymentOptionSuccess, 
  updateRidePaymentOptionFail, 
  updateRidePaymentOptionRequest, 
  updateRidePaymentOptionSuccess
} from "./slices/ridePaymentOptionSlice";

export const getRidePaymentOption = () => async (dispatch) => {
  try {
    dispatch(getRidePaymentOptionRequest());

    const res = await apiCall({ method: "GET", url: `/getRidePaymentOption` });
    console.log(res)
    dispatch(getRidePaymentOptionSuccess(res?.data?.ridePaymentOption[0]));
  } catch (error) {
    const msg = error.message || "Failed to fetch payment options";
    dispatch(getRidePaymentOptionFail(msg));
    toast.error(msg);
  }
};

export const createRidePaymentOption = (action) => async (dispatch) => {
  try {
    dispatch(createRidePaymentOptionRequest());

    const res = await apiCall({
      method: "POST",
      url: `/createRidePaymentOption`,
      data: action
    });

    dispatch(
      createRidePaymentOptionSuccess(res?.data?.ridePaymentOption)
    );

    dispatch(getRidePaymentOption());

    return res;

  } catch (error) {
    const msg = error.message || `Failed to create payment options`;
    dispatch(createRidePaymentOptionFail(msg));
    toast.error(msg);
    throw error;
  }
};

export const updateRidePaymentOption = (action) => async (dispatch) => {
  try {
    dispatch(updateRidePaymentOptionRequest());

    const res = await apiCall({
      method: "POST",
      url: `/updateRidePaymentOption`,
      data: action
    });

    dispatch(
      updateRidePaymentOptionSuccess(res?.data?.ridePaymentOption)
    );

    dispatch(getRidePaymentOption());

    return res;

  } catch (error) {
    const msg = error.message || `Failed to update payment options`;
    dispatch(updateRidePaymentOptionFail(msg));
    toast.error(msg);
    throw error;
  }
}; 
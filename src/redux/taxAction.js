import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";
import { getTaxRequest, getTaxSuccess, getTaxFail, updateTaxRequest, updateTaxSuccess, updateTaxFail } from "./slices/taxSlice";

export const getTaxRate = () => async (dispatch) => {
  try {
    dispatch(getTaxRequest());

    const res = await apiCall({ method: "GET", url: "/getTax" });
    console.log(res)
    if (res?.data&&res?.data?.length>0) {
    dispatch(getTaxSuccess(res?.data[0]));
    }
  } catch (error) {
    const msg = error.message || "Failed to fetch request";
    dispatch(getTaxFail(msg));
    toast.error(msg);
  }
};


export const updateTaxRate = (action) => async (dispatch) => {
  try {
    dispatch(updateTaxRequest());

    const res = await apiCall({
      method: "POST",
      url: `/addOrUpdateTax`,
      data:action
    });

    dispatch(
      updateTaxSuccess(res)
    );

    dispatch(getTaxRate());
return res
  } catch (error) {
    const msg = error.message || `Failed to update tax`;
    dispatch(updateTaxFail(msg));
    toast.error(msg);
  }
};

export const getDeliveryFee = () => async () => {
  try {
    return await apiCall({ method: "GET", url: "/getDeliveryFee" });
  } catch (error) {
    throw error;
  }
};

export const updateDeliveryFee = (data) => async (dispatch) => {
  try {
    dispatch(updateTaxRequest());
    const res = await apiCall({
      method: "POST",
      url: `/addOrUpdateDeliveryFee`,
      data,
    });
    dispatch(updateTaxSuccess(res));
    dispatch(getTaxRate());
    return res;
  } catch (error) {
    const msg = error.message || "Failed to update delivery fee configuration";
    dispatch(updateTaxFail(msg));
    toast.error(msg);
    throw error;
  }
};


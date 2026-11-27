import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";
import { getDeliRiderReqRequest, getDeliRiderReqSuccess, getDeliRiderReqFail, setDeliRiderReqPagination, updateDeliRiderReqRequest, updateDeliRiderReqSuccess, updateDeliRiderReqFail } from "./slices/riderReqSlice";

// page is 0-based here; the backend's is 1-based and takes `limit`.
export const getRiderPendingTransaction = (page = 0, rowsPerPage = 8) => async (dispatch) => {
  try {
    dispatch(getDeliRiderReqRequest());

    const res = await apiCall({ method: "GET", url: "/getPendingTransaction?reqtype=delivery_rider" ,params: { page: page + 1, limit: rowsPerPage } });
    dispatch(getDeliRiderReqSuccess(res?.data));
    dispatch(setDeliRiderReqPagination(res?.pagination || null));
  } catch (error) {
    const msg = error.message || "Failed to fetch request";
    dispatch(getDeliRiderReqFail(msg));
    toast.error(msg);
  }
};


export const updatedriverTransaction = (id, action) => async (dispatch) => {
  try {
    dispatch(updateDeliRiderReqRequest());

    const res = await apiCall({
      method: "POST",
      url: `/updateTransaction/${id}`,
      data:action
    });

    dispatch(
      updateDeliRiderReqSuccess(res?.data)
    );

    dispatch(getRiderPendingTransaction());

  } catch (error) {
    const msg = error.message || `Failed to update transaction`;
    dispatch(updateDeliRiderReqFail(msg));
    toast.error(msg);
  }
};

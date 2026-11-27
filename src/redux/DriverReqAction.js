import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";
import { getDriverReqRequest, getDriverReqSuccess, updateDriverReqRequest, updateDriverReqSuccess } from "./slices/driverReqSlice";

export const getDriverPendingTransaction = (page, rowsPerPage) => async (dispatch) => {
  try {
    dispatch(getDriverReqRequest());

    const res = await apiCall({ method: "GET", url: "/getPendingTransaction?reqtype=driver" ,params: { page, rowsPerPage } });
    console.log(res)
    dispatch(getDriverReqSuccess(res?.data));
  } catch (error) {
    const msg = error.message || "Failed to fetch request";
    dispatch(getDriverReqFail(msg));
    toast.error(msg);
  }
};


export const updatedriverTransaction = (id, action) => async (dispatch) => {
  try {
    dispatch(updateDriverReqRequest());

    const res = await apiCall({
      method: "POST",
      url: `/updateTransaction/${id}`,
      data:action
    });

    dispatch(
      updateDriverReqSuccess(res?.data)
    );

    dispatch(getDriverPendingTransaction());

  } catch (error) {
    const msg = error.message || `Failed to update transaction`;
    dispatch(updateDriverReqFail(msg));
    toast.error(msg);
  }
};

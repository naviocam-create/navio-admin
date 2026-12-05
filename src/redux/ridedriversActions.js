import {
  deleteDriverSuccess,
  getDriverDetailsFail,
  getDriverDetailsRequest,
  getDriverDetailsSuccess,
  getDriversFail,
  getDriversRequest,
  getDriversSuccess,
  updateDriverStatusInStore,
} from "./slices/ridedriverSlice";
import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";

export const fetchAllRideDrivers = (page, rowsPerPage) => async (dispatch) => {
  try {
    dispatch(getDriversRequest());

    const res = await apiCall({ method: "GET", url: "/getDeliveryRider", params: { page, rowsPerPage } });

    const processedDrivers = res.data.map((driver) => ({
      ...driver,
      id: driver.id || driver._id,
      status: driver.status || "PENDING",
    }));

    dispatch(getDriversSuccess({
      drivers: processedDrivers,
      pagination: res.pagination,
    }));
  } catch (error) {
    const msg = error.message || "Failed to fetch drivers";
    dispatch(getDriversFail(msg));
    toast.error(msg);
  }
};

export const verifyRideDriver = (driverId) => async (dispatch) => {
  try {
    dispatch(getDriversRequest());

    const res = await apiCall({
      method: "POST",
      url: `/verifyDriver/${driverId}`,
      data: { verified: "VERIFIED" },
    });

    await dispatch(fetchAllRideDrivers());
    toast.success("Driver verified successfully");
    return res;
  } catch (error) {
    const msg = error.message || "Failed to verify driver";
    dispatch(getDriversFail(msg));
    if (error.response?.status !== 403 && error.status !== 403) {
      toast.error(msg);
    }
    throw error;
  }
};

export const fetchRideDriverDetails = (id) => async (dispatch) => {
  try {
    dispatch(getDriverDetailsRequest());

    const res = await apiCall({
      method: "GET",
      url: `/getProfileById/${id}`,
    });

    dispatch(getDriverDetailsSuccess(res.data));
  } catch (error) {
    const msg = error.message || "Failed to fetch driver details";
    dispatch(getDriverDetailsFail(msg));
    toast.error(msg);
  }
};

export const updateRideDriverStatus = (id, action) => async (dispatch) => {
  try {
    dispatch(getDriversRequest());

    const res = await apiCall({
      method: "POST",
      url: `/verifyDriver/${id}`,
      data: {
        verified: action === "verify" ? "VERIFIED" : "SUSPENDED",
      },
    });

    dispatch(
      updateDriverStatusInStore({
        id,
        status: res.data?.status || (action === "verify" ? "VERIFIED" : "SUSPENDED"),
      })
    );

    dispatch(fetchAllRideDrivers());

    toast.success(
      action === "verify" ? "Driver verified successfully" : "Driver suspended"
    );
    return res;
  } catch (error) {
    const msg = error.message || `Failed to ${action} driver`;
    dispatch(getDriversFail(msg));
    if (error.response?.status !== 403 && error.status !== 403) {
      toast.error(msg);
    }
    throw error;
  }
};

export const deleteRideDriverProfile = (id) => async (dispatch) => {
  try {
    dispatch(getDriversRequest());

    await apiCall({
      method: "DELETE",
      url: `/deleteProfile/${id}`,
    });

    dispatch(deleteDriverSuccess(id));
    toast.success("Driver deleted successfully");
  } catch (error) {
    const msg = error.message || "Failed to delete driver profile";
    dispatch(getDriversFail(msg));
    toast.error(msg);
  }
};

export { createDriver } from "./driversActions";

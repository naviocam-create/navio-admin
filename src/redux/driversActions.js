import {
  deleteDriverSuccess,
  getDriverDetailsFail,
  getDriverDetailsRequest,
  getDriverDetailsSuccess,
  getDriversFail,
  getDriversRequest,
  getDriversSuccess,
  updateDriverStatusInStore,
} from "./slices/driverSlice";
import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";

export const fetchAllDrivers = (page, rowsPerPage) => async (dispatch) => {
  try {
    dispatch(getDriversRequest());

    const res = await apiCall({ method: "GET", url: "/getAllDriver", params: { page, rowsPerPage } });

    console.log('rider ka driver',res)

    const processedDrivers = res.data.map((driver) => ({
      ...driver,
      id: driver.id || driver._id,
      status: driver.status || "PENDING",
    }));

    dispatch(getDriversSuccess({
      drivers: processedDrivers,
      pagination: res.pagination,
      stats: res.stats,
    }));
  } catch (error) {
    const msg = error.message || "Failed to fetch drivers";
    dispatch(getDriversFail(msg));
    toast.error(msg);
  }
};

export const verifyDriver = (driverId) => async (dispatch) => {
  try {
    dispatch(getDriversRequest());

    const res = await apiCall({
      method: "POST",
      url: `/verifyDriver/${driverId}`,
      data: { verified: "VERIFIED" },
    });

    await dispatch(fetchAllDrivers());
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

export const fetchDriverDetails = (id) => async (dispatch) => {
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

export const updateDriverStatus = (id, action) => async (dispatch) => {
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

    dispatch(fetchAllDrivers());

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

export const deleteDriverProfile = (id) => async (dispatch) => {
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

export const createDriver = (formData) => async (dispatch) => {
  try {
    const data = await apiCall({
      method: "POST",
      url: "/createDriver",
      data: formData,
    });

    const newDriver = data?.data?.newresponse || data?.data || data;
    toast.success("Driver created successfully!");
    return newDriver;
  } catch (error) {
    const errorMsg = error.message || "Failed to create driver";
    toast.error(errorMsg);
    throw error;
  }
};

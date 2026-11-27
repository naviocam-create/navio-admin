import { apiCall } from "@/lib/apiCall";
import { toast } from "react-toastify";

import { createTruckFail, createTruckRequest, createTruckSuccess, deleteTruckFail, deleteTruckRequest, deleteTruckSuccess, getSingleTruckRequest, getSingleTruckSuccess, getTruckFail, getTruckRequest, getTruckSuccess, updateTruckFail, updateTruckRequest, updateTruckSuccess } from "./slices/vehicleSlice";

export const createTruck = (formData) => async (dispatch) => {
  try {
    dispatch(createTruckRequest());

    const res = await apiCall({
      method: "POST",
      url: "/posttrucktype",
      data: formData,
    });

    dispatch(createTruckSuccess(res?.data?.newresponse || res?.data));
    toast.success("Vehicle created successfuly!");
    return res;
  } catch (error) {
    const errorMsg = error.message || "Something went wrong!";
    dispatch(createTruckFail(errorMsg));
    toast.error(errorMsg);
    throw error;
  }
};

export const getAllTrucks = (params = { admin: true }) => async (dispatch) => {
  try {
    dispatch(getTruckRequest());

    const res = await apiCall({
      method: "GET",
      url: "/getalltrucktype",
      params,
    });

    dispatch(getTruckSuccess(res?.data));
    return res;
  } catch (error) {
    const errorMsg = error.message || "Unable to fetch Vehicle";
    dispatch(getTruckFail(errorMsg));
    toast.error(errorMsg);
    throw error;
  }
};

export const getTruckById = (id) => async (dispatch) => {
  try {
    dispatch(getSingleTruckRequest());

    const res = await apiCall({
      method: "GET",
      url: `/gettrucktype/${id}`,
    });

    dispatch(getSingleTruckSuccess(res));
    return res;
  } catch (error) {
    const errorMsg = error.message || "Failed to fetch Vehicle details";
    dispatch(getSingleTruckFail(errorMsg));
    throw error;
  }
};

export const deleteTruckById = (id) => async (dispatch) => {
  try {
    dispatch(deleteTruckRequest());

    const res = await apiCall({
      method: "DELETE",
      url: `/deletetrucktype/${id}`,
    });

    dispatch(deleteTruckSuccess(res?.data?.message || res?.message));
    return res;
  } catch (error) {
    const errMsg = error.message || "Failed to delete Vehicle";
    dispatch(deleteTruckFail(errMsg));
    throw error;
  }
};

export const updateTruck = (id, updateData) => async (dispatch) => {
  try {
    dispatch(updateTruckRequest());

    const res = await apiCall({
      method: "PUT",
      url: `/updatetrucktype/${id}`,
      data: updateData,
    });

    dispatch(updateTruckSuccess(res?.data?.newresponse || res?.data));
    toast.success(res?.data?.message || res?.message || "Vehicle updated successfully!");
    return res;
  } catch (error) {
    const errorMsg = error.message || "Something went wrong";
    dispatch(updateTruckFail(errorMsg));
    toast.error(errorMsg);
    throw error;
  }
};
import {
  getRidesCarouselRequest,
  getRidesCarouselSuccess,
  getRidesCarouselFail,
  updateRidesCarouselRequest,
  updateRidesCarouselSuccess,
  updateRidesCarouselFail,
} from "./slices/ridesCarouselSlice";
import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";

export const getRidesCarousel = () => async (dispatch) => {
  try {
    dispatch(getRidesCarouselRequest());

    const res = await apiCall({
      method: "GET",
      url: "/getRidesCarousel",
    });

    dispatch(getRidesCarouselSuccess(res.ridescarousel));
  } catch (error) {
    const errorMsg =
      error.message || "Unable to fetch Rides Carousel";
    dispatch(getRidesCarouselFail(errorMsg));
    toast.error(errorMsg);
  }
};

export const updateRidesCarousel = (data) => async (dispatch) => {
  try {
    dispatch(updateRidesCarouselRequest());

    const res = await apiCall({
      method: "POST",
      url: "/updateRidesCarousel",
      data,
    });

    dispatch(updateRidesCarouselSuccess(res.ridescarousel));
    toast.success("Rides Carousel updated successfully!");
  } catch (error) {
    const errorMsg =
      error.message || "Unable to update Rides Carousel";
    dispatch(updateRidesCarouselFail(errorMsg));
    toast.error(errorMsg);
  }
};

export const uploadimage = (data) => async (dispatch) => {
  try {
    const res = await apiCall({
      method: "POST",
      url: "/user/fileupload",
      data,
    });
    return res;
  } catch (error) {
    throw error;
  }
};

import { toast } from "react-toastify";
import Cookies from "js-cookie";
import {
  loginFail,
  loginRequest,
  loginSuccess,
  logoutSuccess,
  otpSent,
  otpVerifyRequest,
  setAdminProfile as setAdminProfileSlice,
} from "./slices/userSlice";
import { setSelectedModule } from "./slices/moduleSlice";
import { apiCall } from "@/lib/apiCall";
import { getStoredAuthToken } from "@/lib/axiosInstance";

const persistToken = (token) => {
  if (!token) return;
  const isHttps =
    typeof window !== "undefined" && window.location.protocol === "https:";
  Cookies.set("accesstoken", token, {
    expires: 7,
    secure: isHttps,
    sameSite: "Lax",
  });
  localStorage.setItem("accessToken", token);
};

export const loginUser = (userData) => async (dispatch) => {
  try {
    dispatch(loginRequest());

    const { data } = await apiCall({
      method: "POST",
      url: "/login",
      data: userData,
    });

    console.log("Login response:", data);

    // Admin accounts stop here — /login only verified the password and
    // emailed an OTP, no token yet. verifyAdminLoginOtp finishes the job.
    if (data?.otpRequired) {
      dispatch(otpSent({ userId: data.userId, email: data.email }));
      toast.success("We emailed you a verification code.");
      return;
    }

    dispatch(loginSuccess(data));
    persistToken(data.token);
    toast.success("Login Successfully!");
  } catch (error) {
    console.log(error.message);
    dispatch(loginFail(error.message));
    toast.error(error.message || "Login failed");
  }
};

export const verifyAdminLoginOtp = ({ userId, otp }) => async (dispatch) => {
  try {
    dispatch(otpVerifyRequest());

    const { data } = await apiCall({
      method: "POST",
      url: "/verifyAdminLoginOtp",
      data: { userId, otp },
    });

    dispatch(loginSuccess(data));
    persistToken(data.token);
    toast.success("Login Successfully!");
  } catch (error) {
    console.log(error.message);
    dispatch(loginFail(error.message));
    toast.error(error.message || "Invalid code");
  }
};

export const checkUserAuth = () => (dispatch) => {
  const token = getStoredAuthToken();

  if (token) {
    dispatch(loginSuccess({ token }));
  } else {
    dispatch(loginFail("No valid session found"));
  }
};

export const setAdminProfile = (profile) => (dispatch) => {
  if (typeof window !== "undefined") {
    if (profile) {
      try {
        localStorage.setItem("adminProfile", JSON.stringify(profile));
      } catch (e) {
        // ignore
      }
    } else {
      localStorage.removeItem("adminProfile");
    }
  }
  dispatch(setAdminProfileSlice(profile));
};

export const logoutUser = () => async (dispatch) => {
  try {
    if (typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("token");
      localStorage.removeItem("selectedModule");
      localStorage.removeItem("adminProfile");
      sessionStorage.clear();
      Cookies.remove("accesstoken", { path: "/" });
      Cookies.remove("accesstoken");
      Cookies.remove("token", { path: "/" });
      Cookies.remove("token");
      document.cookie = "accesstoken=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    }
    dispatch(setSelectedModule(null));
    dispatch(logoutSuccess());
    toast.success("Logout Successfully!");
  } catch (error) {
    console.log(error);
  }
};

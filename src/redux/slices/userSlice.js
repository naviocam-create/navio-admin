import { createSlice } from "@reduxjs/toolkit";
import Cookies from "js-cookie";

const getInitialAuth = () => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("accessToken") || Cookies.get("accesstoken");
    if (token) {
      try {
        if (!localStorage.getItem("accessToken")) {
          localStorage.setItem("accessToken", token);
        }
        if (!Cookies.get("accesstoken")) {
          Cookies.set("accesstoken", token, {
            expires: 7,
            secure: true,
            sameSite: "Strict",
          });
        }
      } catch (e) {
        console.error("Error syncing auth tokens:", e);
      }
      return true;
    }
  }
  return false;
};

const getInitialProfile = () => {
  if (typeof window !== "undefined") {
    try {
      const p = localStorage.getItem("adminProfile");
      if (p) return JSON.parse(p);
    } catch (e) {
      // ignore
    }
  }
  return null;
};

const userSlice = createSlice({
  name: "user",
  initialState: {
    loading: false,
    isAuthenticated: getInitialAuth(),
    user: null,
    profile: getInitialProfile(),
    error: null,
    message: null,
    // Admin login is two-step: email+password, then an emailed OTP. These
    // track the in-between state — set once step 1 succeeds, cleared once
    // step 2 succeeds (loginSuccess) or the admin backs out (resetOtp).
    otpRequired: false,
    otpUserId: null,
    otpEmail: null,
  },
  reducers: {
    loginRequest: (state) => {
      state.loading = true;
      state.isAuthenticated = false;
      state.otpRequired = false;
      state.otpUserId = null;
      state.otpEmail = null;
    },
    // Step 1 (email+password) succeeded — an OTP was emailed, not logged in
    // yet. Deliberately does NOT touch `loading`'s sibling verify request.
    otpSent: (state, action) => {
      state.loading = false;
      state.error = null;
      state.otpRequired = true;
      state.otpUserId = action.payload.userId;
      state.otpEmail = action.payload.email;
    },
    // Submitting the OTP itself — kept separate from loginRequest so it
    // doesn't reset otpRequired/otpUserId back to the login form while the
    // verify call is in flight.
    otpVerifyRequest: (state) => {
      state.loading = true;
    },
    resetOtp: (state) => {
      state.loading = false;
      state.otpRequired = false;
      state.otpUserId = null;
      state.otpEmail = null;
      state.error = null;
    },
    loginSuccess: (state, action) => {
      state.loading = false;
      state.isAuthenticated = true;
      state.user = action.payload.type;
      state.message = "Login successfully!";
      state.error = null;
      state.otpRequired = false;
      state.otpUserId = null;
      state.otpEmail = null;
    },
    loginFail: (state, action) => {
      state.loading = false;
      state.isAuthenticated = false;
      state.user = null;
      state.error = action.payload;
    },
    logoutSuccess: (state) => {
      state.loading = false;
      state.isAuthenticated = false;
      state.user = null;
      state.profile = null;
      state.error = null;
      state.message = "Logout successfully!";
    },
    setAdminProfile: (state, action) => {
      state.profile = action.payload;
    },
    clearErrors: (state) => {
      state.error = null;
    },
    clearMessages: (state) => {
      state.message = null;
    },
    checkAuthStatus: (state, action) => {
      state.isAuthenticated = action.payload;
    },
  },
});

export const {
  loginRequest,
  otpSent,
  otpVerifyRequest,
  resetOtp,
  loginSuccess,
  loginFail,
  setAdminProfile,
  checkAuthStatus,
  clearErrors,
  clearMessages,
  logoutSuccess,
} = userSlice.actions;
export default userSlice.reducer;

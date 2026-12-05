import axios from "axios";
import Cookies from "js-cookie";
import { customSwal } from "@/Components/ConfirmModal";

const ConstantsUrl = process.env.NEXT_PUBLIC_API_URL || "https://staging.navio.cam/v1/api";

export const getStoredAuthToken = () => {
  if (typeof window === "undefined") return null;
  let token =
    localStorage.getItem("accessToken") ||
    localStorage.getItem("token") ||
    Cookies.get("accesstoken") ||
    Cookies.get("token");

  if (!token) return null;
  token = String(token).trim();

  // Strip outer quotes if JSON stringified
  if (
    (token.startsWith('"') && token.endsWith('"')) ||
    (token.startsWith("'") && token.endsWith("'"))
  ) {
    token = token.slice(1, -1).trim();
  }

  // Strip existing jwt or bearer prefix if present in storage
  token = token.replace(/^(jwt|bearer)\s+/i, "").trim();
  return token || null;
};

const axiosInstance = axios.create({
  baseURL: ConstantsUrl,
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = getStoredAuthToken();
    if (token) {
      const authHeader = `jwt ${token}`;
      if (config.headers?.set) {
        config.headers.set("Authorization", authHeader);
      } else {
        config.headers = config.headers || {};
        config.headers.Authorization = authHeader;
      }
    }
    return config;
  },
  (error) => Promise.reject(error),
);

let isShowing403Modal = false;

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== "undefined") {
      const status = error?.response?.status;

      // 401 Unauthorized: token expired or invalid -> log out
      if (status === 401) {
        const currentToken = getStoredAuthToken();
        const path = window.location.pathname;
        if (
          currentToken &&
          (path.startsWith("/dashboard") ||
            path.startsWith("/modules") ||
            path.startsWith("/profile"))
        ) {
          localStorage.removeItem("accessToken");
          localStorage.removeItem("token");
          Cookies.remove("accesstoken");
          Cookies.remove("token");
          window.location.href = "/";
        }
      }

      // 403 Forbidden: staff member lacks permission -> show unauthorized popup without logging out
      if (status === 403) {
        if (!isShowing403Modal) {
          isShowing403Modal = true;
          const serverMsg =
            error?.response?.data?.message ||
            "You are not authorized to do it.";

          const text =
            serverMsg.includes("Missing required privilege") ||
              serverMsg.includes("Access Denied") ||
              serverMsg.includes("not authorized")
              ? serverMsg
              : `You are not authorized to do it. ${serverMsg}`;

          customSwal
            .fire({
              title: "Not Authorized",
              text: text,
              icon: "warning",
              isDanger: false,
              confirmText: "OK",
              confirmButtonText: "OK",
              showCancelButton: false,
            })
            .finally(() => {
              setTimeout(() => {
                isShowing403Modal = false;
              }, 400);
            });
        }
      }
    }
    return Promise.reject(error);
  },
);

export default axiosInstance;

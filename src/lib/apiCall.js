import axiosInstance, { getStoredAuthToken } from "./axiosInstance";

export const apiCall = async ({ method, url, endpoint, data, params, headers = {} }) => {
  try {
    const isFormData =
      typeof FormData !== "undefined" && data instanceof FormData;
    const token = getStoredAuthToken();
    const authHeaders = token ? { Authorization: `jwt ${token}` } : {};
    const targetUrl = url || endpoint;

    const response = await axiosInstance({
      method,
      url: targetUrl,
      data,
      params,
      headers: {
        ...authHeaders,
        ...headers,
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
      },
    });

    return response.data;
  } catch (error) {
    const errorMsg =
      error.response?.data?.message || error.message || "Something went wrong";
    const customErr = new Error(errorMsg);
    customErr.response = error.response;
    customErr.status = error.response?.status;
    throw customErr;
  }
};

import { apiCall } from "@/lib/apiCall";
import { toast } from "react-toastify";

export const fetchAllPolicies = (params = {}) => async () => {
  try {
    const res = await apiCall({
      method: "GET",
      url: "/policies",
      params,
    });
    return res?.data || res || [];
  } catch (error) {
    const msg = error.message || "Failed to fetch policies";
    toast.error(msg);
    throw error;
  }
};

export const fetchPolicyBySlug = (slug) => async () => {
  try {
    const res = await apiCall({
      method: "GET",
      url: `/policy/${slug}`,
    });
    return res?.data || res;
  } catch (error) {
    const msg = error.message || "Failed to fetch policy details";
    throw error;
  }
};

export const createPolicy = (payload) => async () => {
  try {
    const res = await apiCall({
      method: "POST",
      url: "/policy",
      data: payload,
    });
    toast.success("Policy created successfully!");
    return res?.data || res;
  } catch (error) {
    const msg = error.message || "Failed to create policy";
    toast.error(msg);
    throw error;
  }
};

export const updatePolicy = (id, payload) => async () => {
  try {
    const res = await apiCall({
      method: "PUT",
      url: `/policy/${id}`,
      data: payload,
    });
    toast.success("Policy updated successfully!");
    return res?.data || res;
  } catch (error) {
    const msg = error.message || "Failed to update policy";
    toast.error(msg);
    throw error;
  }
};

export const deletePolicy = (id) => async () => {
  try {
    const res = await apiCall({
      method: "DELETE",
      url: `/policy/${id}`,
    });
    toast.success("Policy deleted successfully");
    return res?.data || res;
  } catch (error) {
    const msg = error.message || "Failed to delete policy";
    toast.error(msg);
    throw error;
  }
};


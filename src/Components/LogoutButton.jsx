"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { LogOut } from "lucide-react";
import { logoutUser } from "@/redux/userActions";

export default function LogoutButton({ className = "", labelClassName = "" }) {
  const router = useRouter();
  const dispatch = useDispatch();
  const [confirming, setConfirming] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const confirmLogout = () => {
    setConfirming(false);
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
    dispatch(logoutUser());
    if (typeof window !== "undefined") {
      window.location.href = "/";
    } else {
      router.push("/");
    }
  };

  const modal = confirming && (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(0,0,0,0.5)] p-4"
      onClick={() => setConfirming(false)}
    >
      <div
        className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 text-lg font-bold text-gray-900">Confirm Logout</h2>
        <p className="mb-6 text-gray-600">Are you sure you want to logout?</p>
        <div className="flex gap-4">
          <button
            onClick={() => setConfirming(false)}
            className="flex-1 cursor-pointer rounded-lg bg-gray-200 px-4 py-2 font-medium text-gray-800 transition-colors hover:bg-gray-300"
          >
            No
          </button>
          <button
            onClick={confirmLogout}
            className="flex-1 cursor-pointer rounded-lg bg-red-600 px-4 py-2 font-medium text-white transition-colors hover:bg-red-700"
          >
            Yes
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        onClick={() => setConfirming(true)}
        className={
          className ||
          "flex cursor-pointer items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
        }
      >
        <LogOut className="h-4 w-4" />
        <span className={labelClassName || "hidden sm:inline"}>Sign Out</span>
      </button>

      {mounted && modal ? createPortal(modal, document.body) : null}
    </>
  );
}

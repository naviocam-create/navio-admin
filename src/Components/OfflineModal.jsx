"use client";

import React, { useState, useEffect, useCallback } from "react";
import { WifiOff, Loader2 } from "lucide-react";

export default function OfflineModal() {
  const [isOffline, setIsOffline] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  const checkConnection = useCallback(async () => {
    setIsChecking(true);
    try {
      const res = await fetch(`/favicon.ico?_ping=${Date.now()}`, {
        method: "HEAD",
        cache: "no-store",
      });
      if (res.ok || res.status < 500) {
        setIsOffline(false);
      } else {
        setIsOffline(!navigator.onLine);
      }
    } catch {
      setIsOffline(true);
    } finally {
      setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsOffline(!navigator.onLine);
    }

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-[#0c1021]/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="w-full max-w-[380px] bg-white rounded-[32px] p-8 shadow-2xl flex flex-col items-center text-center transform transition-all">
        {/* Soft Red Icon Container */}
        <div className="w-24 h-24 rounded-3xl bg-[#ffebee] flex items-center justify-center mb-6 shadow-inner">
          <WifiOff className="w-10 h-10 text-[#e53935]" strokeWidth={2.2} />
        </div>

        {/* Title */}
        <h2 className="text-[26px] font-bold text-[#111827] tracking-tight mb-3">
          No internet connection
        </h2>

        {/* Subtitle */}
        <p className="text-[14px] text-[#6b7280] leading-relaxed mb-7 px-2">
          Check your Wi-Fi or mobile data and try again. Your enquiries are safe and will load once you are back online.
        </p>

        {/* Try Again Button */}
        <button
          onClick={checkConnection}
          disabled={isChecking}
          className="w-full py-3.5 px-6 rounded-full bg-[#0BBF5C] hover:bg-[#0aa851] active:scale-[0.98] text-white font-semibold text-[15px] transition-all shadow-md shadow-[#0BBF5C]/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
        >
          {isChecking ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Checking connection...</span>
            </>
          ) : (
            <span>Try again</span>
          )}
        </button>

        {/* Brand Name Footer */}
        <span className="text-[12px] font-semibold text-[#9ca3af] tracking-wide mt-5">
          Navio
        </span>
      </div>
    </div>
  );
}

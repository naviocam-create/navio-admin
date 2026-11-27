"use client";

import React from "react";

/**
 * Reusable StatusBadge Component
 * Maps status values (Active, Inactive, Pending, Completed, Cancelled, Delivered, etc.)
 * Strictly styled in Navio Green & Gray/Black palette.
 */
export function StatusBadge({ status = "Active", label = null, children = null, dot = false, className = "" }) {
  const displayLabel = children || label || status;
  const normalized = String(status || displayLabel || "").toLowerCase().trim();

  let styles = "border-gray-200 bg-gray-50 text-gray-700";
  let dotColor = "bg-gray-400";

  if (["active", "completed", "delivered", "success", "paid", "rewarded"].includes(normalized)) {
    styles = "border-emerald-200 bg-emerald-50 text-emerald-800";
    dotColor = "bg-emerald-600";
  } else if (["pending", "processing", "preparing", "waiting", "warning", "pending 1st ride"].includes(normalized)) {
    styles = "border-amber-200 bg-amber-50 text-amber-800";
    dotColor = "bg-amber-600";
  } else if (["inactive", "expired", "cancelled", "failed", "rejected", "error", "flagged fraud", "flagged_fraud"].includes(normalized)) {
    styles = "border-rose-200 bg-rose-50 text-rose-800";
    dotColor = "bg-rose-600";
  } else if (["on the way", "dispatched", "picked up", "info", "trip in progress"].includes(normalized)) {
    styles = "border-blue-200 bg-blue-50 text-blue-800";
    dotColor = "bg-blue-600";
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${styles} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />}
      {displayLabel}
    </span>
  );
}

export default StatusBadge;

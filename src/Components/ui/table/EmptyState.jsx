"use client";

import React from "react";
import { Inbox } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";

/**
 * Reusable EmptyState Component
 */
export function EmptyState({
  title = "No data found",
  description = "There are no items to display right now.",
  icon: Icon = Inbox,
  action,
  className = "",
}) {
  const { t } = useLanguage();

  return (
    <div
      className={`flex flex-col items-center justify-center px-6 py-12 text-center ${className}`}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-50 border border-gray-100 text-gray-400 mb-3.5 shadow-sm">
        <Icon className="h-6 w-6 stroke-[1.75]" />
      </div>
      <h4 className="text-base font-semibold text-gray-900">
        {typeof title === "string" ? t(title) : title}
      </h4>
      {description && (
        <p className="mt-1 text-sm text-gray-500 max-w-sm">
          {typeof description === "string" ? t(description) : description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default EmptyState;

"use client";

import React from "react";

const COLOR_MAP = {
  emerald: "bg-emerald-50 text-emerald-600 border border-emerald-100",
  amber: "bg-amber-50 text-amber-600 border border-amber-100",
  blue: "bg-blue-50 text-blue-600 border border-blue-100",
  purple: "bg-purple-50 text-purple-600 border border-purple-100",
  indigo: "bg-indigo-50 text-indigo-600 border border-indigo-100",
  rose: "bg-rose-50 text-rose-600 border border-rose-100",
  gray: "bg-gray-100 text-gray-700 border border-gray-200",
};

/**
 * Reusable Summary Stat Tile
 */
export function StatTile({
  label,
  title,
  value,
  sub,
  subtitle,
  icon: Icon,
  color,
  iconWrap,
  className = "",
}) {
  const displayLabel = label || title;
  const displaySub = sub || subtitle;
  const resolvedIconWrap =
    (color && COLOR_MAP[color]) || iconWrap || "bg-gray-100 text-gray-700";

  return (
    <div
      className={`flex h-full flex-col justify-between rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm transition-all hover:border-gray-300 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {displayLabel && (
            <div className="text-xs sm:text-sm font-semibold text-gray-600 leading-snug break-words">
              {displayLabel}
            </div>
          )}
          <div className="mt-1.5 text-xl sm:text-2xl font-bold text-gray-900 tracking-tight whitespace-nowrap">
            {value}
          </div>
        </div>
        {Icon && (
          <span
            className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl ${resolvedIconWrap}`}
          >
            {React.isValidElement(Icon) ? Icon : <Icon className="h-5 w-5" />}
          </span>
        )}
      </div>

      {displaySub && (
        <div className="mt-2.5 text-[11px] sm:text-xs text-gray-500 leading-relaxed break-words">
          {displaySub}
        </div>
      )}
    </div>
  );
}

export default StatTile;

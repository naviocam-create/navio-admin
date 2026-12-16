"use client";

import React from "react";

/**
 * Reusable Tab Switcher Component
 * tabs: Array of { key, label, count, controls }
 */
export function Tabs({
  tabs = [],
  activeTab,
  onChange,
  className = "",
}) {
  return (
    <div
      className={`inline-flex rounded-lg bg-gray-100 p-1 select-none ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            aria-pressed={isActive}
            aria-controls={tab.controls}
            onClick={() => onChange && onChange(tab.key)}
            className={`cursor-pointer rounded-md px-3.5 py-1.5 text-sm transition-all ${
              isActive
                ? "bg-white font-semibold text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span
                className={`ml-1 text-xs font-normal ${
                  isActive ? "text-gray-500" : "text-gray-400"
                }`}
              >
                ({tab.count})
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;

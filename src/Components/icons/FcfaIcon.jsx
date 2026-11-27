"use client";

import React from "react";

/**
 * FcfaIcon - Clean, official FCFA (Central African CFA Franc) currency coin icon.
 * Replaces generic/out-of-place US dollar ($) icons across the Cameroon Navio admin panel.
 */
export function FcfaIcon({
  className = "w-5 h-5",
  text = "CFA",
  ...props
}) {
  const isLong = (text || "").length >= 4;

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="FCFA"
      role="img"
      {...props}
    >
      {/* Outer coin border */}
      <circle
        cx="12"
        cy="12"
        r="9.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      {/* Centered currency text */}
      <text
        x="12"
        y="12.5"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={isLong ? "6.2" : "7.2"}
        fontWeight="800"
        letterSpacing={isLong ? "-0.4px" : "-0.2px"}
        fill="currentColor"
        stroke="none"
        style={{
          fontFamily:
            "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          userSelect: "none",
        }}
      >
        {text}
      </text>
    </svg>
  );
}

export default FcfaIcon;

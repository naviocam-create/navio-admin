"use client";

import React from "react";
import { Loader2 } from "lucide-react";

/**
 * Standard Reusable Button
 * Variants: primary (#0BBF5C), secondary (outline neutral), danger (rose), outline (green outline), ghost
 * Sizes: sm, md, lg
 */
export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  disabled = false,
  loading = false,
  icon: Icon,
  iconPosition = "left",
  type = "button",
  onClick,
  ...props
}) {
  const baseStyles =
    "inline-flex flex-row items-center justify-center font-semibold transition-all rounded-lg cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 select-none active:scale-[0.98] whitespace-nowrap";

  const variants = {
    primary:
      "bg-[#0BBF5C] hover:bg-[#09a650] text-white shadow-sm shadow-[#0BBF5C]/20 border border-transparent",
    secondary:
      "border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 shadow-sm",
    danger:
      "bg-rose-600 hover:bg-rose-700 text-white shadow-sm shadow-rose-600/20 border border-transparent",
    outline:
      "border border-[#0BBF5C] text-[#0BBF5C] hover:bg-[#0BBF5C]/10 bg-transparent",
    ghost:
      "bg-transparent hover:bg-gray-100 text-gray-700 border border-transparent",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs gap-1.5",
    md: "px-4 py-2 text-sm gap-2",
    lg: "px-6 py-2.5 text-base gap-2.5",
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${
        sizes[size] || sizes.md
      } ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" />
      ) : Icon && iconPosition === "left" ? (
        <Icon className="h-4 w-4 shrink-0" />
      ) : null}

      <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap leading-none">
        {children}
      </span>

      {!loading && Icon && iconPosition === "right" && (
        <Icon className="h-4 w-4 shrink-0" />
      )}
    </button>
  );
}

export default Button;

"use client";

import React from "react";
import { SquarePen, Eye, Trash2, X } from "lucide-react";

/**
 * Standard Reusable Action Icon Button
 * Variants: edit, view, delete, close, neutral
 */
export function IconButton({
  variant = "neutral",
  icon: CustomIcon,
  size = "md",
  title = "",
  onClick,
  className = "",
  disabled = false,
  ...props
}) {
  const baseStyles =
    "inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50";

  const variants = {
    edit: "bg-blue-50 text-blue-600 hover:bg-blue-100",
    view: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
    delete: "bg-rose-50 text-rose-600 hover:bg-rose-100",
    close: "text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full",
    neutral: "bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200",
  };

  const sizes = {
    sm: "h-7 w-7 text-xs",
    md: "h-8 w-8 text-sm",
    lg: "h-9 w-9 text-base",
  };

  const iconSizes = {
    sm: "h-3.5 w-3.5",
    md: "h-4 w-4",
    lg: "h-4.5 w-4.5",
  };

  const renderDefaultIcon = () => {
    const iconCls = iconSizes[size] || iconSizes.md;
    if (CustomIcon) return <CustomIcon className={iconCls} />;
    switch (variant) {
      case "edit":
        return <SquarePen className={iconCls} />;
      case "view":
        return <Eye className={iconCls} />;
      case "delete":
        return <Trash2 className={iconCls} />;
      case "close":
        return <X className={iconCls} />;
      default:
        return null;
    }
  };

  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyles} ${variants[variant] || variants.neutral} ${
        sizes[size] || sizes.md
      } ${className}`}
      {...props}
    >
      {renderDefaultIcon()}
    </button>
  );
}

export default IconButton;

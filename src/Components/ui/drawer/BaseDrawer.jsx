"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";

/**
 * Reusable Right-side Drawer / Slide-over Panel
 */
export function BaseDrawer({
  isOpen,
  onClose,
  title,
  subtitle,
  badge,
  icon: Icon,
  children,
  footer,
  width = "max-w-lg", // max-w-md, max-w-lg, max-w-xl, max-w-2xl, 400px, sm
  size,
  closeOnBackdrop = true,
}) {
  const [isRendered, setIsRendered] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);

  const sizeKey = size || width;
  const WIDTH_MAP = {
    sm: "w-[400px] max-w-full",
    "400px": "w-[400px] max-w-full",
    md: "w-screen max-w-md",
    lg: "w-screen max-w-lg",
    xl: "w-screen max-w-xl",
    "2xl": "w-screen max-w-2xl",
  };
  const resolvedClass =
    WIDTH_MAP[sizeKey] ||
    (typeof width === "string" && width.startsWith("max-w-")
      ? `w-screen ${width}`
      : "w-[400px] max-w-full");
  const isFixed400 = sizeKey === "400px" || sizeKey === "sm";

  useEffect(() => {
    if (isOpen) {
      setIsRendered(true);
      // Small timeout to trigger transition
      const timer = setTimeout(() => setIsVisible(true), 10);
      document.body.style.overflow = "hidden";
      return () => clearTimeout(timer);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => {
        setIsRendered(false);
        document.body.style.overflow = "unset";
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen && onClose) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isRendered) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity duration-300 ease-in-out ${
          isVisible ? "opacity-100" : "opacity-0"
        }`}
        onClick={closeOnBackdrop ? onClose : undefined}
      />

      <div className="fixed inset-y-0 right-0 flex max-w-full pl-6 sm:pl-10 pointer-events-none">
        {/* Drawer panel */}
        <div
          className={`pointer-events-auto ${resolvedClass} transform bg-white shadow-2xl transition-transform duration-300 ease-in-out flex flex-col ${
            isVisible ? "translate-x-0" : "translate-x-full"
          }`}
          style={isFixed400 ? { width: "400px", maxWidth: "100vw" } : undefined}
        >
          {/* Header */}
          <div
            className={`flex items-start justify-between border-b border-gray-100 bg-white shrink-0 ${
              isFixed400 ? "px-4 py-4" : "px-6 py-5"
            }`}
          >
            <div className="flex items-start gap-3">
              {Icon && (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-700">
                  <Icon className="h-5 w-5" />
                </span>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-gray-900">{title}</h3>
                  {badge && (
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                      {badge}
                    </span>
                  )}
                </div>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-gray-500 leading-relaxed">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="cursor-pointer rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
              aria-label="Close drawer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Scrollable Content Body */}
          <div
            className={`flex-1 overflow-y-auto ${
              isFixed400 ? "px-4 py-4" : "px-6 py-5"
            }`}
          >
            {children}
          </div>

          {/* Optional Fixed Footer */}
          {footer && (
            <div
              className={`border-t border-gray-100 bg-gray-50/70 shrink-0 ${
                isFixed400 ? "px-4 py-3.5" : "px-6 py-4"
              }`}
            >
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default BaseDrawer;

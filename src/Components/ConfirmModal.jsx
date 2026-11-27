"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  AlertTriangle,
  Trash2,
  CheckCircle2,
  HelpCircle,
  Info,
  X,
} from "lucide-react";
import { useLanguage } from "@/hooks/use-language";

// Singleton emitter for imperative confirmation calls
const listeners = new Set();

function emit(state) {
  listeners.forEach((listener) => listener(state));
}

/**
 * Imperative helper that mimics Swal.fire but with modern custom styling.
 * Usage:
 *   const res = await confirmModal({
 *     title: "Are you sure?",
 *     text: "You won't be able to revert this!",
 *     icon: "warning", // "warning" | "danger" | "success" | "info"
 *     confirmText: "Yes, delete it!",
 *     cancelText: "Cancel",
 *   });
 *   if (res.isConfirmed) { ... }
 */
export function confirmModal(options = {}, textArg = "", iconArg = "info") {
  let config = {};
  if (typeof options === "string") {
    config = {
      title: options,
      text: textArg || "",
      icon: iconArg || "info",
      showCancelButton: false,
      confirmText: "OK",
    };
  } else {
    config = { ...options };
  }

  return new Promise((resolve) => {
    emit({
      isOpen: true,
      title: config.title || "Are you sure?",
      text: config.text || config.message || "",
      icon: config.icon || "warning",
      confirmText:
        config.confirmButtonText || config.confirmText || "Yes, proceed",
      cancelText: config.cancelButtonText || config.cancelText || "Cancel",
      showCancelButton: config.showCancelButton !== false,
      isDanger:
        config.isDanger ??
        (config.icon === "warning" ||
          config.icon === "danger" ||
          (config.confirmButtonText &&
            config.confirmButtonText.toLowerCase().includes("delete"))),
      onConfirm: () => {
        emit({ isOpen: false });
        resolve({ isConfirmed: true, isDenied: false, isDismissed: false });
      },
      onCancel: () => {
        emit({ isOpen: false });
        resolve({ isConfirmed: false, isDenied: false, isDismissed: true });
      },
    });
  });
}

// Drop-in alias for SweetAlert2 Swal.fire
export const customSwal = {
  fire: (...args) => {
    if (args.length === 1 && typeof args[0] === "object") {
      return confirmModal(args[0]);
    }
    return confirmModal(args[0], args[1], args[2]);
  },
};

/**
 * Host component mounted once at root Providers.
 */
export function ConfirmModalHost() {
  const [modalState, setModalState] = useState({ isOpen: false });

  useEffect(() => {
    const handler = (state) => setModalState((prev) => ({ ...prev, ...state }));
    listeners.add(handler);
    return () => listeners.delete(handler);
  }, []);

  if (!modalState.isOpen) return null;

  return (
    <ConfirmModalView
      isOpen={modalState.isOpen}
      title={modalState.title}
      text={modalState.text}
      icon={modalState.icon}
      confirmText={modalState.confirmText}
      cancelText={modalState.cancelText}
      showCancelButton={modalState.showCancelButton}
      isDanger={modalState.isDanger}
      onConfirm={modalState.onConfirm}
      onCancel={modalState.onCancel}
    />
  );
}

/**
 * UI View for the confirmation modal
 */
export function ConfirmModalView({
  isOpen,
  title,
  text,
  icon = "warning",
  confirmText = "Yes, delete it!",
  cancelText = "Cancel",
  showCancelButton = true,
  isDanger = true,
  onConfirm,
  onCancel,
}) {
  const { t } = useLanguage();
  const [isClosing, setIsClosing] = useState(false);
  const timerRef = useRef(null);

  const displayTitle = typeof title === "string" ? t(title) : title;
  const displayText = typeof text === "string" ? t(text) : text;
  const displayConfirm = typeof confirmText === "string" ? t(confirmText) : confirmText;
  const displayCancel = typeof cancelText === "string" ? t(cancelText) : cancelText;

  const handleClose = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      if (onCancel) onCancel();
    }, 150);
  }, [onCancel]);

  const handleConfirm = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (onConfirm) onConfirm();
  }, [onConfirm]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") handleClose();
      if (e.key === "Enter" && !showCancelButton) handleConfirm();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleClose, handleConfirm, showCancelButton]);

  // Auto-close single-button notifications after 2.4s
  useEffect(() => {
    if (isOpen && !showCancelButton && icon === "success") {
      timerRef.current = setTimeout(() => {
        handleConfirm();
      }, 2400);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isOpen, showCancelButton, icon, handleConfirm]);

  if (!isOpen) return null;

  // Icon Badge Builder
  const renderIcon = () => {
    switch (icon) {
      case "success":
        return (
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 ring-8 ring-emerald-50/60">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-500 to-[#0BBF5C] text-white shadow-lg shadow-emerald-500/30">
              <CheckCircle2 className="h-6 w-6 stroke-[2.5]" />
            </div>
          </div>
        );
      case "info":
        return (
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 ring-8 ring-blue-50/60">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/30">
              <Info className="h-6 w-6 stroke-[2.5]" />
            </div>
          </div>
        );
      case "question":
        return (
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-amber-50 ring-8 ring-amber-50/60">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/30">
              <HelpCircle className="h-6 w-6 stroke-[2.5]" />
            </div>
          </div>
        );
      case "warning":
      case "danger":
      default:
        return (
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 ring-8 ring-emerald-50/60">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0BBF5C] text-white shadow-lg shadow-[#0BBF5C]/30">
              {isDanger ? (
                <Trash2 className="h-6 w-6 stroke-[2.5]" />
              ) : (
                <AlertTriangle className="h-6 w-6 stroke-[2.5]" />
              )}
            </div>
          </div>
        );
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 transition-all duration-200 ${
        isClosing ? "opacity-0" : "opacity-100"
      }`}
      style={{
        backgroundColor: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(6px)",
      }}
      onClick={handleClose}
    >
      <div
        className={`relative w-full max-w-sm transform overflow-hidden rounded-3xl bg-white p-6 sm:p-7 text-center shadow-2xl transition-all duration-200 border border-slate-100 ${
          isClosing ? "scale-95 opacity-0" : "scale-100 opacity-100"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle close button */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Icon */}
        {renderIcon()}

        {/* Title */}
        <h3 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {displayTitle}
        </h3>

        {/* Text */}
        {displayText && (
          <p className="mt-2 text-sm text-slate-500 leading-relaxed px-2">
            {displayText}
          </p>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col-reverse sm:flex-row items-center gap-3">
          {showCancelButton && (
            <button
              type="button"
              onClick={handleClose}
              className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:bg-slate-50 hover:border-slate-300 active:scale-[0.98]"
            >
              {displayCancel}
            </button>
          )}

          <button
            type="button"
            onClick={handleConfirm}
            className="w-full cursor-pointer rounded-xl bg-[#0BBF5C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#09a650] active:scale-[0.98]"
          >
            {displayConfirm}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmModalView;

"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";

/**
 * Custom Reusable Dropdown / SelectInput
 * Replaces ugly native OS dropdowns with a polished, modern custom menu.
 * Compatible with existing (e) => onChange(e.target.value) / (e) => onChange(e)
 */
export function SelectInput({
  label,
  id,
  name,
  value,
  onChange,
  options = [],
  placeholder = "Select an option...",
  required = false,
  error,
  helperText,
  icon: Icon,
  disabled = false,
  className = "",
  selectClassName = "",
  ...props
}) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Normalize options to { value, label, disabled }
  const normalizedOptions = options.map((opt) =>
    typeof opt === "object" && opt !== null
      ? {
          value: String(opt.value ?? ""),
          label: opt.label ?? String(opt.value ?? ""),
          disabled: Boolean(opt.disabled),
        }
      : { value: String(opt ?? ""), label: String(opt ?? ""), disabled: false }
  );

  const selectedOption = normalizedOptions.find(
    (opt) => String(opt.value) === String(value ?? "")
  );

  const displayLabel = selectedOption
    ? (typeof selectedOption.label === "string" ? t(selectedOption.label) : selectedOption.label)
    : (typeof placeholder === "string" ? t(placeholder) : placeholder);
  const displayFieldLabel = typeof label === "string" ? t(label) : label;
  const displayHelper = typeof helperText === "string" ? t(helperText) : helperText;
  const displayError = typeof error === "string" ? t(error) : error;

  // Close on outside click or Escape
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (val) => {
    if (disabled) return;
    setIsOpen(false);

    // Call onChange with standard synthetic event shape for backward compatibility
    if (onChange) {
      const syntheticEvent = {
        target: {
          name: name || id || "",
          value: val,
        },
      };
      onChange(syntheticEvent);
    }
  };

  const inputId = id || name;

  return (
    <div className={`relative w-full ${className}`} ref={dropdownRef}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor={inputId}
            className="text-xs font-semibold uppercase tracking-wider text-gray-700"
          >
            {displayFieldLabel} {required && <span className="text-rose-500">*</span>}
          </label>
          {helperText && !error && (
            <span className="text-xs text-gray-400">{displayHelper}</span>
          )}
        </div>
      )}

      {/* Hidden native input for form compatibility */}
      <input
        type="hidden"
        id={inputId}
        name={name}
        value={value ?? ""}
        required={required}
      />

      {/* Custom Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex h-11 w-full items-center justify-between rounded-xl border bg-gray-50/70 px-3.5 text-left text-sm transition-all focus:outline-none ${
          isOpen
            ? "border-[#0BBF5C] bg-white ring-2 ring-[#0BBF5C]/20 shadow-sm"
            : error
            ? "border-rose-400 bg-white ring-2 ring-rose-500/10"
            : "border-gray-200 hover:border-gray-300 hover:bg-white"
        } ${disabled ? "cursor-not-allowed opacity-50 bg-gray-100" : "cursor-pointer"} ${selectClassName}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2.5 min-w-0 pr-2">
          {Icon && <Icon className="h-4 w-4 shrink-0 text-gray-400" />}
          <span
            className={`truncate font-medium ${
              selectedOption && selectedOption.value !== ""
                ? "text-gray-900"
                : "text-gray-400"
            }`}
          >
            {displayLabel}
          </span>
        </div>

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-gray-400 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#0BBF5C]" : ""
          }`}
        />
      </button>

      {/* Custom Floating Dropdown Menu */}
      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 top-full z-50 mt-1.5 max-h-64 w-full min-w-[200px] overflow-y-auto rounded-xl border border-gray-100 bg-white p-1.5 shadow-xl shadow-gray-900/10 transition-all focus:outline-none"
        >
          {normalizedOptions.length === 0 ? (
            <div className="px-3 py-2 text-xs text-gray-400 text-center">
              {t("No options available")}
            </div>
          ) : (
            normalizedOptions.map((opt) => {
              const isSelected = String(opt.value) === String(value ?? "");
              const optLabel = typeof opt.label === "string" ? t(opt.label) : opt.label;
              if (opt.disabled) {
                return (
                  <div
                    key={opt.value}
                    role="option"
                    aria-disabled={true}
                    className="flex cursor-not-allowed items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-gray-400 bg-gray-50/70 opacity-60 select-none"
                  >
                    <span className="truncate">{optLabel}</span>
                  </div>
                );
              }
              return (
                <div
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(opt.value)}
                  className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    isSelected
                      ? "bg-emerald-50 text-[#0BBF5C]"
                      : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                  }`}
                >
                  <span className="truncate">{optLabel}</span>
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#0BBF5C]" />
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {error && <p className="mt-1 text-xs text-rose-500">{displayError}</p>}
    </div>
  );
}

export default SelectInput;

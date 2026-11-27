"use client";

import React from "react";
import { useLanguage } from "@/hooks/use-language";

/**
 * Reusable NumberInput
 * Prevents minus, e, + if allowNegative is false
 */
export function NumberInput({
  label,
  id,
  name,
  value,
  onChange,
  placeholder,
  min = "0",
  max,
  step = "1",
  allowNegative = false,
  required = false,
  error,
  helperText,
  prefix,
  suffix,
  icon: Icon,
  disabled = false,
  className = "",
  inputClassName = "",
  ...props
}) {
  const { t } = useLanguage();
  const inputId = id || name;
  const displayLabel = typeof label === "string" ? t(label) : label;
  const displayPlaceholder = typeof placeholder === "string" ? t(placeholder) : placeholder;
  const displayHelper = typeof helperText === "string" ? t(helperText) : helperText;
  const displaySuffix = typeof suffix === "string" ? t(suffix) : suffix;
  const displayError = typeof error === "string" ? t(error) : error;

  const handleKeyDown = (e) => {
    if (!allowNegative && (e.key === "-" || e.key === "e" || e.key === "E" || e.key === "+")) {
      e.preventDefault();
    }
  };

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-gray-800"
          >
            {displayLabel} {required && <span className="text-rose-500">*</span>}
          </label>
          {helperText && !error && (
            <span className="text-xs text-gray-400">{displayHelper}</span>
          )}
        </div>
      )}

      <div
        className={`flex items-center gap-2.5 rounded-lg border bg-gray-50 px-3.5 transition-colors focus-within:border-[#0BBF5C] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0BBF5C]/20 ${
          error
            ? "border-rose-400 focus-within:border-rose-500 focus-within:ring-rose-500/20"
            : "border-gray-200"
        } ${disabled ? "opacity-60 cursor-not-allowed bg-gray-100" : ""}`}
      >
        {Icon && <Icon className="h-4 w-4 shrink-0 text-gray-400" />}
        {prefix && <span className="text-sm text-gray-400 shrink-0">{prefix}</span>}

        <input
          id={inputId}
          name={name}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value ?? ""}
          onKeyDown={handleKeyDown}
          onChange={onChange}
          placeholder={displayPlaceholder}
          disabled={disabled}
          required={required}
          className={`h-11 w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed ${inputClassName}`}
          {...props}
        />

        {suffix && (
          <span className="text-xs text-gray-400 shrink-0 select-none">
            {displaySuffix}
          </span>
        )}
      </div>

      {error && <p className="mt-1 text-xs text-rose-500">{displayError}</p>}
    </div>
  );
}

export default NumberInput;

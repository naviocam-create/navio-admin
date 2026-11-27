"use client";

import React from "react";

/**
 * Reusable Form Textarea
 */
export function Textarea({
  label,
  id,
  name,
  value,
  onChange,
  placeholder,
  rows = 4,
  required = false,
  error,
  helperText,
  disabled = false,
  maxLength,
  className = "",
  textareaClassName = "",
  ...props
}) {
  const inputId = id || name;

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-gray-800"
          >
            {label} {required && <span className="text-rose-500">*</span>}
          </label>
          {maxLength ? (
            <span className="text-xs text-gray-400">
              {String(value || "").length}/{maxLength}
            </span>
          ) : helperText && !error ? (
            <span className="text-xs text-gray-400">{helperText}</span>
          ) : null}
        </div>
      )}

      <div
        className={`rounded-lg border bg-gray-50 p-3 transition-colors focus-within:border-[#0BBF5C] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0BBF5C]/20 ${
          error
            ? "border-rose-400 focus-within:border-rose-500 focus-within:ring-rose-500/20"
            : "border-gray-200"
        } ${disabled ? "opacity-60 cursor-not-allowed bg-gray-100" : ""}`}
      >
        <textarea
          id={inputId}
          name={name}
          rows={rows}
          value={value ?? ""}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          maxLength={maxLength}
          className={`w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed resize-none ${textareaClassName}`}
          {...props}
        />
      </div>

      {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
    </div>
  );
}

export default Textarea;

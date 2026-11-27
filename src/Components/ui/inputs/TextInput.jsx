"use client";

import React from "react";
import { useLanguage } from "@/hooks/use-language";

/**
 * Reusable Form TextInput
 */
export function TextInput({
  label,
  id,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
  error,
  helperText,
  bottomHelperText,
  icon: Icon,
  rightElement,
  rightIcon: RightIcon,
  onRightIconClick,
  disabled = false,
  readOnly = false,
  className = "",
  inputClassName = "",
  labelClassName = "",
  ...props
}) {
  const { t } = useLanguage();
  const inputId = id || name;
  const displayLabel = typeof label === "string" ? t(label) : label;
  const displayPlaceholder = typeof placeholder === "string" ? t(placeholder) : placeholder;
  const displayHelper = typeof helperText === "string" ? t(helperText) : helperText;
  const displayBottom = typeof bottomHelperText === "string" ? t(bottomHelperText) : bottomHelperText;
  const displayError = typeof error === "string" ? t(error) : error;

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor={inputId}
            className={`text-sm font-medium text-gray-800 ${labelClassName}`}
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
        <input
          id={inputId}
          name={name}
          type={type}
          value={value ?? ""}
          onChange={onChange}
          placeholder={displayPlaceholder}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          className={`h-11 w-full min-w-0 flex-1 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed ${inputClassName}`}
          {...props}
        />
        {rightElement ? (
          <div className="shrink-0 flex items-center">{rightElement}</div>
        ) : RightIcon ? (
          <button
            type="button"
            onClick={onRightIconClick}
            disabled={disabled}
            tabIndex={onRightIconClick ? 0 : -1}
            className="shrink-0 text-gray-400 hover:text-gray-600 transition-colors focus:outline-none"
          >
            <RightIcon className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {bottomHelperText && !error && (
        <p className="mt-1.5 text-xs text-gray-400">{displayBottom}</p>
      )}

      {error && <p className="mt-1 text-xs text-rose-500">{displayError}</p>}
    </div>
  );
}

export default TextInput;

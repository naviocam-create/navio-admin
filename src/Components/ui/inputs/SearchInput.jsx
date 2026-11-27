"use client";

import React from "react";
import { Search, X } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";

/**
 * Reusable SearchInput with icon and optional clear button
 */
export function SearchInput({
  value = "",
  onChange,
  onClear,
  placeholder = "Search...",
  className = "",
  inputClassName = "",
  ...props
}) {
  const { t } = useLanguage();
  const displayPlaceholder = typeof placeholder === "string" ? t(placeholder) : placeholder;

  return (
    <div className={`relative w-full ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={displayPlaceholder}
        className={`w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-8 text-sm text-gray-700 placeholder-gray-400 focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20 transition-all ${inputClassName}`}
        {...props}
      />
      {value && onClear && (
        <button
          type="button"
          onClick={onClear}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
          aria-label={t("Clear search")}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export default SearchInput;

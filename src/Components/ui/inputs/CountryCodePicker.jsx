"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Search, Check } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";
import {
  COUNTRIES,
  TOP_COUNTRY_CODES,
  getCountry,
  getCountryByDial,
  DEFAULT_COUNTRY,
} from "@/lib/countries";

/**
 * Reusable Country Code Picker Component
 * Exactly matches Navio Website Signup UI (with flags, dial codes, search, and popular countries).
 */
export function CountryCodePicker({
  value,
  onChange,
  disabled = false,
  className = "",
  buttonClassName = "",
}) {
  const { lang, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  // Normalize active country object from value (supports Country object, dial string "+225", or code string "CI")
  const currentCountry = useMemo(() => {
    if (value && typeof value === "object" && value.dial) {
      return value;
    }
    if (typeof value === "string") {
      const byDial = getCountryByDial(value);
      if (byDial) return byDial;
      const byCode = getCountry(value);
      if (byCode) return byCode;
    }
    return getCountry(DEFAULT_COUNTRY) || COUNTRIES[0];
  }, [value]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchQuery("");
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        setSearchQuery("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const popularCountries = useMemo(() => {
    return TOP_COUNTRY_CODES.map((code) => getCountry(code)).filter(Boolean);
  }, []);

  const countryNames = useMemo(() => (
    lang === "fr" && typeof Intl.DisplayNames === "function"
      ? new Intl.DisplayNames(lang, { type: "region", fallback: "none" })
      : null
  ), [lang]);

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^\+/, "");
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        countryNames?.of(c.code)?.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.dial.startsWith(q)
    );
  }, [countryNames, searchQuery]);

  const handleSelect = (country) => {
    if (onChange) {
      onChange(country);
    }
    setIsOpen(false);
    setSearchQuery("");
  };

  return (
    <div ref={containerRef} translate="no" className={`relative inline-block ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-800 hover:text-slate-950 transition-colors py-1 px-1.5 rounded-lg select-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${buttonClassName}`}
      >
        <span
          className="text-base leading-none shrink-0"
          role="img"
          aria-label={/^[a-z]{2}$/i.test(currentCountry?.code || "")
            ? countryNames?.of(currentCountry.code) ?? currentCountry.name
            : currentCountry?.name}
        >
          {currentCountry?.flag}
        </span>
        <span className="font-bold tabular-nums text-xs sm:text-sm">
          +{currentCountry?.dial}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-emerald-600" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-72 sm:w-80 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
          {/* Search Box */}
          <div className="relative mb-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("Search country or code...")}
              className="w-full rounded-xl bg-slate-50 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 outline-none border border-transparent focus:border-[#0BBF5C] focus:bg-white transition-all"
            />
          </div>

          {/* Scrollable Countries List */}
          <div className="max-h-64 overflow-y-auto overscroll-contain pr-1 divide-y divide-slate-100/80">
            {/* Popular Countries Section */}
            {!searchQuery.trim() && (
              <div className="pb-1.5">
                <span className="block px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {t("Popular")}
                </span>
                <div className="space-y-0.5">
                  {popularCountries.map((c) => {
                    const isSelected = c.code === currentCountry?.code;
                    return (
                      <button
                        key={`pop-${c.code}`}
                        type="button"
                        onClick={() => handleSelect(c)}
                        className={`w-full text-left px-2.5 py-1.5 text-xs sm:text-sm rounded-xl flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-emerald-50 text-[#0BBF5C] font-bold"
                            : "hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-base leading-none shrink-0">
                            {c.flag}
                          </span>
                          <span className="truncate">{countryNames?.of(c.code) ?? c.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 ml-2">
                          <span className="font-mono text-slate-400 text-xs">
                            +{c.dial}
                          </span>
                          {isSelected && (
                            <Check className="h-3.5 w-3.5 text-[#0BBF5C]" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* All Countries Section */}
            <div className="pt-1 space-y-0.5">
              {!searchQuery.trim() && (
                <span className="block px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {t("All Countries ({count})", { count: filteredCountries.length })}
                </span>
              )}

              {filteredCountries.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs text-slate-400">
                  {t("No countries matching “{query}”", { query: searchQuery })}
                </div>
              ) : (
                filteredCountries.map((c) => {
                  const isSelected = c.code === currentCountry?.code;
                  return (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => handleSelect(c)}
                      className={`w-full text-left px-2.5 py-1.5 text-xs sm:text-sm rounded-xl flex items-center justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-emerald-50 text-[#0BBF5C] font-bold"
                          : "hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-base leading-none shrink-0">
                          {c.flag}
                        </span>
                        <span className="truncate">{countryNames?.of(c.code) ?? c.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        <span className="font-mono text-slate-400 text-xs">
                          +{c.dial}
                        </span>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 text-[#0BBF5C]" />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CountryCodePicker;

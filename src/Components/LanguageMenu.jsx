"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";
import { LANGUAGES } from "@/lib/i18n";

export default function LanguageMenu({ className = "", variant = "dropdown", dark = false }) {
  const { lang, setLang, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const current = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (!root.current?.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (variant === "pill") {
    return (
      <div
        className={`inline-flex items-center rounded-full p-1 text-xs font-semibold ${
          dark
            ? "border border-white/10 bg-white/5 text-slate-300"
            : "border border-gray-200 bg-gray-100/90 text-gray-700"
        } ${className}`}
      >
        {LANGUAGES.map((l) => {
          const active = l.code === lang;
          return (
            <button
              key={l.code}
              type="button"
              onClick={() => setLang(l.code)}
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
                active
                  ? dark
                    ? "bg-white/20 text-white font-bold shadow-sm"
                    : "bg-white text-gray-900 font-bold shadow-sm"
                  : dark
                  ? "text-slate-400 hover:text-white"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              <span className="text-sm leading-none">{l.flag}</span>
              <span>{l.short}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={root} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("Language")}
        className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
          dark
            ? "border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white"
            : "border border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50 shadow-sm"
        }`}
      >
        <span className="text-base leading-none">{current.flag}</span>
        <span className="font-bold">{current.short}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-gray-400 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={t("Language")}
          className="absolute right-0 z-50 mt-2 w-44 origin-top-right rounded-2xl border border-gray-100 bg-white p-1.5 shadow-xl transition-all duration-150 animate-in fade-in"
        >
          {LANGUAGES.map((l) => (
            <li key={l.code} role="option" aria-selected={l.code === lang}>
              <button
                type="button"
                onClick={() => {
                  setLang(l.code);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  l.code === lang
                    ? "bg-emerald-50 text-emerald-700 font-bold"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="text-base leading-none">{l.flag}</span>
                  <span>{l.label}</span>
                </span>
                {l.code === lang ? <Check className="h-4 w-4 text-emerald-600" /> : null}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}


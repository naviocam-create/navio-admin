"use client";

import React, { useState, useEffect, useRef } from "react";
import { Clock, ChevronDown, Check, RotateCcw, X, Sparkles } from "lucide-react";

/**
 * Parses time string like "09:00 AM", "10:30 PM", "14:00" into { hour, minute, period }
 */
function parseTimeString(str) {
  if (!str || typeof str !== "string") {
    return { hour: "09", minute: "00", period: "AM" };
  }

  // 12-hour match: "09:00 AM", "9:30pm"
  const match12 = str.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (match12) {
    let h = parseInt(match12[1], 10);
    const m = Math.min(59, Math.max(0, parseInt(match12[2], 10)));
    let p = match12[3] ? match12[3].toUpperCase() : null;

    if (!p) {
      if (h >= 12) {
        p = "PM";
        if (h > 12) h -= 12;
      } else {
        p = "AM";
        if (h === 0) h = 12;
      }
    } else {
      if (h > 12) h = h % 12 || 12;
      if (h === 0) h = 12;
    }

    return {
      hour: String(h).padStart(2, "0"),
      minute: String(m).padStart(2, "0"),
      period: p,
    };
  }

  return { hour: "09", minute: "00", period: "AM" };
}

const HOURS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];
const MINUTES = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];
const DEFAULT_PRESETS = [
  "08:00 AM",
  "09:00 AM",
  "10:00 AM",
  "11:00 AM",
  "01:00 PM",
  "06:00 PM",
  "08:00 PM",
  "09:00 PM",
  "10:00 PM",
  "11:00 PM",
];

/**
 * Reusable Custom Time Picker Component
 * Provides an elegant dropdown modal with visual hour/minute wheels, AM/PM switcher, and quick presets.
 */
export function CustomTimePicker({
  label,
  value = "",
  onChange,
  placeholder = "Select time",
  required = false,
  error,
  helperText,
  disabled = false,
  presets = DEFAULT_PRESETS,
  className = "",
  id,
  name,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const hourListRef = useRef(null);
  const minuteListRef = useRef(null);

  // Local draft state when popover is open
  const parsed = parseTimeString(value);
  const [draftHour, setDraftHour] = useState(parsed.hour);
  const [draftMinute, setDraftMinute] = useState(parsed.minute);
  const [draftPeriod, setDraftPeriod] = useState(parsed.period);

  // Sync draft state with incoming value
  useEffect(() => {
    const p = parseTimeString(value);
    setDraftHour(p.hour);
    setDraftMinute(p.minute);
    setDraftPeriod(p.period);
  }, [value]);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleApply = (h = draftHour, m = draftMinute, p = draftPeriod) => {
    const formatted = `${h}:${m} ${p}`;
    if (onChange) {
      onChange(formatted);
    }
    setIsOpen(false);
  };

  const handlePresetSelect = (presetStr) => {
    const p = parseTimeString(presetStr);
    setDraftHour(p.hour);
    setDraftMinute(p.minute);
    setDraftPeriod(p.period);
    handleApply(p.hour, p.minute, p.period);
  };

  const handleSetCurrentTime = () => {
    const now = new Date();
    let h = now.getHours();
    const m = Math.round(now.getMinutes() / 5) * 5;
    const p = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;

    const formattedH = String(h).padStart(2, "0");
    const formattedM = String(m >= 60 ? 55 : m).padStart(2, "0");

    setDraftHour(formattedH);
    setDraftMinute(formattedM);
    setDraftPeriod(p);
    handleApply(formattedH, formattedM, p);
  };

  const formattedDisplay = value ? value : "";

  return (
    <div className={`relative w-full ${className}`} ref={containerRef}>
      {/* Label & Helper */}
      {label && (
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-semibold text-gray-700">
            {label} {required && <span className="text-red-500">*</span>}
          </label>
          {helperText && !error && (
            <span className="text-[11px] text-gray-400">{helperText}</span>
          )}
        </div>
      )}

      {/* Trigger Button */}
      <button
        type="button"
        id={id}
        name={name}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`group flex h-11 w-full items-center justify-between rounded-lg border bg-white px-3.5 text-left text-sm transition-all focus:outline-none ${
          isOpen
            ? "border-[#0BBF5C] ring-2 ring-[#0BBF5C]/20 shadow-sm"
            : error
            ? "border-rose-400 ring-1 ring-rose-300"
            : "border-gray-200 hover:border-gray-300"
        } ${disabled ? "cursor-not-allowed bg-gray-50 opacity-60" : "cursor-pointer"}`}
      >
        <div className="flex items-center gap-2.5">
          <Clock
            className={`h-4 w-4 shrink-0 transition-colors ${
              isOpen || value ? "text-[#0BBF5C]" : "text-gray-400 group-hover:text-gray-600"
            }`}
          />
          <span
            className={`font-medium ${
              formattedDisplay ? "text-gray-900 tracking-wide" : "text-gray-400"
            }`}
          >
            {formattedDisplay || placeholder}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {value && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                if (onChange) onChange("");
              }}
              title="Clear time"
              className="rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${
              isOpen ? "rotate-180 text-[#0BBF5C]" : "group-hover:text-gray-600"
            }`}
          />
        </div>
      </button>

      {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="absolute left-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-gray-100 bg-white p-4 shadow-2xl ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-[#0BBF5C]">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900">Choose Time</h4>
                <p className="text-[10px] text-gray-400">12-hour AM / PM schedule</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSetCurrentTime}
              className="inline-flex items-center gap-1 rounded-md border border-gray-200 px-2 py-1 text-[11px] font-medium text-gray-600 hover:border-[#0BBF5C] hover:text-[#0BBF5C] transition-colors"
              title="Set to Current Time"
            >
              <Sparkles className="h-3 w-3 text-amber-500" />
              Now
            </button>
          </div>

          {/* Large Time Display Badge */}
          <div className="flex items-center justify-center gap-2 rounded-xl bg-gray-50/80 p-3 mb-3 border border-gray-100">
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-2xl font-extrabold text-gray-900">
                {draftHour}
              </span>
              <span className="font-mono text-xl font-bold text-gray-400 animate-pulse">
                :
              </span>
              <span className="font-mono text-2xl font-extrabold text-gray-900">
                {draftMinute}
              </span>
            </div>
            <div className="ml-2 rounded-md bg-[#0BBF5C]/10 px-2 py-0.5 text-xs font-extrabold text-[#0BBF5C]">
              {draftPeriod}
            </div>
          </div>

          {/* Time Selector Wheels (Hours, Minutes, AM/PM) */}
          <div className="grid grid-cols-3 gap-2 border border-gray-100 rounded-xl p-2 bg-gray-50/40 mb-3">
            {/* Hours Column */}
            <div>
              <div className="text-[10px] font-semibold text-center uppercase tracking-wider text-gray-400 pb-1.5">
                Hour
              </div>
              <div
                ref={hourListRef}
                className="max-h-36 overflow-y-auto space-y-1 pr-0.5 scrollbar-thin scrollbar-thumb-gray-200"
              >
                {HOURS.map((h) => {
                  const isSelected = h === draftHour;
                  return (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setDraftHour(h)}
                      className={`w-full py-1.5 rounded-lg text-xs font-medium transition-all ${
                        isSelected
                          ? "bg-[#0BBF5C] text-white font-bold shadow-sm shadow-[#0BBF5C]/30 scale-[1.02]"
                          : "text-gray-700 hover:bg-white hover:text-gray-900"
                      }`}
                    >
                      {h}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Minutes Column */}
            <div>
              <div className="text-[10px] font-semibold text-center uppercase tracking-wider text-gray-400 pb-1.5">
                Minute
              </div>
              <div
                ref={minuteListRef}
                className="max-h-36 overflow-y-auto space-y-1 pr-0.5 scrollbar-thin scrollbar-thumb-gray-200"
              >
                {MINUTES.map((m) => {
                  const isSelected = m === draftMinute;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDraftMinute(m)}
                      className={`w-full py-1.5 rounded-lg text-xs font-medium transition-all ${
                        isSelected
                          ? "bg-[#0BBF5C] text-white font-bold shadow-sm shadow-[#0BBF5C]/30 scale-[1.02]"
                          : "text-gray-700 hover:bg-white hover:text-gray-900"
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* AM / PM Column */}
            <div>
              <div className="text-[10px] font-semibold text-center uppercase tracking-wider text-gray-400 pb-1.5">
                Period
              </div>
              <div className="space-y-2 pt-1">
                {["AM", "PM"].map((p) => {
                  const isSelected = p === draftPeriod;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setDraftPeriod(p)}
                      className={`w-full py-3 rounded-lg text-xs font-bold transition-all ${
                        isSelected
                          ? "bg-slate-900 text-white shadow-sm"
                          : "border border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick Presets Section */}
          {presets && presets.length > 0 && (
            <div className="mb-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                Popular Presets
              </div>
              <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                {presets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handlePresetSelect(preset)}
                    className="rounded-md border border-gray-100 bg-gray-50 px-2 py-0.5 text-[11px] font-medium text-gray-600 hover:border-[#0BBF5C] hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-3">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleApply()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0BBF5C] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-[#0aa851] transition-colors"
            >
              <Check className="h-3.5 w-3.5" />
              Set Time
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomTimePicker;

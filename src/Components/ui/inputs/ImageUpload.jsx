"use client";

import React, { useState } from "react";
import { CloudUpload, X } from "lucide-react";

/**
 * Reusable Drag & Drop Image Upload Component
 * value: File object OR image URL string
 */
export function ImageUpload({
  label = "Upload Image",
  value,
  onChange,
  onRemove,
  required = false,
  error,
  helperText = "PNG, JPG, SVG up to 10MB",
  accept = "image/*",
  previewHeight = "h-20",
  className = "",
  disabled = false,
}) {
  const [isDragOver, setIsDragOver] = useState(false);

  // Compute preview URL whether value is File or string URL
  const previewUrl =
    value instanceof File
      ? URL.createObjectURL(value)
      : typeof value === "string" && value.trim()
      ? value
      : null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file && onChange) {
      onChange(file);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/") && onChange) {
      onChange(file);
    }
  };

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-sm font-medium text-gray-800">
            {label} {required && <span className="text-rose-500">*</span>}
          </label>
          <span className="text-xs text-gray-400">{helperText}</span>
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
          isDragOver
            ? "border-[#0BBF5C] bg-emerald-50/40"
            : error
            ? "border-rose-400 bg-rose-50/20"
            : "border-gray-200 bg-white hover:border-[#0BBF5C]/50 hover:bg-emerald-50/20"
        } ${disabled ? "opacity-60 cursor-not-allowed bg-gray-50" : "cursor-pointer"}`}
      >
        {previewUrl ? (
          <div className="relative flex flex-col items-center">
            <img
              src={previewUrl}
              alt="Uploaded preview"
              className={`${previewHeight} w-auto max-w-[200px] object-contain rounded-lg mb-2 shadow-sm border border-gray-100`}
            />

            {onRemove && !disabled && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove();
                }}
                className="absolute -top-2 -right-2 p-1 bg-white hover:bg-rose-50 text-rose-600 rounded-full shadow border border-gray-200 transition-colors"
                title="Remove image"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            <p className="text-xs text-emerald-600 font-medium mt-1">
              Click or drag to replace image
            </p>
          </div>
        ) : (
          <>
            <span className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-gray-500">
              <CloudUpload className="h-5 w-5" />
            </span>
            <p className="text-sm text-gray-600">
              <span className="font-semibold text-emerald-600">
                Click to upload
              </span>{" "}
              or drag and drop
            </p>
            <p className="mt-0.5 text-xs text-gray-400">{helperText}</p>
          </>
        )}

        <input
          type="file"
          accept={accept}
          disabled={disabled}
          onChange={handleFileChange}
          className="absolute inset-0 h-full w-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        />
      </div>

      {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
    </div>
  );
}

export default ImageUpload;

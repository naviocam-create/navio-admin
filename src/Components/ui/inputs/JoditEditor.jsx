"use client";

import React, { useRef, useMemo } from "react";
import dynamic from "next/dynamic";

const Jodit = dynamic(() => import("jodit-react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50/70 text-sm text-gray-500">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#0BBF5C] border-t-transparent" />
      <span>Loading Rich Text Editor...</span>
    </div>
  ),
});

/**
 * Reusable Jodit React Rich Text Editor
 */
export function JoditEditor({
  value = "",
  onChange,
  onBlur,
  placeholder = "Start writing policy content...",
  minHeight = 360,
  label,
  required = false,
  error,
  helperText,
  className = "",
}) {
  const editor = useRef(null);

  const config = useMemo(
    () => ({
      readonly: false,
      placeholder,
      minHeight,
      height: 440,
      theme: "default",
      style: {
        color: "#1e293b",
        backgroundColor: "#ffffff",
        fontFamily: "Arial, Helvetica, sans-serif",
        fontSize: "14px",
      },
      toolbarAdaptive: false,
      showCharsCounter: true,
      showWordsCounter: true,
      showXPathInStatusbar: false,
      askBeforePasteHTML: false,
      askBeforePasteFromWord: false,
      defaultActionOnPaste: "insert_as_html",
      uploader: {
        insertImageAsBase64URI: true,
      },
      buttons: [
        "source",
        "|",
        "bold",
        "italic",
        "underline",
        "strikethrough",
        "|",
        "superscript",
        "subscript",
        "|",
        "ul",
        "ol",
        "|",
        "outdent",
        "indent",
        "|",
        "font",
        "fontsize",
        "brush",
        "paragraph",
        "|",
        "image",
        "table",
        "link",
        "|",
        "align",
        "undo",
        "redo",
        "|",
        "hr",
        "eraser",
        "fullsize",
      ],
    }),
    [placeholder, minHeight]
  );

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-sm font-medium text-gray-800">
            {label} {required && <span className="text-rose-500">*</span>}
          </label>
          {helperText && !error && (
            <span className="text-xs text-gray-400">{helperText}</span>
          )}
        </div>
      )}

      <div
        className={`rounded-xl overflow-hidden border bg-white transition-colors ${
          error ? "border-rose-400" : "border-gray-200 focus-within:border-[#0BBF5C]"
        }`}
      >
        <Jodit
          ref={editor}
          value={value || ""}
          config={config}
          onBlur={(newContent) => {
            if (onBlur) onBlur(newContent);
            if (onChange) onChange(newContent);
          }}
        />
      </div>

      {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
    </div>
  );
}

export default JoditEditor;


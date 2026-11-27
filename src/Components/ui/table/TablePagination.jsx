"use client";

import React from "react";
import { useLanguage } from "@/hooks/use-language";

/**
 * Reusable TablePagination Component
 */
export function TablePagination({
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = 8,
  onPageChange,
  pageSizeOptions = null,
  onPageSizeChange = null,
  className = "",
}) {
  const { t } = useLanguage();
  // Automatically calculate totalPages from totalItems and pageSize if totalPages is 1 or omitted
  const calculatedTotalPages =
    totalItems > 0 && pageSize > 0 ? Math.ceil(totalItems / pageSize) : 1;
  const safeTotalPages = Math.max(1, totalPages && totalPages > 1 ? totalPages : calculatedTotalPages);
  const safeCurrentPage = Math.min(Math.max(1, currentPage), safeTotalPages);

  const firstShown = totalItems ? (safeCurrentPage - 1) * pageSize + 1 : 0;
  const lastShown = Math.min(safeCurrentPage * pageSize, totalItems);

  // Generate page items list (with ellipsis if large)
  const getPageNumbers = () => {
    if (safeTotalPages <= 7) {
      return Array.from({ length: safeTotalPages }, (_, i) => i + 1);
    }
    if (safeCurrentPage <= 4) {
      return [1, 2, 3, 4, 5, "…", safeTotalPages];
    }
    if (safeCurrentPage >= safeTotalPages - 3) {
      return [
        1,
        "…",
        safeTotalPages - 4,
        safeTotalPages - 3,
        safeTotalPages - 2,
        safeTotalPages - 1,
        safeTotalPages,
      ];
    }
    return [
      1,
      "…",
      safeCurrentPage - 1,
      safeCurrentPage,
      safeCurrentPage + 1,
      "…",
      safeTotalPages,
    ];
  };

  const pages = getPageNumbers();

  return (
    <div
      className={`flex flex-col gap-3 border-t border-gray-100 px-6 py-4 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between bg-white rounded-b-2xl ${className}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span>
          {totalItems === 0 ? (
            t("0 to 0 of 0 entries")
          ) : (
            <>
              {t("Showing")} <span className="font-semibold text-gray-800">{firstShown}</span> {t("to")}{" "}
              <span className="font-semibold text-gray-800">{lastShown}</span> {t("of")}{" "}
              <span className="font-semibold text-gray-800">{totalItems}</span> {t("entries")}
            </>
          )}
        </span>
        {pageSizeOptions && pageSizeOptions.length > 0 && onPageSizeChange && (
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <span>• {t("Show")}</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs text-gray-800 font-semibold focus:border-[#0BBF5C] focus:outline-none cursor-pointer"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 select-none">
        <button
          type="button"
          onClick={() => onPageChange && onPageChange(safeCurrentPage - 1)}
          disabled={safeCurrentPage <= 1}
          className="cursor-pointer rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
        >
          {t("Previous")}
        </button>

        {pages.map((p, idx) =>
          p === "…" ? (
            <span key={idx} className="px-2 text-gray-400">
              …
            </span>
          ) : (
            <button
              key={idx}
              type="button"
              onClick={() => onPageChange && onPageChange(p)}
              className={`h-8 min-w-8 cursor-pointer rounded-md px-2 text-sm font-medium transition-colors ${
                p === safeCurrentPage
                  ? "bg-[#0BBF5C] text-white shadow-sm"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              {p}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange && onPageChange(safeCurrentPage + 1)}
          disabled={safeCurrentPage >= safeTotalPages}
          className="cursor-pointer rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
        >
          {t("Next")}
        </button>
      </div>
    </div>
  );
}

export default TablePagination;

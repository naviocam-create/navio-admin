"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { EmptyState } from "./EmptyState";
import { TablePagination } from "./TablePagination";
import { useLanguage } from "@/hooks/use-language";

/**
 * Reusable DataTable component
 * Supports both declarative data rendering via `data` + `renderRow`
 * and direct `children` composition.
 *
 * @param {Array} columns - Array of { key, label, className, align: "left"|"center"|"right" }
 * @param {Array} [data] - Records array to iterate over using renderRow
 * @param {Function} [renderRow] - (item, index) => <tr key={...}>...</tr>
 * @param {React.ReactNode} [children] - Custom <tr> children if data is omitted
 * @param {boolean} [loading=false] - Shows loading spinner row
 * @param {string} [loadingMessage] - Message during loading
 * @param {boolean} [empty=false] - Shows EmptyState row
 * @param {string} [emptyMessage="No records found"]
 * @param {string} [emptyDescription="There are no entries to display at this time."]
 * @param {React.ReactNode} [emptyAction]
 * @param {React.ComponentType} [emptyIcon]
 * @param {Object} [pagination] - TablePagination props { currentPage, totalPages, totalItems, pageSize, onPageChange, pageSizeOptions, onPageSizeChange }
 * @param {string} [className=""] - Outer card container classes
 * @param {string} [tableClassName=""] - <table> classes
 * @param {string} [headerClassName=""] - <thead> classes
 */
export function DataTable({
  columns = [],
  data = null,
  renderRow = null,
  children = null,
  loading = false,
  loadingMessage = "Loading data, please wait...",
  empty = false,
  emptyMessage = "No records found",
  emptyDescription = "There are no entries to display at this time.",
  emptyAction = null,
  emptyIcon = null,
  pagination = null,
  className = "",
  tableClassName = "",
  headerClassName = "",
}) {
  const { t } = useLanguage();
  const isActuallyEmpty =
    empty || (data !== null && Array.isArray(data) && data.length === 0);

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xs ${className}`}
    >
      <div className="overflow-x-auto">
        <table className={`w-full text-left divide-y divide-gray-100 ${tableClassName}`}>
          {columns.length > 0 && (
            <thead
              className={`border-b border-gray-100 bg-gray-50/80 text-xs font-bold uppercase tracking-wider text-gray-500 ${headerClassName}`}
            >
              <tr>
                {columns.map((col, idx) => {
                  const headerText = col.label ?? col.title;
                  return (
                    <th
                      key={col.key || col.id || idx}
                      scope="col"
                      className={`px-3.5 sm:px-5 py-3 sm:py-3.5 ${
                        col.key === "actions" || col.id === "actions"
                          ? "sticky right-0 bg-gray-50/95 backdrop-blur-xs z-10 shadow-[-6px_0_8px_-2px_rgba(0,0,0,0.06)] text-right"
                          : col.align === "center"
                          ? "text-center"
                          : col.align === "right"
                          ? "text-right"
                          : "text-left"
                      } ${col.className || ""}`}
                    >
                      {typeof headerText === "string" ? t(headerText) : headerText}
                    </th>
                  );
                })}
              </tr>
            </thead>
          )}

          <tbody className="divide-y divide-gray-100 bg-white text-sm">
            {loading ? (
              <tr>
                <td
                  colSpan={columns.length || 1}
                  className="px-6 py-12 text-center text-sm text-gray-500"
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Loader2 className="h-6 w-6 animate-spin text-[#0BBF5C]" />
                    <span className="text-gray-500 text-xs font-medium">
                      {typeof loadingMessage === "string" ? t(loadingMessage) : loadingMessage}
                    </span>
                  </div>
                </td>
              </tr>
            ) : isActuallyEmpty ? (
              <tr>
                <td colSpan={columns.length || 1} className="p-0">
                  <EmptyState
                    title={typeof emptyMessage === "string" ? t(emptyMessage) : emptyMessage}
                    description={typeof emptyDescription === "string" ? t(emptyDescription) : emptyDescription}
                    action={emptyAction}
                    icon={emptyIcon || undefined}
                  />
                </td>
              </tr>
            ) : data && renderRow ? (
              data.map((item, index) => renderRow(item, index))
            ) : data && Array.isArray(data) && data.length > 0 ? (
              data.map((item, index) => (
                <tr
                  key={item._id || item.id || index}
                  className="transition-colors hover:bg-gray-50/70"
                >
                  {columns.map((col, cIdx) => (
                    <td
                      key={col.key || col.id || cIdx}
                      className={`px-3.5 sm:px-5 py-3 sm:py-4 ${
                        col.key === "actions" || col.id === "actions"
                          ? "sticky right-0 bg-white/95 backdrop-blur-xs z-10 shadow-[-6px_0_8px_-2px_rgba(0,0,0,0.06)] text-right"
                          : col.align === "center"
                          ? "text-center"
                          : col.align === "right"
                          ? "text-right"
                          : "text-left"
                      } ${col.className || col.cellClassName || ""}`}
                    >
                      {col.render
                        ? col.render(item, index)
                        : item[col.key] ?? "—"}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              children
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <TablePagination {...pagination} />
      )}
    </div>
  );
}

export default DataTable;

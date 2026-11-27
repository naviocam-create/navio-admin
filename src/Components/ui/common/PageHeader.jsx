"use client";

import React from "react";
import { useLanguage } from "@/hooks/use-language";

/**
 * Reusable PageHeader Component
 */
export function PageHeader({
  title,
  description,
  subtitle,
  badge,
  actions,
  action,
  className = "",
}) {
  const { t } = useLanguage();
  const resolvedDescription = description || subtitle;
  const resolvedActions = actions || action;

  return (
    <div
      className={`flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between ${className}`}
    >
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            {typeof title === "string" ? t(title) : title}
          </h1>
          {badge && (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              {typeof badge === "string" ? t(badge) : badge}
            </span>
          )}
        </div>
        {resolvedDescription && (
          <p className="mt-1 text-sm text-gray-600 leading-relaxed">
            {typeof resolvedDescription === "string" ? t(resolvedDescription) : resolvedDescription}
          </p>
        )}
      </div>

      {resolvedActions && (
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {resolvedActions}
        </div>
      )}
    </div>
  );
}

export default PageHeader;

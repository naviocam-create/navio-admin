"use client";

import { useLanguage } from "@/hooks/use-language";
import React from "react";
import { BaseDrawer } from "@/Components/ui";
import currencySign from "@/utils/currencySign";

export default function CouponHistoryDrawer({
  isOpen,
  onClose,
  coupon,
  redemptions,
  loading,
}) {
  const { t } = useLanguage();
  return (
    <BaseDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={t("Redemptions — {code}", { code: coupon?.code || "" })}
      subtitle={`Audit log of customers who applied coupon "${coupon?.name || ""}"`}
      size="md"
    >
      <div className="space-y-4">
        {loading ? (
          <div className="py-12 text-center text-gray-400">
            <div className="h-6 w-6 mx-auto animate-spin rounded-full border-2 border-[#0BBF5C] border-t-transparent mb-2" />
            <span>Loading redemption records...</span>
          </div>
        ) : redemptions.length > 0 ? (
          <div className="divide-y divide-gray-100">
            {redemptions.map((r) => (
              <div key={r._id} className="py-3.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-900 text-sm">
                    {r.user_id?.username || r.user_id?.email || "User"}
                  </span>
                  <span className="text-emerald-700 font-semibold text-sm">
                    -{currencySign(r.discountAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>
                    Service: <b className="text-gray-700">{r.service}</b>
                    {r.order_ref_id ? ` • #${r.order_ref_id}` : ""}
                  </span>
                  <span>
                    {new Date(r.createdAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center text-gray-400 text-sm">
            No confirmed redemptions recorded for this coupon yet.
          </div>
        )}
      </div>
    </BaseDrawer>
  );
}

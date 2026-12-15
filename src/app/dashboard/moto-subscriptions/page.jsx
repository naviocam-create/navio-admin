"use client";

import React, { useCallback, useEffect, useState } from "react";
import { apiCall } from "@/lib/apiCall";
import { useLanguage } from "@/hooks/use-language";
import { toast } from "react-toastify";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import {
  Bike,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Lock,
  Unlock,
  RefreshCw,
  Search,
  CheckCircle2,
  Calendar,
  Wallet,
  Sparkles,
  ArrowRight,
  Filter,
  Play,
  Gift,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function MotoSubscriptionsAdminPage() {
  const { t, lang } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [subscriptions, setSubscriptions] = useState([]);
  const [kpis, setKpis] = useState({
    totalActive: 0,
    totalGrace: 0,
    totalOverdue: 0,
    totalWaived: 0,
    totalCollected: 0,
    collectionsCount: 0,
  });
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalDocs, setTotalDocs] = useState(0);

  // Settings
  const [weeklyFee, setWeeklyFee] = useState("2000");
  const [weeklyFeeEnabled, setWeeklyFeeEnabled] = useState(true);
  const [savingFee, setSavingFee] = useState(false);
  const [triggering, setTriggering] = useState(false);

  // Action Modals
  const [actionModal, setActionModal] = useState(null); // { type: 'waive' | 'lock', sub: {...} }
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchSubscriptions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiCall({
        url: "/admin/subscriptions/moto",
        method: "GET",
        params: {
          status: statusFilter === "ALL" ? "" : statusFilter,
          search: search.trim(),
          page,
          limit: 15,
        },
      });

      const payload = res?.data || res || {};
      if (res?.status || res?.success || payload?.subscriptions) {
        setSubscriptions(payload.subscriptions || []);
        if (payload.kpis) setKpis(payload.kpis);
        if (payload.weeklyFeeAmount !== undefined) {
          setWeeklyFee(String(payload.weeklyFeeAmount));
        }
        if (payload.weeklyFeeEnabled !== undefined) {
          setWeeklyFeeEnabled(Boolean(payload.weeklyFeeEnabled));
        }
        if (payload.pagination) {
          setTotalPages(payload.pagination.totalPages || 1);
          setTotalDocs(payload.pagination.totalDocs || 0);
        }
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || t("Failed to load subscriptions"));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, page, t]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  const handleSaveFee = async () => {
    const num = Number(weeklyFee);
    if (isNaN(num) || num < 0) {
      toast.error(t("Please enter a valid amount"));
      return;
    }
    setSavingFee(true);
    try {
      const res = await apiCall({
        url: "/admin/subscriptions/moto/fee",
        method: "PUT",
        data: {
          feeAmount: num,
          weeklyFeeAmount: num,
          enabled: weeklyFeeEnabled,
          weeklyFeeEnabled,
        },
      });
      if (res?.status || res?.success) {
        toast.success(t("Weekly subscription settings updated!"));
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || t("Failed to update settings"));
    } finally {
      setSavingFee(false);
    }
  };

  const handleTriggerCron = async () => {
    const result = await Swal.fire({
      title: t("Trigger Weekly Deduction?"),
      text: t("Run weekly subscription deduction now for all active moto drivers?"),
      icon: "question",
      showCancelButton: true,
      confirmButtonText: t("Yes, trigger deduction"),
      cancelButtonText: t("Cancel"),
    });

    if (!result.isConfirmed) {
      return;
    }
    setTriggering(true);
    try {
      const res = await apiCall({
        url: "/admin/subscriptions/trigger-cron",
        method: "POST",
      });
      if (res?.status || res?.success) {
        const stats = res?.data?.stats || res?.stats || {};
        toast.success(
          t("{result} ({processed} processed, {collected} collected, {locked} locked)", { result: t("Weekly deductions processed!"), processed: stats.processed || 0, collected: stats.collected || 0, locked: stats.locked || 0 })
        );
        fetchSubscriptions();
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || t("Failed to run deduction"));
    } finally {
      setTriggering(false);
    }
  };

  const handleActionSubmit = async () => {
    if (!actionModal) return;
    setSubmitting(true);
    try {
      if (actionModal.type === "waive") {
        const res = await apiCall({
          url: "/admin/subscriptions/waive",
          method: "POST",
          data: {
            subscriptionId: actionModal.sub._id,
            reason: reason.trim() || "Exonération administrative de 7 jours",
            days: 7,
          },
        });
        if (res?.status || res?.success) {
          toast.success(t("Subscription waived for 7 days!"));
        }
      } else if (actionModal.type === "lock") {
        const isLocking = actionModal.sub.status !== "OVERDUE" && actionModal.sub.status !== "SUSPENDED";
        const res = await apiCall({
          url: "/admin/subscriptions/lockout-toggle",
          method: "POST",
          data: {
            subscriptionId: actionModal.sub._id,
            lock: isLocking,
            reason: reason.trim() || "Modification administrative du statut",
          },
        });
        if (res?.status || res?.success) {
          toast.success(
            isLocking
              ? t("Driver locked out of service")
              : t("Driver unlocked and reactivated")
          );
        }
      }
      setActionModal(null);
      setReason("");
      fetchSubscriptions();
    } catch (err) {
      toast.error(err?.response?.data?.message || t("Action failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const fmtCurrency = (val) => {
    return `${Number(val || 0).toLocaleString("fr-FR")} FCFA`;
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "ACTIVE":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            {t("Active")}
          </span>
        );
      case "GRACE_PERIOD":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-300">
            <Clock className="w-3.5 h-3.5 text-emerald-700" />
            {t("Grace Period")}
          </span>
        );
      case "OVERDUE":
      case "SUSPENDED":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50/80 text-emerald-900 border border-emerald-300">
            <Lock className="w-3.5 h-3.5 text-emerald-700" />
            {t("Suspended")}
          </span>
        );
      case "WAIVED":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Gift className="w-3.5 h-3.5 text-emerald-600" />
            {t("Waived")}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200">
            {status}
          </span>
        );
    }
  };

  return (
    <div className=" space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#00A862] flex items-center justify-center border border-emerald-100 shadow-2xs">
              <Bike className="w-5 h-5" />
            </div>
            <span>{t("Moto Weekly Subscriptions")}</span>
          </h1>
          <p className="text-xs md:text-sm text-gray-500 mt-1">
            {t("Manage weekly driver subscriptions, grace periods, and automatic deductions.")}
          </p>
        </div>

        {/* Global Controls: Save Fee & Trigger Deduction (All Green Theme) */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-gray-200 shadow-xs">
            <label className="text-xs font-semibold text-gray-700">
              {t("Weekly Fee:")}
            </label>
            <input
              type="number"
              value={weeklyFee}
              onChange={(e) => setWeeklyFee(e.target.value)}
              className="w-20 px-2 py-1 text-xs font-mono font-bold border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00A862]/20 focus:border-[#00A862]"
            />
            <span className="text-xs text-gray-500 font-medium">FCFA</span>

            <button
              type="button"
              onClick={() => setWeeklyFeeEnabled(!weeklyFeeEnabled)}
              className={`text-[10px] font-bold px-2 py-1 rounded-md transition cursor-pointer ${weeklyFeeEnabled
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-gray-100 text-gray-500"
                }`}
            >
              {weeklyFeeEnabled ? t("Active") : t("Paused")}
            </button>

            <button
              type="button"
              onClick={handleSaveFee}
              disabled={savingFee}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#00A862] hover:bg-[#008f53] rounded-lg disabled:opacity-50 transition cursor-pointer shadow-2xs"
            >
              {savingFee ? t("Saving...") : t("Save")}
            </button>
          </div>

          <button
            type="button"
            onClick={handleTriggerCron}
            disabled={triggering}
            className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#00A862] hover:bg-[#008f53] rounded-xl shadow-xs disabled:opacity-50 transition cursor-pointer"
          >
            <Play className={`w-3.5 h-3.5 ${triggering ? "animate-spin" : ""}`} />
            <span>{triggering ? t("Processing...") : t("Trigger Weekly Deduction")}</span>
          </button>

          <button
            type="button"
            onClick={fetchSubscriptions}
            disabled={loading}
            className="p-2 text-gray-600 hover:text-emerald-700 bg-white border border-gray-200 hover:border-emerald-300 rounded-xl hover:bg-emerald-50/50 transition cursor-pointer"
            title={t("Refresh")}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* KPI Cards Grid - All Green Unified Brand Styling */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4">
        {/* 1. Active Drivers */}
        <div className="bg-white p-4 md:p-5 rounded-2xl border border-emerald-100/80 bg-linear-to-br from-emerald-50/30 to-white shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-600">{t("Active Drivers")}</p>
            <p className="text-xl md:text-2xl font-black text-emerald-600 mt-1">{kpis.totalActive}</p>
            <p className="text-[11px] text-gray-500 mt-0.5">{t("Eligible for rides")}</p>
          </div>
          <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-[#00A862]">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* 2. Grace Period */}
        <div className="bg-white p-4 md:p-5 rounded-2xl border border-emerald-100/80 bg-linear-to-br from-emerald-50/30 to-white shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-600">{t("Grace Period")}</p>
            <p className="text-xl md:text-2xl font-black text-emerald-700 mt-1">{kpis.totalGrace}</p>
            <p className="text-[11px] text-gray-500 mt-0.5">{t("Pending auto-lock")}</p>
          </div>
          <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-[#00A862]">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        {/* 3. Suspended */}
        <div className="bg-white p-4 md:p-5 rounded-2xl border border-emerald-100/80 bg-linear-to-br from-emerald-50/30 to-white shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-600">{t("Suspended")}</p>
            <p className="text-xl md:text-2xl font-black text-emerald-800 mt-1">{kpis.totalOverdue}</p>
            <p className="text-[11px] text-gray-500 mt-0.5">{t("Forced offline")}</p>
          </div>
          <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-[#00A862]">
            <Lock className="w-5 h-5" />
          </div>
        </div>

        {/* 4. Waived */}
        <div className="bg-white p-4 md:p-5 rounded-2xl border border-emerald-100/80 bg-linear-to-br from-emerald-50/30 to-white shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-600">{t("Waived")}</p>
            <p className="text-xl md:text-2xl font-black text-emerald-700 mt-1">{kpis.totalWaived}</p>
            <p className="text-[11px] text-gray-500 mt-0.5">{t("Temporary waivers")}</p>
          </div>
          <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-[#00A862]">
            <Gift className="w-5 h-5" />
          </div>
        </div>

        {/* 5. Total Collected */}
        <div className="bg-white p-4 md:p-5 rounded-2xl border border-emerald-100/80 bg-linear-to-br from-emerald-50/30 to-white shadow-xs flex items-center justify-between col-span-2 md:col-span-1">
          <div>
            <p className="text-xs font-semibold text-gray-600">{t("Total Collected")}</p>
            <p className="text-lg md:text-xl font-black text-emerald-700 mt-1">{fmtCurrency(kpis.totalCollected)}</p>
            <p className="text-[11px] text-emerald-600 font-medium mt-0.5">
              {kpis.collectionsCount || 0} {t("deductions completed")}
            </p>
          </div>
          <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-[#00A862]">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters & Search - Green Theme */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto">
          {[
            { id: "ALL", label: t("All") },
            { id: "ACTIVE", label: t("Active") },
            { id: "GRACE_PERIOD", label: t("In Grace") },
            { id: "OVERDUE", label: t("Suspended") },
            { id: "WAIVED", label: t("Waived") },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${statusFilter === tab.id
                  ? "bg-[#00A862] text-white shadow-xs"
                  : "text-gray-600 hover:bg-emerald-50 hover:text-emerald-800"
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder={t("Search driver by name, phone, or vehicle...")}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#00A862]/20 focus:border-[#00A862] transition"
          />
        </div>
      </div>

      {/* Subscriptions Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-emerald-50/40 border-b border-gray-100 text-xs font-bold text-gray-700">
                <th className="py-3.5 px-4">{t("Driver")}</th>
                <th className="py-3.5 px-4">{t("Vehicle")}</th>
                <th className="py-3.5 px-4">{t("Status")}</th>
                <th className="py-3.5 px-4">{t("Period End")}</th>
                <th className="py-3.5 px-4">{t("Grace Period")}</th>
                <th className="py-3.5 px-4 text-right">{t("Wallet Balance")}</th>
                <th className="py-3.5 px-4 text-right">{t("Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-gray-500">
                    <div className="w-7 h-7 border-2 border-[#00A862] border-t-transparent rounded-full animate-spin mx-auto mb-2.5" />
                    <p className="font-medium">{t("Loading moto subscriptions...")}</p>
                  </td>
                </tr>
              ) : subscriptions.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-gray-400 font-medium">
                    {t("No moto subscriptions found.")}
                  </td>
                </tr>
              ) : (
                subscriptions.map((sub) => {
                  const driver = sub.driver_id || {};
                  const user = sub.user_id || {};
                  const periodEnd = sub.current_period_end ? new Date(sub.current_period_end) : null;
                  const graceEnd = sub.grace_period_end ? new Date(sub.grace_period_end) : null;
                  const isSuspended = sub.status === "OVERDUE" || sub.status === "SUSPENDED" || driver.status === "Suspended_UnpaidFee";
                  const feeAmount = Number(weeklyFee) || 2000;
                  const hasEnoughBalance = (driver.wallet || 0) >= feeAmount;

                  return (
                    <tr key={sub._id} className="hover:bg-emerald-50/20 transition">
                      {/* Driver */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-100 text-[#00A862] font-black flex items-center justify-center text-xs">
                            {(driver.name || driver.username || "M")[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-gray-900">{driver.name || driver.username || t("Moto Driver")}</p>
                            <p className="text-[11px] text-gray-400 font-mono mt-0.5">{driver.phone || user.phone || "-"}</p>
                          </div>
                        </div>
                      </td>

                      {/* Vehicle */}
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-gray-800 flex items-center gap-1.5">
                          <Bike className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{driver.vehicle_company || "Moto-Taxi"} {driver.vehicle_model || ""}</span>
                        </p>
                        <p className="text-[11px] text-gray-400 font-mono mt-0.5">{fmtCurrency(feeAmount)} / sem.</p>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">{getStatusBadge(sub.status)}</td>

                      {/* Expiration Date */}
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-gray-900">
                          {periodEnd ? periodEnd.toISOString().substring(0, 10) : "-"}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          {periodEnd ? periodEnd.toISOString().substring(11, 16) + " (WAT)" : ""}
                        </p>
                      </td>

                      {/* Grace Period */}
                      <td className="py-3.5 px-4">
                        {sub.status === "GRACE_PERIOD" && graceEnd ? (
                          <div className="text-emerald-800 font-medium">
                            <p className="text-[10px] uppercase font-bold text-emerald-700">{t("Expires at:")}</p>
                            <p className="text-xs font-semibold">{graceEnd.toISOString().substring(0, 16).replace("T", " ")}</p>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-[11px]">-</span>
                        )}
                      </td>

                      {/* Wallet Balance */}
                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={`font-bold font-mono ${hasEnoughBalance ? "text-emerald-600" : "text-gray-700"
                            }`}
                        >
                          {fmtCurrency(driver.wallet || 0)}
                        </span>
                        <p className="text-[10px] text-gray-400 mt-0.5">
                          {hasEnoughBalance ? t("Sufficient") : t("Insufficient")}
                        </p>
                      </td>

                      {/* Actions (Green Theme) */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Waive 7 days */}
                          <button
                            type="button"
                            onClick={() => setActionModal({ type: "waive", sub })}
                            className="px-2.5 py-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-lg transition cursor-pointer"
                            title={t("Waive 7 days")}
                          >
                            <Gift className="w-3 h-3 inline mr-1 text-[#00A862]" />
                            {t("Waive")}
                          </button>

                          {/* Lock / Unlock */}
                          <button
                            type="button"
                            onClick={() => setActionModal({ type: "lock", sub })}
                            className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border transition cursor-pointer ${isSuspended
                                ? "text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border-emerald-200/80"
                                : "text-gray-700 bg-gray-50 hover:bg-gray-100 border-gray-200"
                              }`}
                            title={isSuspended ? t("Unlock") : t("Lock")}
                          >
                            {isSuspended ? (
                              <>
                                <Unlock className="w-3 h-3 inline mr-1 text-[#00A862]" />
                                {t("Unlock")}
                              </>
                            ) : (
                              <>
                                <Lock className="w-3 h-3 inline mr-1 text-gray-500" />
                                {t("Lock")}
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <div>
              {t("Showing")}{" "}
              <strong className="text-gray-900">{subscriptions.length}</strong> {t("of")}{" "}
              <strong className="text-gray-900">{totalDocs}</strong> {t("drivers")}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-300 disabled:opacity-40 transition flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                {t("Previous")}
              </button>
              <span className="font-bold text-gray-900 px-1">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-300 disabled:opacity-40 transition flex items-center gap-1 cursor-pointer"
              >
                {t("Next")}
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Action Reason Audit Modal - Green Theme */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-900 text-base">
                {actionModal.type === "waive"
                  ? t("Waive Subscription (7 days)")
                  : actionModal.sub.status === "OVERDUE" || actionModal.sub.status === "SUSPENDED"
                    ? t("Unlock Driver")
                    : t("Lock Driver")}
              </h3>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-gray-500">
              {actionModal.type === "waive"
                ? t("Driver will be temporarily exempted from weekly deductions for 7 days.")
                : t("This action updates the driver's service lockout status.")}
            </p>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                {t("Reason / Notes (Audit)")}
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                placeholder={t("Reason for this administrative decision...")}
                className="w-full text-xs p-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#00A862]/20 focus:border-[#00A862]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition cursor-pointer"
              >
                {t("Cancel")}
              </button>
              <button
                type="button"
                onClick={handleActionSubmit}
                disabled={submitting}
                className="px-4 py-2 text-xs font-bold text-white bg-[#00A862] hover:bg-[#008f53] rounded-xl disabled:opacity-50 transition cursor-pointer shadow-2xs"
              >
                {submitting ? t("Processing...") : t("Confirm")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

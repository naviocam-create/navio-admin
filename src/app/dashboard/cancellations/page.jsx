"use client";

import { useCallback, useEffect, useState } from "react";
import { apiCall } from "@/lib/apiCall";
import { useLanguage } from "@/hooks/use-language";
import { toast } from "react-toastify";
import {
  ShieldAlert,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
  Edit3,
  X,
} from "lucide-react";

const TABS = [
  { id: "accounts", label: "Restricted & Warned Accounts" },
  { id: "cancellations", label: "Cancelled Rides & Override" },
  { id: "parameters", label: "Threshold Parameters" },
  { id: "payments", label: "Payments & Refunds" },
  { id: "audit", label: "Audit Logs" },
];

export default function CancellationsAdminPage() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState("accounts");
  const [loading, setLoading] = useState(false);

  // Restricted & Warned Accounts
  const [drivers, setDrivers] = useState([]);
  const [clients, setClients] = useState([]);
  const [reactivatingId, setReactivatingId] = useState(null);

  // Cancelled Rides & Override
  const [cancellations, setCancellations] = useState([]);
  const [cancelledByFilter, setCancelledByFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [overrideModal, setOverrideModal] = useState(null);
  const [overrideCounted, setOverrideCounted] = useState(true);
  const [overrideReason, setOverrideReason] = useState("");
  const [submittingOverride, setSubmittingOverride] = useState(false);

  // Threshold Parameters
  const [params, setParams] = useState({
    driverWarningThreshold: 40,
    driverRestrictionThreshold: 80,
    customerWarningThreshold: 50,
    customerRestrictionThreshold: 80,
    evaluationWindowSize: 100,
  });
  const [savingParams, setSavingParams] = useState(false);

  // Reactivate Account Modal
  const [reactivateModal, setReactivateModal] = useState(null);
  const [reactivateReason, setReactivateReason] = useState("");
  const [reactivateComment, setReactivateComment] = useState("");

  // Payments & Refunds
  const [payments, setPayments] = useState([]);
  const [refundModal, setRefundModal] = useState(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [submittingRefund, setSubmittingRefund] = useState(false);

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState([]);

  const fetchRestrictedAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiCall({
        method: "GET",
        url: "/admin/rides/restricted-accounts",
      });
      const payload = res?.data || res;
      setDrivers(payload?.drivers || []);
      setClients(payload?.clients || []);
    } catch (err) {
      toast.error(err.message || t("Failed to load restricted accounts"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  const fetchCancellations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiCall({
        method: "GET",
        url: "/admin/rides/cancellations",
        params: {
          page,
          limit: 20,
          ...(cancelledByFilter ? { cancelled_by: cancelledByFilter } : {}),
        },
      });
      const payload = res?.data || res;
      setCancellations(payload?.cancellations || []);
      setTotalPages(payload?.totalPages || 1);
    } catch (err) {
      toast.error(err.message || t("Failed to load cancellations"));
    } finally {
      setLoading(false);
    }
  }, [page, cancelledByFilter, t]);

  const fetchParameters = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiCall({
        method: "GET",
        url: "/admin/rides/parameters",
      });
      const payload = res?.data || res;
      setParams({
        driverWarningThreshold: payload?.driverWarningThreshold ?? 40,
        driverRestrictionThreshold: payload?.driverRestrictionThreshold ?? 80,
        customerWarningThreshold: payload?.customerWarningThreshold ?? 50,
        customerRestrictionThreshold: payload?.customerRestrictionThreshold ?? 80,
        evaluationWindowSize: payload?.evaluationWindowSize ?? 100,
      });
    } catch (err) {
      toast.error(err.message || t("Failed to load parameters"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiCall({
        method: "GET",
        url: "/admin/rides/payments",
        params: { page: 1, limit: 30 },
      });
      const payload = res?.data || res;
      setPayments(payload?.payments || []);
    } catch (err) {
      toast.error(err.message || t("Failed to load payments"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  const fetchAuditLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiCall({
        method: "GET",
        url: "/admin/rides/audit-logs",
        params: { page: 1, limit: 50 },
      });
      const payload = res?.data || res;
      setAuditLogs(payload?.logs || []);
    } catch (err) {
      toast.error(err.message || t("Failed to load audit logs"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (activeTab === "accounts") fetchRestrictedAccounts();
    else if (activeTab === "cancellations") fetchCancellations();
    else if (activeTab === "parameters") fetchParameters();
    else if (activeTab === "payments") fetchPayments();
    else if (activeTab === "audit") fetchAuditLogs();
  }, [activeTab, fetchRestrictedAccounts, fetchCancellations, fetchParameters, fetchPayments, fetchAuditLogs]);

  const handleReactivate = (type, id, name) => {
    setReactivateModal({ type, id, name });
    setReactivateReason("");
    setReactivateComment("");
  };

  const handleConfirmReactivate = async (e) => {
    e.preventDefault();
    if (!reactivateReason.trim()) {
      toast.error(t("Please enter a reactivation reason"));
      return;
    }
    const { type, id } = reactivateModal;
    setReactivatingId(id);
    try {
      const res = await apiCall({
        method: "PUT",
        url: `/admin/rides/restricted-accounts/${type}/${id}/reactivate`,
        data: {
          reason: reactivateReason.trim(),
          comment: reactivateComment.trim(),
        },
      });
      toast.success(res?.message || t("Account reactivated successfully"));
      setReactivateModal(null);
      fetchRestrictedAccounts();
    } catch (err) {
      toast.error(err.message || t("Failed to reactivate account"));
    } finally {
      setReactivatingId(null);
    }
  };

  const openRefundModal = (p) => {
    setRefundModal(p);
    setRefundAmount(String(p.amount || p.ride_id?.final_price || ""));
    setRefundReason("");
  };

  const handleRefundSubmit = async (e) => {
    e.preventDefault();
    if (!refundReason.trim()) {
      toast.error(t("Please enter a refund reason"));
      return;
    }
    const rideId = refundModal?.ride_id?._id || refundModal?.ride_id;
    if (!rideId) {
      toast.error(t("Ride ID missing for refund"));
      return;
    }
    setSubmittingRefund(true);
    try {
      const res = await apiCall({
        method: "POST",
        url: "/ride/refund",
        data: {
          ride_id: rideId,
          amount: Number(refundAmount),
          reason: refundReason.trim(),
        },
      });
      toast.success(res?.message || t("Refund processed successfully"));
      setRefundModal(null);
      fetchPayments();
    } catch (err) {
      toast.error(err.message || t("Failed to process refund"));
    } finally {
      setSubmittingRefund(false);
    }
  };

  const openOverrideModal = (ride) => {
    setOverrideModal(ride);
    setOverrideCounted(Boolean(ride.cancellation_counted));
    setOverrideReason("");
  };

  const handleOverrideSubmit = async (e) => {
    e.preventDefault();
    if (!overrideReason.trim()) {
      toast.error(t("Please enter a justification note"));
      return;
    }
    setSubmittingOverride(true);
    try {
      const res = await apiCall({
        method: "PUT",
        url: `/admin/rides/cancellations/${overrideModal._id}/override`,
        data: {
          is_counted: overrideCounted,
          reason: overrideReason.trim(),
        },
      });
      toast.success(res?.message || t("Cancellation attribution updated"));
      setOverrideModal(null);
      fetchCancellations();
    } catch (err) {
      toast.error(err.message || t("Failed to override cancellation attribution"));
    } finally {
      setSubmittingOverride(false);
    }
  };

  const handleSaveParams = async (e) => {
    e.preventDefault();
    setSavingParams(true);
    try {
      const res = await apiCall({
        method: "PUT",
        url: "/admin/rides/parameters",
        data: {
          driverWarningThreshold: Number(params.driverWarningThreshold),
          driverRestrictionThreshold: Number(params.driverRestrictionThreshold),
          customerWarningThreshold: Number(params.customerWarningThreshold),
          customerRestrictionThreshold: Number(params.customerRestrictionThreshold),
          evaluationWindowSize: Number(params.evaluationWindowSize),
        },
      });
      toast.success(res?.message || t("Parameters updated successfully"));
    } catch (err) {
      toast.error(err.message || t("Failed to update parameters"));
    } finally {
      setSavingParams(false);
    }
  };

  const renderStatusBadge = (item) => {
    const restricted =
      item.is_restricted ||
      item.account_status === "RESTRICTED" ||
      item.status === "restricted";
    if (restricted) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">
          <ShieldAlert className="w-3.5 h-3.5" />
          {t("RESTRICTED")}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
        <AlertTriangle className="w-3.5 h-3.5" />
        {t("WARNING")}
      </span>
    );
  };

  const renderAccountTable = (title, rows, type) => (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-6">
      <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
        <h2 className="text-sm font-semibold text-slate-800">
          {t(title)} ({rows.length})
        </h2>
      </div>
      {rows.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500">
          {type === "driver"
            ? t("No warned or restricted driver accounts found.")
            : t("No warned or restricted client accounts found.")}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">{t("Name")}</th>
                <th className="px-4 py-3">{t("Contact")}</th>
                <th className="px-4 py-3">{t("Cancellation Rate")}</th>
                <th className="px-4 py-3">{t("Counted Rides")}</th>
                <th className="px-4 py-3">{t("Status")}</th>
                <th className="px-4 py-3">{t("Reason")}</th>
                <th className="px-4 py-3 text-right">{t("Action")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((item) => {
                const name =
                  item.username || item.user?.username || t("Unnamed");
                const contact =
                  item.phone ||
                  item.email ||
                  item.user?.phone ||
                  item.user?.email ||
                  "—";
                const isRestricted =
                  item.is_restricted ||
                  item.account_status === "RESTRICTED" ||
                  item.status === "restricted";

                return (
                  <tr key={item._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {name}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{contact}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {Math.round(Number(item.cancellation_rate || 0))}%
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {item.cancellation_count ?? 0} / {item.counted_rides ?? 0}
                    </td>
                    <td className="px-4 py-3">{renderStatusBadge(item)}</td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs truncate">
                      {item.restriction_reason || "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isRestricted ? (
                        <button
                          onClick={() => handleReactivate(type, item._id, name)}
                          disabled={reactivatingId === item._id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {reactivatingId === item._id
                            ? t("Reactivating...")
                            : t("Reactivate")}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {t("Monitoring")}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div className=" max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t("Cancellation & Restriction Management")}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t("Monitor high-cancellation drivers & clients, override attribution, and configure thresholds.")}
          </p>
        </div>
        <button
          onClick={() => {
            if (activeTab === "accounts") fetchRestrictedAccounts();
            else if (activeTab === "cancellations") fetchCancellations();
            else if (activeTab === "payments") fetchPayments();
            else if (activeTab === "audit") fetchAuditLogs();
            else fetchParameters();
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 self-start"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          {t("Refresh")}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 mb-6">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${activeTab === tab.id
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
          >
            {t(tab.label)}
          </button>
        ))}
      </div>

      {/* Tab 1: Restricted & Warned Accounts */}
      {activeTab === "accounts" && (
        <div>
          {renderAccountTable("Ride Drivers", drivers, "driver")}
          {renderAccountTable("Clients / Passengers", clients, "client")}
        </div>
      )}

      {/* Tab 2: Cancelled Rides & Override */}
      {activeTab === "cancellations" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
            <h2 className="text-sm font-semibold text-slate-800">
              {t("Cancelled Rides History")}
            </h2>
            <select
              value={cancelledByFilter}
              onChange={(e) => {
                setPage(1);
                setCancelledByFilter(e.target.value);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-700"
            >
              <option value="">{t("All Cancelled By")}</option>
              <option value="CLIENT">{t("Client")}</option>
              <option value="DRIVER">{t("Driver")}</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">{t("Ride ID")}</th>
                  <th className="px-4 py-3">{t("Client")}</th>
                  <th className="px-4 py-3">{t("Driver")}</th>
                  <th className="px-4 py-3">{t("Cancelled By")}</th>
                  <th className="px-4 py-3">{t("Reason")}</th>
                  <th className="px-4 py-3">{t("Counted")}</th>
                  <th className="px-4 py-3 text-right">{t("Action")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cancellations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500">
                      {t("No cancelled rides found.")}
                    </td>
                  </tr>
                ) : (
                  cancellations.map((ride) => (
                    <tr key={ride._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs text-slate-700">
                        {ride.order_id || ride.ride_id || ride._id.slice(-6)}
                      </td>
                      <td className="px-4 py-3 text-slate-800">
                        {ride.user?.username || ride.user?.phone || "—"}
                      </td>
                      <td className="px-4 py-3 text-slate-800">
                        {ride.driver_id?.username || ride.driver_id?.phone || "—"}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {ride.cancelled_by ? t(ride.cancelled_by) : "—"}
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-xs truncate">
                        {ride.cancellation_reason || ride.cancel_reason || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${ride.cancellation_counted
                              ? "bg-rose-100 text-rose-700"
                              : "bg-slate-100 text-slate-600"
                            }`}
                        >
                          {ride.cancellation_counted ? t("Counted") : t("Excluded")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => openOverrideModal(ride)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          {t("Override")}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-5 py-3 border-t border-slate-200 flex items-center justify-between text-sm">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-300 disabled:opacity-40"
              >
                {t("Previous")}
              </button>
              <span className="text-slate-600">
                {t("Page")} {page} / {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-300 disabled:opacity-40"
              >
                {t("Next")}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Threshold Parameters */}
      {activeTab === "parameters" && (
        <form
          onSubmit={handleSaveParams}
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 max-w-2xl"
        >
          <div className="flex items-center gap-2 mb-5">
            <SlidersHorizontal className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">
              {t("Cancellation Rate Thresholds & Window")}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t("Driver Warning Threshold (%)")}
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={params.driverWarningThreshold}
                onChange={(e) =>
                  setParams({ ...params, driverWarningThreshold: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t("Driver Restriction Threshold (%)")}
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={params.driverRestrictionThreshold}
                onChange={(e) =>
                  setParams({ ...params, driverRestrictionThreshold: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t("Client Warning Threshold (%)")}
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={params.customerWarningThreshold}
                onChange={(e) =>
                  setParams({ ...params, customerWarningThreshold: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t("Client Restriction Threshold (%)")}
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={params.customerRestrictionThreshold}
                onChange={(e) =>
                  setParams({
                    ...params,
                    customerRestrictionThreshold: e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t("Rolling Evaluation Window Size (rides)")}
              </label>
              <input
                type="number"
                min={5}
                max={500}
                value={params.evaluationWindowSize}
                onChange={(e) =>
                  setParams({ ...params, evaluationWindowSize: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingParams}
            className="px-5 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
          >
            {savingParams ? t("Saving...") : t("Save Parameters")}
          </button>
        </form>
      )}

      {/* Tab 4: Payments & Refunds */}
      {activeTab === "payments" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
            <h2 className="text-sm font-semibold text-slate-800">
              {t("Ride Payments & Refunds")} ({payments.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">{t("Ride ID")}</th>
                  <th className="px-4 py-3">{t("Client")}</th>
                  <th className="px-4 py-3">{t("Amount")}</th>
                  <th className="px-4 py-3">{t("Provider")}</th>
                  <th className="px-4 py-3">{t("Status")}</th>
                  <th className="px-4 py-3 text-right">{t("Action")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-500">
                      {t("No payment records found.")}
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs text-slate-700">
                        {p.ride_id?.order_id || String(p.ride_id?._id || p.ride_id || "").slice(-6)}
                      </td>
                      <td className="px-4 py-3 text-slate-800">
                        {p.client_id?.username || p.client_id?.phone || "—"}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {p.amount} {p.currency || "XAF"}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {p.provider || p.payment_method || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                          {p.payment_status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {p.payment_status !== "REFUNDED" && p.ride_id && (
                          <button
                            onClick={() => openRefundModal(p)}
                            className="px-3 py-1.5 rounded-lg border border-rose-300 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            {t("Refund")}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 5: Audit Logs */}
      {activeTab === "audit" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
            <h2 className="text-sm font-semibold text-slate-800">
              {t("Administrative Audit Logs")} ({auditLogs.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">{t("Date")}</th>
                  <th className="px-4 py-3">{t("Action")}</th>
                  <th className="px-4 py-3">{t("Admin")}</th>
                  <th className="px-4 py-3">{t("Target User")}</th>
                  <th className="px-4 py-3">{t("Reason")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-500">
                      {t("No audit logs recorded yet.")}
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                        {log.action}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {log.adminId?.username || log.adminId?.email || "Admin"}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {log.userId?.username || log.userId?.phone || "—"}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {log.reason || "—"}
                        {log.comment ? ` (${log.comment})` : ""}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reactivate Account Modal */}
      {reactivateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900">
                {t("Reactivate Account")}
              </h3>
              <button
                onClick={() => setReactivateModal(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmReactivate} className="space-y-4">
              <div className="text-sm text-slate-600">
                {t("Account")}: <span className="font-semibold text-slate-900">{reactivateModal.name}</span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t("Mandatory Reason *")}
                </label>
                <input
                  type="text"
                  required
                  value={reactivateReason}
                  onChange={(e) => setReactivateReason(e.target.value)}
                  placeholder={t("e.g. Driver provided valid explanation")}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t("Optional Comment")}
                </label>
                <textarea
                  rows={2}
                  value={reactivateComment}
                  onChange={(e) => setReactivateComment(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReactivateModal(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700"
                >
                  {t("Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={reactivatingId === reactivateModal.id}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
                >
                  {reactivatingId === reactivateModal.id ? t("Reactivating...") : t("Reactivate")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Refund Modal */}
      {refundModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900">
                {t("Issue Full or Partial Refund")}
              </h3>
              <button
                onClick={() => setRefundModal(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRefundSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t("Refund Amount (FCFA) *")}
                </label>
                <input
                  type="number"
                  min={1}
                  max={Number(refundModal.amount || refundModal.ride_id?.final_price || 100000)}
                  required
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t("Refund Reason *")}
                </label>
                <textarea
                  rows={3}
                  required
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder={t("Explain why this refund is issued...")}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRefundModal(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700"
                >
                  {t("Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={submittingRefund}
                  className="px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-50"
                >
                  {submittingRefund ? t("Processing...") : t("Confirm Refund")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Override Attribution Modal */}
      {overrideModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900">
                {t("Override Cancellation Attribution")}
              </h3>
              <button
                onClick={() => setOverrideModal(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleOverrideSubmit} className="space-y-4">
              <div className="text-xs text-slate-500">
                {t("Ride")}:{" "}
                <span className="font-mono text-slate-800">
                  {overrideModal.order_id || overrideModal._id}
                </span>
              </div>

              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={overrideCounted}
                  onChange={(e) => setOverrideCounted(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-600"
                />
                {t("Count this cancellation in user/driver rate")}
              </label>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t("Mandatory Justification Note *")}
                </label>
                <textarea
                  rows={3}
                  required
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder={t("Explain why attribution is being overridden...")}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOverrideModal(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700"
                >
                  {t("Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={submittingOverride}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
                >
                  {submittingOverride ? t("Saving...") : t("Confirm Override")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

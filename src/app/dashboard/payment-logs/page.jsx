"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  CreditCard,
  Search,
  RotateCw,
  Eye,
  FileCode,
  Copy,
  Check,
  AlertCircle,
  Clock,
  Globe,
  Phone,
  User,
  X,
} from "lucide-react";
import { apiCall } from "@/lib/apiCall";
import { useLanguage } from "@/hooks/use-language";
import { TablePagination } from "@/Components/ui";

const GATEWAY_OPTIONS = [
  { id: "ALL", labelEn: "All Gateways", labelFr: "Toutes les passerelles" },
  { id: "ORANGE_MONEY", labelEn: "Orange Money", labelFr: "Orange Money" },
  { id: "MTN_MOMO", labelEn: "MTN MoMo", labelFr: "MTN MoMo" },
  { id: "STRIPE", labelEn: "Stripe (Card)", labelFr: "Stripe (Carte)" },
  { id: "WALLET", labelEn: "Wallet", labelFr: "Portefeuille" },
];

const STATUS_OPTIONS = [
  { id: "ALL", labelEn: "All Statuses", labelFr: "Tous les statuts" },
  { id: "FAILED", labelEn: "Failed", labelFr: "Échoué" },
  { id: "SUCCESS", labelEn: "Success", labelFr: "Réussi" },
  { id: "PENDING", labelEn: "Pending", labelFr: "En attente" },
];

const CONTEXT_OPTIONS = [
  { id: "ALL", labelEn: "All Contexts", labelFr: "Tous les contextes" },
  { id: "WALLET_TOPUP", labelEn: "Wallet Top-up", labelFr: "Recharge Portefeuille" },
  { id: "RIDE", labelEn: "Ride Payment", labelFr: "Paiement Course" },
  { id: "FOOD_ORDER", labelEn: "Food Order", labelFr: "Commande Repas" },
  { id: "SUBSCRIPTION", labelEn: "Subscription", labelFr: "Abonnement" },
  { id: "WITHDRAWAL", labelEn: "Withdrawal", labelFr: "Retrait" },
];

function getStatusBadge(status = "") {
  const s = String(status).toUpperCase();
  if (s === "SUCCESS") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (s === "FAILED") return "bg-rose-50 text-rose-700 border-rose-200";
  return "bg-amber-50 text-amber-700 border-amber-200";
}

function getGatewayBadge(gateway = "") {
  const g = String(gateway).toUpperCase();
  if (g === "ORANGE_MONEY") return "bg-orange-50 text-orange-700 border-orange-200";
  if (g === "MTN_MOMO") return "bg-yellow-50 text-yellow-800 border-yellow-200";
  if (g === "STRIPE") return "bg-indigo-50 text-indigo-700 border-indigo-200";
  return "bg-slate-50 text-slate-700 border-slate-200";
}

function timeAgo(dateString, isFr) {
  if (!dateString) return "—";
  const diffMs = Date.now() - new Date(dateString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return isFr ? "À l'instant" : "Just now";
  if (mins < 60) return isFr ? `Il y a ${mins} min` : `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return isFr ? `Il y a ${hours} h` : `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return isFr ? `Il y a ${days} j` : `${days}d ago`;
}

export default function PaymentLogsPage() {
  const { lang, t } = useLanguage();
  const isFr = String(lang).toLowerCase().startsWith("fr") || String(lang).toLowerCase() === "fn";

  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    failed: 0,
    success: 0,
    pending: 0,
    orangeFailed: 0,
    mtnFailed: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [gatewayFilter, setGatewayFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [contextFilter, setContextFilter] = useState("ALL");
  const [selectedLog, setSelectedLog] = useState(null);
  const [copiedId, setCopiedId] = useState(false);

  const fetchLogs = useCallback(
    async (pageNum = 1) => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(pageNum),
          limit: "25",
        });
        if (gatewayFilter !== "ALL") params.set("gateway", gatewayFilter);
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        if (contextFilter !== "ALL") params.set("contextType", contextFilter);
        if (search.trim()) params.set("search", search.trim());

        const res = await apiCall({
          url: `admin/payment-logs?${params.toString()}`,
          method: "GET",
          showErrorToast: true,
        });

        const data = res?.data || res;
        if (data?.logs) {
          setLogs(data.logs);
          if (data.stats) setStats(data.stats);
          if (data.pagination) setPagination(data.pagination);
        }
      } catch (err) {
        console.error("Failed to fetch payment logs", err);
      } finally {
        setIsLoading(false);
      }
    },
    [gatewayFilter, statusFilter, contextFilter, search]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLogs(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchLogs]);

  const handleCopyJson = async (log) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(log, null, 2));
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch (_) {}
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-[#0BBF5C]" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">{t("Payment Logs")}</h1>
              <p className="text-xs text-gray-500">
                {t("Inspect live gateway requests, errors, webhook callbacks, and failure reasons.")}
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchLogs(pagination.page)}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 shadow-2xs cursor-pointer"
        >
          <RotateCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          {t("Refresh")}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="rounded-2xl bg-white border border-gray-200 p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-gray-500 uppercase">{t("Total Logs")}</p>
          <p className="text-2xl font-extrabold text-gray-900 mt-1">{stats.total || 0}</p>
        </div>
        <div className="rounded-2xl bg-white border border-rose-200 p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-rose-600 uppercase">{t("Failed")}</p>
          <p className="text-2xl font-extrabold text-rose-700 mt-1">{stats.failed || 0}</p>
        </div>
        <div className="rounded-2xl bg-white border border-emerald-200 p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-emerald-600 uppercase">{t("Success")}</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.success || 0}</p>
        </div>
        <div className="rounded-2xl bg-white border border-orange-200 p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-orange-600 uppercase">{t("Orange Errors")}</p>
          <p className="text-2xl font-extrabold text-orange-700 mt-1">{stats.orangeFailed || 0}</p>
        </div>
        <div className="rounded-2xl bg-white border border-yellow-200 p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-yellow-700 uppercase">{t("MTN Errors")}</p>
          <p className="text-2xl font-extrabold text-yellow-800 mt-1">{stats.mtnFailed || 0}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white border border-gray-200 p-4 shadow-2xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("Search reference, phone, gateway message, trace ID...")}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-[#0BBF5C]"
          />
        </div>

        <select
          value={gatewayFilter}
          onChange={(e) => setGatewayFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium rounded-xl border border-gray-200 bg-white focus:outline-none focus:border-[#0BBF5C]"
        >
          {GATEWAY_OPTIONS.map((g) => (
            <option key={g.id} value={g.id}>
              {isFr ? g.labelFr : g.labelEn}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium rounded-xl border border-gray-200 bg-white focus:outline-none focus:border-[#0BBF5C]"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s.id} value={s.id}>
              {isFr ? s.labelFr : s.labelEn}
            </option>
          ))}
        </select>

        <select
          value={contextFilter}
          onChange={(e) => setContextFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium rounded-xl border border-gray-200 bg-white focus:outline-none focus:border-[#0BBF5C]"
        >
          {CONTEXT_OPTIONS.map((c) => (
            <option key={c.id} value={c.id}>
              {isFr ? c.labelFr : c.labelEn}
            </option>
          ))}
        </select>
      </div>

      {/* Logs Table */}
      <div className="rounded-2xl bg-white border border-gray-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase">
                <th className="py-3 px-4">{t("Time")}</th>
                <th className="py-3 px-4">{t("Gateway")}</th>
                <th className="py-3 px-4">{t("Operation & Context")}</th>
                <th className="py-3 px-4">{t("Phone / User")}</th>
                <th className="py-3 px-4">{t("Amount")}</th>
                <th className="py-3 px-4">{t("Status")}</th>
                <th className="py-3 px-4">{t("Gateway Message / Reason")}</th>
                <th className="py-3 px-4 text-right">{t("Details")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {isLoading && logs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    {t("Loading payment logs...")}
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    {t("No payment logs found.")}
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr
                    key={log._id}
                    onClick={() => setSelectedLog(log)}
                    className="hover:bg-gray-50/80 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-semibold text-gray-900">{timeAgo(log.createdAt, isFr)}</div>
                      <div className="text-[10px] text-gray-400">
                        {log.createdAt ? new Date(log.createdAt).toLocaleString() : ""}
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold ${getGatewayBadge(
                          log.gateway
                        )}`}
                      >
                        {log.gateway}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-gray-800">{log.operation}</div>
                      <div className="text-[11px] text-gray-500">
                        {log.contextType}
                        {log.referenceId ? ` • ${log.referenceId}` : ""}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-gray-800">
                        {log.phoneNumber || log.user?.phone || "—"}
                      </div>
                      {log.user?.username && (
                        <div className="text-[11px] text-gray-500">{log.user.username}</div>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap font-bold text-gray-900">
                      {log.amount > 0 ? `${log.amount} ${log.currency || "XAF"}` : "—"}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold ${getStatusBadge(
                          log.status
                        )}`}
                      >
                        {log.status}
                        {log.httpStatus ? ` (${log.httpStatus})` : ""}
                      </span>
                    </td>

                    <td className="py-3 px-4 max-w-xs">
                      <div
                        className={`font-medium line-clamp-2 ${
                          log.status === "FAILED" ? "text-rose-700" : "text-gray-700"
                        }`}
                      >
                        {log.gatewayMessage || log.reason || "—"}
                      </div>
                      {log.reason && log.gatewayMessage && log.reason !== log.gatewayMessage && (
                        <div className="text-[11px] text-gray-500 line-clamp-1 mt-0.5">
                          {log.reason}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLog(log);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 font-semibold text-[11px]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {t("Inspect")}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-gray-100">
            <TablePagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(p) => fetchLogs(p)}
            />
          </div>
        )}
      </div>

      {/* Forensic Detail Modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 bg-black/45 backdrop-blur-2xs z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span
                  className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${getGatewayBadge(
                    selectedLog.gateway
                  )}`}
                >
                  {selectedLog.gateway}
                </span>
                <span
                  className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${getStatusBadge(
                    selectedLog.status
                  )}`}
                >
                  {selectedLog.status}
                  {selectedLog.httpStatus ? ` • HTTP ${selectedLog.httpStatus}` : ""}
                </span>
                <span className="text-xs font-semibold text-gray-500">{selectedLog.operation}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyJson(selectedLog)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedId ? t("Copied") : t("Copy JSON")}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedLog(null)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {/* Dynamic Gateway Message + Reason */}
              <div
                className={`rounded-xl border p-4 space-y-2 ${
                  selectedLog.status === "FAILED"
                    ? "bg-rose-50/70 border-rose-200"
                    : "bg-emerald-50/70 border-emerald-200"
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-gray-900">
                  <AlertCircle
                    className={`w-4 h-4 ${
                      selectedLog.status === "FAILED" ? "text-rose-600" : "text-emerald-600"
                    }`}
                  />
                  {t("Gateway Response Message")}
                </div>
                <p className="font-semibold text-gray-900 break-words">
                  {selectedLog.gatewayMessage || "—"}
                </p>
                {selectedLog.reason && (
                  <p className="text-gray-700 pt-1 border-t border-black/10 break-words">
                    <strong>{t("Detailed Reason:")}</strong> {selectedLog.reason}
                  </p>
                )}
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-gray-50 rounded-xl p-4 border border-gray-200">
                <div>
                  <span className="text-gray-400 block">{t("Reference ID")}</span>
                  <span className="font-mono font-semibold text-gray-900 break-all">
                    {selectedLog.referenceId || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">{t("Gateway Code / Trace ID")}</span>
                  <span className="font-mono font-semibold text-gray-900 break-all">
                    {[selectedLog.gatewayCode, selectedLog.traceId].filter(Boolean).join(" • ") || "—"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-gray-400" />
                  <div>
                    <span className="text-gray-400 block">{t("Phone Number")}</span>
                    <span className="font-semibold text-gray-900">
                      {selectedLog.phoneNumber || selectedLog.user?.phone || "—"}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-gray-400" />
                  <div>
                    <span className="text-gray-400 block">{t("Customer / User")}</span>
                    <span className="font-semibold text-gray-900">
                      {selectedLog.user?.username || selectedLog.user?.email || "—"}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-gray-400" />
                  <div>
                    <span className="text-gray-400 block">{t("Timestamp & Duration")}</span>
                    <span className="font-semibold text-gray-900">
                      {selectedLog.createdAt ? new Date(selectedLog.createdAt).toLocaleString() : "—"}
                      {selectedLog.durationMs != null ? ` (${selectedLog.durationMs} ms)` : ""}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-gray-400" />
                  <div>
                    <span className="text-gray-400 block">{t("Endpoint")}</span>
                    <span className="font-mono text-[11px] text-gray-800 break-all">
                      {selectedLog.endpoint || "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Request Payload */}
              <div>
                <div className="flex items-center gap-1.5 font-bold text-gray-800 mb-1.5">
                  <FileCode className="w-4 h-4 text-gray-500" />
                  {t("Request Payload (Sanitized)")}
                </div>
                <pre className="bg-slate-900 text-slate-100 rounded-xl p-3.5 text-[11px] overflow-x-auto max-h-48">
                  {JSON.stringify(selectedLog.requestPayload || {}, null, 2)}
                </pre>
              </div>

              {/* Raw Response Payload */}
              <div>
                <div className="flex items-center gap-1.5 font-bold text-gray-800 mb-1.5">
                  <FileCode className="w-4 h-4 text-gray-500" />
                  {t("Gateway Raw Response Payload")}
                </div>
                <pre className="bg-slate-900 text-slate-100 rounded-xl p-3.5 text-[11px] overflow-x-auto max-h-60">
                  {JSON.stringify(selectedLog.responsePayload || {}, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

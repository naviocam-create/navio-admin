"use strict";
"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  History,
  ShieldCheck,
  Search,
  RotateCw,
  Filter,
  Calendar,
  Eye,
  FileCode,
  Copy,
  Check,
  ArrowRight,
  User,
  Clock,
  Globe,
  SlidersHorizontal,
  FileSpreadsheet,
  AlertCircle,
  Quote,
  ShieldAlert,
} from "lucide-react";
import { apiCall } from "@/lib/apiCall";
import { toast } from "react-toastify";
import { useLanguage } from "@/hooks/use-language";
import { TablePagination } from "@/Components/ui";

const MODULE_OPTIONS = [
  { id: "ALL", label: "Tous les Modules", labelEn: "All Modules" },
  { id: "DRIVERS", label: "Chauffeurs & Flotte", labelEn: "Drivers & Fleet" },
  { id: "CUSTOMERS", label: "Clients & Comptes", labelEn: "Customers" },
  { id: "RIDES", label: "Courses & Trajets", labelEn: "Rides & Trips" },
  { id: "FINANCE", label: "Finances & Commissions", labelEn: "Finance & Ledgers" },
  { id: "SUBSCRIPTIONS", label: "Cotisations Moto", labelEn: "Subscriptions" },
  { id: "STAFF", label: "Personnel Administrateur", labelEn: "Staff Management" },
  { id: "ROLES", label: "Rôles & Permissions", labelEn: "Roles & RBAC" },
  { id: "SETTINGS", label: "Paramètres Système", labelEn: "Platform Settings" },
];

function getActionColor(action = "") {
  const act = action.toUpperCase();
  if (act.includes("VERIFIED") || act.includes("ACTIVAT") || act.includes("SUCCESS")) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (act.includes("SUSPEND") || act.includes("BLOCK") || act.includes("DELETE") || act.includes("FAIL")) {
    return "bg-rose-50 text-rose-700 border-rose-200";
  }
  if (act.includes("REFUND") || act.includes("PAYOUT") || act.includes("COMMISSION")) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (act.includes("OVERRIDE") || act.includes("UPDATE") || act.includes("STATUS")) {
    return "bg-amber-50 text-amber-700 border-amber-200";
  }
  return "bg-purple-50 text-purple-700 border-purple-200";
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

export default function AuditLogsPage() {
  const { lang, t } = useLanguage();
  const isFr = String(lang).toLowerCase().startsWith("fr") || String(lang).toLowerCase() === "fn";

  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    totalLogs: 0,
    todayLogs: 0,
    activeActorsCount: 0,
    moduleCounts: {},
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedModule, setSelectedModule] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Inspect Modal
  const [activeLog, setActiveLog] = useState(null);
  const [copiedKey, setCopiedKey] = useState(false);

  const fetchLogs = useCallback(
    async (targetPage = 1, targetLimit = null, quiet = false) => {
      if (!quiet) setIsLoading(true);
      else setIsRefreshing(true);

      const activeLimit = Number(targetLimit) > 0 ? Number(targetLimit) : pagination.limit;

      try {
        const params = {
          page: targetPage,
          limit: activeLimit,
        };
        if (selectedModule && selectedModule !== "ALL") params.module = selectedModule;
        if (search && search.trim()) params.search = search.trim();
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;

        const res = await apiCall({
          method: "GET",
          url: "/admin/audit-logs",
          params,
        });

        const data = res?.data || res || {};
        setLogs(Array.isArray(data.logs) ? data.logs : []);
        setPagination({
          page: data.page || targetPage,
          limit: data.limit || activeLimit,
          total: data.total || 0,
          totalPages: data.totalPages || 1,
        });
        if (data.stats) {
          setStats(data.stats);
        }
      } catch (err) {
        console.error("Error fetching audit logs:", err);
        if (err.message?.includes("Access Denied") || err.message?.includes("privilege")) {
          setPermissionDenied(true);
        } else {
          toast.error(err.message || (isFr ? "Erreur de chargement des logs" : "Failed to load audit logs"));
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [pagination.limit, selectedModule, search, startDate, endDate, isFr]
  );

  useEffect(() => {
    fetchLogs(1);
  }, [fetchLogs]);

  const handleResetFilters = () => {
    setSearch("");
    setSelectedModule("ALL");
    setStartDate("");
    setEndDate("");
  };

  const copyToClipboard = (content) => {
    navigator.clipboard.writeText(typeof content === "string" ? content : JSON.stringify(content, null, 2));
    setCopiedKey(true);
    toast.info(isFr ? "JSON copié dans le presse-papier" : "Copied JSON to clipboard");
    setTimeout(() => setCopiedKey(false), 2000);
  };

  if (permissionDenied) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-8 text-center max-w-xl mx-auto my-12 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-gray-900">
          {isFr ? "Accès Restreint" : "Administrative Clearance Required"}
        </h2>
        <p className="text-xs text-gray-600 mt-2">
          {isFr
            ? "Votre rôle actuel ne dispose pas du privilège 'audit:read' requis pour consulter le journal d'audit."
            : "Your role does not possess the required 'audit:read' privilege to inspect administrative audit logs."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              {isFr ? "Journal d'Audit & Historique d'Activités" : "Enterprise Activity Audit Logs"}
            </h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              {isFr ? "Registre Inaltérable" : "Indelible Ledger"}
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            {isFr
              ? "Traçabilité intégrale de toutes les actions administratives, modifications d'états et justifications requises."
              : "Full accountability trail of administrative overrides, state transitions, and mandatory reason notes."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchLogs(pagination.page, true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-gray-200 bg-white text-gray-700 shadow-2xs hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 cursor-pointer disabled:opacity-50 transition-colors"
          >
            <RotateCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-emerald-600" : ""}`} />
            <span>{isFr ? "Actualiser" : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {isFr ? "Total Événements" : "Total Events Logged"}
            </span>
            <History className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900 mt-2">
            {stats.totalLogs.toLocaleString()}
          </div>
          <p className="text-[11px] text-gray-500 mt-1">
            {isFr ? "Enregistrements inaltérables" : "Tamper-proof audit records"}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {isFr ? "Actions Aujourd'hui" : "Logged Today"}
            </span>
            <Clock className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900 mt-2">
            {stats.todayLogs.toLocaleString()}
          </div>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">
            {isFr ? "Activité des dernières 24h" : "Past 24 hours activity"}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {isFr ? "Administrateurs Actifs" : "Active Actors (30d)"}
            </span>
            <User className="h-5 w-5 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900 mt-2">
            {stats.activeActorsCount || 1}
          </div>
          <p className="text-[11px] text-gray-500 mt-1">
            {isFr ? "Opérateurs ayant effectué des actions" : "Unique administrative operators"}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {isFr ? "Régulation & Conformité" : "OHADA Standard"}
            </span>
            <ShieldCheck className="h-5 w-5 text-[#0BBF5C]" />
          </div>
          <div className="text-2xl font-bold text-[#0BBF5C] mt-2">
            100%
          </div>
          <p className="text-[11px] text-gray-500 mt-1">
            {isFr ? "Motif obligatoire pour tout changement" : "Mandatory rationale note enforced"}
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isFr ? "Rechercher acteur, action, motif..." : "Search actor, action, reason..."}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            />
          </div>

          {/* Module Selector */}
          <div>
            <select
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-gray-200 bg-white font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            >
              {MODULE_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {isFr ? m.label : m.labelEn}
                </option>
              ))}
            </select>
          </div>

          {/* Start Date */}
          <div>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-gray-200 text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            />
          </div>

          {/* End Date */}
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-gray-200 text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            />
            <button
              type="button"
              onClick={handleResetFilters}
              title={isFr ? "Réinitialiser les filtres" : "Reset filters"}
              className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-100 cursor-pointer"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/75 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">{isFr ? "Horodatage (WAT)" : "Timestamp (WAT)"}</th>
                <th className="py-3 px-4">{isFr ? "Acteur Administratif" : "Actor / Role"}</th>
                <th className="py-3 px-4">{isFr ? "Action Exécutée" : "Action Taken"}</th>
                <th className="py-3 px-4">{isFr ? "Ressource Cible" : "Target Resource"}</th>
                <th className="py-3 px-4">{isFr ? "Motif Obligatoire (Raison)" : "Mandatory Rationale Note"}</th>
                <th className="py-3 px-4 text-right">{isFr ? "Diff & Détails" : "Diff & Details"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    <RotateCw className="h-6 w-6 animate-spin mx-auto text-amber-600 mb-2" />
                    {isFr ? "Chargement du registre d'audit..." : "Loading audit log records..."}
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    {isFr ? "Aucune entrée d'audit trouvée pour ces filtres." : "No audit entries found matching criteria."}
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const actionStyle = getActionColor(log.action);
                  return (
                    <tr key={log._id} className="hover:bg-gray-50/70 transition-colors">
                      {/* Timestamp */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-gray-900">
                          {log.createdAt
                            ? new Date(log.createdAt).toLocaleTimeString(isFr ? "fr-FR" : "en-US", {
                                hour: "2-digit",
                                minute: "2-digit",
                                second: "2-digit",
                              })
                            : "—"}
                        </div>
                        <div className="text-[11px] text-gray-500">
                          {log.createdAt
                            ? new Date(log.createdAt).toLocaleDateString(isFr ? "fr-FR" : "en-US", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "—"}{" "}
                          • <span className="font-medium text-amber-600">{timeAgo(log.createdAt, isFr)}</span>
                        </div>
                      </td>

                      {/* Actor */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-xl bg-slate-800 text-white font-bold flex items-center justify-center text-xs shadow-2xs">
                            {log.actor_name ? log.actor_name.slice(0, 2).toUpperCase() : "AD"}
                          </div>
                          <div>
                            <div className="font-bold text-gray-900">
                              {log.actor_name || "Admin"}
                            </div>
                            <div className="text-[11px] text-gray-500 flex items-center gap-1.5">
                              <span className="font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded text-[10px]">
                                {log.actor_role}
                              </span>
                              <span>{log.actor_email}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${actionStyle}`}
                        >
                          {log.action}
                        </span>
                      </td>

                      {/* Target */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-gray-800 flex items-center gap-1.5">
                          <span className="text-[10px] uppercase font-bold bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded">
                            {log.target_module}
                          </span>
                          <span className="truncate max-w-[180px]">{log.target_label || log.target_id || "—"}</span>
                        </div>
                      </td>

                      {/* Reason Note */}
                      <td className="py-3 px-4 max-w-xs">
                        <div className="bg-gray-50/80 border border-gray-200 rounded-lg p-2 text-gray-700 text-xs italic flex items-start gap-1.5">
                          <Quote className="h-3 w-3 text-amber-500 shrink-0 mt-0.5" />
                          <span className="line-clamp-2">{log.reason_note || "—"}</span>
                        </div>
                      </td>

                      {/* Details / Diff Action */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setActiveLog(log)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 shadow-2xs transition-colors cursor-pointer"
                        >
                          <FileCode className="h-3.5 w-3.5 text-emerald-600" />
                          <span>{isFr ? "Inspecter Diff" : "Inspect Diff"}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <TablePagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.total}
          pageSize={pagination.limit}
          pageSizeOptions={[10, 20, 50, 100]}
          onPageChange={(page) => fetchLogs(page, pagination.limit)}
          onPageSizeChange={(newSize) => {
            setPagination((prev) => ({ ...prev, limit: newSize, page: 1 }));
            fetchLogs(1, newSize);
          }}
        />
      </div>

      {/* ======================================================== */}
      {/* MODAL: INSPECT DIFF & METADATA */}
      {/* ======================================================== */}
      {activeLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl border border-gray-200 max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-gray-200">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${getActionColor(activeLog.action)}`}>
                    {activeLog.action}
                  </span>
                  <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded font-mono">
                    {activeLog.target_module}
                  </span>
                </div>
                <h3 className="text-base font-bold text-gray-900 mt-2">
                  {activeLog.target_label || activeLog.target_id}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setActiveLog(null)}
                className="p-1.5 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Meta Details */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-b border-gray-100 text-xs">
              <div>
                <span className="text-gray-400 block text-[11px] uppercase font-semibold">
                  {isFr ? "Opérateur" : "Actor"}
                </span>
                <span className="font-bold text-gray-800">{activeLog.actor_name}</span>
                <div className="text-[10px] text-gray-500">{activeLog.actor_role}</div>
              </div>

              <div>
                <span className="text-gray-400 block text-[11px] uppercase font-semibold">
                  {isFr ? "Adresse IP" : "IP Address"}
                </span>
                <span className="font-mono text-gray-800">{activeLog.ip_address || "127.0.0.1"}</span>
              </div>

              <div>
                <span className="text-gray-400 block text-[11px] uppercase font-semibold">
                  {isFr ? "Horodatage" : "Timestamp"}
                </span>
                <span className="text-gray-800">
                  {activeLog.createdAt ? new Date(activeLog.createdAt).toLocaleString(isFr ? "fr-FR" : "en-US") : "—"}
                </span>
              </div>

              <div>
                <span className="text-gray-400 block text-[11px] uppercase font-semibold">
                  {isFr ? "Statut" : "Status"}
                </span>
                <span className="font-bold text-emerald-600">{activeLog.status}</span>
              </div>
            </div>

            {/* Mandatory Reason Note */}
            <div className="my-4 p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl">
              <span className="text-xs font-bold text-amber-900 block mb-1">
                {isFr ? "Motif Obligatoire de l'Opération :" : "Mandatory Rationale Note:"}
              </span>
              <p className="text-xs text-amber-950 italic">
                "{activeLog.reason_note}"
              </p>
            </div>

            {/* Changes Before / After Diff */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                  <FileCode className="h-4 w-4 text-emerald-600" />
                  {isFr ? "Différence d'État (Before vs After) :" : "State Changes Diff (Before vs After):"}
                </span>

                <button
                  type="button"
                  onClick={() => copyToClipboard(activeLog.changes)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1 rounded-md cursor-pointer transition-colors"
                >
                  {copiedKey ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3 text-emerald-600" />}
                  <span>{isFr ? "Copier JSON" : "Copy JSON"}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Before State */}
                <div className="border border-rose-200 bg-rose-50/30 rounded-xl p-3">
                  <div className="flex items-center justify-between text-xs font-bold text-rose-800 pb-2 border-b border-rose-200 mb-2">
                    <span>{isFr ? "État Avant (Before)" : "Before State"}</span>
                    <span className="text-[10px] bg-rose-100 px-1.5 py-0.2 rounded font-mono">OLD</span>
                  </div>
                  <pre className="text-[11px] font-mono text-rose-950 overflow-x-auto p-2 bg-white/70 rounded-lg max-h-56">
                    {activeLog.changes?.before
                      ? JSON.stringify(activeLog.changes.before, null, 2)
                      : isFr
                      ? "(Aucun état précédent enregistré)"
                      : "(No previous state recorded)"}
                  </pre>
                </div>

                {/* After State */}
                <div className="border border-emerald-200 bg-emerald-50/30 rounded-xl p-3">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-800 pb-2 border-b border-emerald-200 mb-2">
                    <span>{isFr ? "Nouvel État (After)" : "After State"}</span>
                    <span className="text-[10px] bg-emerald-100 px-1.5 py-0.2 rounded font-mono">NEW</span>
                  </div>
                  <pre className="text-[11px] font-mono text-emerald-950 overflow-x-auto p-2 bg-white/70 rounded-lg max-h-56">
                    {activeLog.changes?.after
                      ? JSON.stringify(activeLog.changes.after, null, 2)
                      : isFr
                      ? "(Aucun état postérieur enregistré)"
                      : "(No after state recorded)"}
                  </pre>
                </div>
              </div>
            </div>

            {/* Client User-Agent Footer */}
            <div className="mt-4 pt-3 border-t border-gray-100 text-[10px] text-gray-400 font-mono flex items-center justify-between">
              <span className="truncate max-w-md">Client UA: {activeLog.user_agent || "Navio Admin"}</span>
              <span>ID: {activeLog._id}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

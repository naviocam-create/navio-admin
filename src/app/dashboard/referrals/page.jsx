"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Gift,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Coins,
  RefreshCw,
  Search,
  Filter,
  Download,
  Eye,
  ShieldAlert,
  Car,
  UserCheck,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";
import { useLanguage } from "@/hooks/use-language";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import { FcfaIcon } from "@/Components/icons";
import {
  PageHeader,
  Button,
  StatusBadge,
  TablePagination,
  SelectInput,
  SearchInput,
  DataTable,
  StatTile,
  BaseDrawer,
  BaseModal,
} from "@/Components/ui";

const fmtFCFA = (val) => {
  const n = Number(val || 0);
  return `${n.toLocaleString()} FCFA`;
};

const formatDate = (dateString) => {
  if (!dateString) return "—";
  try {
    const d = new Date(dateString);
    return d.toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (e) {
    return dateString;
  }
};

export default function ReferralsPage() {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [referrals, setReferrals] = useState([]);
  const [summary, setSummary] = useState({
    totalReferrals: 0,
    totalRewarded: 0,
    pendingFirstRide: 0,
    flaggedFraud: 0,
    totalDisbursedFCFA: 0,
  });

  // Dynamic Referral Campaign Config State
  const [config, setConfig] = useState({
    referrer_reward: 500,
    referee_discount: 500,
    min_ride_amount: 0,
    currency: "FCFA",
    is_active: true,
    admin_note: "",
  });
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configForm, setConfigForm] = useState({
    referrer_reward: 500,
    referee_discount: 500,
    min_ride_amount: 0,
    is_active: true,
    admin_note: "",
  });

  // Pagination & Filtering
  const [page, setPage] = useState(0); // 0-indexed for TablePagination
  const [rowsPerPage, setRowsPerPage] = useState(15);
  const [totalCount, setTotalCount] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Selected Referral for Detail Drawer
  const [selectedReferral, setSelectedReferral] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [adminNote, setAdminNote] = useState("");

  const handleOpenConfigModal = () => {
    setConfigForm({
      referrer_reward: config.referrer_reward || 500,
      referee_discount: config.referee_discount || 500,
      min_ride_amount: config.min_ride_amount || 0,
      is_active: config.is_active !== false,
      admin_note: config.admin_note || "",
    });
    setIsConfigModalOpen(true);
  };

  const handleSaveConfig = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setSavingConfig(true);
    try {
      const res = await apiCall({
        method: "PUT",
        url: "/admin/referrals/config",
        data: configForm,
      });
      const updated = res?.data || res;
      if (updated) {
        setConfig(updated);
        toast.success(t("Referral campaign settings updated successfully"));
        setIsConfigModalOpen(false);
        fetchReferrals();
      }
    } catch (err) {
      console.error("Failed to update referral config:", err);
      toast.error(err?.response?.data?.message || t("Failed to save settings"));
    } finally {
      setSavingConfig(false);
    }
  };

  const fetchReferrals = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: page + 1,
        limit: rowsPerPage,
      };
      if (statusFilter !== "ALL") params.status = statusFilter;
      if (search.trim()) params.search = search.trim();

      const res = await apiCall({
        method: "GET",
        url: "/admin/referrals",
        params,
      });

      // apiCall returns response.data directly. Handle both wrapped and unwrapped payload.
      const payload = res?.data && (res.data.status || res.data.success) ? res.data : res;

      if (payload?.status || payload?.success || Array.isArray(payload?.data) || Array.isArray(res)) {
        const list = Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
          ? res
          : [];

        setReferrals(list);

        const paginationObj = payload?.pagination || res?.pagination;
        if (paginationObj) {
          setTotalCount(paginationObj.totalItems || paginationObj.total || list.length);
        } else {
          setTotalCount(list.length);
        }

        const summaryObj = payload?.summary || res?.summary;
        if (summaryObj) {
          setSummary({
            totalReferrals: Number(summaryObj.totalReferrals || 0),
            totalRewarded: Number(summaryObj.totalRewarded || 0),
            pendingFirstRide: Number(summaryObj.pendingFirstRide || 0),
            flaggedFraud: Number(summaryObj.flaggedFraud || 0),
            totalDisbursedFCFA: Number(summaryObj.totalDisbursedFCFA || 0),
          });
        }

        const configObj = payload?.config || res?.config;
        if (configObj) {
          setConfig(configObj);
        }
      } else {
        setReferrals([]);
      }
    } catch (err) {
      console.error("Failed to load referrals:", err);
      toast.error(t("Failed to load referrals list"));
      setReferrals([]);
    } finally {
      setLoading(false);
    }
  }, [page, rowsPerPage, statusFilter, search, t]);

  useEffect(() => {
    fetchReferrals();
  }, [fetchReferrals]);

  const handleExportCSV = () => {
    if (!referrals.length) {
      toast.info(t("No referral data to export"));
      return;
    }

    const headers = [
      "ID",
      "Referral Code",
      "Referrer Name",
      "Referrer Phone",
      "Referrer Role",
      "Referee Name",
      "Referee Phone",
      "Status",
      "Reward Amount (FCFA)",
      "Qualifying Ride ID",
      "Fraud Score",
      "Fraud Flags",
      "Created At",
      "Rewarded At",
    ];

    const rows = referrals.map((r) => [
      r._id,
      r.referral_code || "",
      r.referrer_id?.username || "",
      r.referrer_id?.phone || "",
      r.referrer_type || "CUSTOMER",
      r.referee_id?.username || "",
      r.referee_phone || r.referee_id?.phone || "",
      r.status,
      r.referrer_reward_amount || 500,
      r.qualifying_ride_id?.ride_id || "",
      r.fraud_risk_score || 0,
      (r.fraud_flags || []).join("; "),
      r.createdAt ? new Date(r.createdAt).toISOString() : "",
      r.reward_distributed_at ? new Date(r.reward_distributed_at).toISOString() : "",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      [headers.join(","), ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `navio_referrals_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const openDetailDrawer = (referral) => {
    setSelectedReferral(referral);
    setAdminNote(referral.admin_notes || "");
    setIsDrawerOpen(true);
  };

  const handleUpdateStatus = async (newStatus) => {
    if (!selectedReferral) return;

    const result = await Swal.fire({
      title: t("Confirm Status Change"),
      text: `${t("Change referral status to")} ${newStatus}?`,
      icon: newStatus === "FLAGGED_FRAUD" ? "warning" : "question",
      showCancelButton: true,
      confirmButtonText: t("Yes, update"),
      cancelButtonText: t("Cancel"),
    });

    if (!result.isConfirmed) return;

    setUpdatingStatus(true);
    try {
      await apiCall({
        method: "PUT",
        url: `/admin/referrals/${selectedReferral._id}/status`,
        data: {
          status: newStatus,
          admin_notes: adminNote,
        },
      });

      toast.success(t("Referral status updated successfully"));
      setIsDrawerOpen(false);
      fetchReferrals();
    } catch (err) {
      console.error("Failed to update referral status:", err);
      toast.error(err?.response?.data?.message || t("Failed to update status"));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const getStatusBadgeVariant = (status) => {
    switch (status) {
      case "REWARDED":
        return { variant: "success", label: "Rewarded" };
      case "REGISTERED":
        return { variant: "warning", label: "Pending 1st Ride" };
      case "FIRST_TRIP_STARTED":
        return { variant: "info", label: "Trip In Progress" };
      case "FLAGGED_FRAUD":
        return { variant: "error", label: "Flagged Fraud" };
      case "EXPIRED":
        return { variant: "secondary", label: "Expired" };
      default:
        return { variant: "secondary", label: status };
    }
  };

  const columns = [
    {
      key: "referral_code",
      label: t("Referral Code"),
      className: "min-w-[130px] whitespace-nowrap",
      render: (item) => (
        <span className="font-mono text-xs font-semibold px-2 py-1 rounded bg-gray-100 text-gray-800 border border-gray-200 inline-block">
          {item.referral_code || "—"}
        </span>
      ),
    },
    {
      key: "referrer",
      label: t("Referrer (Sponsor)"),
      className: "min-w-[160px]",
      render: (item) => {
        const u = item.referrer_id;
        return (
          <div className="flex flex-col min-w-0">
            <span className="font-medium text-gray-900 text-sm break-words">{u?.username || "—"}</span>
            <span className="text-xs text-gray-500 font-mono mt-0.5">{u?.phone || "—"}</span>
            <span className="text-[10px] text-gray-400 uppercase font-mono mt-0.5">
              {item.referrer_type || "CUSTOMER"}
            </span>
          </div>
        );
      },
    },
    {
      key: "referee",
      label: t("Referee (Invitee)"),
      className: "min-w-[160px]",
      render: (item) => {
        const u = item.referee_id;
        return (
          <div className="flex flex-col min-w-0">
            <span className="font-medium text-gray-900 text-sm break-words">{u?.username || "Ami invité"}</span>
            <span className="text-xs text-gray-500 font-mono mt-0.5">{item.referee_phone || u?.phone || "—"}</span>
            <span className="text-[11px] text-gray-400 mt-0.5">{formatDate(item.createdAt)}</span>
          </div>
        );
      },
    },
    {
      key: "status",
      label: t("Status"),
      className: "min-w-[130px] whitespace-nowrap",
      render: (item) => {
        const badge = getStatusBadgeVariant(item.status);
        return <StatusBadge status={badge.variant} label={t(badge.label)}>{t(badge.label)}</StatusBadge>;
      },
    },
    {
      key: "reward",
      label: t("Reward"),
      className: "min-w-[140px] whitespace-nowrap",
      render: (item) => (
        <div className="flex flex-col">
          <span className="font-semibold text-sm text-emerald-700">
            {fmtFCFA(item.referrer_reward_amount || config.referrer_reward || 500)}
          </span>
          <span className="text-[10px] text-gray-400 mt-0.5">
            {item.status === "REWARDED"
              ? `${t("Rewarded")}: ${formatDate(item.reward_distributed_at)}`
              : t("Pending First Ride")}
          </span>
        </div>
      ),
    },
    {
      key: "qualifying_ride",
      label: t("1st Ride Ref"),
      className: "min-w-[130px] whitespace-nowrap",
      render: (item) => {
        const r = item.qualifying_ride_id;
        if (!r) return <span className="text-gray-400 text-xs">—</span>;
        return (
          <div className="flex flex-col">
            <span className="font-mono text-xs text-blue-600 font-medium">
              {r.ride_id || String(r._id).slice(-8)}
            </span>
            <span className="text-[10px] text-gray-500 mt-0.5">{fmtFCFA(r.displayed_price)}</span>
          </div>
        );
      },
    },
    {
      key: "fraud_risk",
      label: t("Fraud Risk"),
      className: "min-w-[110px] whitespace-nowrap",
      render: (item) => {
        const score = item.fraud_risk_score || 0;
        const isHigh = score >= 60;
        return (
          <div className="flex items-center gap-1.5">
            {isHigh ? (
              <span className="flex items-center gap-1 text-xs font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                <AlertTriangle className="w-3 h-3" /> {score}%
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                <ShieldCheck className="w-3 h-3" /> {score}%
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "actions",
      label: t("Actions"),
      align: "right",
      className: "sticky right-0 bg-white/95 backdrop-blur-xs z-10 shadow-[-6px_0_8px_-2px_rgba(0,0,0,0.06)] min-w-[130px] text-right whitespace-nowrap",
      render: (item) => (
        <Button
          variant="outline"
          size="sm"
          className="flex items-center gap-1.5 text-xs ml-auto whitespace-nowrap px-2.5 py-1.5"
          onClick={() => openDetailDrawer(item)}
        >
          <Eye className="w-3.5 h-3.5 shrink-0" />
          <span>{t("View Details")}</span>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto px-1 sm:px-0">
      {/* Top Header */}
      <PageHeader
        title={t("Referrals & Rewards (Invite & Earn)")}
        description={t("Monitor customer and driver invitation campaigns, bonus disbursements, and anti-fraud checks")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenConfigModal}
              className="flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap border-emerald-300 text-emerald-800 hover:bg-emerald-50"
            >
              <Gift className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{t("Campaign Settings")}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{t("Export CSV")}</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => fetchReferrals()}
              loading={loading}
              className="flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4 shrink-0" />
              <span>{t("Refresh")}</span>
            </Button>
          </div>
        }
      />

      {/* Live Campaign Status Banner */}
      <div className="rounded-2xl border border-emerald-200 bg-linear-to-r from-emerald-50/70 via-white to-emerald-50/40 p-4 sm:p-5 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#00A862] text-white shadow-xs">
            <Gift className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-bold text-gray-900">
                {t("Active Referral Campaign Rules")}
              </h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide uppercase ${
                  config.is_active
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {config.is_active ? t("Active") : t("Paused")}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              {t("Referrer Bonus")}: <strong className="text-emerald-700 font-semibold">{fmtFCFA(config.referrer_reward)}</strong> • {t("Referee Welcome Bonus")}: <strong className="text-emerald-700 font-semibold">{fmtFCFA(config.referee_discount)}</strong>
              {Number(config.min_ride_amount) > 0 ? ` • ${t("Min Ride Fare")}: ${fmtFCFA(config.min_ride_amount)}` : ""}
            </p>
          </div>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleOpenConfigModal}
          className="text-xs whitespace-nowrap self-end md:self-auto shrink-0"
        >
          {t("Configure Campaign")}
        </Button>
      </div>

      {/* KPI Stat Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-3.5 sm:gap-4 items-stretch">
        <StatTile
          title={t("Total Referrals")}
          value={summary.totalReferrals.toLocaleString()}
          icon={Users}
          color="blue"
          sub={t("Total invitation received")}
        />
        <StatTile
          title={t("Rewarded Count")}
          value={summary.totalRewarded.toLocaleString()}
          icon={CheckCircle2}
          color="emerald"
          sub={t("Completed 1st rides")}
        />
        <StatTile
          title={t("Pending First Ride")}
          value={summary.pendingFirstRide.toLocaleString()}
          icon={Clock}
          color="amber"
          sub={t("Signed up, not taken ride")}
        />
        <StatTile
          title={t("Flagged Fraud")}
          value={summary.flaggedFraud.toLocaleString()}
          icon={ShieldAlert}
          color="rose"
          sub={t("Device or IP collision")}
        />
        <StatTile
          title={t("Total Disbursed")}
          value={fmtFCFA(summary.totalDisbursedFCFA)}
          icon={FcfaIcon}
          color="emerald"
          sub={t("Cumulative wallet rewards")}
        />
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-gray-200 p-3.5 sm:p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3.5 sm:gap-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto flex-1">
          <div className="w-full sm:w-72">
            <SearchInput
              placeholder={t("Search by code, phone, or name...")}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <div className="w-full sm:w-60">
            <SelectInput
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
              options={[
                { value: "ALL", label: t("All statuses") },
                { value: "REGISTERED", label: t("Pending First Ride") },
                { value: "REWARDED", label: t("Rewarded") },
                { value: "FLAGGED_FRAUD", label: t("Flagged Fraud") },
                { value: "EXPIRED", label: t("Expired") },
              ]}
            />
          </div>
        </div>
        <div className="text-xs text-gray-500 font-medium self-start md:self-center shrink-0">
          {totalCount === 0 && referrals.length === 0 ? (
            <span>{t("Displaying 0 of 0 records")}</span>
          ) : (
            <span>
              {t("Showing")} <span className="font-semibold text-gray-800">{referrals.length}</span> {t("of")}{" "}
              <span className="font-semibold text-gray-800">{totalCount}</span> {t("records")}
            </span>
          )}
        </div>
      </div>

      {/* DataTable */}
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <DataTable
          columns={columns}
          data={referrals}
          loading={loading}
          emptyMessage={t("No referral records found matching your filters.")}
          emptyDescription={t("No items to display for now.")}
          renderRow={(item, index) => (
            <tr
              key={item._id || index}
              className="transition-colors hover:bg-gray-50/70"
            >
              {columns.map((col, cIdx) => (
                <td
                  key={col.key || cIdx}
                  className={`px-3.5 sm:px-5 py-3 sm:py-3.5 ${
                    col.key === "actions"
                      ? "sticky right-0 bg-white/95 backdrop-blur-xs z-10 shadow-[-6px_0_8px_-2px_rgba(0,0,0,0.06)] text-right"
                      : col.align === "center"
                      ? "text-center"
                      : col.align === "right"
                      ? "text-right"
                      : "text-left"
                  } ${col.className || ""}`}
                >
                  {col.render ? col.render(item, index) : item[col.key] ?? "—"}
                </td>
              ))}
            </tr>
          )}
        />

        <TablePagination
          total={totalCount}
          page={page}
          rowsPerPage={rowsPerPage}
          onPageChange={setPage}
          onRowsPerPageChange={(newLimit) => {
            setRowsPerPage(newLimit);
            setPage(0);
          }}
        />
      </div>

      {/* Detail & Fraud Audit Drawer */}
      <BaseDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={t("Referral Inspection & Audit")}
        size="md"
      >
        {selectedReferral && (
          <div className="space-y-6 text-sm">
            {/* Top Status Banner */}
            <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">{t("Referral Code")}</p>
                <p className="text-lg font-bold font-mono text-gray-900 mt-0.5">
                  {selectedReferral.referral_code}
                </p>
              </div>
              <div>
                {(() => {
                  const badge = getStatusBadgeVariant(selectedReferral.status);
                  return (
                    <StatusBadge status={badge.variant} label={t(badge.label)}>
                      {t(badge.label)}
                    </StatusBadge>
                  );
                })()}
              </div>
            </div>

            {/* Referrer (Inviter) Info */}
            <div className="border border-gray-200 rounded-lg p-4 space-y-2">
              <h4 className="font-semibold text-gray-800 flex items-center gap-1.5 text-xs uppercase tracking-wider">
                <Users className="w-4 h-4 text-blue-600" />
                {t("Referrer (Sponsor)")}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-gray-500">{t("Name")}:</span>{" "}
                  <span className="font-medium text-gray-900">
                    {selectedReferral.referrer_id?.username || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">{t("Phone")}:</span>{" "}
                  <span className="font-medium text-gray-900 font-mono">
                    {selectedReferral.referrer_id?.phone || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">{t("Role")}:</span>{" "}
                  <span className="font-medium text-gray-900">
                    {selectedReferral.referrer_type || "CUSTOMER"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">{t("Reward Amount")}:</span>{" "}
                  <span className="font-semibold text-emerald-600">
                    {fmtFCFA(selectedReferral.referrer_reward_amount || 500)}
                  </span>
                </div>
              </div>
            </div>

            {/* Referee (Invited) Info */}
            <div className="border border-gray-200 rounded-lg p-4 space-y-2">
              <h4 className="font-semibold text-gray-800 flex items-center gap-1.5 text-xs uppercase tracking-wider">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                {t("Referee (Invitee)")}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-gray-500">{t("Name")}:</span>{" "}
                  <span className="font-medium text-gray-900">
                    {selectedReferral.referee_id?.username || "Ami invité"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">{t("Phone")}:</span>{" "}
                  <span className="font-medium text-gray-900 font-mono">
                    {selectedReferral.referee_phone || selectedReferral.referee_id?.phone || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">{t("Registered On")}:</span>{" "}
                  <span className="font-medium text-gray-900">
                    {formatDate(selectedReferral.createdAt)}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">{t("Welcome Coupon")}:</span>{" "}
                  <span className="font-mono font-medium text-emerald-700">
                    {selectedReferral.referee_coupon_code || "—"}
                  </span>
                </div>
              </div>
            </div>

            {/* Qualifying Ride Info */}
            <div className="border border-gray-200 rounded-lg p-4 space-y-2">
              <h4 className="font-semibold text-gray-800 flex items-center gap-1.5 text-xs uppercase tracking-wider">
                <Car className="w-4 h-4 text-emerald-600" />
                {t("Qualifying Ride")}
              </h4>
              {selectedReferral.qualifying_ride_id ? (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-gray-500">{t("Ride ID")}:</span>{" "}
                    <span className="font-mono font-medium text-blue-600">
                      {selectedReferral.qualifying_ride_id.ride_id ||
                        String(selectedReferral.qualifying_ride_id._id).slice(-8)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">{t("Trip Fare")}:</span>{" "}
                    <span className="font-semibold text-gray-900">
                      {fmtFCFA(selectedReferral.qualifying_ride_id.displayed_price)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">{t("Status")}:</span>{" "}
                    <span className="font-medium text-emerald-600">
                      {selectedReferral.qualifying_ride_id.status || "Completed"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">{t("Completed At")}:</span>{" "}
                    <span className="font-medium text-gray-900">
                      {formatDate(selectedReferral.qualifying_ride_id.completed_at)}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic">
                  {t("Passenger has not completed their first qualifying ride yet.")}
                </p>
              )}
            </div>

            {/* Anti-Fraud Diagnostics */}
            <div className="border border-gray-200 rounded-lg p-4 space-y-3 bg-amber-50/30">
              <h4 className="font-semibold text-gray-800 flex items-center gap-1.5 text-xs uppercase tracking-wider">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                {t("Anti-Fraud Diagnostics")}
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-gray-500">{t("Risk Score")}:</span>{" "}
                  <span
                    className={`font-bold ${selectedReferral.fraud_risk_score >= 60 ? "text-rose-600" : "text-emerald-600"
                      }`}
                  >
                    {selectedReferral.fraud_risk_score || 0}%
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">{t("IP Address")}:</span>{" "}
                  <span className="font-mono text-gray-800">
                    {selectedReferral.ip_address || "—"}
                  </span>
                </div>
              </div>
              {selectedReferral.fraud_flags && selectedReferral.fraud_flags.length > 0 && (
                <div className="mt-2">
                  <span className="text-xs text-gray-500">{t("Flagged Signals")}:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedReferral.fraud_flags.map((flag, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] bg-rose-100 text-rose-800 px-2 py-0.5 rounded font-mono font-medium"
                      >
                        {flag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Admin Override Controls */}
            <div className="border-t border-gray-200 pt-4 space-y-3">
              <label className="block text-xs font-medium text-gray-700">
                {t("Admin Audit Note")}
              </label>
              <textarea
                className="w-full text-xs p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                rows={2}
                placeholder={t("Add internal review note or justification...")}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
              />

              <div className="flex items-center gap-2 pt-2">
                {selectedReferral.status !== "REWARDED" && (
                  <Button
                    variant="primary"
                    size="sm"
                    loading={updatingStatus}
                    className="flex-1"
                    onClick={() => handleUpdateStatus("REWARDED")}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                    {t("Approve & Reward")}
                  </Button>
                )}
                {selectedReferral.status !== "FLAGGED_FRAUD" && (
                  <Button
                    variant="danger"
                    size="sm"
                    loading={updatingStatus}
                    className="flex-1"
                    onClick={() => handleUpdateStatus("FLAGGED_FRAUD")}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 mr-1" />
                    {t("Flag as Fraud")}
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </BaseDrawer>

      {/* Dynamic Campaign Settings Modal */}
      <BaseModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        title={t("Referral Campaign Settings")}
        subtitle={t("Configure dynamic reward amounts for referrers and referees")}
        icon={Gift}
        maxWidth="max-w-lg"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsConfigModalOpen(false)}
              disabled={savingConfig}
            >
              {t("Cancel")}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveConfig}
              loading={savingConfig}
            >
              {t("Save Settings")}
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSaveConfig} className="space-y-4 py-2">
          {/* Active status switch */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-200">
            <div>
              <label className="text-xs font-bold text-gray-800 block">
                {t("Campaign Status")}
              </label>
              <p className="text-[11px] text-gray-500">
                {configForm.is_active
                  ? t("Referral codes are active and rewarded upon signup/ride.")
                  : t("Referral program is paused; codes cannot be redeemed.")}
              </p>
            </div>
            <input
              type="checkbox"
              checked={configForm.is_active}
              onChange={(e) =>
                setConfigForm({ ...configForm, is_active: e.target.checked })
              }
              className="size-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500 cursor-pointer"
            />
          </div>

          {/* Referrer Reward Amount */}
          <div>
            <label className="text-xs font-semibold text-gray-700 block mb-1">
              {t("Referrer Bonus Amount (FCFA)")}
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                step="50"
                value={configForm.referrer_reward}
                onChange={(e) =>
                  setConfigForm({
                    ...configForm,
                    referrer_reward: Math.max(0, Number(e.target.value)),
                  })
                }
                className="w-full text-sm font-semibold rounded-lg border border-gray-300 px-3 py-2 pr-16 focus:outline-none focus:border-emerald-500"
                required
              />
              <span className="absolute right-3 top-2.5 text-xs font-bold text-gray-400">
                FCFA
              </span>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">
              {t("Credited to the sponsor's wallet when friend signs up or takes qualifying trip.")}
            </p>
          </div>

          {/* Referee Discount / Welcome Bonus */}
          <div>
            <label className="text-xs font-semibold text-gray-700 block mb-1">
              {t("Referee Discount / Welcome Bonus (FCFA)")}
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                step="50"
                value={configForm.referee_discount}
                onChange={(e) =>
                  setConfigForm({
                    ...configForm,
                    referee_discount: Math.max(0, Number(e.target.value)),
                  })
                }
                className="w-full text-sm font-semibold rounded-lg border border-gray-300 px-3 py-2 pr-16 focus:outline-none focus:border-emerald-500"
                required
              />
              <span className="absolute right-3 top-2.5 text-xs font-bold text-gray-400">
                FCFA
              </span>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">
              {t("Discount coupon generated for the invited friend on their first ride.")}
            </p>
          </div>

          {/* Minimum Qualifying Ride Fare */}
          <div>
            <label className="text-xs font-semibold text-gray-700 block mb-1">
              {t("Minimum Qualifying Ride Fare (FCFA)")}
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                step="50"
                value={configForm.min_ride_amount}
                onChange={(e) =>
                  setConfigForm({
                    ...configForm,
                    min_ride_amount: Math.max(0, Number(e.target.value)),
                  })
                }
                className="w-full text-sm font-semibold rounded-lg border border-gray-300 px-3 py-2 pr-16 focus:outline-none focus:border-emerald-500"
              />
              <span className="absolute right-3 top-2.5 text-xs font-bold text-gray-400">
                FCFA
              </span>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">
              {t("0 FCFA means any completed ride qualifies.")}
            </p>
          </div>

          {/* Admin Note */}
          <div>
            <label className="text-xs font-semibold text-gray-700 block mb-1">
              {t("Internal Note / Campaign Label")}
            </label>
            <input
              type="text"
              value={configForm.admin_note}
              onChange={(e) =>
                setConfigForm({ ...configForm, admin_note: e.target.value })
              }
              placeholder={t("e.g., Douala Launch Campaign 2026")}
              className="w-full text-sm rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </form>
      </BaseModal>
    </div>
  );
}


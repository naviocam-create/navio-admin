"use client";

import { useLanguage } from "@/hooks/use-language";
import { useEffect, useState, useCallback, useMemo } from "react";
import axiosInstance from "@/lib/axiosInstance";
import {
  Star,
  CheckCircle2,
  XCircle,
  Eye,
  Trash2,
  Sliders,
  Check,
  RefreshCw,
  MessageSquare,
  Clock,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import {
  PageHeader,
  SearchInput,
  TablePagination,
  BaseModal,
  Button,
  IconButton,
  ToggleSwitch,
} from "@/Components/ui";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import { toast } from "react-toastify";

const PAGE_SIZE = 15;

const DISPLAY_OPTIONS = [3, 6, 9, 12];

const STATUS_TABS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

function fmtDate(ts) {
  if (!ts) return "—";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getInitials(name) {
  return (name || "Customer")
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function StarRatingDisplay({ rating = 5 }) {
  const num = Math.max(1, Math.min(5, Number(rating) || 5));
  return (
    <div className="flex items-center gap-1" title={`${num} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
            star <= num
              ? "fill-amber-400 text-amber-400"
              : "fill-gray-100 text-gray-300"
          }`}
        />
      ))}
      <span className="text-xs font-semibold text-gray-700 ml-1">{num}.0</span>
    </div>
  );
}

function StatusBadgeItem({ status }) {
  const norm = String(status || "pending").toLowerCase();
  if (norm === "approved") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] sm:text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
        Approved
      </span>
    );
  }
  if (norm === "rejected") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] sm:text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
        <XCircle className="w-3 h-3 text-rose-600" />
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] sm:text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
      <Clock className="w-3 h-3 text-amber-600" />
      Pending
    </span>
  );
}

export default function CustomerReviewsPage() {
  const { t } = useLanguage();
  const [reviews, setReviews] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Filters
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");

  // Settings
  const [displayLimit, setDisplayLimit] = useState(6);
  const [savingLimit, setSavingLimit] = useState(false);

  // Detail Modal
  const [viewItem, setViewItem] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Fetch reviews list
  const fetchReviews = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        page,
        limit: PAGE_SIZE,
      };
      if (activeTab !== "all") {
        params.status = activeTab;
      }
      if (search.trim()) {
        params.search = search.trim();
      }

      const res = await axiosInstance.get("/admin/customer-reviews", { params });
      const raw = res?.data?.data;
      // Handle both { data: { data: [...] } } and { data: [...] } structures
      const list = Array.isArray(raw?.data)
        ? raw.data
        : Array.isArray(raw)
        ? raw
        : Array.isArray(res?.data)
        ? res.data
        : [];

      setReviews(list);
      const totalCount =
        raw?.pagination?.total ??
        raw?.total ??
        res?.data?.pagination?.total ??
        list.length;
      setTotal(totalCount);

      const limit = raw?.displayLimit ?? res?.data?.displayLimit;
      if (limit) {
        setDisplayLimit(limit);
      }
    } catch (err) {
      console.error("Error loading customer reviews:", err);
      try {
        const local = JSON.parse(localStorage.getItem("navio_customer_reviews") || "[]");
        let filtered = local;
        if (activeTab !== "all") {
          filtered = filtered.filter((r) => r.status === activeTab);
        }
        if (search.trim()) {
          const s = search.toLowerCase();
          filtered = filtered.filter(
            (r) =>
              r.name?.toLowerCase().includes(s) ||
              r.email?.toLowerCase().includes(s) ||
              r.message?.toLowerCase().includes(s)
          );
        }
        setReviews(filtered);
        setTotal(filtered.length);
      } catch {
        setError(err?.response?.data?.message || "Failed to load customer reviews");
      }
    } finally {
      setLoading(false);
    }
  }, [page, activeTab, search]);

  // Fetch settings display limit
  const fetchSettings = useCallback(async () => {
    try {
      const res = await axiosInstance.get("/admin/customer-reviews/settings");
      const limit = res?.data?.data?.displayLimit ?? res?.data?.displayLimit;
      if (limit) {
        setDisplayLimit(limit);
      }
    } catch {
      // Keep default 6
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    setPage(1);
  }, [activeTab, search]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  // Handle display limit setting change
  const handleUpdateLimit = async (limit) => {
    if (limit === displayLimit || savingLimit) return;
    setSavingLimit(true);
    try {
      const res = await axiosInstance.put("/admin/customer-reviews/settings", {
        displayLimit: limit,
      });
      const updatedLimit =
        res?.data?.data?.displayLimit ?? res?.data?.displayLimit ?? limit;
      setDisplayLimit(updatedLimit);
      toast.success(t("Website will display up to {count} reviews", { count: limit }));
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update review display limit");
    } finally {
      setSavingLimit(false);
    }
  };

  // Handle status update (Approve / Reject)
  const handleStatusUpdate = async (id, newStatus) => {
    setActionLoadingId(id);
    try {
      const res = await axiosInstance.put(`/admin/customer-reviews/${id}/status`, {
        status: newStatus,
      });
      const updated = res?.data?.data?.data ?? res?.data?.data;
      setReviews((prev) =>
        prev.map((r) =>
          r._id === id ? { ...r, ...(updated || {}), status: newStatus } : r
        )
      );
      if (viewItem && viewItem._id === id) {
        setViewItem((prev) => ({ ...prev, status: newStatus }));
      }
      toast.success(
        newStatus === "approved"
          ? "Review approved successfully"
          : "Review marked as rejected"
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || t("Failed to set status to {status}", {
        status: t(newStatus === "approved" ? "Approved" : "Rejected"),
      }));
    } finally {
      setActionLoadingId(null);
    }
  };

  // Handle website display toggle
  const handleToggleDisplay = async (id, currentVal) => {
    const nextVal = !currentVal;
    setActionLoadingId(id);
    try {
      const res = await axiosInstance.put(`/admin/customer-reviews/${id}/display`, {
        displayOnWebsite: nextVal,
      });
      const updated = res?.data?.data?.data ?? res?.data?.data;
      setReviews((prev) =>
        prev.map((r) =>
          r._id === id
            ? {
                ...r,
                ...(updated || {}),
                displayOnWebsite: nextVal,
                status: nextVal && r.status !== "approved" ? "approved" : r.status,
              }
            : r
        )
      );
      if (viewItem && viewItem._id === id) {
        setViewItem((prev) => ({
          ...prev,
          displayOnWebsite: nextVal,
          status: nextVal && prev.status !== "approved" ? "approved" : prev.status,
        }));
      }
      toast.success(
        nextVal
          ? "Review is now LIVE on website 'What Customers Say' section"
          : "Review removed from website display"
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to toggle website display");
    } finally {
      setActionLoadingId(null);
    }
  };

  // Handle delete
  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: "Delete Customer Review?",
      text: `Are you sure you want to delete the review from ${row.name || "this customer"}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#EF4444",
    });

    if (result.isConfirmed) {
      setActionLoadingId(row._id);
      try {
        await axiosInstance.delete(`/admin/customer-reviews/${row._id}`);
        Swal.fire("Deleted!", "Review has been removed.", "success");
        if (viewItem && viewItem._id === row._id) {
          setViewItem(null);
        }
        fetchReviews();
      } catch (err) {
        Swal.fire(
          "Failed!",
          err?.response?.data?.message || "Could not delete review.",
          "error"
        );
      } finally {
        setActionLoadingId(null);
      }
    }
  };

  // Stats computation
  const stats = useMemo(() => {
    const totalCount = total || reviews.length;
    const pendingCount = reviews.filter((r) => r.status === "pending").length;
    const approvedCount = reviews.filter((r) => r.status === "approved").length;
    const liveCount = reviews.filter(
      (r) => r.status === "approved" && r.displayOnWebsite
    ).length;
    return { totalCount, pendingCount, approvedCount, liveCount };
  }, [reviews, total]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Customer Reviews"
        subtitle="Moderate and curate customer reviews for the website."
        actions={
          <Button
            variant="outline"
            icon={RefreshCw}
            onClick={fetchReviews}
            loading={loading}
          >
            Refresh
          </Button>
        }
      />

      {/* Control Reviews Display on Website Setting Card */}
      <div className="rounded-xl sm:rounded-2xl border border-gray-200 bg-gradient-to-r from-emerald-50/60 via-white to-white p-3.5 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="space-y-0.5 sm:space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-[#0BBF5C]/15 text-[#0BBF5C] shrink-0">
                <Sliders className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
              <h3 className="text-sm sm:text-base font-semibold text-gray-900">
                Reviews to Display on Website
              </h3>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] sm:text-xs font-semibold text-[#0BBF5C]">
                Active: {displayLimit}
              </span>
            </div>
            <p className="text-xs text-gray-500">
              Set how many approved reviews show in the &quot;What Customers Say&quot; section.
            </p>
          </div>

          {/* Quick buttons - 4 column on mobile, inline on desktop */}
          <div className="grid grid-cols-4 sm:flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            {DISPLAY_OPTIONS.map((opt) => {
              const active = displayLimit === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={savingLimit}
                  onClick={() => handleUpdateLimit(opt)}
                  className={`inline-flex items-center justify-center gap-1 py-1.5 px-2.5 sm:px-3.5 rounded-lg sm:rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-xs ${
                    active
                      ? "bg-[#0BBF5C] text-white shadow-emerald-500/20 ring-2 ring-[#0BBF5C]/30"
                      : "bg-white text-gray-700 border border-gray-200 hover:border-[#0BBF5C] hover:text-[#0BBF5C]"
                  }`}
                >
                  {active && <Check className="w-3 h-3" />}
                  <span className="sm:hidden">{opt}</span>
                  <span className="hidden sm:inline">{opt} Reviews</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* KPI Stats Tiles (2 columns on mobile, 4 on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="rounded-xl border border-gray-100 bg-white p-3 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-medium uppercase tracking-wider text-gray-500">
              Total Reviews
            </span>
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <MessageSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-bold text-gray-900">{stats.totalCount}</span>
            <span className="text-[11px] text-gray-400">total</span>
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-3 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-medium uppercase tracking-wider text-gray-500">
              Pending
            </span>
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-bold text-amber-600">{stats.pendingCount}</span>
            <span className="text-[11px] text-gray-400">waiting</span>
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-3 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-medium uppercase tracking-wider text-gray-500">
              Approved
            </span>
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-emerald-50 text-[#0BBF5C]">
              <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-bold text-[#0BBF5C]">{stats.approvedCount}</span>
            <span className="text-[11px] text-gray-400">active</span>
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-3 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-medium uppercase tracking-wider text-gray-500">
              On Website
            </span>
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
              <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-bold text-purple-600">{stats.liveCount}</span>
            <span className="text-[11px] text-gray-400">cap: {displayLimit}</span>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="rounded-xl sm:rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        {/* Filter and Search Bar */}
        <div className="border-b border-gray-100 p-3 sm:p-4 space-y-2.5 sm:space-y-0 sm:flex sm:items-center sm:justify-between gap-3">
          {/* Scrollable Tabs */}
          <div className="flex items-center gap-1 bg-gray-100/80 p-1 rounded-xl overflow-x-auto no-scrollbar">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  activeTab === tab.key
                    ? "bg-white text-gray-900 shadow-xs"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="w-full sm:w-72">
            <SearchInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch("")}
              placeholder="Search reviews..."
            />
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="m-3 sm:m-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs sm:text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Loading state */}
        {loading && reviews.length === 0 ? (
          <div className="py-12 text-center text-gray-400">
            <div className="flex flex-col items-center justify-center gap-2">
              <RefreshCw className="h-6 w-6 animate-spin text-[#0BBF5C]" />
              <span className="text-xs sm:text-sm">Loading customer reviews...</span>
            </div>
          </div>
        ) : reviews.length === 0 ? (
          <div className="py-12 text-center text-gray-400">
            <div className="flex flex-col items-center justify-center gap-2">
              <MessageSquare className="h-8 w-8 text-gray-300" />
              <p className="font-medium text-sm text-gray-600">No customer reviews found</p>
              <p className="text-xs text-gray-400">
                {search
                  ? "Try clearing your search query or switching tabs."
                  : "Submitted reviews will appear here for moderation."}
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* 1. Mobile Cards View (< md) */}
            <div className="divide-y divide-gray-100 block md:hidden">
              {reviews.map((row) => {
                const isRowAction = actionLoadingId === row._id;
                return (
                  <div key={row._id} className="p-3.5 space-y-2.5">
                    {/* Header: Customer + Date + Status */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[#0BBF5C] font-bold text-xs">
                          {getInitials(row.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-xs sm:text-sm text-gray-900 truncate">
                            {row.name || "Customer"}
                          </p>
                          {row.email && (
                            <p className="text-[11px] text-gray-400 truncate">
                              {row.email}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <StatusBadgeItem status={row.status} />
                        <span className="text-[10px] text-gray-400">
                          {fmtDate(row.createdAt)}
                        </span>
                      </div>
                    </div>

                    {/* Rating */}
                    <div className="flex items-center justify-between pt-0.5">
                      <StarRatingDisplay rating={row.rating} />
                    </div>

                    {/* Message */}
                    <p
                      className="text-xs text-gray-700 bg-gray-50/80 rounded-lg p-2.5 border border-gray-100 italic cursor-pointer line-clamp-3"
                      onClick={() => setViewItem(row)}
                    >
                      &ldquo;{row.message}&rdquo;
                    </p>

                    {/* Footer Actions: Website Display + Quick Buttons */}
                    <div className="flex items-center justify-between pt-1">
                      {/* Toggle */}
                      <div className="flex items-center gap-1.5">
                        <ToggleSwitch
                          checked={Boolean(row.displayOnWebsite)}
                          onChange={() =>
                            handleToggleDisplay(row._id, Boolean(row.displayOnWebsite))
                          }
                          disabled={isRowAction}
                        />
                        <span
                          className={`text-xs font-semibold ${
                            row.displayOnWebsite
                              ? "text-emerald-600"
                              : "text-gray-400"
                          }`}
                        >
                          {row.displayOnWebsite ? "Live on Web" : "Hidden"}
                        </span>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-1">
                        <IconButton
                          icon={Eye}
                          variant="ghost"
                          size="sm"
                          title="View Details"
                          onClick={() => setViewItem(row)}
                        />
                        {row.status !== "approved" && (
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(row._id, "approved")}
                            disabled={isRowAction}
                            className="p-1 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                            title="Approve"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}
                        {row.status !== "rejected" && (
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(row._id, "rejected")}
                            disabled={isRowAction}
                            className="p-1 rounded-lg text-amber-600 hover:bg-amber-50 transition-colors"
                            title="Reject"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                        <IconButton
                          icon={Trash2}
                          variant="ghost"
                          size="sm"
                          className="text-rose-500 hover:bg-rose-50"
                          title="Delete"
                          onClick={() => handleDelete(row)}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 2. Desktop Table View (>= md) */}
            <div className="overflow-x-auto hidden md:block">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="border-b border-gray-100 bg-gray-50/70 text-xs font-semibold uppercase text-gray-500">
                  <tr>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Rating</th>
                    <th className="py-3.5 px-4 min-w-[200px]">Review Message</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Submitted Date</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4 text-center">Display on Website</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {reviews.map((row) => {
                    const isRowAction = actionLoadingId === row._id;
                    return (
                      <tr
                        key={row._id}
                        className="hover:bg-gray-50/70 transition-colors"
                      >
                        {/* Customer Name & Email */}
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-gray-900">
                            {row.name || "Customer"}
                          </div>
                          {row.email && (
                            <div className="text-xs text-gray-400 truncate max-w-[180px]">
                              {row.email}
                            </div>
                          )}
                        </td>

                        {/* Rating */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StarRatingDisplay rating={row.rating} />
                        </td>

                        {/* Review Message */}
                        <td className="py-3.5 px-4">
                          <p
                            className="line-clamp-2 text-xs text-gray-600 cursor-pointer hover:text-gray-900"
                            onClick={() => setViewItem(row)}
                            title="Click to view full review"
                          >
                            &ldquo;{row.message}&rdquo;
                          </p>
                        </td>

                        {/* Submission Date */}
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs text-gray-500">
                          {fmtDate(row.createdAt)}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <StatusBadgeItem status={row.status} />
                        </td>

                        {/* Display on Website */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-2">
                            <ToggleSwitch
                              checked={Boolean(row.displayOnWebsite)}
                              onChange={() =>
                                handleToggleDisplay(row._id, Boolean(row.displayOnWebsite))
                              }
                              disabled={isRowAction}
                            />
                            <span
                              className={`text-xs font-semibold ${
                                row.displayOnWebsite
                                  ? "text-emerald-600"
                                  : "text-gray-400"
                              }`}
                            >
                              {row.displayOnWebsite ? "Yes" : "No"}
                            </span>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <IconButton
                              icon={Eye}
                              variant="ghost"
                              size="sm"
                              title="View Details"
                              onClick={() => setViewItem(row)}
                            />

                            {row.status !== "approved" && (
                              <button
                                type="button"
                                onClick={() => handleStatusUpdate(row._id, "approved")}
                                disabled={isRowAction}
                                className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                                title="Approve Review"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                            )}

                            {row.status !== "rejected" && (
                              <button
                                type="button"
                                onClick={() => handleStatusUpdate(row._id, "rejected")}
                                disabled={isRowAction}
                                className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 transition-colors"
                                title="Reject Review"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            )}

                            <IconButton
                              icon={Trash2}
                              variant="ghost"
                              size="sm"
                              className="text-rose-500 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete Review"
                              onClick={() => handleDelete(row)}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Pagination Footer */}
        <div className="border-t border-gray-100 p-3 sm:p-4">
          <TablePagination
            total={total}
            page={page}
            pageSize={PAGE_SIZE}
            onPageChange={(p) => setPage(p)}
          />
        </div>
      </div>

      {/* Review Details Modal */}
      {viewItem && (
        <BaseModal
          isOpen={Boolean(viewItem)}
          onClose={() => setViewItem(null)}
          title="Customer Review Details"
          size="md"
        >
          <div className="space-y-4 p-4">
            {/* Header info */}
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h4 className="text-base font-bold text-gray-900">{viewItem.name}</h4>
                {viewItem.email && (
                  <p className="text-xs text-gray-500">{viewItem.email}</p>
                )}
                <p className="text-xs text-gray-400 mt-1">
                  Submitted: {fmtDate(viewItem.createdAt)}
                </p>
              </div>
              <StatusBadgeItem status={viewItem.status} />
            </div>

            {/* Rating */}
            <div>
              <label className="text-xs font-semibold uppercase text-gray-400 tracking-wider">
                Rating
              </label>
              <div className="mt-1">
                <StarRatingDisplay rating={viewItem.rating} />
              </div>
            </div>

            {/* Message */}
            <div>
              <label className="text-xs font-semibold uppercase text-gray-400 tracking-wider">
                Review Message
              </label>
              <div className="mt-1 rounded-xl bg-gray-50 p-3 text-sm text-gray-800 leading-relaxed border border-gray-100">
                &ldquo;{viewItem.message}&rdquo;
              </div>
            </div>

            {/* Website Display Toggle */}
            <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-emerald-50/40 p-3">
              <div>
                <span className="text-sm font-semibold text-gray-900 block">
                  Display on Website
                </span>
                <span className="text-xs text-gray-500">
                  Show in &ldquo;What Customers Say&rdquo; section
                </span>
              </div>
              <ToggleSwitch
                checked={Boolean(viewItem.displayOnWebsite)}
                onChange={() =>
                  handleToggleDisplay(viewItem._id, Boolean(viewItem.displayOnWebsite))
                }
                disabled={actionLoadingId === viewItem._id}
              />
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-gray-100">
              <Button
                variant="outline"
                size="sm"
                className="text-rose-600 border-rose-200 hover:bg-rose-50"
                icon={Trash2}
                onClick={() => handleDelete(viewItem)}
              >
                Delete
              </Button>

              <div className="flex items-center gap-2">
                {viewItem.status !== "approved" && (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={CheckCircle2}
                    onClick={() => handleStatusUpdate(viewItem._id, "approved")}
                  >
                    Approve Review
                  </Button>
                )}
                {viewItem.status !== "rejected" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={XCircle}
                    onClick={() => handleStatusUpdate(viewItem._id, "rejected")}
                  >
                    Reject Review
                  </Button>
                )}
              </div>
            </div>
          </div>
        </BaseModal>
      )}
    </div>
  );
}

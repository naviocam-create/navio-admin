"use client";

import { useLanguage } from "@/hooks/use-language";
import { useEffect, useState, useCallback, useMemo } from "react";
import axiosInstance from "@/lib/axiosInstance";
import {
  Mail,
  Send,
  UserCheck,
  UserX,
  Trash2,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Users,
  CheckSquare,
  Square,
  Clock,
  Sparkles,
  ArrowRight,
  X,
} from "lucide-react";
import {
  PageHeader,
  SearchInput,
  TablePagination,
  BaseModal,
  Button,
  IconButton,
  StatTile,
} from "@/Components/ui";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import { toast } from "react-toastify";

const PAGE_SIZE = 15;

const STATUS_TABS = [
  { key: "ALL", label: "All Subscribers" },
  { key: "SUBSCRIBED", label: "Subscribed" },
  { key: "UNSUBSCRIBED", label: "Unsubscribed" },
];

function fmtDate(ts) {
  if (!ts) return "—";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function NewsletterSubscribersPage() {
  const { t } = useLanguage();
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Pagination & Filtering
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusTab, setStatusTab] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    subscribed: 0,
    unsubscribed: 0,
  });

  // Selected for bulk actions
  const [selectedIds, setSelectedIds] = useState([]);

  // Compose Email Modal State
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [composeTarget, setComposeTarget] = useState("all"); // 'all' | 'selected' | 'single'
  const [singleRecipientEmail, setSingleRecipientEmail] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [isSending, setIsSending] = useState(false);

  // Fetch Subscribers
  const fetchSubscribers = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: PAGE_SIZE,
      };
      if (statusTab !== "ALL") params.status = statusTab;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await axiosInstance.get("/admin/newsletter/subscribers", { params });
      const resData = res?.data?.data || res?.data || {};
      const list = resData.data || (Array.isArray(resData) ? resData : []);
      const pag = resData.pagination || {};
      const st = resData.stats || {};

      setSubscribers(list);
      setTotal(pag.total || list.length);
      setTotalPages(pag.totalPages || 1);
      if (st.total !== undefined) {
        setStats({
          total: st.total,
          subscribed: st.subscribed || 0,
          unsubscribed: st.unsubscribed || 0,
        });
      }
    } catch (err) {
      console.error("fetchSubscribers error:", err);
      toast.error(err?.response?.data?.message || "Failed to load subscribers");
    } finally {
      setLoading(false);
    }
  }, [page, statusTab, searchQuery]);

  useEffect(() => {
    fetchSubscribers();
  }, [fetchSubscribers]);

  // Handle Search Change
  const handleSearchChange = (val) => {
    setSearchQuery(val);
    setPage(1);
    setSelectedIds([]);
  };

  // Handle Status Tab Change
  const handleTabChange = (key) => {
    setStatusTab(key);
    setPage(1);
    setSelectedIds([]);
  };

  // Toggle selection
  const handleToggleSelectRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllOnPage = () => {
    const pageSubscribedIds = subscribers
      .filter((s) => s.status === "SUBSCRIBED")
      .map((s) => s._id);

    if (pageSubscribedIds.every((id) => selectedIds.includes(id))) {
      // Unselect all on this page
      setSelectedIds((prev) => prev.filter((id) => !pageSubscribedIds.includes(id)));
    } else {
      // Select all subscribed on this page
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageSubscribedIds])));
    }
  };

  // Toggle Subscriber Status (Subscribe / Unsubscribe)
  const handleToggleStatus = async (row) => {
    const nextStatus = row.status === "SUBSCRIBED" ? "UNSUBSCRIBED" : "SUBSCRIBED";
    const confirmText =
      nextStatus === "UNSUBSCRIBED"
        ? t("Unsubscribe {email}? They will no longer receive campaigns.", { email: row.email })
        : t("Re-subscribe {email}?", { email: row.email });

    const result = await Swal.fire({
      title: t(nextStatus === "UNSUBSCRIBED" ? "Unsubscribe Subscriber?" : "Re-subscribe Subscriber?"),
      text: confirmText,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t(nextStatus === "UNSUBSCRIBED" ? "Yes, unsubscribe" : "Yes, subscribe"),
      cancelButtonText: t("Cancel"),
      confirmButtonColor: nextStatus === "UNSUBSCRIBED" ? "#EF4444" : "#0BBF5C",
    });

    if (result.isConfirmed) {
      setActionLoadingId(row._id);
      try {
        await axiosInstance.patch(`/admin/newsletter/subscribers/${row._id}/status`, {
          status: nextStatus,
        });
        toast.success(t("Subscriber marked as {status}", {
          status: t(nextStatus === "UNSUBSCRIBED" ? "Unsubscribed" : "Subscribed"),
        }));
        fetchSubscribers();
      } catch (err) {
        toast.error(err?.response?.data?.message || "Failed to update subscriber status");
      } finally {
        setActionLoadingId(null);
      }
    }
  };

  // Delete Subscriber
  const handleDeleteSubscriber = async (row) => {
    const result = await Swal.fire({
      title: t("Delete Subscriber?"),
      text: t("Permanently delete {email}? This action cannot be undone.", { email: row.email }),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("Yes, delete"),
      cancelButtonText: t("Cancel"),
      confirmButtonColor: "#EF4444",
    });

    if (result.isConfirmed) {
      setActionLoadingId(row._id);
      try {
        await axiosInstance.delete(`/admin/newsletter/subscribers/${row._id}`);
        toast.success("Subscriber deleted successfully");
        setSelectedIds((prev) => prev.filter((id) => id !== row._id));
        fetchSubscribers();
      } catch (err) {
        toast.error(err?.response?.data?.message || "Failed to delete subscriber");
      } finally {
        setActionLoadingId(null);
      }
    }
  };

  // Open Compose Modal for Single Person
  const handleOpenComposeSingle = (email) => {
    setComposeTarget("single");
    setSingleRecipientEmail(email);
    setEmailSubject("");
    setEmailMessage("");
    setFormErrors({});
    setIsComposeOpen(true);
  };

  // Open Compose Modal for Selected Bulk
  const handleOpenComposeSelected = () => {
    if (selectedIds.length === 0) {
      toast.info("Please select at least one subscriber first.");
      return;
    }
    setComposeTarget("selected");
    setSingleRecipientEmail("");
    setEmailSubject("");
    setEmailMessage("");
    setFormErrors({});
    setIsComposeOpen(true);
  };

  // Open Compose Modal for All Subscribers
  const handleOpenComposeAll = () => {
    setComposeTarget("all");
    setSingleRecipientEmail("");
    setEmailSubject("");
    setEmailMessage("");
    setFormErrors({});
    setIsComposeOpen(true);
  };

  // Validate and Send Email
  const handleSendEmailSubmit = async (e) => {
    e.preventDefault();
    const errors = {};

    if (!emailSubject.trim()) {
      errors.subject = "Subject is required.";
    }

    if (!emailMessage.trim()) {
      errors.message = "Message body is required.";
    }

    if (composeTarget === "single") {
      if (!singleRecipientEmail.trim()) {
        errors.email = "Recipient email is required.";
      } else if (!EMAIL_REGEX.test(singleRecipientEmail.trim().toLowerCase())) {
        errors.email = "Please enter a valid email address.";
      }
    } else if (composeTarget === "selected") {
      if (selectedIds.length === 0) {
        errors.audience = "Please select at least one subscriber.";
      }
    }

    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    // Confirm sending
    const audienceDesc =
      composeTarget === "single"
        ? singleRecipientEmail.trim()
        : composeTarget === "selected"
          ? t("{count} selected subscriber(s)", { count: selectedIds.length })
          : t("all active subscribers");

    const result = await Swal.fire({
      title: t("Send Newsletter Email?"),
      text: t("Send this message to {audience}?", { audience: audienceDesc }),
      icon: "question",
      showCancelButton: true,
      confirmButtonText: t("Yes, Send Now"),
      cancelButtonText: t("Cancel"),
      confirmButtonColor: "#0BBF5C",
    });

    if (!result.isConfirmed) return;

    setIsSending(true);
    try {
      const payload = {
        target: composeTarget,
        subject: emailSubject.trim(),
        message: emailMessage.trim(),
      };

      if (composeTarget === "single") {
        payload.email = singleRecipientEmail.trim().toLowerCase();
      } else if (composeTarget === "selected") {
        payload.subscriberIds = selectedIds;
      }

      const res = await axiosInstance.post("/admin/newsletter/send-email", payload);
      toast.success(res?.data?.message || "Newsletter broadcast sent successfully!");
      setIsComposeOpen(false);
      setSelectedIds([]);
      fetchSubscribers();
    } catch (err) {
      console.error("sendEmail error:", err);
      toast.error(err?.response?.data?.message || "Failed to send newsletter email");
    } finally {
      setIsSending(false);
    }
  };

  // Compute recipient count for preview in modal
  const targetRecipientCount = useMemo(() => {
    if (composeTarget === "single") {
      return singleRecipientEmail && EMAIL_REGEX.test(singleRecipientEmail.trim()) ? 1 : 0;
    }
    if (composeTarget === "selected") {
      return selectedIds.length;
    }
    return stats.subscribed || 0;
  }, [composeTarget, singleRecipientEmail, selectedIds.length, stats.subscribed]);

  return (
    <div className="space-y-6 ">
      {/* Page Header with Action Button */}
      <PageHeader
        title="Newsletter & Subscribers"
        description="View and manage website newsletter subscribers, toggle subscription status, and compose single or bulk email campaigns."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            onClick={fetchSubscribers}
            disabled={loading}
            className="flex items-center gap-2 border-gray-200 text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>

          <Button
            variant="primary"
            onClick={handleOpenComposeAll}
            className="flex items-center gap-2 bg-[#0BBF5C] hover:bg-[#0aa650] text-white shadow-sm"
          >
            <Send className="w-4 h-4" />
            <span>Compose Newsletter</span>
          </Button>
        </div>
      </PageHeader>

      {/* Stats Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatTile
          title="Total Subscribers"
          value={stats.total}
          icon={<Users className="w-6 h-6 text-[#0BBF5C]" />}
          description="All time email submissions"
        />
        <StatTile
          title="Active Subscribed"
          value={stats.subscribed}
          icon={<UserCheck className="w-6 h-6 text-emerald-600" />}
          description="Eligible for newsletter campaigns"
        />
        <StatTile
          title="Unsubscribed"
          value={stats.unsubscribed}
          icon={<UserX className="w-6 h-6 text-rose-500" />}
          description="Opted out or disabled"
        />
      </div>

      {/* Filter Tabs & Search */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl w-fit">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTabChange(tab.key)}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${statusTab === tab.key
                    ? "bg-white text-gray-900 shadow-xs"
                    : "text-gray-500 hover:text-gray-900"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="w-full md:w-80">
            <SearchInput
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search by email..."
            />
          </div>
        </div>

        {/* Bulk Action Bar when rows are selected */}
        {selectedIds.length > 0 && (
          <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 px-4 py-2.5 rounded-xl animate-in fade-in duration-200">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
              <CheckSquare className="w-4 h-4 text-emerald-600" />
              <span>{selectedIds.length} subscriber(s) selected</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={handleOpenComposeSelected}
                className="flex items-center gap-1.5 bg-[#0BBF5C] hover:bg-[#0aa650] text-white text-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Email to Selected ({selectedIds.length})</span>
              </Button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-xs text-gray-500 hover:text-gray-800 underline ml-2 cursor-pointer"
              >
                Deselect All
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Subscribers Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/70 text-gray-500 uppercase text-[11px] font-bold tracking-wider">
                <th className="py-3 px-4 w-10 text-center">
                  <button
                    type="button"
                    onClick={handleSelectAllOnPage}
                    className="cursor-pointer text-gray-500 hover:text-gray-800"
                    title="Select/Deselect all on this page"
                  >
                    {subscribers.length > 0 &&
                      subscribers
                        .filter((s) => s.status === "SUBSCRIBED")
                        .every((s) => selectedIds.includes(s._id)) ? (
                      <CheckSquare className="w-4 h-4 text-[#0BBF5C]" />
                    ) : (
                      <Square className="w-4 h-4 text-gray-400" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-4">Subscriber Email</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Subscribed Date</th>
                <th className="py-3 px-4 text-center">Campaigns Sent</th>
                <th className="py-3 px-4">Last Emailed</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-[#0BBF5C]" />
                      <span>Loading newsletter subscribers...</span>
                    </div>
                  </td>
                </tr>
              ) : subscribers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    <Mail className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    <p className="font-semibold text-gray-600">No subscribers found</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {searchQuery
                        ? "No subscribers match your search criteria."
                        : "Subscribers will appear here when users submit the newsletter form."}
                    </p>
                  </td>
                </tr>
              ) : (
                subscribers.map((row) => {
                  const isSubscribed = row.status === "SUBSCRIBED";
                  const isSelected = selectedIds.includes(row._id);
                  const isBusy = actionLoadingId === row._id;

                  return (
                    <tr
                      key={row._id}
                      className={`hover:bg-gray-50/80 transition-colors ${isSelected ? "bg-emerald-50/40" : ""
                        }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          disabled={!isSubscribed}
                          onClick={() => handleToggleSelectRow(row._id)}
                          className={`cursor-pointer ${!isSubscribed ? "opacity-30 cursor-not-allowed" : ""
                            }`}
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-[#0BBF5C]" />
                          ) : (
                            <Square className="w-4 h-4 text-gray-300 hover:text-gray-500" />
                          )}
                        </button>
                      </td>

                      {/* Email */}
                      <td className="py-3.5 px-4 font-semibold text-gray-900">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 text-[#0BBF5C] flex items-center justify-center font-bold text-xs shrink-0">
                            {row.email ? row.email.charAt(0).toUpperCase() : "M"}
                          </div>
                          <div className="min-w-0">
                            <span className="block truncate text-gray-900 font-bold">
                              {row.email}
                            </span>
                            <span className="text-[10px] text-gray-400 uppercase">
                              Source: {row.source || "Website"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold border ${isSubscribed
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-gray-100 text-gray-600 border-gray-200"
                            }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${isSubscribed ? "bg-emerald-500" : "bg-gray-400"
                              }`}
                          />
                          <span>{isSubscribed ? "Subscribed" : "Unsubscribed"}</span>
                        </span>
                      </td>

                      {/* Subscribed Date */}
                      <td className="py-3.5 px-4 text-gray-600 text-xs">
                        {fmtDate(row.subscribedAt || row.createdAt)}
                      </td>

                      {/* Email Count */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-block px-2 py-0.5 bg-gray-100 text-gray-700 rounded-md font-bold text-xs">
                          {row.emailCount || 0}
                        </span>
                      </td>

                      {/* Last Emailed */}
                      <td className="py-3.5 px-4 text-gray-500 text-xs">
                        {row.lastEmailedAt ? fmtDate(row.lastEmailedAt) : "Never"}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Send single email button */}
                          <button
                            type="button"
                            onClick={() => handleOpenComposeSingle(row.email)}
                            title="Send email to this subscriber"
                            className="p-1.5 text-gray-500 hover:text-[#0BBF5C] hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Send className="w-4 h-4" />
                          </button>

                          {/* Toggle Subscribe / Unsubscribe status */}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleStatus(row)}
                            title={isSubscribed ? "Unsubscribe" : "Re-subscribe"}
                            className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all cursor-pointer ${isSubscribed
                                ? "border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100"
                                : "border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                              }`}
                          >
                            {isBusy ? "..." : isSubscribed ? "Unsubscribe" : "Subscribe"}
                          </button>

                          {/* Delete subscriber */}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteSubscriber(row)}
                            title="Delete subscriber permanently"
                            className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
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

        {/* Pagination */}
        {total > 0 && (
          <div className="p-4 border-t border-gray-100">
            <TablePagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={total}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      {/* Compose & Send Email Modal */}
      {isComposeOpen && (
        <BaseModal
          isOpen={isComposeOpen}
          onClose={() => !isSending && setIsComposeOpen(false)}
          title="Compose & Send Newsletter"
          maxWidth="max-w-2xl"
        >
          <form onSubmit={handleSendEmailSubmit} className="space-y-4 pt-1">
            {/* Audience Selector */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                Recipient Audience
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setComposeTarget("all")}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${composeTarget === "all"
                      ? "border-[#0BBF5C] bg-emerald-50/50 ring-2 ring-[#0BBF5C]/20"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                    }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-gray-900">All Subscribers</span>
                    {composeTarget === "all" && (
                      <CheckCircle2 className="w-4 h-4 text-[#0BBF5C]" />
                    )}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">
                    {stats.subscribed} active recipient(s)
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setComposeTarget("selected")}
                  disabled={selectedIds.length === 0}
                  className={`p-3 rounded-xl border text-left transition-all ${selectedIds.length === 0
                      ? "border-gray-100 bg-gray-50 opacity-60 cursor-not-allowed"
                      : composeTarget === "selected"
                        ? "border-[#0BBF5C] bg-emerald-50/50 ring-2 ring-[#0BBF5C]/20 cursor-pointer"
                        : "border-gray-200 hover:border-gray-300 bg-white cursor-pointer"
                    }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-gray-900">Selected Rows</span>
                    {composeTarget === "selected" && (
                      <CheckCircle2 className="w-4 h-4 text-[#0BBF5C]" />
                    )}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">
                    {selectedIds.length} recipient(s) chosen
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setComposeTarget("single")}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${composeTarget === "single"
                      ? "border-[#0BBF5C] bg-emerald-50/50 ring-2 ring-[#0BBF5C]/20"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                    }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-gray-900">Single Email</span>
                    {composeTarget === "single" && (
                      <CheckCircle2 className="w-4 h-4 text-[#0BBF5C]" />
                    )}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">Custom / individual email</p>
                </button>
              </div>
              {formErrors.audience && (
                <p className="text-xs text-rose-500 mt-1 font-medium">{t(formErrors.audience)}</p>
              )}
            </div>

            {/* Single Recipient Input when target === 'single' */}
            {composeTarget === "single" && (
              <div className="space-y-1">
                <label className="block text-xs font-bold text-gray-700">
                  Recipient Email <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  value={singleRecipientEmail}
                  onChange={(e) => {
                    setSingleRecipientEmail(e.target.value);
                    if (formErrors.email) setFormErrors((p) => ({ ...p, email: "" }));
                  }}
                  placeholder="e.g. subscriber@example.com"
                  className={`w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border bg-white outline-none transition-all ${formErrors.email
                      ? "border-rose-400 ring-2 ring-rose-400/20"
                      : "border-gray-200 focus:border-[#0BBF5C]"
                    }`}
                />
                {formErrors.email && (
                  <p className="text-xs text-rose-500 font-medium">{t(formErrors.email)}</p>
                )}
              </div>
            )}

            {/* Email Subject */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-700">
                Email Subject <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={emailSubject}
                onChange={(e) => {
                  setEmailSubject(e.target.value);
                  if (formErrors.subject) setFormErrors((p) => ({ ...p, subject: "" }));
                }}
                placeholder="e.g. Exciting New Updates & Exclusive Offers from NAVIO"
                className={`w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border bg-white outline-none transition-all ${formErrors.subject
                    ? "border-rose-400 ring-2 ring-rose-400/20"
                    : "border-gray-200 focus:border-[#0BBF5C]"
                  }`}
              />
              {formErrors.subject && (
                <p className="text-xs text-rose-500 font-medium">{t(formErrors.subject)}</p>
              )}
            </div>

            {/* Email Message Content */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-gray-700">
                  Message Body <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-gray-400">Plain text or basic HTML supported</span>
              </div>
              <textarea
                rows={7}
                value={emailMessage}
                onChange={(e) => {
                  setEmailMessage(e.target.value);
                  if (formErrors.message) setFormErrors((p) => ({ ...p, message: "" }));
                }}
                placeholder="Write your newsletter message here... You can use paragraphs, bullet points, or HTML tags (<p>, <b>, <a>, etc.)."
                className={`w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border bg-white outline-none transition-all ${formErrors.message
                    ? "border-rose-400 ring-2 ring-rose-400/20"
                    : "border-gray-200 focus:border-[#0BBF5C]"
                  }`}
              />
              {formErrors.message && (
                <p className="text-xs text-rose-500 font-medium">{t(formErrors.message)}</p>
              )}
            </div>

            {/* Recipient summary banner */}
            <div className="flex items-center justify-between rounded-xl bg-gray-50 border border-gray-200 px-4 py-3 text-xs text-gray-600">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#0BBF5C]" />
                <span>
                  Delivering to <strong>{targetRecipientCount}</strong> active recipient(s)
                </span>
              </div>
              <span className="text-[11px] text-gray-400">Sent via NAVIO Mail</span>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
              <Button
                type="button"
                variant="outline"
                disabled={isSending}
                onClick={() => setIsComposeOpen(false)}
                className="px-4 py-2 border-gray-200 text-gray-700"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={isSending || targetRecipientCount === 0}
                className="flex items-center gap-2 bg-[#0BBF5C] hover:bg-[#0aa650] text-white px-5 py-2 shadow-sm"
              >
                {isSending ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Broadcasting...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Send Campaign</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </BaseModal>
      )}
    </div>
  );
}

"use client";

import React, { useEffect, useState, useMemo, useCallback, useRef } from "react";
import {
  Users,
  Search,
  Download,
  RotateCw,
  Eye,
  Phone,
  Mail,
  ChevronDown,
  ListFilter,
  X,
  Car,
  Utensils,
  Wallet,
  Gift,
} from "lucide-react";
import { BaseDrawer } from "@/Components/ui/drawer/BaseDrawer";
import { apiCall } from "@/lib/apiCall";
import { toast } from "react-toastify";
import { useLanguage } from "@/hooks/use-language";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import { formatFullAddress } from "@/utils/addressFormatter";
import Link from "next/link";

const AVATAR_TONES = [
  "bg-emerald-50 text-emerald-700",
  "bg-purple-50 text-purple-700",
  "bg-amber-50 text-amber-700",
  "bg-rose-50 text-rose-600",
  "bg-gray-100 text-gray-700",
  "bg-sky-50 text-sky-700",
];

const avatarTone = (seed = "") =>
  AVATAR_TONES[
    [...String(seed)].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % AVATAR_TONES.length
  ];

const initialsOf = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "U";
  if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
};

/* 1 2 3 … last  /  1 … p-1 p p+1 … last  (1-based) */
function pageItems(current, total) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, "…", total];
  if (current >= total - 2) return [1, "…", total - 2, total - 1, total];
  return [1, "…", current - 1, current, current + 1, "…", total];
}

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

function formatWalletXaf(amount) {
  return Number.isFinite(amount) ? `${amount.toLocaleString()} FCFA` : "—";
}

export default function CustomersPage() {
  const { t } = useLanguage();

  // State
  const [customers, setCustomers] = useState([]);
  const [summary, setSummary] = useState({
    total_customers: 0,
    active_customers: 0,
    suspended_customers: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 1,
  });
  const [pageSize, setPageSize] = useState(10);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedModule, setSelectedModule] = useState("all"); // "all", "ride", "food"
  const [selectedStatus, setSelectedStatus] = useState("all"); // "all", "Active", "Suspended"
  const [showFilter, setShowFilter] = useState(false);
  const filterRef = useRef(null);

  // Drawer
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerDetails, setCustomerDetails] = useState(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setShowFilter(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /**
   * Fetch paginated customers from backend
   */
  const fetchCustomers = useCallback(
    async (page = 1, limit = pageSize) => {
      try {
        setIsLoading(true);
        const res = await apiCall({
          method: "GET",
          url: "/admin/customers",
          params: {
            page,
            limit,
            module: selectedModule,
            status: selectedStatus,
            search: searchQuery.trim(),
          },
        });

        if (res && res.data) {
          setCustomers(res.data);
          if (res.summary) setSummary(res.summary);
          if (res.pagination) setPagination(res.pagination);
        }
      } catch (err) {
        console.error("[Customers] Failed to fetch customer list:", err);
        toast.error(t("Failed to load customers list"));
      } finally {
        setIsLoading(false);
      }
    },
    [selectedModule, selectedStatus, searchQuery, pageSize, t]
  );

  useEffect(() => {
    fetchCustomers(1, pageSize);
  }, [fetchCustomers, pageSize]);

  /**
   * Toggle Customer Status (Active <-> Suspended)
   */
  const handleToggleStatus = async (customer) => {
    const newStatus = customer.status === "Suspended" ? "Active" : "Suspended";
    const result = await Swal.fire({
      title: newStatus === "Suspended"
        ? t(`Suspend ${customer.username}?`)
        : t(`Reactivate ${customer.username}?`),
      text: newStatus === "Suspended"
        ? t("Are you sure you want to suspend this customer account? They won't be able to book rides or food.")
        : t("Are you sure you want to reactivate this customer account?"),
      icon: newStatus === "Suspended" ? "warning" : "question",
      showCancelButton: true,
      confirmButtonText: newStatus === "Suspended" ? t("Yes, suspend") : t("Yes, reactivate"),
      cancelButtonText: t("Cancel"),
      isDanger: newStatus === "Suspended",
    });

    if (!result.isConfirmed) return;

    try {
      setIsUpdatingStatus(true);
      await apiCall({
        method: "PUT",
        url: `/admin/customers/${customer._id}/status`,
        data: { status: newStatus },
      });

      toast.success(
        t(
          newStatus === "Suspended"
            ? "Customer account suspended successfully"
            : "Customer account reactivated successfully"
        )
      );

      // Update in-memory customer list
      setCustomers((prev) =>
        prev.map((c) => (c._id === customer._id ? { ...c, status: newStatus } : c))
      );

      // Update in-memory selected customer if drawer is open
      if (selectedCustomer && selectedCustomer._id === customer._id) {
        setSelectedCustomer((prev) => ({ ...prev, status: newStatus }));
      }

      // Update summary counts
      setSummary((prev) => ({
        ...prev,
        active_customers:
          newStatus === "Active" ? prev.active_customers + 1 : Math.max(0, prev.active_customers - 1),
        suspended_customers:
          newStatus === "Suspended"
            ? prev.suspended_customers + 1
            : Math.max(0, prev.suspended_customers - 1),
      }));
    } catch (err) {
      console.error("[Customers] Status toggle failed:", err);
      toast.error(err.message || t("Failed to update customer status"));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  /**
   * Open Customer Detail Drawer and load recent activity
   */
  const handleOpenDetails = async (customer) => {
    setSelectedCustomer(customer);
    try {
      setIsLoadingDetails(true);
      const res = await apiCall({
        method: "GET",
        url: `/admin/customers/${customer._id}`,
      });
      if (res && res.data) {
        setCustomerDetails(res.data);
      }
    } catch (err) {
      console.error("[Customers] Failed to load details:", err);
    } finally {
      setIsLoadingDetails(false);
    }
  };

  /**
   * Export Customers to CSV
   */
  const handleExportCSV = () => {
    if (!customers.length) {
      toast.warn(t("No customer data available to export"));
      return;
    }

    const headers = [
      "Customer ID",
      "Name",
      "Phone",
      "Email",
      "Module",
      "Total Rides",
      "Ride Spend (FCFA)",
      "Total Food Orders",
      "Food Spend (FCFA)",
      "Total Spent (FCFA)",
      "Referral Earnings (FCFA)",
      "Total Referrals",
      "Wallet (FCFA)",
      "Status",
      "Joined Date",
    ];

    const rows = customers.map((c) => [
      c._id,
      `"${(c.username || "").replace(/"/g, '""')}"`,
      `"${c.phone}"`,
      `"${c.email}"`,
      c.module,
      c.total_rides,
      c.ride_spent,
      c.total_food_orders,
      c.food_spent,
      c.total_spent,
      c.total_earned,
      c.total_referrals,
      c.wallet_xaf,
      c.status,
      c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `navio_customers_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(t("Customers list exported successfully"));
  };

  // Calculated totals for table view
  const aggregateSpend = useMemo(() => {
    return customers.reduce((acc, c) => acc + (c.total_spent || 0), 0);
  }, [customers]);

  const aggregateEarned = useMemo(() => {
    return customers.reduce((acc, c) => acc + (c.total_earned || 0), 0);
  }, [customers]);

  const customerCount = Array.isArray(customers) ? customers.length : 0;
  const firstShown = customerCount ? (pagination.page - 1) * pageSize + 1 : 0;
  const lastShown = (pagination.page - 1) * pageSize + customerCount;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Title row - matching restaurant style */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            {t("Customers")}
          </h1>
          <p className="mt-1.5 text-sm text-gray-500">
            {t(
              "Manage registered users across Ride & Food modules, monitor spending, referral earnings, and account status."
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 self-start">
          <button
            onClick={handleExportCSV}
            disabled={!customers.length}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" /> {t("Export CSV")}
          </button>
          <button
            onClick={() => fetchCustomers(pagination.page, pageSize)}
            disabled={isLoading}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:opacity-50"
            title={t("Refresh list")}
          >
            <RotateCw
              className={`h-4 w-4 ${isLoading ? "animate-spin text-[#0BBF5C]" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* KPI Stat Cards - Clean, neutral, not colorful */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">{t("Total Customers")}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-gray-900">
            {summary.total_customers}
          </p>
          <p className="mt-1 text-[11px] text-gray-400">{t("Registered accounts")}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">{t("Active Accounts")}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-600">
            {summary.active_customers}
          </p>
          <p className="mt-1 text-[11px] text-gray-400">{t("Allowed to book")}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">{t("Suspended Accounts")}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-rose-600">
            {summary.suspended_customers}
          </p>
          <p className="mt-1 text-[11px] text-gray-400">{t("Blocked from bookings")}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">{t("Total Spent")}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-gray-900">
            {aggregateSpend.toLocaleString()} FCFA
          </p>
          <p className="mt-1 text-[11px] text-gray-400">{t("Rides & food combined")}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">{t("Referral Earned")}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-gray-900">
            {aggregateEarned.toLocaleString()} FCFA
          </p>
          <p className="mt-1 text-[11px] text-gray-400">{t("Wallet bonus earned")}</p>
        </div>
      </div>

      {/* Table Card - Exact Reusable Restaurant Table Design */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {/* Top Controls: Filter By, Module Tabs, and Search */}
        <div className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            {/* Filter Dropdown */}
            <div className="relative" ref={filterRef}>
              <button
                type="button"
                onClick={() => setShowFilter((prev) => !prev)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                <ListFilter className="h-4 w-4" />
                {t("Filter By")}
                {selectedStatus !== "all" ? `: ${selectedStatus}` : ""}
                <ChevronDown className="h-3.5 w-3.5 text-gray-500" />
              </button>

              {showFilter && (
                <div className="absolute left-0 top-full z-50 mt-2 w-44 rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                  {[
                    { id: "all", label: "All Statuses" },
                    { id: "Active", label: "Active" },
                    { id: "Suspended", label: "Suspended" },
                  ].map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setSelectedStatus(option.id);
                        setShowFilter(false);
                      }}
                      className={`block w-full cursor-pointer px-4 py-2 text-left text-sm hover:bg-gray-50 ${
                        selectedStatus === option.id
                          ? "bg-emerald-50 font-medium text-emerald-700"
                          : "text-gray-700"
                      }`}
                    >
                      {t(option.label)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <span className="hidden h-8 w-px bg-gray-200 sm:block" />

            {/* Module Switcher (All / Ride / Food) */}
            <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-1">
              {[
                { id: "all", label: "All" },
                { id: "ride", label: "Ride" },
                { id: "food", label: "Food" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedModule(tab.id)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                    selectedModule === tab.id
                      ? "bg-white text-gray-900 shadow-xs"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {t(tab.label)}
                </button>
              ))}
            </div>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("Search customer, mobile, or email...")}
              className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-8 text-sm text-gray-700 placeholder-gray-400 focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-y border-gray-200 bg-gray-50">
              <tr>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  {t("Customer")}
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  {t("Contact")}
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  {t("Module")}
                </th>
                <th className="px-6 py-3.5 text-center text-xs font-semibold uppercase tracking-wider text-gray-600">
                  {t("Rides")}
                </th>
                <th className="px-6 py-3.5 text-center text-xs font-semibold uppercase tracking-wider text-gray-600">
                  {t("Food Orders")}
                </th>
                <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-600">
                  {t("Total Spent")}
                </th>
                <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-600">
                  {t("Earned (Referral)")}
                </th>
                <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-600">
                  {t("Wallet")}
                </th>
                <th className="px-6 py-3.5 text-center text-xs font-semibold uppercase tracking-wider text-gray-600">
                  {t("Status")}
                </th>
                <th className="px-6 py-3.5 text-center text-xs font-semibold uppercase tracking-wider text-gray-600">
                  {t("Action")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-sm text-gray-500">
                    <div className="flex items-center justify-center gap-2">
                      <RotateCw className="h-4 w-4 animate-spin text-[#0BBF5C]" />
                      <span>{t("Loading customers...")}</span>
                    </div>
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-sm text-gray-500">
                    {t("No customers found matching your criteria.")}
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c._id} className="hover:bg-gray-50/70 transition-colors">
                    {/* CUSTOMER NAME + AVATAR */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${avatarTone(
                            c.username || "User"
                          )}`}
                        >
                          {initialsOf(c.username || "User")}
                        </span>
                        <div>
                          <span className="text-sm font-semibold text-gray-900 block truncate max-w-[170px]">
                            {c.username || "Anonymous"}
                          </span>
                          <span className="text-xs text-gray-400">
                            Joined {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "—"}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* CONTACT */}
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">
                      <div className="font-medium text-gray-900">{c.phone || "—"}</div>
                      {c.email && c.email !== "N/A" && (
                        <div className="text-xs text-gray-400 truncate max-w-[160px]">
                          {c.email}
                        </div>
                      )}
                    </td>

                    {/* MODULE BADGE - Subtle & Neutral */}
                    <td className="whitespace-nowrap px-6 py-4 text-xs">
                      {c.module === "BOTH" ? (
                        <span className="inline-flex rounded-md bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">
                          Ride + Food
                        </span>
                      ) : c.module === "RIDE" ? (
                        <span className="inline-flex rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
                          Ride
                        </span>
                      ) : c.module === "FOOD" ? (
                        <span className="inline-flex rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
                          Food
                        </span>
                      ) : (
                        <span className="inline-flex rounded-md bg-gray-50 px-2 py-0.5 text-xs font-medium text-gray-400">
                          Registered
                        </span>
                      )}
                    </td>

                    {/* RIDES */}
                    <td className="whitespace-nowrap px-6 py-4 text-center">
                      <div className="text-sm font-semibold text-gray-900">
                        {c.total_rides}
                      </div>
                      <div className="text-xs text-gray-400">
                        {Number(c.ride_spent || 0).toLocaleString()} FCFA
                      </div>
                    </td>

                    {/* FOOD ORDERS */}
                    <td className="whitespace-nowrap px-6 py-4 text-center">
                      <div className="text-sm font-semibold text-gray-900">
                        {c.total_food_orders}
                      </div>
                      <div className="text-xs text-gray-400">
                        {Number(c.food_spent || 0).toLocaleString()} FCFA
                      </div>
                    </td>

                    {/* TOTAL SPENT */}
                    <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-semibold text-gray-900">
                      {Number(c.total_spent || 0).toLocaleString()} FCFA
                    </td>

                    {/* EARNED (REFERRAL) */}
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <div className="text-sm font-semibold text-gray-900">
                        +{Number(c.total_earned || 0).toLocaleString()} FCFA
                      </div>
                      <div className="text-xs text-gray-400">
                        {c.total_referrals} {t("invited")}
                      </div>
                    </td>

                    {/* WALLET */}
                    <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium text-gray-700">
                      {formatWalletXaf(c.wallet_xaf)}
                    </td>

                    {/* STATUS PILL - Same as Restaurant Status */}
                    <td className="px-6 py-4 text-center">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          c.status === "Active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-600"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>

                    {/* ACTION - Same as Restaurant Action */}
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        {/* View Details */}
                        <button
                          type="button"
                          onClick={() => handleOpenDetails(c)}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-blue-50 text-blue-600 transition-colors hover:bg-blue-100"
                          title={t("View Details")}
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {/* Suspend / Activate Toggle */}
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(c)}
                          disabled={isUpdatingStatus}
                          className={`inline-flex h-8 cursor-pointer items-center justify-center rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                            c.status === "Active"
                              ? "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 hover:text-rose-600"
                              : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                          title={
                            c.status === "Active"
                              ? t("Suspend Account")
                              : t("Activate Account")
                          }
                        >
                          {c.status === "Active" ? t("Suspend") : t("Activate")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer - Exact Same as Restaurant Page */}
        <div className="flex flex-col gap-3 border-t border-gray-200 px-6 py-4 text-sm text-gray-500 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>
              {t("Showing")}{" "}
              <span className="font-semibold text-gray-800">{firstShown}</span>{" "}
              {t("to")}{" "}
              <span className="font-semibold text-gray-800">{lastShown}</span>{" "}
              {t("of")}{" "}
              <span className="font-semibold text-gray-800">
                {Number(pagination.total || 0).toLocaleString()}
              </span>{" "}
              {t("entries")}
            </span>
            <label className="flex items-center gap-2 text-xs">
              Rows:
              <select
                value={pageSize}
                onChange={(e) => {
                  const newLimit = parseInt(e.target.value, 10);
                  setPageSize(newLimit);
                  fetchCustomers(1, newLimit);
                }}
                className="cursor-pointer rounded-md border border-gray-200 bg-gray-50 px-2 py-1 text-gray-800 focus:outline-none"
              >
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center gap-1.5 self-center">
            <button
              onClick={() => fetchCustomers(pagination.page - 1, pageSize)}
              disabled={pagination.page <= 1 || isLoading}
              className="inline-flex h-8 items-center justify-center rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t("Previous")}
            </button>
            {pageItems(pagination.page, pagination.pages || 1).map((item, idx) =>
              item === "…" ? (
                <span key={`dots-${idx}`} className="px-2 text-xs text-gray-400">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  onClick={() => fetchCustomers(item, pageSize)}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold transition ${
                    pagination.page === item
                      ? "bg-[#0BBF5C] text-white shadow-sm"
                      : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {item}
                </button>
              )
            )}
            <button
              onClick={() => fetchCustomers(pagination.page + 1, pageSize)}
              disabled={pagination.page >= (pagination.pages || 1) || isLoading}
              className="inline-flex h-8 items-center justify-center rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t("Next")}
            </button>
          </div>
        </div>
      </div>

      {/* Customer Detail Drawer - Clean & High Contrast */}
      {selectedCustomer && (
        <BaseDrawer
          isOpen={Boolean(selectedCustomer)}
          onClose={() => {
            setSelectedCustomer(null);
            setCustomerDetails(null);
          }}
          title={t("Customer Profile & Audit")}
          subtitle={selectedCustomer.username || "Customer"}
          width="max-w-xl"
        >
          <div className="space-y-4 p-1">
            {/* Header Profile Card - Clean White card with crisp typography */}
            <div className="p-4 rounded-xl border border-gray-200 bg-white flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-base font-bold ${avatarTone(
                    selectedCustomer.username || "User"
                  )}`}
                >
                  {initialsOf(selectedCustomer.username || "User")}
                </span>
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    {selectedCustomer.username || "Customer"}
                  </h3>
                  <p className="text-xs font-medium text-gray-600 font-mono mt-0.5">
                    {selectedCustomer.phone || "—"}
                  </p>
                  <p className="text-xs text-gray-500">
                    {selectedCustomer.email && selectedCustomer.email !== "N/A"
                      ? selectedCustomer.email
                      : "No email listed"}
                  </p>
                </div>
              </div>

              {/* Status Toggle in Drawer */}
              <button
                type="button"
                onClick={() => handleToggleStatus(selectedCustomer)}
                disabled={isUpdatingStatus}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  selectedCustomer.status === "Active"
                    ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                    : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                }`}
              >
                {selectedCustomer.status === "Active"
                  ? t("Suspend Account")
                  : t("Activate Account")}
              </button>
            </div>

            {/* Status Announcement Banner */}
            <div
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                selectedCustomer.status === "Active"
                  ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                  : "border-rose-200 bg-rose-50/70 text-rose-900"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    selectedCustomer.status === "Active" ? "bg-emerald-500" : "bg-rose-500"
                  }`}
                />
                <span>
                  <strong>Account {selectedCustomer.status}:</strong>{" "}
                  {selectedCustomer.status === "Active"
                    ? t("Allowed to book rides and order food.")
                    : t("Suspended from bookings and food ordering.")}
                </span>
              </div>
            </div>

            {/* Quick Stats Grid - Exact same as Restaurant Detail Modal */}
            <div className="grid grid-cols-4 gap-2">
              <div className="rounded-xl border border-gray-200 bg-gray-50/80 p-2.5 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  {t("Wallet")}
                </p>
                <p className="mt-1 text-xs font-bold text-gray-900">
                  {formatWalletXaf(
                    customerDetails?.customer?._id === selectedCustomer._id
                      ? customerDetails.customer.wallet_xaf
                      : selectedCustomer.wallet_xaf
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50/80 p-2.5 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  {t("Earned")}
                </p>
                <p className="mt-1 text-xs font-bold text-gray-900">
                  +{Number(selectedCustomer.total_earned || 0).toLocaleString()} FCFA
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50/80 p-2.5 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  {t("Status")}
                </p>
                <div className="mt-1 flex justify-center">
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      selectedCustomer.status === "Active"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-rose-50 text-rose-600 border border-rose-200"
                    }`}
                  >
                    {selectedCustomer.status}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50/80 p-2.5 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  {t("Joined")}
                </p>
                <p className="mt-1 text-xs font-semibold text-gray-700">
                  {selectedCustomer.createdAt
                    ? new Date(selectedCustomer.createdAt).toLocaleDateString()
                    : "—"}
                </p>
              </div>
            </div>

            {/* Referral Information Card */}
            <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-xs">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">
                {t("Referral & Rewards Information")}
              </h4>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-gray-500 block text-[11px]">{t("Referral Code")}</span>
                  <span className="font-mono font-bold text-gray-900 mt-0.5 block">
                    {selectedCustomer.referral_code || "N/A"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block text-[11px]">{t("Friends Invited")}</span>
                  <span className="font-bold text-gray-900 mt-0.5 block">
                    {selectedCustomer.total_referrals || 0} {t("users")}
                  </span>
                </div>
              </div>
            </div>

            {/* Spending Breakdown */}
            <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-xs space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                {t("Lifetime Spending Breakdown")}
              </h4>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-200">
                  <span className="text-gray-500 block text-[11px] font-medium">
                    {t("Ride Spend")}
                  </span>
                  <span className="font-bold text-gray-900 mt-1 block">
                    {Number(selectedCustomer.ride_spent || 0).toLocaleString()} FCFA
                  </span>
                  <span className="text-[10px] text-gray-500 block mt-0.5">
                    {selectedCustomer.total_rides || 0} {t("rides")}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-200">
                  <span className="text-gray-500 block text-[11px] font-medium">
                    {t("Food Spend")}
                  </span>
                  <span className="font-bold text-gray-900 mt-1 block">
                    {Number(selectedCustomer.food_spent || 0).toLocaleString()} FCFA
                  </span>
                  <span className="text-[10px] text-gray-500 block mt-0.5">
                    {selectedCustomer.total_food_orders || 0} {t("orders")}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-200">
                  <span className="text-gray-700 block text-[11px] font-bold">
                    {t("Total Spent")}
                  </span>
                  <span className="font-extrabold text-gray-900 mt-1 block">
                    {Number(selectedCustomer.total_spent || 0).toLocaleString()} FCFA
                  </span>
                  <span className="text-[10px] text-gray-500 block mt-0.5">
                    {t("All time")}
                  </span>
                </div>
              </div>
            </div>

            {/* Recent Rides */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-600 flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5 text-gray-600" />
                  {t("Recent Rides")}
                </span>
                <Link
                  href={`/dashboard/orders?search=${encodeURIComponent(
                    selectedCustomer.raw_phone || selectedCustomer.username
                  )}`}
                  className="text-xs font-semibold text-gray-600 hover:text-gray-900 hover:underline"
                >
                  {t("View all")}
                </Link>
              </div>

              {isLoadingDetails ? (
                <div className="p-5 text-center text-xs text-gray-500 bg-white rounded-xl border border-gray-200 shadow-xs">
                  <RotateCw className="w-4 h-4 animate-spin mx-auto mb-1 text-gray-600" />
                  <span>{t("Loading activity...")}</span>
                </div>
              ) : customerDetails?.recent_rides?.length ? (
                <div className="space-y-2">
                  {customerDetails.recent_rides.map((r) => (
                    <div
                      key={r._id}
                      className="p-3 rounded-lg border border-gray-200 bg-white text-xs flex items-center justify-between gap-3 shadow-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900">
                            {r.order_id || r.ride_id || "Ride"}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                            {r.status}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 mt-1 truncate max-w-xs">
                          {r.source || "Pickup"} → {r.destination || "Dropoff"}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-bold text-gray-900 block">
                          {(r.final_price || r.price || 0).toLocaleString()} FCFA
                        </span>
                        <span className="text-[11px] text-gray-500">
                          {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ""}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-white border border-gray-200 text-center text-xs text-gray-500 shadow-xs">
                  {t("No ride history recorded yet.")}
                </div>
              )}
            </div>

            {/* Recent Food Orders */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-600 flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5 text-gray-600" />
                  {t("Recent Food Orders")}
                </span>
              </div>

              {customerDetails?.recent_food_orders?.length ? (
                <div className="space-y-2">
                  {customerDetails.recent_food_orders.map((f) => (
                    <div
                      key={f._id}
                      className="p-3 rounded-lg border border-gray-200 bg-white text-xs flex items-center justify-between gap-3 shadow-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900">
                            {f.order_id || "Food Order"}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                            {f.status}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 mt-1 truncate max-w-xs">
                          {formatFullAddress(f.destination || f.shipping_address || f.address) || "Delivery address"}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-bold text-gray-900 block">
                          {(f.total_price || f.total || 0).toLocaleString()} FCFA
                        </span>
                        <span className="text-[11px] text-gray-500">
                          {f.createdAt ? new Date(f.createdAt).toLocaleDateString() : ""}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-white border border-gray-200 text-center text-xs text-gray-500 shadow-xs">
                  {t("No food order history recorded yet.")}
                </div>
              )}
            </div>
          </div>
        </BaseDrawer>
      )}
    </div>
  );
}

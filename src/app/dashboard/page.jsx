"use client";

import { useLanguage } from "@/hooks/use-language";
import { useEffect, useState, useCallback, useMemo } from "react";
import {
  Users,
  ShoppingBag,
  TrendingUp,
  RefreshCw,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  LineChart as LineChartIcon,
  Car,
  Utensils,
  Search,
  Mail,
  Phone,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Layers,
} from "lucide-react";
import { FcfaIcon } from "@/Components/icons/FcfaIcon";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import axiosInstance from "@/lib/axiosInstance";
import { CURRENCY_SIGN } from "@/utils/constants";
import ReportExportDropdown from "@/Components/reports/ReportExportDropdown";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

/* ── Formatting helpers ── */
const fmt = (n) =>
  Number(n || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const fmtCount = (n) => Number(n || 0).toLocaleString();

const fmtCompact = (n) => {
  const num = Number(n || 0);
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + "M";
  if (num >= 1_000) return (num / 1_000).toFixed(1) + "k";
  return num.toString();
};

const statusColor = (s = "") => {
  const v = s.toLowerCase();
  if (["delivered", "complete", "verified", "completed", "active"].includes(v))
    return "bg-emerald-50 text-emerald-700 border border-emerald-200/80";
  if (["pending", "preparing"].includes(v))
    return "bg-amber-50 text-amber-700 border border-amber-200/80";
  if (["rejected", "cancelled"].includes(v))
    return "bg-rose-50 text-rose-700 border border-rose-200/80";
  return "bg-slate-100 text-slate-700 border border-slate-200/80";
};

const computeGrowth = (data, key) => {
  if (!data || data.length < 2) return null;
  const last = data[data.length - 1]?.[key] || 0;
  const prev = data[data.length - 2]?.[key] || 0;
  if (prev === 0) return last > 0 ? 100 : null;
  return Number((((last - prev) / prev) * 100).toFixed(1));
};

const getUsersUrl = (moduleType, tab) => {
  if (tab === "drivers")
    return `/admin/users/by-role?role=${moduleType === "ride" ? "RIDEDRIVER" : "DELIVERYRIDER"
      }`;
  const roleMap = { food: "FOODUSER", ride: "RIDEUSER" };
  return `/admin/users/by-role?role=${roleMap[moduleType] || "FOODUSER"}`;
};

const PERIODS = [
  { key: "week", label: "This Week" },
  { key: "month", label: "This Month" },
  { key: "year", label: "This Year" },
];

const METRIC_CONFIG = {
  orders: {
    label: "Orders",
    key: "orders",
    isMoney: false,
    color: "#6366f1", // Electric Indigo
    gradientId: "ordersGrad",
    lightBg: "bg-indigo-50",
    textLight: "text-indigo-600",
    borderActive: "border-indigo-500",
  },
  sales: {
    label: "Gross Sales",
    key: "sales",
    isMoney: true,
    color: "#00C068", // NAVIO Brand Emerald
    gradientId: "salesGrad",
    lightBg: "bg-emerald-50",
    textLight: "text-[#00C068]",
    borderActive: "border-[#00C068]",
  },
  revenue: {
    label: "Net Revenue",
    key: "revenue",
    isMoney: true,
    color: "#f59e0b", // Amber Gold
    gradientId: "revenueGrad",
    lightBg: "bg-amber-50",
    textLight: "text-amber-600",
    borderActive: "border-amber-500",
  },
};

/* ── Custom Glassmorphic Tooltip for Recharts ── */
function CustomChartTooltip({ active, payload, label, isMoney, metricLabel, metricColor }) {
  if (!active || !payload || !payload.length) return null;
  const currentVal = payload[0]?.value ?? 0;

  return (
    <div className="rounded-xl border border-slate-700/60 bg-slate-900/95 p-3 text-white shadow-2xl backdrop-blur-md min-w-[170px] animate-in fade-in zoom-in-95 duration-150">
      <div className="flex items-center gap-1.5 border-b border-slate-800 pb-2 mb-2">
        <Calendar className="size-3.5 text-slate-400" />
        <span className="text-xs font-semibold text-slate-300 tracking-wide">
          {label}
        </span>
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: metricColor }}
            />
            <span className="text-xs font-medium text-slate-400">
              {metricLabel}:
            </span>
          </div>
          <span className="text-sm font-bold text-white">
            {isMoney ? `${CURRENCY_SIGN}${fmt(currentVal)}` : fmtCount(currentVal)}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ── High-Level KPI Stat Card ── */
function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  iconBg,
  iconColor,
  active,
  onClick,
  loading,
  badgeText,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative w-full text-left p-4 sm:p-5 rounded-2xl transition-all duration-200 cursor-pointer border ${active
          ? "bg-white border-[#00C068] shadow-lg shadow-[#00C068]/10 ring-2 ring-[#00C068]/20"
          : "bg-white border-slate-200/80 shadow-xs hover:border-slate-300 hover:shadow-md hover:-translate-y-0.5"
        }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider truncate">
              {label}
            </p>
            {active && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-[#00C068] uppercase tracking-wider border border-emerald-200/60 shrink-0">
                <span className="size-1.5 rounded-full bg-[#00C068] animate-pulse" />
                Active
              </span>
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight truncate">
              {loading ? (
                <span className="inline-block h-7 w-20 bg-slate-200 rounded animate-pulse" />
              ) : (
                value
              )}
            </h3>
          </div>
          {sublabel && (
            <p className="mt-1 text-[11px] font-medium text-slate-400 truncate">
              {sublabel}
            </p>
          )}
        </div>

        <div
          className={`p-3 rounded-2xl flex-shrink-0 transition-transform group-hover:scale-105 ${iconBg}`}
        >
          <Icon className={`size-5 sm:size-6 ${iconColor}`} />
        </div>
      </div>

      {badgeText && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="text-[11px] font-semibold text-slate-400">
            {badgeText}
          </span>
          <span className="text-[11px] font-bold text-[#00C068] group-hover:translate-x-0.5 transition-transform">
            View details →
          </span>
        </div>
      )}
    </button>
  );
}

/* ── Growth Badge ── */
function GrowthBadge({ value }) {
  if (value === null || value === undefined) return null;
  const isUp = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${isUp
          ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
          : "bg-rose-50 text-rose-700 border border-rose-200/60"
        }`}
    >
      {isUp ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
      <span>{Math.abs(value)}%</span>
    </span>
  );
}

/* ══════════════════════════════════════════════════════════════════
   MAIN DASHBOARD COMPONENT
══════════════════════════════════════════════════════════════════ */
export default function Dashboard() {
  const { t } = useLanguage();
  const router = useRouter();
  const { isAuthenticated } = useSelector((s) => s.user);
  const selectedModule = useSelector((s) => s.module.selectedModule);
  const moduleType = selectedModule?.type || "food";
  const isRide = moduleType === "ride";

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) router.replace("/");
  }, [isAuthenticated, router]);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [period, setPeriod] = useState("month");
  const [chartType, setChartType] = useState("area"); // "area" | "bar"

  /* "orders" | "sales" | "revenue" | "users" | "drivers" */
  const [activeTab, setActiveTab] = useState("orders");

  const [stats, setStats] = useState({
    totalUsers: 0,
    totalOrders: 0,
    totalSales: 0,
    totalRevenue: 0,
    taxRate: 0,
    pendingRides: 0,
  });
  const [chartData, setChartData] = useState([]);
  const [statsLoading, setStatsLoading] = useState(false);

  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersPage, setUsersPage] = useState(0);
  const [usersTotalPages, setUsersTotalPages] = useState(1);

  /* Quick presets */
  const applyPreset = (days) => {
    if (!days) {
      setFromDate("");
      setToDate("");
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    setFromDate(start.toISOString().split("T")[0]);
    setToDate(end.toISOString().split("T")[0]);
  };

  /* ─── Fetch Stats + Chart ─── */
  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const supported = ["food", "ride"];
      const mod = supported.includes(moduleType) ? moduleType : "food";
      let url = `/admin/dashboard/stats?module=${mod}&period=${period}`;
      if (fromDate) url += `&from=${fromDate}`;
      if (toDate) url += `&to=${toDate}`;
      const res = await axiosInstance.get(url);
      const d = res.data?.data || {};
      setStats({
        totalUsers: d.totalUsers || 0,
        totalOrders: d.totalOrders || 0,
        totalSales: d.totalSales || 0,
        totalRevenue: d.totalRevenue || 0,
        taxRate: d.taxRate || 0,
        pendingRides: d.pendingRides || 0,
      });
      setChartData(d.chart || []);
    } catch {
      toast.error("Failed to load statistics");
    } finally {
      setStatsLoading(false);
    }
  }, [moduleType, period, fromDate, toDate]);

  /* ─── Fetch Users List ─── */
  const fetchUsers = useCallback(
    async (page = 0) => {
      try {
        setUsersLoading(true);
        const base = getUsersUrl(moduleType, activeTab);
        const separator = base.includes("?") ? "&" : "?";
        const url = `${base}${separator}page=${page}&rowsPerPage=20`;
        const res = await axiosInstance.get(url);
        const raw = res.data?.data || [];
        setUsers(Array.isArray(raw) ? raw : []);
        const pg = res.data?.pagination;
        setUsersTotalPages(pg?.totalPages || 1);
      } catch {
        toast.error("Failed to load users");
      } finally {
        setUsersLoading(false);
      }
    },
    [moduleType, activeTab]
  );

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (activeTab === "users" || activeTab === "drivers") {
      setUsersPage(0);
      fetchUsers(0);
    }
  }, [activeTab, moduleType, fetchUsers]);

  useEffect(() => {
    if ((activeTab === "users" || activeTab === "drivers") && usersPage > 0) {
      fetchUsers(usersPage);
    }
  }, [usersPage, activeTab, fetchUsers]);

  useEffect(() => {
    setActiveTab("orders");
    setUsersPage(0);
  }, [moduleType]);

  const showChart = !["users", "drivers"].includes(activeTab);
  const showUsers = ["users", "drivers"].includes(activeTab);
  const currentMetric = METRIC_CONFIG[activeTab] || METRIC_CONFIG.orders;
  const growth = computeGrowth(chartData, currentMetric?.key);

  const filteredUsers = useMemo(() => {
    if (!userSearch.trim()) return users;
    const q = userSearch.toLowerCase();
    return users.filter(
      (u) =>
        (u.name && u.name.toLowerCase().includes(q)) ||
        (u.username && u.username.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        (u.phone && u.phone.includes(q))
    );
  }, [users, userSearch]);

  const revenueLabel =
    stats.taxRate > 0 ? `Net Revenue (${stats.taxRate}% Tax)` : "Net Revenue";

  return (
    <div className="space-y-6">
      {/* ── Top Header & Control Bar ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-[#00C068]/10 text-[#00C068]">
              {isRide ? <Car className="size-5" /> : <Utensils className="size-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight capitalize">
                  {selectedModule?.title || "NAVIO"} Analytics
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#00C068]">
                  <span className="size-1.5 rounded-full bg-[#00C068] animate-pulse" />
                  Live
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                <span>
                  {stats.taxRate > 0
                    ? t("Platform Tax: {rate}% • Real-time performance overview & volume analytics", { rate: stats.taxRate })
                    : "Real-time performance overview & volume analytics"}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Date Filter & Actions */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Quick Preset Buttons */}
          <div className="hidden sm:flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => applyPreset(7)}
              className="px-2.5 py-1 rounded-lg hover:text-slate-900 hover:bg-white transition-all cursor-pointer"
            >
              7D
            </button>
            <button
              type="button"
              onClick={() => applyPreset(30)}
              className="px-2.5 py-1 rounded-lg hover:text-slate-900 hover:bg-white transition-all cursor-pointer"
            >
              30D
            </button>
            <button
              type="button"
              onClick={() => applyPreset(null)}
              className="px-2.5 py-1 rounded-lg hover:text-slate-900 hover:bg-white transition-all cursor-pointer"
            >
              All
            </button>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/50 px-3 py-2 text-xs text-slate-700">
            <Calendar className="size-4 text-slate-400" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="bg-transparent text-xs font-medium text-slate-700 outline-none"
              title="From Date"
            />
            <span className="text-slate-400 font-semibold">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="bg-transparent text-xs font-medium text-slate-700 outline-none"
              title="To Date"
            />
          </div>

          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={() => {
                setFromDate("");
                setToDate("");
              }}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Clear
            </button>
          )}

          <ReportExportDropdown domain="all" />

          <button
            type="button"
            onClick={fetchStats}
            disabled={statsLoading}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#00C068] hover:bg-[#00a85a] active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-70"
          >
            <RefreshCw className={`size-3.5 ${statsLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ── KPI Stat Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Users / Customers */}
        <StatCard
          label={isRide ? "Ride Customers" : "Food Customers"}
          value={fmtCount(stats.totalUsers)}
          sublabel="Registered customers"
          icon={Users}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
          active={activeTab === "users"}
          onClick={() => setActiveTab("users")}
          loading={statsLoading}
          badgeText="Customer list"
        />

        {/* Total Orders / Rides */}
        <StatCard
          label={isRide ? "Completed Rides" : "Total Orders"}
          value={fmtCount(stats.totalOrders)}
          sublabel={isRide ? "City trips served" : "Meals delivered"}
          icon={ShoppingBag}
          iconBg="bg-indigo-50"
          iconColor="text-indigo-600"
          active={activeTab === "orders"}
          onClick={() => setActiveTab("orders")}
          loading={statsLoading}
          badgeText="Volume chart"
        />

        {/* Total Sales */}
        <StatCard
          label="Gross Sales"
          value={`${CURRENCY_SIGN}${fmt(stats.totalSales)}`}
          sublabel="Total transaction volume"
          icon={TrendingUp}
          iconBg="bg-emerald-50"
          iconColor="text-[#00C068]"
          active={activeTab === "sales"}
          onClick={() => setActiveTab("sales")}
          loading={statsLoading}
          badgeText="Sales trends"
        />

        {/* Net Revenue */}
        <StatCard
          label={revenueLabel}
          value={`${CURRENCY_SIGN}${fmt(stats.totalRevenue)}`}
          sublabel={stats.taxRate > 0 ? `After ${stats.taxRate}% cut` : "Net earnings"}
          icon={FcfaIcon}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
          active={activeTab === "revenue"}
          onClick={() => setActiveTab("revenue")}
          loading={statsLoading}
          badgeText="Revenue chart"
        />
      </div>

      {/* ── Main Analytics / Recharts Chart Card ── */}
      {showChart && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-6">
          {/* Chart Header Controls */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  {currentMetric.label} Trend
                </h2>
                <GrowthBadge value={growth} />
                {growth !== null && (
                  <span className="text-xs text-slate-400">vs preceding period</span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Visualized using high-performance charts with real-time aggregates.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Chart Type Toggle: Smooth Area vs Rounded Bar */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setChartType("area")}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${chartType === "area"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-900"
                    }`}
                  title="Smooth Spline Area Chart"
                >
                  <LineChartIcon className="size-3.5" />
                  <span>Area</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChartType("bar")}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${chartType === "bar"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-900"
                    }`}
                  title="Rounded Bar Chart"
                >
                  <BarChart3 className="size-3.5" />
                  <span>Bar</span>
                </button>
              </div>

              {/* Timeframe Switcher */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl">
                {PERIODS.map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPeriod(key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${period === key
                        ? "bg-[#00C068] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                      }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Recharts Canvas */}
          <div className="h-72 sm:h-80 w-full">
            {statsLoading ? (
              <div className="h-full flex flex-col items-center justify-center gap-2 text-slate-400">
                <RefreshCw className="size-6 animate-spin text-[#00C068]" />
                <span className="text-xs font-semibold">Updating chart data…</span>
              </div>
            ) : chartData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center gap-2 text-slate-400">
                <Layers className="size-8 stroke-1 text-slate-300" />
                <span className="text-xs font-semibold">No data records found for this period.</span>
              </div>
            ) : isMounted ? (
              <ResponsiveContainer width="100%" height="100%">
                {chartType === "area" ? (
                  <AreaChart
                    data={chartData}
                    margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00C068" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#00C068" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="ordersGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>

                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#f1f5f9"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 11, fontWeight: 500 }}
                      dy={8}
                    />

                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 11, fontWeight: 500 }}
                      tickFormatter={(val) =>
                        currentMetric.isMoney
                          ? `${CURRENCY_SIGN}${fmtCompact(val)}`
                          : fmtCompact(val)
                      }
                      dx={-4}
                    />

                    <Tooltip
                      content={(props) => (
                        <CustomChartTooltip
                          {...props}
                          isMoney={currentMetric.isMoney}
                          metricLabel={currentMetric.label}
                          metricColor={currentMetric.color}
                        />
                      )}
                    />

                    <Area
                      type="monotone"
                      dataKey={currentMetric.key}
                      stroke={currentMetric.color}
                      strokeWidth={3}
                      fillOpacity={1}
                      fill={`url(#${currentMetric.gradientId})`}
                      activeDot={{
                        r: 6,
                        stroke: "#ffffff",
                        strokeWidth: 2.5,
                        fill: currentMetric.color,
                      }}
                    />
                  </AreaChart>
                ) : (
                  <BarChart
                    data={chartData}
                    margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#f1f5f9"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 11, fontWeight: 500 }}
                      dy={8}
                    />

                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 11, fontWeight: 500 }}
                      tickFormatter={(val) =>
                        currentMetric.isMoney
                          ? `${CURRENCY_SIGN}${fmtCompact(val)}`
                          : fmtCompact(val)
                      }
                      dx={-4}
                    />

                    <Tooltip
                      content={(props) => (
                        <CustomChartTooltip
                          {...props}
                          isMoney={currentMetric.isMoney}
                          metricLabel={currentMetric.label}
                          metricColor={currentMetric.color}
                        />
                      )}
                    />

                    <Bar
                      dataKey={currentMetric.key}
                      fill={currentMetric.color}
                      radius={[8, 8, 0, 0]}
                      maxBarSize={44}
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            ) : null}
          </div>

          {/* Period Summary Metric Selector Cards */}
          {chartData.length > 0 && !statsLoading && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100">
              {Object.entries(METRIC_CONFIG).map(([k, m]) => {
                const total = chartData.reduce((s, d) => s + (d[k] || 0), 0);
                const g = computeGrowth(chartData, k);
                const isSelected = activeTab === k;

                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setActiveTab(k)}
                    className={`text-left rounded-xl p-3.5 border transition-all cursor-pointer ${isSelected
                        ? "bg-slate-900 text-white border-slate-900 shadow-md shadow-slate-900/10"
                        : "bg-slate-50/60 border-slate-200/80 hover:bg-slate-100 text-slate-800"
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-bold ${isSelected ? "text-slate-300" : "text-slate-500"
                          }`}
                      >
                        {m.label} Total
                      </span>
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: m.color }}
                      />
                    </div>
                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <p className="text-base sm:text-lg font-black truncate">
                        {m.isMoney ? `${CURRENCY_SIGN}${fmt(total)}` : fmtCount(total)}
                      </p>
                      <GrowthBadge value={g} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── User & Driver Details Table Section ── */}
      {showUsers && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  {isRide
                    ? "Ride Registered Customers"
                    : "Food Registered Customers"}
                </h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
                  {users.length} Records
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage and view contact credentials for registered customers (drivers & restaurants managed in their own separate modules).
              </p>
            </div>

            {/* Quick in-table search filter */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by name, email, phone..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 placeholder:text-slate-400 text-slate-800 focus:bg-white focus:border-[#00C068] focus:ring-2 focus:ring-[#00C068]/20 outline-none transition-all"
              />
            </div>
          </div>

          {usersLoading ? (
            <div className="text-center py-16 text-slate-400 space-y-2">
              <RefreshCw className="size-6 animate-spin mx-auto text-[#00C068]" />
              <p className="text-xs font-semibold">Loading platform customers…</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-16 text-slate-400 space-y-2">
              <Users className="size-8 stroke-1 mx-auto text-slate-300" />
              <p className="text-sm font-semibold text-slate-600">No customers found</p>
              <p className="text-xs text-slate-400">
                {userSearch ? "Try adjusting your search query." : "No customer accounts registered yet."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200/80">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 uppercase text-[11px] font-bold tracking-wider">
                  <tr>
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Email</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredUsers.map((u, i) => {
                    const displayName = u.username || u.name || "Customer";
                    const initial = displayName.charAt(0).toUpperCase();
                    const phoneNum = u.phone || u.user?.phone || "—";
                    const emailAddr = u.email || u.user?.email || "—";

                    return (
                      <tr key={u._id || i} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 text-slate-400 font-semibold text-xs">
                          {usersPage * 20 + i + 1}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <div className="flex size-7 sm:size-8 items-center justify-center rounded-full bg-gradient-to-tr from-[#00C068] to-emerald-400 text-white font-bold text-xs shadow-xs">
                              {initial}
                            </div>
                            <span>{displayName}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-xs">
                            <Phone className="size-3 text-slate-400 shrink-0" />
                            <span>{phoneNum}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-xs">
                            <Mail className="size-3 text-slate-400 shrink-0" />
                            <span>{emailAddr}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {usersTotalPages > 1 && !usersLoading && (
            <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-xs">
              <span className="text-slate-500 font-medium">
                Page <strong className="text-slate-900">{usersPage + 1}</strong> of{" "}
                <strong className="text-slate-900">{usersTotalPages}</strong>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={usersPage === 0}
                  onClick={() => setUsersPage((p) => p - 1)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <ChevronLeft className="size-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={usersPage + 1 >= usersTotalPages}
                  onClick={() => setUsersPage((p) => p + 1)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span>Next</span>
                  <ChevronRight className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import axiosInstance from "@/lib/axiosInstance";
import { useSelector } from "react-redux";
import { useLanguage } from "@/hooks/use-language";
import ReportExportDropdown from "@/Components/reports/ReportExportDropdown";
import {
  Search,
  Eye,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Hash,
  User,
  Store,
  Truck,
  CreditCard,
  Car,
  Clock,
  CircleCheck,
  Ban,
  RefreshCw,
  FileDown,
  TrendingUp,
  ShoppingBag,
  Users,
  Navigation,
  Phone,
  Bike,
} from "lucide-react";
import { FcfaIcon } from "@/Components/icons/FcfaIcon";
import { CURRENCY_SIGN } from "@/utils/constants";
import { formatFullAddress } from "@/utils/addressFormatter";

const PAGE_SIZE_OPTIONS = [8, 10, 20, 50];

const fmtCount = (n) => Number(n || 0).toLocaleString();
const pct = (part, whole) => (whole > 0 ? ((part / whole) * 100).toFixed(1) : "0.0");

function displayOrderId(record) {
  return record?.order_id || "-";
}

const STATUS_DOT = {
  green: "bg-emerald-500",
  amber: "bg-amber-500",
  blue: "bg-blue-500",
  red: "bg-rose-500",
  gray: "bg-gray-400",
};
const STATUS_PILL = {
  green: "border-emerald-200 bg-emerald-50 text-emerald-700",
  amber: "border-amber-200 bg-amber-50 text-amber-700",
  blue: "border-blue-200 bg-blue-50 text-blue-700",
  red: "border-rose-200 bg-rose-50 text-rose-600",
  gray: "border-gray-200 bg-gray-50 text-gray-600",
};

/* 1 2 3 … last  /  1 … p-1 p p+1 … last */
function pageItems(current, total) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, "…", total];
  if (current >= total - 2) return [1, "…", total - 2, total - 1, total];
  return [1, "…", current - 1, current, current + 1, "…", total];
}

function StatTile({ label, value, valueClass = "text-gray-900", footer, icon: Icon, iconWrap }) {
  return (
    <div className="flex items-start justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div>
        <div className="text-sm text-gray-500">{label}</div>
        <div className={`mt-2 text-3xl font-bold tracking-tight ${valueClass}`}>{value}</div>
        <div className="mt-2 text-xs">{footer}</div>
      </div>
      <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconWrap}`}>
        <Icon className="h-5 w-5" />
      </span>
    </div>
  );
}

export default function OrdersPage() {
  const { lang, t } = useLanguage();
  const selectedModule = useSelector((state) => state.module.selectedModule);
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE_OPTIONS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [detailItem, setDetailItem] = useState(null);
  const [search, setSearch] = useState("");
  const [stats, setStats] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  const downloadInvoice = async (record) => {
    const targetId = record?._id || record?.order_id;
    if (!targetId) return;
    try {
      setDownloadingId(targetId);
      const isRideRecord = isRide || record?.booking_type === "ride" || Boolean(record?.ride_id);
      const endpoint = isRideRecord ? "/generateRideInvoice" : "/generateInvoice";
      const params = isRideRecord ? { rideId: targetId } : { orderId: targetId };
      const response = await axiosInstance.get(endpoint, {
        params,
        responseType: "blob",
      });
      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `invoice-${record.order_id || record._id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download invoice:", err);
      alert(t("Failed to download invoice. Please try again."));
    } finally {
      setDownloadingId(null);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search).get("search");
      if (q !== null) setSearch(q);
    }
    const handleGlobalSearch = (e) => {
      if (e?.detail?.query !== undefined) setSearch(e.detail.query);
    };
    window.addEventListener("navio-global-search", handleGlobalSearch);
    return () => window.removeEventListener("navio-global-search", handleGlobalSearch);
  }, []);

  const moduleType = selectedModule?.type; // food | ride
  const isRide = moduleType === "ride";
  const entityLabel = isRide ? "Rides" : "Orders";

  const listEndpoint = useMemo(() => {
    if (moduleType === "food") return "/admin/food/orders";
    if (moduleType === "ride") return "/admin/rides";
    return "";
  }, [moduleType]);

  const detailEndpoint = useMemo(() => {
    if (moduleType === "food") return (id) => `/getfoodorderbyid/${id}`;
    if (moduleType === "ride") return (id) => `/getRidebyid/${id}`;
    return () => "";
  }, [moduleType]);

  const fetchOrders = async () => {
    if (!listEndpoint) return;
    try {
      setLoading(true);
      setError("");
      const params = { page, limit: pageSize };
      const { data } = await axiosInstance.get(listEndpoint, { params });
      // Handle different response structures
      let list = [];
      if (Array.isArray(data?.data)) {
        list = data.data;
      } else if (Array.isArray(data)) {
        list = data;  // For raw arrays
      }
      // Latest first
      const sorted = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setOrders(sorted);
    } catch (e) {
      setError(e?.response?.data?.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  // Totals for the summary tiles and the page count — the list endpoint
  // itself doesn't return a total.
  const fetchStats = async () => {
    if (!moduleType) return;
    try {
      const { data } = await axiosInstance.get(`/admin/dashboard/stats?module=${moduleType}`);
      setStats(data?.data || null);
    } catch {
      setStats(null);
    }
  };

  useEffect(() => {
    setPage(1);
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleType]);

  useEffect(() => {
    fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, moduleType]);

  const refresh = () => {
    fetchOrders();
    fetchStats();
  };

  const filteredOrders = useMemo(() => {
    if (!search?.trim()) return orders;
    const q = search.toLowerCase();
    return orders.filter((o) => {
      const id = (o.order_id || o._id || "").toString().toLowerCase();
      const status = (o.status || "").toString().toLowerCase();
      const sellerName = (o.seller_profile?.store_name || o.seller_profile?.username || o.seller_id?.name || "").toLowerCase();
      const sellerPhone = (o.seller_profile?.phone || o.seller_profile?.contact_phone || o.seller_id?.phone || "").toLowerCase();
      const riderName = (o.driver_profile?.username || o.driver_profile?.name || o.driver_id?.name || o.driver_id?.username || "").toLowerCase();
      const riderPhone = (o.driver_profile?.phone || o.driver_profile?.contact_phone || o.driver_id?.phone || "").toLowerCase();
      const customerName = (o.user_name || o.user_profile?.username || o.user?.username || "").toLowerCase();
      const customerPhone = (o.phone || o.user_profile?.phone || o.user?.phone || "").toLowerCase();
      return (
        id.includes(q) ||
        status.includes(q) ||
        sellerName.includes(q) ||
        sellerPhone.includes(q) ||
        riderName.includes(q) ||
        riderPhone.includes(q) ||
        customerName.includes(q) ||
        customerPhone.includes(q)
      );
    });
  }, [orders, search]);

  const openDetails = async (row) => {
    try {
      const endpoint = detailEndpoint(row._id);
      if (!endpoint) return;
      const { data } = await axiosInstance.get(endpoint);
      setDetailItem(data?.data || data || row);
    } catch (e) {
      setDetailItem(row);
    }
  };

  const totalCount = stats?.totalOrders;
  const totalPages = totalCount != null ? Math.max(1, Math.ceil(totalCount / pageSize)) : null;
  const hasNext = totalPages != null ? page < totalPages : filteredOrders.length >= pageSize;
  const nextPage = () => setPage((p) => p + 1);
  const prevPage = () => setPage((p) => Math.max(1, p - 1));

  const rowAmount = (row) =>
    isRide
      ? row.final_price ?? row.price
      : row.final_amount ?? row.total ?? row.final_price;

  const formatDateTime = (value) => {
    if (!value) return "-";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "-";
    return d.toLocaleString();
  };

  const exportCsv = () => {
    const header = isRide
      ? ["Ride ID", "Date", "Status", "Driver", "Driver Phone", "Passenger", "Passenger Phone", "Pickup Location", "Dropoff Location", "Price"]
      : ["Order ID", "Date", "Status", "Restaurant", "Restaurant Phone", "Delivery Person", "Delivery Phone", "Full Delivery Address", "Total"];
    const lines = filteredOrders.map((row) => {
      const d = formatDateTime(row.createdAt);
      if (isRide) {
        return [
          row.order_id || row._id,
          d,
          row.status || "",
          row.driver_profile?.username || row.driver_id?.username || "",
          row.driver_profile?.phone || row.driver_id?.phone || "",
          row.user_name || row.user_profile?.username || row.user?.username || "",
          row.phone || row.user_profile?.phone || row.user?.phone || "",
          formatFullAddress(row.source),
          formatFullAddress(row.destination),
          rowAmount(row) ?? "",
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(",");
      }
      return [
        row.order_id || row._id,
        d,
        row.status || "",
        row.seller_profile?.store_name || row.seller_profile?.username || row.seller_id?.name || "",
        row.seller_profile?.phone || row.seller_profile?.contact_phone || row.seller_id?.phone || "",
        row.driver_profile?.username || row.driver_id?.username || (row.selfpickup ? "Self-Pickup" : "Awaiting Acceptance"),
        row.driver_profile?.phone || row.driver_id?.phone || "",
        formatFullAddress(row.shipping_address || row.address || row.delivery_address),
        rowAmount(row) ?? "",
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",");
    });
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${entityLabel.toLowerCase()}-page-${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tiles = isRide
    ? [
        {
          label: "Total Bookings",
          value: fmtCount(stats?.totalOrders),
          icon: Car,
          iconWrap: "bg-gray-100 text-gray-700",
          footer: (
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <TrendingUp className="h-3.5 w-3.5" /> {fmtCount(stats?.pendingRides)} pending
            </span>
          ),
        },
        {
          label: "Completed Rides",
          value: fmtCount(stats?.completedRides),
          valueClass: "text-emerald-700",
          icon: CircleCheck,
          iconWrap: "bg-emerald-50 text-emerald-600",
          footer: (
            <span className="text-gray-500">
              <span className="font-semibold text-emerald-700">{pct(stats?.completedRides, stats?.totalOrders)}%</span> success rate
            </span>
          ),
        },
        {
          label: "Cancelled Trips",
          value: fmtCount(stats?.cancelledRides),
          valueClass: "text-rose-600",
          icon: Ban,
          iconWrap: "bg-rose-50 text-rose-500",
          footer: <span className="text-rose-600">{pct(stats?.cancelledRides, stats?.totalOrders)}% cancellation rate</span>,
        },
      ]
    : [
        {
          label: "Total Orders",
          value: fmtCount(stats?.totalOrders),
          icon: ShoppingBag,
          iconWrap: "bg-gray-100 text-gray-700",
          footer: <span className="text-gray-500">All food orders</span>,
        },
        {
          label: "Total Sales",
          value: `${CURRENCY_SIGN}${Number(stats?.totalSales || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
          valueClass: "text-emerald-700",
          icon: FcfaIcon,
          iconWrap: "bg-emerald-50 text-emerald-600",
          footer: <span className="text-gray-500">From delivered orders</span>,
        },
        {
          label: "Customers",
          value: fmtCount(stats?.totalUsers),
          icon: Users,
          iconWrap: "bg-amber-50 text-amber-600",
          footer: <span className="text-gray-500">Registered food users</span>,
        },
      ];

  const firstShown = filteredOrders.length ? (page - 1) * pageSize + 1 : 0;
  const lastShown = (page - 1) * pageSize + filteredOrders.length;

  return (
    <>
    <div className="space-y-6">
      {/* Title row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <nav className="flex items-center gap-1.5 text-sm text-gray-400">
            <span>{isRide ? "Rides" : "Food"}</span>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-gray-700">{isRide ? "All Bookings" : "All Orders"}</span>
          </nav>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">
            {isRide ? "Rides Management" : "Orders Management"}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {isRide
              ? "Real-time ride requests, trip states, fare tracking and dispatch logs"
              : "Food orders, order states and payment tracking"}
          </p>
        </div>
        <ReportExportDropdown
          domain={isRide ? "rides" : "deliveries"}
        />
      </div>

      {/* Summary tiles */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {tiles.map((t) => (
          <StatTile key={t.label} {...t} />
        ))}
      </div>

      {/* Table card */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-gray-900">{isRide ? "Rides Bookings" : "Food Orders"}</h2>
            {totalCount != null ? (
              <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700">
                {fmtCount(totalCount)} total
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm text-gray-700 placeholder-gray-400 focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20"
                placeholder={isRide ? "Search rides by ID, status, driver..." : "Search orders by ID, status, seller..."}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button
              onClick={refresh}
              title="Refresh"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="border-y border-gray-200 bg-gray-50">
              <tr>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {isRide ? t("Ride ID") : t("Order ID")}
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Date & Time
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Status
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {isRide ? "Driver" : "Restaurant"}
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {isRide ? "Passenger" : "Delivery Person"}
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {isRide ? "Price" : "Total"}
                </th>
                <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td className="px-6 py-8 text-sm text-gray-500" colSpan={7}>
                    Loading...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td className="px-6 py-8 text-sm text-gray-500" colSpan={7}>
                    {isRide ? t("No rides found") : t("No orders found")}
                  </td>
                </tr>
              ) : (
                filteredOrders.map((row) => {
                  const d = row.createdAt ? new Date(row.createdAt) : null;
                  const valid = d && !Number.isNaN(d.getTime());
                  const tone = commerceStatusTone(row.status);
                  const amount = rowAmount(row);

                  // Restaurant Details (Food Order)
                  const restaurantName =
                    row.seller_profile?.store_name ||
                    row.seller_profile?.username ||
                    row.seller_profile?.name ||
                    row.seller_id?.store_name ||
                    row.seller_id?.name ||
                    row.seller_id?.username ||
                    "";
                  const restaurantPhone =
                    row.seller_profile?.phone ||
                    row.seller_profile?.contact_phone ||
                    row.seller_id?.phone ||
                    row.seller_id?.mobile ||
                    "";

                  // Delivery Person Details (Food Order)
                  const isSelfPickup = Boolean(row.selfpickup);
                  const hasDeliveryRider = Boolean(row.driver_profile || row.driver_id);
                  const deliveryName =
                    row.driver_profile?.username ||
                    row.driver_profile?.name ||
                    row.driver_id?.name ||
                    row.driver_id?.username ||
                    "";
                  const deliveryPhone =
                    row.driver_profile?.phone ||
                    row.driver_profile?.contact_phone ||
                    row.driver_id?.phone ||
                    row.driver_id?.mobile ||
                    "";

                  // Ride entities (Ride Booking)
                  const rideDriverName =
                    row.driver_profile?.username ||
                    row.driver_profile?.name ||
                    row.driver_id?.username ||
                    row.driver_id?.name ||
                    "";
                  const rideDriverPhone =
                    row.driver_profile?.phone ||
                    row.driver_id?.phone ||
                    row.driver_id?.mobile ||
                    "";
                  const riderName =
                    row.user_name ||
                    row.user_profile?.username ||
                    row.user_profile?.name ||
                    row.user?.username ||
                    row.user?.name ||
                    "";
                  const riderPhone =
                    row.phone ||
                    row.user_profile?.phone ||
                    row.user?.phone ||
                    row.user?.mobile ||
                    "";

                  return (
                    <tr key={row._id} className="hover:bg-gray-50/70">
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-800">
                        <span className="mr-2 text-gray-400">#</span>
                        {displayOrderId(row)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <div className="text-sm text-gray-800">{valid ? d.toLocaleDateString(lang) : "-"}</div>
                        <div className="text-xs text-gray-400">{valid ? d.toLocaleTimeString() : ""}</div>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${STATUS_PILL[tone]}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[tone]}`} />
                          {row.status || "-"}
                        </span>
                      </td>

                      {/* Column 4: Restaurant (Food) / Driver (Ride) */}
                      <td className="whitespace-nowrap px-6 py-4">
                        {isRide ? (
                          rideDriverName && rideDriverName !== "Unassigned" ? (
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200/60">
                                <Car className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-gray-900 truncate max-w-[170px]" title={rideDriverName}>
                                  {rideDriverName}
                                </div>
                                {rideDriverPhone ? (
                                  <a
                                    href={`tel:${rideDriverPhone}`}
                                    className="text-xs text-gray-500 hover:text-emerald-600 inline-flex items-center gap-1 font-medium transition-colors"
                                  >
                                    <Phone className="h-3 w-3 text-emerald-600" />
                                    <span>{rideDriverPhone}</span>
                                  </a>
                                ) : (
                                  <span className="text-xs text-gray-400">No phone</span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                              Unassigned
                            </span>
                          )
                        ) : restaurantName ? (
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200/60">
                              <Store className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-gray-900 truncate max-w-[170px]" title={restaurantName}>
                                {restaurantName}
                              </div>
                              {restaurantPhone ? (
                                <a
                                  href={`tel:${restaurantPhone}`}
                                  className="text-xs text-gray-500 hover:text-emerald-600 inline-flex items-center gap-1 font-medium transition-colors"
                                >
                                  <Phone className="h-3 w-3 text-emerald-600" />
                                  <span>{restaurantPhone}</span>
                                </a>
                              ) : (
                                <span className="text-xs text-gray-400">No phone</span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400">-</span>
                        )}
                      </td>

                      {/* Column 5: Delivery Person (Food) / Passenger (Ride) */}
                      <td className="whitespace-nowrap px-6 py-4">
                        {isRide ? (
                          riderName ? (
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 border border-blue-200/60">
                                <User className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-gray-900 truncate max-w-[170px]" title={riderName}>
                                  {riderName}
                                </div>
                                {riderPhone ? (
                                  <a
                                    href={`tel:${riderPhone}`}
                                    className="text-xs text-gray-500 hover:text-blue-600 inline-flex items-center gap-1 font-medium transition-colors"
                                  >
                                    <Phone className="h-3 w-3 text-blue-600" />
                                    <span>{riderPhone}</span>
                                  </a>
                                ) : (
                                  <span className="text-xs text-gray-400">No phone</span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400">-</span>
                          )
                        ) : isSelfPickup ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                            Self-Pickup
                          </span>
                        ) : hasDeliveryRider && deliveryName ? (
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200/60">
                              <Bike className="h-4 w-4 text-[#0BBF5C]" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-gray-900 truncate max-w-[170px]" title={deliveryName}>
                                {deliveryName}
                              </div>
                              {deliveryPhone ? (
                                <a
                                  href={`tel:${deliveryPhone}`}
                                  className="text-xs text-gray-500 hover:text-emerald-600 inline-flex items-center gap-1 font-medium transition-colors"
                                >
                                  <Phone className="h-3 w-3 text-emerald-600" />
                                  <span>{deliveryPhone}</span>
                                </a>
                              ) : (
                                <span className="text-xs text-gray-400">No phone</span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                            Awaiting Acceptance
                          </span>
                        )}
                      </td>

                      <td className={`whitespace-nowrap px-6 py-4 text-sm font-semibold ${tone === "green" ? "text-emerald-600" : "text-gray-900"}`}>
                        {amount != null ? `${CURRENCY_SIGN} ${amount}` : "-"}
                        <div className="text-xs font-normal text-gray-500">{formatPaymentMode(row)}</div>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            onClick={() => downloadInvoice(row)}
                            disabled={downloadingId === (row._id || row.order_id)}
                            title="Download Invoice (PDF)"
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:text-emerald-600 hover:border-emerald-300 disabled:opacity-50"
                          >
                            <FileDown className={`h-4 w-4 text-emerald-600 ${downloadingId === (row._id || row.order_id) ? "animate-bounce" : ""}`} />
                            Invoice
                          </button>
                          <button
                            onClick={() => openDetails(row)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0BBF5C] px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#09a650]"
                          >
                            <Eye className="h-4 w-4" /> View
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

        <div className="flex flex-col gap-3 border-t border-gray-200 px-6 py-4 text-sm text-gray-500 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <label className="flex items-center gap-2">
              Rows per page:
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="cursor-pointer rounded-lg border border-gray-200 bg-white px-2 py-1 text-gray-700 focus:outline-none"
              >
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </label>
            <span>
              Showing <span className="font-semibold text-gray-800">{firstShown}</span> to{" "}
              <span className="font-semibold text-gray-800">{lastShown}</span>
              {totalCount != null ? (
                <> of <span className="font-semibold text-gray-800">{fmtCount(totalCount)}</span></>
              ) : null}{" "}
              entries
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={prevPage}
              disabled={page === 1 || loading}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {totalPages != null
              ? pageItems(page, totalPages).map((p, i) =>
                  p === "…" ? (
                    <span key={`gap-${i}`} className="px-1.5 text-gray-400">…</span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      disabled={loading}
                      className={`h-9 min-w-9 cursor-pointer rounded-lg border px-2.5 text-sm font-medium ${
                        p === page
                          ? "border-[#0BBF5C] bg-[#0BBF5C] text-white"
                          : "border-gray-200 text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      {p}
                    </button>
                  )
                )
              : (
                <span className="flex h-9 min-w-9 items-center justify-center rounded-lg bg-[#0BBF5C] px-2.5 text-sm font-medium text-white">{page}</span>
              )}
            <button
              onClick={nextPage}
              disabled={loading || !hasNext}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>

    {error ? (
      <div className="fixed top-4 right-4 bg-red-50 border border-red-200 rounded-lg p-4 z-50">
        <div className="text-red-600 text-sm">{error}</div>
      </div>
    ) : null}

    {detailItem && (
          <div className="fixed inset-0 bg-[rgba(0,0,0,0.45)] z-50 flex items-center justify-center p-4" onClick={() => setDetailItem(null)}>
            <div className="bg-white w-full max-w-2xl rounded-xl shadow-xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">{isRide ? t("Ride Details") : t("Order Details")}</h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => downloadInvoice(detailItem)}
                    disabled={downloadingId === (detailItem._id || detailItem.order_id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 hover:text-emerald-600 hover:border-emerald-300 disabled:opacity-50"
                  >
                    <FileDown className="h-3.5 w-3.5 text-emerald-600" />
                    Download Invoice
                  </button>
                  <button onClick={() => setDetailItem(null)} className="text-sm text-gray-500 hover:text-gray-700">Close</button>
                </div>
              </div>
              <div className="p-5 space-y-3 max-h-[75vh] overflow-y-auto">
                {isRide ? (
                  <RideDetail record={detailItem} formatDateTime={formatDateTime} />
                ) : (
                  <CommerceOrderDetail record={detailItem} formatDateTime={formatDateTime} />
                )}
              </div>
              <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
                <button
                  onClick={() => downloadInvoice(detailItem)}
                  disabled={downloadingId === (detailItem._id || detailItem.order_id)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:opacity-50"
                >
                  <FileDown className="h-4 w-4 text-emerald-600" />
                  Download Invoice (PDF)
                </button>
                <button onClick={() => setDetailItem(null)} className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 text-sm font-medium">Close</button>
              </div>
            </div>
          </div>
        )}
    </>
  );
}

function formatPaymentMode(record) {
  if (!record) return "-";
  const method = String(record.payment_method || "").toLowerCase().trim();
  if (method === "mtn-momo" || method === "mtn_momo" || method === "mtn") return "MTN MoMo";
  if (method === "orange-money" || method === "orange_money" || method === "orange") return "Orange Money";
  if (method === "card" || method === "stripe") return "Card (Stripe)";
  if (method === "wallet") return "Wallet";
  if (method === "cash" || method === "cod") return "Cash";

  const rawMode = String(record.paymentmode || record.payment_mode || "").trim();
  const paymentId = String(record.paymentid || record.payment_id || "").trim();
  const normalized = rawMode.toUpperCase();

  if (
    normalized === "ORANGE_MONEY" ||
    normalized === "ORANGEMONEY" ||
    normalized === "OM" ||
    normalized === "ORANGE"
  ) {
    return "Orange Money";
  }
  if (normalized === "MTN_MOMO" || normalized === "MTN") {
    return "MTN MoMo";
  }
  if (normalized === "WALLET") {
    return "Wallet";
  }
  if (normalized === "CARD" || normalized === "STRIPE") {
    return "Card (Stripe)";
  }
  if (paymentId) {
    return "Orange Money";
  }
  if (normalized === "ONLINE") {
    return "Online Payment";
  }
  if (normalized === "COD" || normalized === "CASH") {
    return "Cash";
  }
  return rawMode || "Cash";
}

function Row({ label, value, prefix }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <div className="text-gray-500">{label}</div>
      <div className="text-gray-900 font-medium ml-4">{value != null ? `${prefix ? prefix + " " : ""}${value}` : "-"}</div>
    </div>
  );
}

/* Shared status pill colors — every module's detail view picks one of these
   five tones instead of inventing its own palette. */
const STATUS_STYLES = {
  green: "bg-green-100 text-green-700",
  amber: "bg-amber-100 text-amber-700",
  blue: "bg-blue-100 text-blue-700",
  red: "bg-red-100 text-red-700",
  gray: "bg-gray-200 text-gray-700",
};

/* Food/ride statuses are free-text set by each
   module's own enum, so this maps the common wording to a tone by keyword
   instead of listing every literal status string. */
function commerceStatusTone(status) {
  const s = (status || "").toString().toLowerCase();
  if (/deliver|complet|collect|confirm/.test(s)) return "green";
  if (/reject|cancel|fail|declin/.test(s)) return "red";
  if (/ready|assign|start|transit|out.for/.test(s)) return "blue";
  if (/pending|prepar|hold|await|process|created/.test(s)) return "amber";
  return "gray";
}

function Fact({ icon: Icon, label, value }) {
  return (
    <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-gray-400">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold text-gray-900">{value ?? "-"}</div>
    </div>
  );
}

function StatusBadge({ status }) {
  return (
    <span
      className={`shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        STATUS_STYLES[commerceStatusTone(status)]
      }`}
    >
      {status || "-"}
    </span>
  );
}

const ITEM_NAME_KEYS = ["food_name", "name"];

/* Food orders: an items array plus a flat set of amount fields
   (total, delivery_fee, delivery_tip, tax, servicefee, discount,
   final_amount). Only the fields actually present on the record are shown. */
function CommerceOrderDetail({ record, formatDateTime }) {
  const items = Array.isArray(record?.productDetail) ? record.productDetail : [];
  const itemName = (item) => {
    for (const key of ITEM_NAME_KEYS) {
      if (item?.[key]) return item[key];
    }
    return "Item";
  };
  const { t } = useLanguage();

  // delivery_fee/delivery_tip are stored raw in the BUYER's own currency
  // (not CAD — see foodorder.js/Cart.js), while total/tax/final_amount are
  // always CAD. Showing the raw buyer-currency numbers next to CAD figures
  // under one CA$ sign is why this breakdown never used to add up to Total.
  // total_deliverd_amount is the exact CAD conversion of (delivery_fee +
  // delivery_tip), computed with the same rate at checkout — back out each
  // piece's CAD share from it rather than the untouched buyer-currency raw
  // value, so the rows below sum to final_amount exactly.
  const rawFee = Number(record?.delivery_fee) || 0;
  const rawTip = Number(record?.delivery_tip) || 0;
  const deliveredCad = Number(record?.total_deliverd_amount) || 0;
  const deliveryFeeVal = record?.delivery_fee != null ? rawFee : (deliveredCad || 0);
  const deliveryTipVal = record?.delivery_tip != null ? rawTip : 0;
  const serviceFeeVal = record?.service_fee ?? record?.servicefee ?? record?.serviceFee;
  const discountVal = Number(record?.discount) || 0;
  const taxVal = Number(record?.tax) || 0;

  const billRows = [
    { label: "Subtotal", value: record?.total },
    { label: "Delivery Fee", value: deliveryFeeVal },
    ...(deliveryTipVal > 0 ? [{ label: "Tip", value: deliveryTipVal }] : []),
    ...(discountVal > 0 ? [{ label: "Discount", value: discountVal, negative: true }] : []),
    ...(taxVal > 0 ? [{ label: "Tax", value: taxVal }] : []),
  ];

  const address = record?.shipping_address;
  const deliverTo =
    address?.username ||
    address?.name ||
    address?.customer_name ||
    record?.user_profile?.username ||
    record?.user_profile?.name ||
    record?.user?.username ||
    record?.user_name ||
    null;
  const phone =
    address?.phone ||
    address?.mobile_number ||
    address?.mobile ||
    record?.user_profile?.phone ||
    record?.user_profile?.mobile ||
    record?.user?.phone ||
    record?.user_number ||
    null;
  const fullAddress = formatFullAddress(
    address || record?.address || record?.delivery_address
  );

  const sellerProf = record?.seller_profile;
  const sellerUser = record?.seller_id;
  const firstFood = record?.productDetail?.[0]?.food_id;

  const restaurantName =
    sellerProf?.store_name ||
    sellerProf?.username ||
    sellerProf?.name ||
    sellerUser?.store_name ||
    sellerUser?.username ||
    sellerUser?.name ||
    record?.restaurant?.name ||
    (typeof firstFood === "object" ? firstFood?.seller_profile?.store_name : null) ||
    "-";

  const restaurantPhone =
    sellerProf?.phone ||
    sellerProf?.contact_phone ||
    sellerUser?.phone ||
    sellerUser?.mobile ||
    "";

  const restaurantAddress =
    sellerProf?.address ||
    sellerUser?.address ||
    "";

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-base font-semibold text-gray-900">{displayOrderId(record)}</div>
          <div className="text-sm text-gray-500">{formatDateTime(record?.createdAt)}</div>
        </div>
        <StatusBadge status={record?.status} />
      </div>

      {items.length > 0 ? (
        <div>
          <div className="text-sm font-medium text-gray-900 mb-2">Items ({items.length})</div>
          <div className="rounded-lg border border-gray-100 divide-y divide-gray-100">
            {items.map((item, idx) => {
              const qty = item?.qty ?? 1;
              // item.price is the seller's raw-currency price (see Cart.js —
              // it's stored straight from the product, before any currency
              // conversion). item.price_cad is the true CAD figure computed
              // at checkout; fall back to price only for records that predate
              // that field, since showing nothing would be worse than a
              // possibly-wrong number.
              const unit = item?.price ?? item?.price_cad ?? 0;
              const lineTotal = item?.total ?? qty * unit;
              return (
                <div key={idx} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <div className="text-gray-900 truncate">{itemName(item)}</div>
                    <div className="text-xs text-gray-400">
                      {CURRENCY_SIGN} {unit} × {qty}
                    </div>
                  </div>
                  <div className="shrink-0 font-medium text-gray-900">
                    {CURRENCY_SIGN} {lineTotal}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="rounded-lg border border-gray-100 px-3 divide-y divide-gray-100">
        {billRows.map((row) => (
          <div key={row.label} className="py-2">
            <Row label={row.label} value={row.negative && row.value ? `-${row.value}` : row.value} prefix={CURRENCY_SIGN} />
          </div>
        ))}
        <div className="py-2.5 flex items-center justify-between">
          <div className="text-sm font-semibold text-gray-900">Total</div>
          <div className="text-base font-bold text-gray-900">
            {CURRENCY_SIGN} {record?.final_amount ?? record?.total ?? "-"}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Fact icon={User} label="Customer" value={record?.user_profile?.username || record?.user?.username || record?.user_name || deliverTo} />
        <Fact
          icon={Store}
          label="Seller / Restaurant"
          value={restaurantName}
        />
        {record?.driver_profile || record?.driver_id ? (
          <Fact
            icon={Truck}
            label="Delivery Partner"
            value={record?.driver_profile?.username || record?.driver_profile?.name || record?.driver_id?.name || "Assigned Driver"}
          />
        ) : record?.selfpickup ? (
          <Fact icon={Truck} label="Fulfillment" value="Self-Pickup" />
        ) : (
          <Fact icon={Truck} label="Delivery Partner" value="Awaiting Acceptance" />
        )}
        <Fact icon={CreditCard} label="Payment" value={formatPaymentMode(record)} />
      </div>

      {deliverTo || phone || fullAddress || restaurantPhone || restaurantAddress || record?.driver_profile?.phone ? (
        <div className="rounded-lg border border-gray-100 px-3 divide-y divide-gray-100">
          {deliverTo ? (
            <div className="py-2">
              <Row label="Deliver To" value={deliverTo} />
            </div>
          ) : null}
          {phone ? (
            <div className="py-2">
              <Row label="Customer Phone" value={phone} />
            </div>
          ) : null}
          {restaurantPhone ? (
            <div className="py-2">
              <Row
                label="Restaurant Phone"
                value={restaurantPhone}
              />
            </div>
          ) : null}
          {restaurantAddress ? (
            <div className="py-2">
              <Row
                label="Restaurant Address"
                value={restaurantAddress}
              />
            </div>
          ) : null}
          {record?.driver_profile?.phone || record?.driver_id?.phone ? (
            <div className="py-2">
              <Row
                label="Delivery Driver Phone"
                value={record?.driver_profile?.phone || record?.driver_id?.phone}
              />
            </div>
          ) : null}
          {fullAddress ? (
            <div className="py-2">
              <Row label="Address" value={fullAddress} />
            </div>
          ) : null}
        </div>
      ) : null}

      {record?.instruction ? (
        <div className="rounded-lg bg-amber-50 border border-amber-100 px-3 py-2 text-sm text-amber-800">
          <span className="font-medium">Note: </span>
          {record.instruction}
        </div>
      ) : null}

      {record?.selfpickup ? (
        <div className="text-sm text-gray-500">
          Self-pickup{record?.pickupOTP ? ` · OTP ${record.pickupOTP}` : ""}
        </div>
      ) : null}

      {record?.scheduledelivery ? (
        <Fact
          icon={CalendarDays}
          label="Scheduled For"
          value={[record?.scheduledate ? new Date(record.scheduledate).toLocaleDateString() : "", record?.scheduletimeslot]
            .filter(Boolean)
            .join(" · ")}
        />
      ) : null}

      {record?.proof_of_delivery ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
              {t("Proof of Delivery")}
            </span>
            <span className="text-xs text-gray-500">
              {record?.proof_of_delivery_at || record?.deliveredAt
                ? new Date(record.proof_of_delivery_at || record.deliveredAt).toLocaleString()
                : ""}
            </span>
          </div>
          <a
            href={record.proof_of_delivery}
            target="_blank"
            rel="noopener noreferrer"
            className="block overflow-hidden rounded-md border border-emerald-200 bg-white"
            title={t("Open full-size proof of delivery photo")}
          >
            <img
              src={record.proof_of_delivery}
              alt={`${t("Proof of Delivery")} - ${record?.order_id || ""}`}
              className="w-full max-h-64 object-cover"
            />
          </a>
          {record?.delivery_note ? (
            <p className="text-xs text-gray-700">
              <span className="font-medium">{t("Delivery Note")}: </span>
              {record.delivery_note}
            </p>
          ) : null}
        </div>
      ) : record?.status === "Delivered" ? (
        <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-500">
          {t("No proof of delivery photo recorded for this order.")}
        </div>
      ) : null}
    </div>
  );
}

function computeHaversineKm(p1, p2) {
  if (!Array.isArray(p1) || !Array.isArray(p2) || p1.length < 2 || p2.length < 2) return null;
  const [lon1, lat1] = p1;
  const [lon2, lat2] = p2;
  if (!lat1 && !lon1 && !lat2 && !lon2) return null;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const dist = R * c;
  return dist > 0 ? Number(dist.toFixed(1)) : null;
}

function formatRideDistance(record) {
  const kmVal = record?.km ?? record?.distance;
  if (kmVal != null && !isNaN(Number(kmVal)) && Number(kmVal) > 0) {
    return `${Number(kmVal).toFixed(1)} km`;
  }
  const calc = computeHaversineKm(record?.src?.coordinates, record?.dest?.coordinates);
  if (calc != null) {
    return `${calc} km`;
  }
  if (record?.duration && Number(record.duration) > 0) {
    const estKm = Number(((Number(record.duration) / 3600) * 35).toFixed(1));
    if (estKm > 0) return `${estKm} km`;
  }
  return "-";
}

function formatRideDuration(rawDuration, record) {
  let num = rawDuration != null && rawDuration !== "" ? Number(rawDuration) : null;

  if (num == null || isNaN(num) || num <= 0) {
    const kmVal = record?.km ?? record?.distance ?? computeHaversineKm(record?.src?.coordinates, record?.dest?.coordinates);
    if (kmVal && Number(kmVal) > 0) {
      num = Math.round((Number(kmVal) / 35) * 3600);
    }
  }

  if (num == null || isNaN(num) || num <= 0) return "-";

  const totalMinutes = Math.max(1, Math.round(num / 60));

  if (totalMinutes >= 60) {
    const hrs = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
  }
  return `${totalMinutes} min`;
}

/* Rides carry their own flat fields (source/destination strings, price,
   service_fee, delivery_tip, final_price) rather than an items array. */
function RideDetail({ record, formatDateTime }) {
  const { t } = useLanguage();
  const stops = Array.isArray(record?.stops) ? record.stops : [];
  const billRows = [
    { label: "Base Fare", value: record?.price },
    {
      label: record?.applied_offer?.name
        ? t("Discount ({code})", { code: record.applied_offer.name })
        : record?.coupon_code
        ? t("Discount ({code})", { code: record.coupon_code })
        : "Discount",
      value: record?.discount ? `-${record.discount}` : null,
    },
    { label: "Tip", value: record?.delivery_tip },
  ].filter((row) => row.value != null);

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-base font-semibold text-gray-900">{displayOrderId(record)}</div>
          <div className="text-sm text-gray-500">{formatDateTime(record?.createdAt)}</div>
        </div>
        <StatusBadge status={record?.status} />
      </div>

      <div className="rounded-lg border border-gray-100 px-3 py-3">
        <div className="flex items-start gap-3">
          <div className="flex flex-col items-center pt-1.5">
            <span className="h-2 w-2 shrink-0 rounded-full bg-green-600" />
            <span className="w-px flex-1 bg-gray-200 my-1" />
            <span className="h-2 w-2 shrink-0 rounded-full bg-red-600" />
          </div>
          <div className="flex-1 space-y-3 text-sm min-w-0">
            <div>
              <div className="text-[11px] text-gray-400 uppercase tracking-wide">Pickup</div>
              <div className="text-gray-900">{record?.source || "-"}</div>
            </div>
            {stops.map((stop, idx) => (
              <div key={idx}>
                <div className="text-[11px] text-gray-400 uppercase tracking-wide">{t("Stop {number}", { number: idx + 1 })}</div>
                <div className="text-gray-900">{stop?.address || "-"}</div>
              </div>
            ))}
            <div>
              <div className="text-[11px] text-gray-400 uppercase tracking-wide">Drop-off</div>
              <div className="text-gray-900">{record?.destination || "-"}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Fact icon={Car} label="Vehicle" value={record?.vehicle_type?.name} />
        <Fact icon={Clock} label="Estimated Duration" value={formatRideDuration(record?.duration, record)} />
        {record?.actual_duration ? <Fact icon={Clock} label="Actual Duration" value={formatRideDuration(record.actual_duration, record)} /> : null}
        <Fact icon={Navigation} label="Distance" value={formatRideDistance(record)} />
        <Fact icon={Hash} label="Mode" value={record?.ride_mode} />
        {record?.scheduleride ? <Fact icon={CalendarDays} label="Scheduled" value={formatDateTime(record?.date)} /> : null}
      </div>

      <div className="rounded-lg border border-gray-100 px-3 divide-y divide-gray-100">
        {billRows.map((row) => (
          <div key={row.label} className="py-2">
            <Row label={row.label} value={row.value} prefix={CURRENCY_SIGN} />
          </div>
        ))}
        <div className="py-2.5 flex items-center justify-between">
          <div className="text-sm font-semibold text-gray-900">Total</div>
          <div className="text-base font-bold text-gray-900">
            {CURRENCY_SIGN} {record?.final_price ?? record?.price ?? "-"}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Fact icon={User} label="Rider" value={record?.user_name || record?.user_profile?.username || record?.user?.username} />
        <Fact icon={Car} label="Driver" value={record?.driver_profile?.username || record?.driver_id?.username || "Unassigned"} />
        <Fact icon={CreditCard} label="Payment Method" value={formatPaymentMode(record)} />
        <Fact icon={CreditCard} label="Payment Status" value={record?.payment_status || (record?.payment_mode === "cod" ? "SUCCESS" : "PENDING")} />
        {record?.displayed_price != null ? (
          <Fact icon={FcfaIcon} label="Upfront Displayed Fare" value={`${CURRENCY_SIGN} ${record.displayed_price}`} />
        ) : null}
        {record?.commission_amount != null ? (
          <Fact
            icon={FcfaIcon}
            label={`${t("Platform Commission")}${
              (() => {
                const fare = Number(record?.final_price ?? record?.price ?? record?.amount ?? 0);
                const commAmt = Number(record.commission_amount);
                if (record?.commission_rate != null) {
                  const r = Number(record.commission_rate);
                  return ` (${r <= 1 ? Math.round(r * 100) : Math.round(r)}%)`;
                }
                if (record?.commission_percentage != null) {
                  return ` (${Math.round(Number(record.commission_percentage))}%)`;
                }
                if (fare > 0 && commAmt > 0) {
                  return ` (${Math.round((commAmt / fare) * 100)}%)`;
                }
                return "";
              })()
            }`}
            value={`${CURRENCY_SIGN} ${record.commission_amount}`}
          />
        ) : null}
        {record?.driver_payout != null ? (
          <Fact
            icon={FcfaIcon}
            label={`${t("Driver Payout")}${
              (() => {
                const fare = Number(record?.final_price ?? record?.price ?? record?.amount ?? 0);
                const commAmt = Number(record.commission_amount || 0);
                let commPct = null;
                if (record?.commission_rate != null) {
                  const r = Number(record.commission_rate);
                  commPct = r <= 1 ? Math.round(r * 100) : Math.round(r);
                } else if (record?.commission_percentage != null) {
                  commPct = Math.round(Number(record.commission_percentage));
                } else if (fare > 0 && commAmt > 0) {
                  commPct = Math.round((commAmt / fare) * 100);
                }
                return commPct != null ? ` (${Math.max(0, 100 - commPct)}%)` : "";
              })()
            }`}
            value={`${CURRENCY_SIGN} ${record.driver_payout}`}
          />
        ) : null}
        {record?.otp ? <Fact icon={Hash} label="OTP" value={record?.otp} /> : null}
      </div>

      {record?.cancel_reason || record?.cancellation_reason ? (
        <div className="rounded-lg bg-red-50 border border-red-100 px-3 py-2 text-sm text-red-700">
          <span className="font-medium">
            {record?.cancelled_by ? t("Cancelled by {actor}:", { actor: t(record.cancelled_by) }) : t("Cancelled:")}{" "}
          </span>
          {record?.cancellation_reason || record?.cancel_reason}
          {record?.cancellation_counted !== undefined ? (
            <span className="block text-xs text-red-500 mt-0.5">
              Attribution Counted in Rating: {record.cancellation_counted ? "Yes" : "No (Grace / Excluded)"}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

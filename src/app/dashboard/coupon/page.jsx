"use client";

import { useLanguage } from "@/hooks/use-language";
import React, { useEffect, useState } from "react";
import {
  Plus,
  RefreshCw,
  Download,
  TicketPercent,
  ShoppingCart,
  Banknote,
  Car,
  Utensils,
  History,
  Tag,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import axiosInstance from "@/lib/axiosInstance";
import { deleteCoupon, fetchAllCoupons } from "@/redux/couponAction";
import currencySign from "@/utils/currencySign";
import {
  PageHeader,
  StatTile,
  SearchInput,
  SelectInput,
  IconButton,
  Button,
  TablePagination,
  StatusBadge,
  DataTable,
} from "@/Components/ui";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import CouponFormModal from "./CouponFormModal";
import CouponHistoryDrawer from "./CouponHistoryDrawer";

const PAGE_SIZE_OPTIONS = [8, 10, 20, 50];
const fmtCount = (n) => Number(n || 0).toLocaleString();

const STATUS_FILTER_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "EXPIRED", label: "Expired" },
  { value: "INACTIVE", label: "Inactive" },
];

export default function CouponPage() {
  const { t } = useLanguage();
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(PAGE_SIZE_OPTIONS[0]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [stats, setStats] = useState(null);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);

  // Redemptions Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedCouponForHistory, setSelectedCouponForHistory] = useState(null);
  const [redemptions, setRedemptions] = useState([]);
  const [loadingRedemptions, setLoadingRedemptions] = useState(false);

  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.user);
  const { couponlist, loading, error } = useSelector((state) => state.foodCoupons);
  const selectedModule = useSelector((state) => state.module?.selectedModule);

  const moduleType =
    selectedModule?.type ||
    (typeof window !== "undefined"
      ? (() => {
          try {
            return JSON.parse(localStorage.getItem("selectedModule") || "{}")?.type;
          } catch {
            return "food";
          }
        })()
      : "food");
  const isRide = moduleType === "ride";
  const activeService = isRide ? "RIDE" : "FOOD";

  useEffect(() => {
    if (!isAuthenticated) router.replace("/");
    dispatch(fetchAllCoupons(activeService));
    fetchStats();
  }, [isAuthenticated, router, dispatch, activeService]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  async function fetchStats() {
    try {
      const { data } = await axiosInstance.get("/getCouponStats");
      setStats(data?.data || null);
    } catch {
      setStats(null);
    }
  }

  const refresh = () => {
    dispatch(fetchAllCoupons(activeService));
    fetchStats();
  };

  const openCreateModal = () => {
    setEditingCoupon(null);
    setIsFormModalOpen(true);
  };

  const openEditModal = (coupon) => {
    setEditingCoupon(coupon);
    setIsFormModalOpen(true);
  };

  const openHistoryDrawer = async (coupon) => {
    setSelectedCouponForHistory(coupon);
    setIsDrawerOpen(true);
    setLoadingRedemptions(true);
    try {
      const { data } = await axiosInstance.get(`/getCouponRedemptions/${coupon._id}`);
      setRedemptions(Array.isArray(data?.data) ? data.data : []);
    } catch {
      setRedemptions([]);
    } finally {
      setLoadingRedemptions(false);
    }
  };

  const handleDeleteCoupon = async (coupon) => {
    const result = await Swal.fire({
      title: "Delete Coupon?",
      text: `Are you sure you want to remove coupon "${coupon?.name || coupon?.code}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#EF4444",
    });

    if (result.isConfirmed) {
      try {
        await dispatch(deleteCoupon(coupon._id));
        Swal.fire("Deleted!", "Coupon has been deleted.", "success");
        dispatch(fetchAllCoupons(activeService));
        fetchStats();
      } catch (err) {
        Swal.fire("Failed!", err?.response?.data?.message || "Delete failed", "error");
      }
    }
  };

  const allCoupons = Array.isArray(couponlist) ? couponlist : [];

  const filteredCoupons = allCoupons.filter((c) => {
    // Strictly filter by active module service (Ride only in Ride module, Food only in Food module)
    const couponService = c.serviceType ? String(c.serviceType).toUpperCase() : "FOOD";
    if (isRide) {
      if (couponService !== "RIDE" && couponService !== "BOTH") return false;
    } else {
      if (couponService !== "FOOD" && couponService !== "BOTH") return false;
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      const match = [c.name, c.code, c.description]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
      if (!match) return false;
    }

    const now = new Date();
    const isExpired = c.expiryDate && new Date(c.expiryDate) < now;
    if (statusFilter === "ACTIVE") {
      if (c.isActive === false || isExpired) return false;
    } else if (statusFilter === "EXPIRED") {
      if (!isExpired) return false;
    } else if (statusFilter === "INACTIVE") {
      if (c.isActive !== false) return false;
    }

    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredCoupons.length / rowsPerPage));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filteredCoupons.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  const exportCsv = () => {
    const header = ["Name", "Code", "Service", "Discount Type", "Discount", "Min Amount", "Usage", "Status"];
    const lines = filteredCoupons.map((c) => {
      const now = new Date();
      const isExpired = c.expiryDate && new Date(c.expiryDate) < now;
      const statusText = !c.isActive ? "Inactive" : isExpired ? "Expired" : "Active";
      return [
        c.name || "",
        c.code || "",
        c.serviceType || "BOTH",
        c.discountType || "PERCENTAGE",
        c.discount ?? "",
        c.minAmount ?? 0,
        `${c.usageCount || 0}/${c.totalUsageLimit || "∞"}`,
        statusText,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",");
    });
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "navio_coupons.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={isRide ? "Ride Coupons" : "Food Coupons"}
        subtitle={
          isRide
            ? "Manage discount coupons, redemption limits, and ride fare savings"
            : "Manage discount coupons, redemption limits, and food order savings"
        }
        actions={
          <Button variant="primary" icon={Plus} onClick={openCreateModal}>
            Create {isRide ? "Ride" : "Food"} Coupon
          </Button>
        }
      />

      {/* Summary Tiles */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label={isRide ? "Total Ride Coupons" : "Total Food Coupons"}
          title={isRide ? "Total Ride Coupons" : "Total Food Coupons"}
          value={fmtCount(filteredCoupons.length)}
          sub={`${filteredCoupons.filter((c) => c.isActive !== false).length} active vouchers`}
          subtitle={`${filteredCoupons.filter((c) => c.isActive !== false).length} active vouchers`}
          icon={isRide ? Car : Utensils}
          color={isRide ? "indigo" : "emerald"}
        />
        <StatTile
          label={isRide ? "Ride Redemptions" : "Food Redemptions"}
          title={isRide ? "Ride Redemptions" : "Food Redemptions"}
          value={fmtCount(isRide ? stats?.rideRedeemed : stats?.foodRedeemed)}
          sub={isRide ? "Rides discounted" : "Food orders discounted"}
          subtitle={isRide ? "Rides discounted" : "Food orders discounted"}
          icon={isRide ? Car : ShoppingCart}
          color={isRide ? "indigo" : "amber"}
        />
        <StatTile
          label="Total Redemptions"
          title="Total Redemptions"
          value={fmtCount(stats?.totalRedeemed)}
          sub="All promo uses"
          subtitle="All promo uses"
          icon={TicketPercent}
          color="blue"
        />
        <StatTile
          label="Discount Granted"
          title="Discount Granted"
          value={currencySign(Number(stats?.totalDiscount || 0))}
          sub="Customer promo savings"
          subtitle="Customer promo savings"
          icon={Banknote}
          color="purple"
        />
      </div>

      {/* Table Card */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 p-4 border-b border-gray-100 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
            <div className="w-full sm:w-72">
              <SearchInput
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                onClear={() => { setSearch(""); setPage(1); }}
                placeholder={t(isRide ? "Search ride coupons..." : "Search food coupons...")}
              />
            </div>
            <div className="w-full sm:w-44">
              <SelectInput
                options={STATUS_FILTER_OPTIONS}
                value={typeof statusFilter === "object" && statusFilter?.target ? statusFilter.target.value : statusFilter}
                onChange={(e) => {
                  const val = typeof e === "object" && e?.target ? e.target.value : e;
                  setStatusFilter(val);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 self-end lg:self-auto">
            <button
              onClick={refresh}
              title="Refresh"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-700 transition-colors hover:bg-gray-100"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={exportCsv}
              disabled={!filteredCoupons.length}
              title="Download CSV"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-700 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
            </button>
          </div>
        </div>

        <DataTable
          columns={[
            { key: "coupon", label: "Coupon" },
            { key: "code", label: "Promo Code" },
            { key: "applicability", label: "Applicability" },
            { key: "discount", label: "Discount Value" },
            { key: "minSubtotal", label: "Min Subtotal" },
            { key: "usage", label: "Usage & Limits" },
            { key: "status", label: "Status & Expiry" },
            { key: "actions", label: "Actions", align: "right" },
          ]}
          data={pageRows}
          loading={loading}
          loadingMessage="Loading coupons..."
          empty={filteredCoupons.length === 0}
          emptyMessage="No matching coupons found"
          emptyDescription="Try adjusting your search query or filter."
          renderRow={(item) => {
            const now = new Date();
            const isExpired = item.expiryDate && new Date(item.expiryDate) < now;
            const isPercentage = item.discountType === "PERCENTAGE";

            return (
              <tr key={item._id} className="transition-colors hover:bg-gray-50/70">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#0BBF5C]">
                      <Tag className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="font-semibold text-gray-900 block">{item.name || "N/A"}</span>
                      {item.description && (
                        <span className="text-xs text-gray-500 line-clamp-1">{item.description}</span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <span className="inline-block rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 font-mono text-xs font-bold text-gray-800">
                    {item.code || "N/A"}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      item.serviceType === "FOOD"
                        ? "bg-gray-100 text-gray-800 border border-gray-200"
                        : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    }`}
                  >
                    {item.serviceType === "FOOD" ? "Food Only" : item.serviceType === "RIDE" ? "Ride Only" : "Food & Ride"}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <div className="font-bold text-emerald-700">
                    {isPercentage ? t("{discount}% OFF", { discount: item.discount }) : t("{discount} OFF", { discount: currencySign(item.discount || 0) })}
                  </div>
                  {isPercentage && item.maxDiscount ? (
                    <div className="text-[11px] text-gray-500 font-medium">Max cap: {currencySign(item.maxDiscount)}</div>
                  ) : isPercentage ? (
                    <div className="text-[11px] text-gray-400">No discount cap</div>
                  ) : null}
                </td>
                <td className="px-5 py-4">
                  {item.minAmount && item.minAmount > 0 ? (
                    <div>
                      <span className="font-semibold text-gray-800 text-xs">{currencySign(item.minAmount)}</span>
                      <span className="text-[11px] text-gray-400 block">Min required</span>
                    </div>
                  ) : (
                    <span className="text-xs text-gray-400 font-medium">No minimum</span>
                  )}
                </td>
                <td className="px-5 py-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-gray-900 text-xs">
                        {item.usageCount || 0} used
                      </span>
                      <span className="text-gray-400 text-xs">
                        {item.totalUsageLimit ? t("/ {count} total limit", { count: item.totalUsageLimit }) : "• Unlimited total"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1 text-[11px] text-gray-500">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-gray-100 font-medium text-gray-600">
                        {item.perUserLimit ? t("{count} use per user", { count: item.perUserLimit }) : "1 use per user"}
                      </span>
                      {item.firstOrderOnly && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-gray-100 text-gray-800 font-medium border border-gray-200">
                          First order only
                        </span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <div className="space-y-1">
                    {!item.isActive ? (
                      <StatusBadge status="INACTIVE" label="Inactive" />
                    ) : isExpired ? (
                      <StatusBadge status="EXPIRED" label="Expired" />
                    ) : (
                      <StatusBadge status="ACTIVE" label="Active" />
                    )}
                    <div className="text-[11px] text-gray-400">
                      {item.expiryDate ? t("Exp: {date}", { date: new Date(item.expiryDate).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) }) : "No expiry date"}
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => openHistoryDrawer(item)}
                      title="View Redemptions"
                      className="p-1.5 rounded-lg text-gray-500 hover:text-[#0BBF5C] hover:bg-emerald-50 transition-colors cursor-pointer"
                    >
                      <History className="h-4 w-4" />
                    </button>
                    <IconButton variant="edit" size="sm" onClick={() => openEditModal(item)} title="Edit" />
                    <IconButton variant="delete" size="sm" onClick={() => handleDeleteCoupon(item)} title="Delete" />
                  </div>
                </td>
              </tr>
            );
          }}
          pagination={
            filteredCoupons.length > rowsPerPage
              ? {
                  currentPage: page,
                  totalPages: Math.ceil(filteredCoupons.length / rowsPerPage),
                  totalItems: filteredCoupons.length,
                  pageSize: rowsPerPage,
                  onPageChange: setPage,
                  pageSizeOptions: PAGE_SIZE_OPTIONS,
                  onPageSizeChange: (newSize) => {
                    setRowsPerPage(newSize);
                    setPage(1);
                  },
                }
              : null
          }
        />
      </div>

      <CouponHistoryDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        coupon={selectedCouponForHistory}
        redemptions={redemptions}
        loading={loadingRedemptions}
      />

      <CouponFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        editingCoupon={editingCoupon}
        moduleService={activeService}
      />
    </div>
  );
}

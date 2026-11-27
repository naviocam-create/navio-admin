"use client";

import { use, useEffect, useRef, useState } from "react";
import {
  X,
  Info,
  Check,
  XCircle,
  Trash2,
  Search,
  Download,
  ListFilter,
  ChevronDown,
  Plus,
  SquarePen,
  Store,
  MapPin,
  Loader2,
  Star,
} from "lucide-react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import DocumentsCarousel from "./DocumentCarousel";
import BaseDrawer from "@/Components/ui/drawer/BaseDrawer";
import {
  getAllFoodSellers,
  getFoodSellerById,
  updateStatus,
  deleteSellerProfile,
} from "@/redux/foodSeller";
import moment from "moment";
import { SectionTitle, Button } from "@/Components/PageWrapper";
import currencySign from "@/utils/currencySign";
import { formatFullAddress } from "@/utils/addressFormatter";

const PAGE_SIZE_OPTIONS = [8, 10, 20, 50];
const fmtCount = (n) => Number(n || 0).toLocaleString();

const AVATAR_TONES = [
  "bg-emerald-50 text-emerald-700",
  "bg-purple-50 text-purple-700",
  "bg-amber-50 text-amber-700",
  "bg-rose-50 text-rose-600",
  "bg-gray-100 text-gray-700",
  "bg-sky-50 text-sky-700",
];
const avatarTone = (seed = "") =>
  AVATAR_TONES[[...String(seed)].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % AVATAR_TONES.length];
const initialsOf = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
  const w = parts[0];
  // "Test3" → "T3", "Kriti" → "KR"
  const digit = w.slice(1).match(/\d/);
  return (w[0] + (digit ? digit[0] : w[1] || "")).toUpperCase();
};

const STATUS_PILL = {
  VERIFIED: "bg-emerald-50 text-emerald-700",
  PENDING: "bg-amber-50 text-amber-700",
  SUSPENDED: "bg-rose-50 text-rose-600",
  SUSPEND: "bg-rose-50 text-rose-600",
};

/* 1 2 3 … last  /  1 … p-1 p p+1 … last  (1-based) */
function pageItems(current, total) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, "…", total];
  if (current >= total - 2) return [1, "…", total - 2, total - 1, total];
  return [1, "…", current - 1, current, current + 1, "…", total];
}

export default function Seller() {
  const [search, setSearch] = useState("");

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

  const [selectedSeller, setSelectedSeller] = useState(null);
  const [isSellerModalOpen, setIsSellerModalOpen] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [sellerToDelete, setSellerToDelete] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(PAGE_SIZE_OPTIONS[0]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showFilter, setShowFilter] = useState(false);
  const filterRef = useRef(null);
  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated, loading } = useSelector((state) => state.user);
  //   const {
  //     sellers,
  //     loading: sellersLoading,
  //     error: sellersError,
  //     selectedSeller,
  //   } = useSelector((state) => state.sellers);
  const {
    foodSellers,
    loading: foodSellersLoading,
    error: foodSellersError,
    // selectedSeller,
  } = useSelector((state) => state.foodSellers);

  const {
    currentPage = 0,
    itemsPerPage = 10,
    totalItems = 0,
  } = useSelector((state) => state.foodSellers?.pagination || {});

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/");
    }
    dispatch(getAllFoodSellers(page, rowsPerPage));
  }, [isAuthenticated, router, page, rowsPerPage]);

  useEffect(() => {
    if (foodSellersError) {
      toast.error(foodSellersError);
    }
  }, [foodSellersError]);

  useEffect(() => {
    console.log("Food Sellers:", foodSellers);
  }, [foodSellers]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setShowFilter(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredSellers = Array.isArray(foodSellers)
    ? statusFilter === "ALL"
      ? foodSellers
      : foodSellers.filter(
          (seller) =>
            (seller.status || "PENDING").toUpperCase() === statusFilter
        )
    : [];

  const visibleSellers = search.trim()
    ? filteredSellers.filter((seller) => {
        const q = search.toLowerCase();
        return [
          seller.store_name,
          seller.name,
          seller.username,
          seller.id,
          seller._id,
          seller.phone,
          seller.mobile,
        ]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
      })
    : filteredSellers;

  const handleDeleteSeller = () => {
    if (sellerToDelete) {
      // Extract the correct ID, prioritizing '_id' or 'id'
      const sellerId = sellerToDelete._id || sellerToDelete.id;

      // deleteSellerProfile already toasts success/failure and (on success)
      // removes the seller from state itself — no need to toast or refetch
      // again here.
      dispatch(deleteSellerProfile(sellerId)).then(() => {
        setIsDeleteModalOpen(false);
        setSellerToDelete(null);
      });
    }
  };

  const openEditModal = (seller) => {
    const sId = seller?.id || seller?._id;
    if (sId) {
      router.push(`/dashboard/seller/add?id=${sId}`);
    }
  };

  const openSellerModal = async (seller) => {
    setSelectedSeller(seller);
    setIsSellerModalOpen(true);

    // Merge in totalEarnings (and anything else) once the full profile
    // resolves — list rows don't carry it, only /getProfileById computes it.
    const details = await dispatch(getFoodSellerById(seller.id || seller._id));
    if (details) {
      setSelectedSeller(prev => ({ ...prev, ...details }));
    }
  };

  const handleVerifySeller = async () => {
    if (!selectedSeller || isUpdatingStatus) return;
    const sellerId = selectedSeller.id || selectedSeller._id;
    try {
      setIsUpdatingStatus(true);
      await dispatch(updateStatus(sellerId, "VERIFIED"));
      setSelectedSeller((prev) => (prev ? { ...prev, status: "VERIFIED" } : null));
      dispatch(getAllFoodSellers(page, rowsPerPage));
      setIsSellerModalOpen(false);
    } catch (error) {
      console.error("Verification failed", error);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleSuspendSeller = async () => {
    if (!selectedSeller || isUpdatingStatus) return;
    const sellerId = selectedSeller.id || selectedSeller._id;
    try {
      setIsUpdatingStatus(true);
      await dispatch(updateStatus(sellerId, "SUSPENDED"));
      setSelectedSeller((prev) => (prev ? { ...prev, status: "SUSPENDED" } : null));
      dispatch(getAllFoodSellers(page, rowsPerPage));
      setIsSellerModalOpen(false);
    } catch (error) {
      console.error("Suspension failed", error);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const openDeleteConfirmationModal = (seller) => {
    // Ensure we're passing the entire seller object
    setSellerToDelete({
      ...seller,
      id: seller.id || seller._id, // Normalize the ID
    });
    setIsDeleteModalOpen(true);
  };

  const DeleteConfirmationModal = () => {
    if (!isDeleteModalOpen) return null;

    return (
      <div
        className="fixed inset-0  bg-[rgba(0,0,0,0.5)] z-50 flex items-center justify-center"
        onClick={() => setIsDeleteModalOpen(false)}
      >
        <div
          className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md mx-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center mb-4">
            <Trash2 className="w-6 h-6 text-red-600 mr-3" />
            <SectionTitle className="m-0">Confirm Deletion</SectionTitle>
          </div>
          <p className="text-gray-600 mb-6">
            Are you sure you want to delete the restaurant profile for
            <span className="font-bold ml-1">
              {sellerToDelete?.store_name ||
                sellerToDelete?.name ||
                sellerToDelete?.username ||
                "this restaurant"}
            </span>
            ?
          </p>
          <div className="flex justify-end space-x-4">
            <Button
              onClick={() => setIsDeleteModalOpen(false)}
              variant="ghost"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDeleteSeller}
              variant="danger"
            >
              Delete
            </Button>
          </div>
        </div>
      </div>
    );
  };

  const handleChangePage = (newPage) => {
    dispatch(getAllFoodSellers(newPage, itemsPerPage));
  };

  const handleChangeRowsPerPage = (event) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    dispatch(getAllFoodSellers(0, newRowsPerPage));
  };

  const exportCsv = () => {
    const header = ["Restaurant", "Owner Name", "Mobile", "Full Address", "Created At", "Status"];
    const lines = visibleSellers.map((seller) =>
      [
        seller.store_name || seller.name || seller.username || "Restaurant",
        seller.username || seller.name || "",
        seller.phone || seller.mobile || "",
        formatFullAddress(seller.address || seller.store_address),
        seller.createdAt ? new Date(seller.createdAt).toLocaleDateString() : "",
        seller.status || "",
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `restaurants-page-${currentPage + 1}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalPages = Math.max(1, Math.ceil((totalItems || 0) / (itemsPerPage || 1)));
  const sellerCount = Array.isArray(foodSellers) ? foodSellers.length : 0;
  const firstShown = sellerCount ? currentPage * itemsPerPage + 1 : 0;
  const lastShown = currentPage * itemsPerPage + sellerCount;

  return (
    <>
    <div className="space-y-6">
      {/* Title row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Restaurants</h1>
          <p className="mt-1.5 text-sm text-gray-500">
            Manage partner restaurants, onboarding status, and store directory.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 self-start">
          <Link
            href="/dashboard/seller/add"
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0BBF5C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#09a650]"
          >
            <Plus className="h-4 w-4" /> Add Restaurant
          </Link>
          <button
            onClick={exportCsv}
            disabled={!visibleSellers.length}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Table card */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="relative" ref={filterRef}>
              <button
                onClick={() => setShowFilter((prev) => !prev)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                <ListFilter className="h-4 w-4" />
                Filter By{statusFilter !== "ALL" ? `: ${statusFilter}` : ""}
                <ChevronDown className="h-3.5 w-3.5 text-gray-500" />
              </button>

              {showFilter && (
                <div className="absolute left-0 top-full z-50 mt-2 w-44 rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                  {["ALL", "PENDING", "VERIFIED", "SUSPENDED"].map((option) => (
                    <button
                      key={option}
                      onClick={() => {
                        setStatusFilter(option);
                        setShowFilter(false);
                      }}
                      className={`block w-full cursor-pointer px-4 py-2 text-left text-sm hover:bg-gray-50 ${
                        statusFilter === option
                          ? "bg-emerald-50 font-medium text-emerald-700"
                          : "text-gray-700"
                      }`}
                    >
                      {option === "ALL" ? "All" : option}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <span className="hidden h-8 w-px bg-gray-200 sm:block" />
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search restaurant, owner name, or mobile..."
              className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm text-gray-700 placeholder-gray-400 focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-y border-gray-200 bg-gray-50">
              <tr>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Restaurant
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Owner Name
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Created At
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Mobile
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Status
                </th>
                <th className="px-6 py-3.5 text-center text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {foodSellersLoading ? (
                <tr>
                  <td colSpan="6" className="p-6 text-center text-sm text-gray-500">
                    Loading restaurants...
                  </td>
                </tr>
              ) : visibleSellers.length > 0 ? (
                visibleSellers.map((seller, index) => {
                  const sellerId =
                    seller.id || seller._id || (index + 1).toString();
                  const storeName =
                    seller.store_name?.trim() ||
                    seller.name?.trim() ||
                    seller.username?.trim() ||
                    "Restaurant";
                  const ownerName =
                    seller.username?.trim() ||
                    seller.name?.trim() ||
                    "—";
                  const sellerCreatedAt = seller.createdAt
                    ? new Date(seller.createdAt).toLocaleDateString()
                    : "—";
                  const sellerMobile =
                    seller.phone || seller.mobile || "—";
                  const sellerStatus = String(seller.status || "PENDING").toUpperCase();

                  return (
                    <tr key={sellerId} className="hover:bg-gray-50/70">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${avatarTone(storeName)}`}>
                            {initialsOf(storeName)}
                          </span>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-semibold text-gray-900 block">{storeName}</span>
                              {seller.avgRating > 0 ? (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                                  <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                                  {Number(seller.avgRating).toFixed(1)}
                                </span>
                              ) : null}
                            </div>
                            {seller.address && (
                              <span className="text-xs text-gray-400 line-clamp-1 max-w-[200px]" title={seller.address}>
                                {seller.address}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-800">
                        {ownerName}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                        {sellerCreatedAt}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">
                        {sellerMobile}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            STATUS_PILL[sellerStatus] || STATUS_PILL.SUSPENDED
                          }`}
                        >
                          {sellerStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openSellerModal(seller)}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-blue-50 text-blue-600 transition-colors hover:bg-blue-100"
                            title="View Details"
                          >
                            <Info className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => openEditModal(seller)}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-amber-50 text-amber-600 transition-colors hover:bg-amber-100"
                            title="Edit Restaurant"
                          >
                            <SquarePen className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() =>
                              openDeleteConfirmationModal(seller)
                            }
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-rose-50 text-rose-600 transition-colors hover:bg-rose-100"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" className="p-6 text-center text-sm text-gray-500">
                    No restaurants found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-gray-200 px-4 py-4 text-sm text-gray-500 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>
              Showing <span className="font-semibold text-gray-800">{firstShown}</span> to{" "}
              <span className="font-semibold text-gray-800">{lastShown}</span> of{" "}
              <span className="font-semibold text-gray-800">{fmtCount(totalItems)}</span> entries
            </span>
            <label className="flex items-center gap-2">
              Rows:
              <select
                value={itemsPerPage}
                onChange={handleChangeRowsPerPage}
                className="cursor-pointer rounded-md border border-gray-200 bg-gray-50 px-2 py-1 text-gray-800 focus:outline-none"
              >
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => handleChangePage(currentPage - 1)}
              disabled={currentPage === 0 || foodSellersLoading}
              className="cursor-pointer rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              &lt; Prev
            </button>
            {pageItems(currentPage + 1, totalPages).map((p, i) =>
              p === "…" ? (
                <span key={`gap-${i}`} className="px-2 text-gray-400">…</span>
              ) : (
                <button
                  key={p}
                  onClick={() => handleChangePage(p - 1)}
                  disabled={foodSellersLoading}
                  className={`h-9 min-w-9 cursor-pointer rounded-lg px-2.5 text-sm font-medium ${
                    p === currentPage + 1
                      ? "bg-[#0BBF5C] text-white"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {p}
                </button>
              )
            )}
            <button
              onClick={() => handleChangePage(currentPage + 1)}
              disabled={currentPage + 1 >= totalPages || foodSellersLoading}
              className="cursor-pointer rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next &gt;
            </button>
          </div>
        </div>
      </div>
    </div>

    <BaseDrawer
      isOpen={isSellerModalOpen}
      onClose={() => setIsSellerModalOpen(false)}
      title={
        selectedSeller?.store_name?.trim() ||
        selectedSeller?.name?.trim() ||
        selectedSeller?.username?.trim() ||
        "Restaurant Details"
      }
      subtitle={
        selectedSeller?.phone || selectedSeller?.mobile
          ? `Restaurant Profile • ${selectedSeller.phone || selectedSeller.mobile}`
          : "Restaurant Profile"
      }
      icon={Store}
      badge={String(selectedSeller?.status || "PENDING").toUpperCase()}
      width="max-w-xl"
      footer={
        <div className="flex w-full items-center gap-2.5">
          {(() => {
            const rawStatus = String(selectedSeller?.status || "PENDING").toUpperCase();
            const isPending = rawStatus === "PENDING";
            const isVerified = rawStatus === "VERIFIED";
            const isSuspended = rawStatus === "SUSPENDED" || rawStatus === "SUSPEND";

            return (
              <>
                {(isPending || isSuspended) && (
                  <button
                    onClick={handleVerifySeller}
                    disabled={isUpdatingStatus}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0BBF5C] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#09a650] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isUpdatingStatus ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}
                    {isUpdatingStatus
                      ? "Updating..."
                      : isSuspended
                      ? "Re-activate Restaurant"
                      : "Verify Restaurant"}
                  </button>
                )}
                {(isPending || isVerified) && (
                  <button
                    onClick={handleSuspendSeller}
                    disabled={isUpdatingStatus}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isUpdatingStatus ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <XCircle className="h-4 w-4" />
                    )}
                    {isUpdatingStatus ? "Updating..." : "Suspend Restaurant"}
                  </button>
                )}
              </>
            );
          })()}
          <button
            onClick={() => setIsSellerModalOpen(false)}
            disabled={isUpdatingStatus}
            className="cursor-pointer rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:opacity-50"
          >
            Close
          </button>
        </div>
      }
    >
      {selectedSeller ? (
        <div className="space-y-4">
          {/* Identity Card */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-gray-100 bg-gradient-to-br from-emerald-50/70 via-white to-gray-50 p-4">
            {selectedSeller.store_logo ? (
              <img
                src={selectedSeller.store_logo}
                alt={selectedSeller.store_name || "Logo"}
                className="h-14 w-14 rounded-xl object-cover ring-2 ring-[#0BBF5C]/30 shrink-0 shadow-sm"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-lg font-bold text-emerald-700 shadow-sm">
                {(selectedSeller.store_name || selectedSeller.username || "R").charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-base font-bold text-gray-900">
                {selectedSeller.store_name || "Restaurant"}
              </h3>
              <p className="mt-0.5 truncate text-xs text-gray-500">
                Owner: <span className="font-semibold text-gray-800">{selectedSeller.username || selectedSeller.name || "—"}</span>
              </p>
              {selectedSeller.address && (
                <p className="mt-1 flex items-center gap-1 text-[11px] text-gray-500 line-clamp-1">
                  <MapPin className="h-3 w-3 shrink-0 text-gray-400" />
                  {selectedSeller.address}
                </p>
              )}
            </div>
          </div>

          {/* Status Alert Banner */}
          {(() => {
            const rawStatus = String(selectedSeller.status || "PENDING").toUpperCase();
            if (rawStatus === "PENDING") {
              return (
                <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-800">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                    <span><strong>Pending Approval:</strong> Review details and verify or suspend this restaurant.</span>
                  </div>
                </div>
              );
            }
            if (rawStatus === "SUSPENDED" || rawStatus === "SUSPEND") {
              return (
                <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 text-xs text-rose-800">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    <span><strong>Restaurant Suspended:</strong> This restaurant is temporarily disabled and hidden from users.</span>
                  </div>
                </div>
              );
            }
            return (
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-800">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span><strong>Restaurant Verified:</strong> Active and visible to customers in mobile and web apps.</span>
                </div>
              </div>
            );
          })()}

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-4 gap-2">
            <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-2.5 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Earnings
              </p>
              <p className="mt-1 text-sm font-bold text-emerald-600">
                {selectedSeller.totalEarnings != null
                  ? currencySign(selectedSeller.totalEarnings)
                  : "FCFA 0"}
              </p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-2.5 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Rating
              </p>
              <div className="mt-1 flex items-center justify-center gap-1 text-xs font-bold text-amber-700">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                <span>
                  {selectedSeller.avgRating > 0
                    ? Number(selectedSeller.avgRating).toFixed(1)
                    : "New"}
                </span>
                {selectedSeller.totalReviews > 0 && (
                  <span className="text-[10px] font-normal text-gray-400">
                    ({selectedSeller.totalReviews})
                  </span>
                )}
              </div>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-2.5 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Status
              </p>
              <div className="mt-1 flex justify-center">
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    STATUS_PILL[String(selectedSeller.status || "PENDING").toUpperCase()] || STATUS_PILL.SUSPENDED
                  }`}
                >
                  {String(selectedSeller.status || "PENDING").toUpperCase()}
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-2.5 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Created
              </p>
              <p className="mt-1 text-xs font-semibold text-gray-700">
                {selectedSeller.createdAt
                  ? new Date(selectedSeller.createdAt).toLocaleDateString()
                  : "—"}
              </p>
            </div>
          </div>

          {/* Restaurant & Account Info Section */}
          <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-xs">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">
              Restaurant & Contact Information
            </h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              <div>
                <p className="text-[10px] font-medium text-gray-400">Owner Name</p>
                <p className="break-words text-xs font-semibold text-gray-900">
                  {selectedSeller.username || selectedSeller.name || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-gray-400">Mobile Phone</p>
                <p className="break-words text-xs font-semibold text-gray-900">
                  {selectedSeller.phone || selectedSeller.mobile || "—"}
                </p>
              </div>
              {selectedSeller.email && (
                <div>
                  <p className="text-[10px] font-medium text-gray-400">Email</p>
                  <p className="break-words text-xs font-semibold text-gray-900">
                    {selectedSeller.email}
                  </p>
                </div>
              )}
              <div>
                <p className="text-[10px] font-medium text-gray-400">National ID</p>
                <p className="break-words text-xs font-semibold text-gray-900">
                  {selectedSeller.national_id_no || "—"}
                </p>
              </div>
              {selectedSeller.tax_no && (
                <div>
                  <p className="text-[10px] font-medium text-gray-400">Tax / Business No.</p>
                  <p className="break-words text-xs font-semibold text-gray-900">
                    {selectedSeller.tax_no}
                  </p>
                </div>
              )}
              {(selectedSeller.opeing_time || selectedSeller.close_time) && (
                <div>
                  <p className="text-[10px] font-medium text-gray-400">Operating Hours</p>
                  <p className="break-words text-xs font-semibold text-gray-900">
                    {selectedSeller.opeing_time || "—"} - {selectedSeller.close_time || "—"}
                  </p>
                </div>
              )}
              <div className="col-span-2">
                <p className="text-[10px] font-medium text-gray-400">Restaurant Address</p>
                <p className="break-words text-xs font-semibold text-gray-900">
                  {selectedSeller.address || "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Uploaded Documents / Carousel */}
          <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">
              Uploaded Verification Documents
            </h4>
            <DocumentsCarousel selectedDriverDetails={selectedSeller} />
          </div>
        </div>
      ) : (
        <div className="flex h-48 items-center justify-center">
          <p className="text-xs text-gray-500">Loading restaurant details...</p>
        </div>
      )}
    </BaseDrawer>

    <DeleteConfirmationModal />
    </>
  );
}

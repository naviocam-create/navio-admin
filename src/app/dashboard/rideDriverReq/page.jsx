"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  CheckCircle2,
  ArrowDownCircle,
  Search,
  RefreshCw,
  Wallet,
  Calendar,
  X,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  getDriverPendingTransaction,
  updatedriverTransaction,
} from "@/redux/DriverReqAction";
import currencySign from "@/utils/currencySign";
import { formatPayoutAmount } from "@/utils/payoutAmount";
import { PageHeader, TablePagination } from "@/Components/ui";

const initialsOf = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "DR";
  if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
};

export default function DriverReqPage() {
  const [page, setPage] = useState(1);
  const rowsPerPage = 15;
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);
  const [isApproving, setIsApproving] = useState(false);

  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.user);
  const { driverwithreqlist, loading, error } = useSelector(
    (state) => state.driverwithreqwithreq
  );

  const { totalItems = 0 } = useSelector(
    (state) => state.driverwithreqwithreq?.pagination || {}
  );

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/");
    }
    dispatch(getDriverPendingTransaction(page - 1, rowsPerPage));
  }, [isAuthenticated, router, dispatch, page]);

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  const list = Array.isArray(driverwithreqlist) ? driverwithreqlist : [];

  const filteredList = useMemo(() => {
    if (!searchTerm.trim()) return list;
    const q = searchTerm.toLowerCase().trim();
    return list.filter((item) => {
      const name = (item?.req_profile?.username || "").toLowerCase();
      const amountStr = String(item?.amount || "");
      return name.includes(q) || amountStr.includes(q);
    });
  }, [list, searchTerm]);

  const totalPendingAmount = useMemo(() => {
    return list.reduce((sum, item) => sum + (Number(item?.amount) || 0), 0);
  }, [list]);

  const handleOpenApproveModal = (item) => {
    setSelectedItem(item);
  };

  const handleCloseApproveModal = () => {
    if (isApproving) return;
    setSelectedItem(null);
  };

  const handleConfirmApprove = async () => {
    if (!selectedItem) return;
    setIsApproving(true);
    try {
      await dispatch(updatedriverTransaction(selectedItem._id));
      toast.success("Withdrawal request approved successfully.");
      setSelectedItem(null);
      dispatch(getDriverPendingTransaction(page - 1, rowsPerPage));
    } catch (err) {
      console.error("Approval failed", err);
      toast.error("Could not approve withdrawal request.");
    } finally {
      setIsApproving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Policy Notice: Prepaid Model Active */}
      <div className="rounded-2xl border border-blue-200 bg-blue-50/80 p-4 text-xs text-blue-900 flex items-start gap-3">
        <div className="size-6 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-0.5 font-bold text-blue-700">
          ℹ
        </div>
        <div>
          <p className="font-bold text-sm text-blue-950">Prepaid Commission Policy Active</p>
          <p className="mt-0.5 text-blue-800 leading-relaxed">
            Under NAVIO VTC business rules, drivers receive ride fares directly from passengers. The driver wallet is strictly a prepaid deposit tank for NAVIO commission deductions. Driver withdrawals from mobile interfaces have been disabled. Legacy requests below can be processed or reviewed.
          </p>
        </div>
      </div>

      {/* Header */}
      <PageHeader
        title="Ride Driver Withdrawal Requests"
        description="Review and approve pending wallet payouts and ride driver earnings withdrawals (RIDEDRIVER)"
        badge={`${list.length} Pending`}
      />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-gray-100 bg-white p-4 sm:p-5 shadow-xs flex items-center gap-4">
          <div className="size-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100">
            <Clock className="size-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Pending Requests
            </p>
            <p className="text-xl sm:text-2xl font-black text-gray-900 mt-0.5">
              {totalItems || list.length}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-4 sm:p-5 shadow-xs flex items-center gap-4">
          <div className="size-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
            <Wallet className="size-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Total Payout Volume
            </p>
            <p className="text-xl sm:text-2xl font-black text-emerald-700 mt-0.5">
              {currencySign(totalPendingAmount)}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-4 sm:p-5 shadow-xs flex items-center gap-4">
          <div className="size-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
            <ShieldCheck className="size-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Payout Verification
            </p>
            <p className="text-sm font-bold text-gray-800 mt-1 flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Admin Authorization</span>
            </p>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xs">
        {/* Search & Actions Bar */}
        <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search driver name or amount..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-gray-50/70 border border-gray-200 rounded-xl outline-none focus:border-[#0BBF5C] focus:bg-white transition-all placeholder:text-gray-400 font-medium"
            />
          </div>
          <button
            type="button"
            onClick={() => dispatch(getDriverPendingTransaction(page - 1, rowsPerPage))}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-gray-700 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl transition-all cursor-pointer active:scale-95 disabled:opacity-50"
          >
            <RefreshCw
              className={`size-3.5 ${loading ? "animate-spin text-[#0BBF5C]" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-gray-100 bg-gray-50/80 text-[11px] font-bold uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-6 py-3.5">Ride Driver</th>
                <th className="px-6 py-3.5">Requested At</th>
                <th className="px-6 py-3.5">Requested Amount</th>
                <th className="px-6 py-3.5">Payout Details</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-gray-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#0BBF5C] border-t-transparent" />
                      <span className="text-xs font-semibold text-gray-500">
                        Loading pending requests...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : filteredList.length > 0 ? (
                filteredList.map((item) => {
                  const reqId = item._id;
                  const reqName = item?.req_profile?.username || "Driver";
                  const reqCreatedAt = item.createdAt
                    ? new Date(item.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "N/A";
                  const reqAmount = item.amount || 0;

                  return (
                    <tr
                      key={reqId}
                      className="transition-colors hover:bg-emerald-50/20"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-600 to-[#0BBF5C] text-white font-extrabold text-xs shadow-xs">
                            {initialsOf(reqName)}
                          </div>
                          <div className="min-w-0">
                            <span className="font-bold text-gray-900 block truncate text-sm">
                              {reqName}
                            </span>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-100">
                              Ride Driver
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-xs text-gray-600 font-medium">
                          <Calendar className="size-3.5 text-gray-400" />
                          <span>{reqCreatedAt}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/90 text-emerald-700 font-black text-sm font-mono shadow-2xs">
                          {currencySign(reqAmount)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-gray-700">
                        {formatPayoutAmount(item)}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold">
                          <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
                          <span>Pending Approval</span>
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenApproveModal(item)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0BBF5C] hover:bg-[#09a650] text-white text-xs font-bold shadow-xs hover:shadow-md hover:shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer"
                        >
                          <CheckCircle2 className="size-4" />
                          <span>Approve Payout</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-gray-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <ArrowDownCircle className="h-9 w-9 text-gray-300" />
                      <p className="font-bold text-gray-700 text-sm">
                        No pending withdrawal requests
                      </p>
                      <p className="text-xs text-gray-400">
                        {searchTerm
                          ? "No requests matching your search term."
                          : "All driver earnings withdrawals have been processed."}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalItems > rowsPerPage && (
          <TablePagination
            currentPage={page}
            totalItems={totalItems}
            pageSize={rowsPerPage}
            onPageChange={setPage}
          />
        )}
      </div>

      {/* Dedicated Confirmation Modal with YES / NO buttons */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={handleCloseApproveModal}
        >
          <div
            className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={handleCloseApproveModal}
              disabled={isApproving}
              className="absolute top-5 right-5 p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors cursor-pointer disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header Icon */}
            <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 ring-8 ring-emerald-50/50">
              <CheckCircle2 className="size-8 stroke-[2.5]" />
            </div>

            {/* Heading */}
            <div className="text-center">
              <h3 className="text-xl font-bold tracking-tight text-gray-900">
                Approve Payout Request?
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                Are you sure you want to approve this withdrawal request for the driver?
              </p>
            </div>

            {/* Request Summary Box */}
            <div className="mt-5 p-4 rounded-2xl bg-gray-50/80 border border-gray-100 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-gray-500">Driver</span>
                <span className="font-bold text-gray-900">
                  {selectedItem?.req_profile?.username || "Driver"}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-gray-500">Requested Amount</span>
                <span className="text-sm font-extrabold text-emerald-600 font-mono">
                  {currencySign(selectedItem?.amount || 0)}
                </span>
              </div>
              {selectedItem?.local_amount != null && (
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gray-500">Payout Details</span>
                  <span className="font-semibold text-gray-700">
                    {formatPayoutAmount(selectedItem)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-gray-500">Requested Date</span>
                <span className="font-medium text-gray-600">
                  {selectedItem?.createdAt
                    ? new Date(selectedItem.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "N/A"}
                </span>
              </div>
            </div>

            {/* Action Buttons: YES / NO */}
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={handleCloseApproveModal}
                disabled={isApproving}
                className="flex-1 py-2.5 px-4 rounded-xl border border-gray-200 bg-white text-gray-700 font-bold text-sm hover:bg-gray-50 hover:border-gray-300 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
              >
                No, Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmApprove}
                disabled={isApproving}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#0BBF5C] hover:bg-[#09a650] text-white font-bold text-sm shadow-md shadow-emerald-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isApproving ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Approving...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Yes, Approve</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

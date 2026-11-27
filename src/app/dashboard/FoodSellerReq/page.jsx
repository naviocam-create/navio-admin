"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { Button } from "@/Components/PageWrapper";
import { getPendingTransaction, updateTransaction } from "@/redux/FoodSellerReqAction";
import currencySign from "@/utils/currencySign";
import { formatPayoutAmount } from "@/utils/payoutAmount";
import { getTaxRate} from "@/redux/taxAction";

const PAGE_SIZE_OPTIONS = [8, 10, 20, 50];

/* 1 2 3 … last  /  1 … p-1 p p+1 … last  (1-based) */
function pageItems(current, total) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, "…", total];
  if (current >= total - 2) return [1, "…", total - 2, total - 1, total];
  return [1, "…", current - 1, current, current + 1, "…", total];
}

export default function SellerReq() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [driverToDelete, setDriverToDelete] = useState(null);
  const [page, setPage] = useState(0);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [name, setname] = useState("");
  const [code, setcode] = useState("");
  const [discount, setdiscount] = useState("");
  const [alreadydriver, setalreadydriver] = useState("");
  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.user);
  const { foodselwithreqlist, loading, error } = useSelector(
    (state) => state.foodSellerwithreq)
    const { taxlist } = useSelector((state) => state.taxSlice);

  // Backend pagination is 1-based.
  const { currentPage: apiPage = 1, itemsPerPage = PAGE_SIZE_OPTIONS[0], totalItems = 0 } = useSelector(
    (state) => state.foodSellerwithreq?.pagination || {}
  );
  const currentPage = Math.max(0, apiPage - 1);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/");
    }
    dispatch(getPendingTransaction());
    dispatch(getTaxRate());
  }, [isAuthenticated, router]);
  
  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);


  const handleApproveReq = () => {
    if (driverToDelete) {
      dispatch(updateTransaction(driverToDelete._id))
        .then(() => {
          setIsDeleteModalOpen(false);
          setDriverToDelete(null);
        })
        .catch((error) => {
          toast.error("Failed to approve request");
          console.error("Delete driver failed", error);
        });
    }
  };

  const openDeleteConfirmationModal = (driver) => {
    setDriverToDelete(driver);
    setIsDeleteModalOpen(true);
  };

  const DeleteConfirmationModal = () => {
    if (!isDeleteModalOpen) return null;

    return (
      <div
        className="fixed inset-0 bg-[rgba(0,0,0,0.45)] z-50 flex items-center justify-center"
        onClick={() => setIsDeleteModalOpen(false)}
      >
        <div
          className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center mb-4">
            <CheckCircle2 className="w-6 h-6 text-green-600 mr-3" />
            <h2 className="text-xl font-bold text-gray-900">
              Confirm Approve
            </h2>
          </div>
          <p className="text-gray-600 mb-6">
            Are you sure you want to approve
            <span className="font-bold ml-1">
              {currencySign((driverToDelete?.amount - (driverToDelete?.amount * taxlist?.foodTaxRate) / 100).toFixed(2))}
            </span>
            {' '} withdrawal for
            <span className="font-bold ml-1">
              {driverToDelete?.req_profile?.username || "N/A"}
            </span>
            {driverToDelete?.local_amount != null && (
              <>
                {' '}(pay out{' '}
                <span className="font-bold">{formatPayoutAmount(driverToDelete)}</span>)
              </>
            )}
            ?
          </p>
          <div className="flex justify-end space-x-3">
            <Button
              onClick={() => setIsDeleteModalOpen(false)}
              variant="ghost"
            >
              No, Cancel
            </Button>
            <Button
              onClick={handleApproveReq}
              variant="success"
            >
              Yes, Approve
            </Button>
          </div>
        </div>
      </div>
    );
  };

  const handleChangePage = (newPage) => {
    dispatch(getPendingTransaction(newPage, itemsPerPage));
  };

  const handleChangeRowsPerPage = (event) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    dispatch(getPendingTransaction(0, newRowsPerPage));
  };

  const rows = Array.isArray(foodselwithreqlist) ? foodselwithreqlist : [];
  const feeRate = Number(taxlist?.foodTaxRate) || 0;
  const totalPages = Math.max(1, Math.ceil((totalItems || 0) / (itemsPerPage || 1)));
  const firstShown = rows.length ? currentPage * itemsPerPage + 1 : 0;
  const lastShown = currentPage * itemsPerPage + rows.length;

  return (
    <>
    <div className="space-y-10">
      {/* Title row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Withdraw Request</h1>
          <p className="mt-1.5 text-sm text-gray-600">
            Review and process restaurant balance disbursement requests
          </p>
        </div>
        <span className="self-start rounded-sm bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
          Pending: {totalItems} request{totalItems === 1 ? "" : "s"}
        </span>
      </div>

      <div className="overflow-hidden rounded-xl bg-white">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-100">
              <tr>
                {[
                  ["Name"],
                  ["Note"],
                  ["Request At"],
                  ["Request", "Amount"],
                  ["Payout", "Amount"],
                  ["Service", "Fee"],
                  ["Receivable", "Amount"],
                ].map((lines) => (
                  <th key={lines.join(" ")} className="px-5 py-3 text-left text-xs font-semibold uppercase leading-tight tracking-wider text-gray-600 first:pl-14">
                    {lines.map((l) => (
                      <span key={l} className="block">{l}</span>
                    ))}
                  </th>
                ))}
                <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="p-6 text-center text-sm text-gray-500">
                    Loading request...
                  </td>
                </tr>
              ) : rows.length > 0 ? (
                rows.map((item) => {
                  const reqId = item._id;
                  const reqName = item?.req_profile?.username || "N/A";
                  const note = item.note ? item.note : "—";
                  const reqCreatedAt = item.createdAt
                    ? new Date(item.createdAt).toLocaleDateString()
                    : "N/A";
                  const reqAmount = item.amount || "N/A";
                  const isPending = !item.status || String(item.status).toLowerCase() === "pending";

                  return (
                    <tr key={reqId} className="hover:bg-gray-50/70">
                      <td className="max-w-[10rem] px-5 py-5 pl-14 text-sm font-semibold text-gray-900">
                        {reqName}
                      </td>
                      <td className="max-w-[10rem] px-5 py-5 text-sm text-gray-500">
                        {note}
                      </td>
                      <td className="whitespace-nowrap px-5 py-5 text-sm text-gray-600">
                        {reqCreatedAt}
                      </td>
                      <td className="whitespace-nowrap px-5 py-5 text-sm font-semibold text-gray-900">
                        {currencySign(reqAmount)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-5 text-sm text-gray-700">
                        {formatPayoutAmount(item)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-5 text-sm font-medium text-gray-900">
                        {feeRate}%
                      </td>
                      <td className="whitespace-nowrap px-5 py-5 text-sm font-semibold text-emerald-600">
                        {currencySign((reqAmount - (reqAmount * feeRate) / 100).toFixed(2))}
                      </td>
                      <td className="px-5 py-5 text-center">
                        {isPending ? (
                          <button
                            onClick={() => openDeleteConfirmationModal(item)}
                            className="cursor-pointer rounded-sm bg-[#0BBF5C] px-8 py-2 text-sm font-medium text-white transition-colors hover:bg-[#09a650]"
                          >
                            Approve
                          </button>
                        ) : (
                          <span className="inline-block rounded-sm bg-emerald-50 px-4 py-1.5 text-xs font-medium text-emerald-700">
                            Approved
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="8" className="p-6 text-center text-sm text-gray-500">
                    No request found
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
              <span className="font-semibold text-gray-800">{totalItems}</span> entries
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
              disabled={currentPage === 0 || loading}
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
                  disabled={loading}
                  className={`h-9 min-w-9 cursor-pointer rounded-lg px-2.5 text-sm font-medium ${
                    p === currentPage + 1 ? "bg-[#0BBF5C] text-white" : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {p}
                </button>
              )
            )}
            <button
              onClick={() => handleChangePage(currentPage + 1)}
              disabled={currentPage + 1 >= totalPages || loading}
              className="cursor-pointer rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next &gt;
            </button>
          </div>
        </div>
      </div>
    </div>

    <DeleteConfirmationModal />
    </>
  );
}

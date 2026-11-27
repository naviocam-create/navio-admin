"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Eye,
  Trash2,
  Users,
  Plus,
  PackageCheck,
  Star,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { useLanguage } from "@/hooks/use-language";
import {
  deleteRideDriverProfile,
  fetchAllRideDrivers,
  fetchRideDriverDetails,
} from "@/redux/ridedriversActions";
import {
  PageHeader,
  StatusBadge,
  IconButton,
  SelectInput,
  TablePagination,
} from "@/Components/ui";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import DriverDetailDrawer from "./DriverDetailDrawer";
import ReportExportDropdown from "@/Components/reports/ReportExportDropdown";

export default function DriverPage() {
  const { t } = useLanguage();
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.user);
  const {
    drivers,
    loading: driversLoading,
    error: driversError,
    selectedDriverDetails,
  } = useSelector((state) => state.rideDrivers);

  const { totalItems = 0 } = useSelector(
    (state) => state.rideDrivers?.pagination || {}
  );

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/");
    }
    // Backend pagination is 0-indexed in action
    dispatch(fetchAllRideDrivers(page - 1, rowsPerPage));
  }, [isAuthenticated, router, dispatch, page, rowsPerPage]);

  useEffect(() => {
    if (driversError) {
      toast.error(driversError);
    }
  }, [driversError]);

  const filteredDrivers = Array.isArray(drivers)
    ? statusFilter === "ALL"
      ? drivers
      : drivers.filter(
          (driver) =>
            (driver.status || "PENDING").toUpperCase() === statusFilter
        )
    : [];

  const handleDriverVerification = (driverId, location) => {
    if (location && location !== "N/A") {
      const [latitude, longitude] = location
        .split(",")
        .map((coord) => coord.trim());
      const googleMapsUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;
      window.open(googleMapsUrl, "_blank");
    } else {
      toast.error("Location information is not available");
    }
  };

  const openDriverDetails = (driver) => {
    dispatch(fetchRideDriverDetails(driver.id || driver._id));
    setSelectedDriver(driver);
    setIsDrawerOpen(true);
  };

  const openEditModal = (driver) => {
    const dId = driver?.id || driver?._id;
    router.push(`/dashboard/driver/add?id=${dId}&from=driver`);
  };

  const handleDeleteDriver = async (driver) => {
    const driverName = driver.name || driver.username || "this driver";
    const result = await Swal.fire({
      title: "Delete Driver Profile?",
      text: `Are you sure you want to delete profile for "${driverName}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#EF4444",
    });

    if (result.isConfirmed) {
      const driverId = driver._id || driver.id;
      dispatch(deleteRideDriverProfile(driverId))
        .then(() => {
          Swal.fire("Deleted!", "Driver profile has been removed.", "success");
          dispatch(fetchAllRideDrivers(page - 1, rowsPerPage));
        })
        .catch((error) => {
          console.error("Delete driver failed", error);
          Swal.fire("Failed!", "Could not delete driver profile.", "error");
        });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Food Delivery Drivers"
        subtitle="Manage restaurant food delivery partners (DELIVERYRIDER), verifications, and compliance"
        actions={
          <div className="flex items-center gap-2">
            <ReportExportDropdown domain="earnings" />
            <Link
              href="/dashboard/driver/add?from=driver"
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0BBF5C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#09a650]"
            >
              <Plus className="h-4 w-4" /> Add Food Driver
            </Link>
          </div>
        }
      />

      {/* Filter and stats row */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:w-60">
          <SelectInput
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: "ALL", label: "All Delivery Drivers" },
              { value: "PENDING", label: "Pending Verification" },
              { value: "VERIFIED", label: "Verified Active" },
              { value: "SUSPENDED", label: "Suspended" },
            ]}
          />
        </div>
        <div className="text-xs font-medium text-gray-500">
          Showing <span className="font-semibold text-gray-800">{filteredDrivers.length}</span>{" "}
          registered delivery drivers
        </div>
      </div>

      {/* Table Card */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-gray-100 bg-gray-50/75 text-xs font-semibold uppercase tracking-wider text-gray-600">
              <tr>
                <th className="px-6 py-3.5">{t("Delivery Driver")}</th>
                <th className="px-6 py-3.5">{t("Rating")}</th>
                <th className="px-6 py-3.5">{t("Registered")}</th>
                <th className="px-6 py-3.5">{t("Contact")}</th>
                <th className="px-6 py-3.5">{t("Total Deliveries")}</th>
                <th className="px-6 py-3.5">{t("Status")}</th>
                <th className="px-6 py-3.5 text-right">{t("Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {driversLoading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-gray-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#0BBF5C] border-t-transparent" />
                      <span>{t("Loading drivers...")}</span>
                    </div>
                  </td>
                </tr>
              ) : filteredDrivers.length > 0 ? (
                filteredDrivers.map((driver, index) => {
                  const driverId = driver.id || driver._id || String(index + 1);
                  const driverName = driver.name || driver.username || "N/A";
                  const driverCreatedAt = driver.createdAt
                    ? new Date(driver.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "N/A";
                  const driverMobile = driver.phone || driver.mobile || "N/A";
                  const driverStatus = (driver.status || "PENDING").toUpperCase();
                  const driverRating = Number(driver.avgRating ?? driver.rating ?? 0);
                  const driverReviews = Number(driver.totalReviews ?? 0);
                  const totalDeliveries = Number(
                    driver.totalDeliveries ??
                      driver.totalOrders ??
                      driver.totalTrips ??
                      driver.ordersCount ??
                      0
                  );
                  const driverLocation =
                    driver.location && driver.location.coordinates
                      ? `${driver.location.coordinates[0]}, ${driver.location.coordinates[1]}`
                      : driver.address || "N/A";

                  return (
                    <tr key={driverId} className="transition-colors hover:bg-gray-50/70">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {driver.image ? (
                            <img
                              src={driver.image}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-gray-100"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
                              {driverName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-gray-900">{driverName}</p>
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                                DELIVERYRIDER
                              </span>
                            </div>
                            {driver.email && driver.email !== driverName ? (
                              <p className="text-xs text-gray-400 truncate">{driver.email}</p>
                            ) : null}
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5">
                          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-900 font-bold text-xs shadow-2xs">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500 shrink-0" />
                            <span>
                              {driverRating > 0 ? driverRating.toFixed(1) : "5.0"}
                            </span>
                          </div>
                          <span className="text-[11px] text-gray-400">
                            {driverReviews > 0 ? `(${driverReviews})` : "(New)"}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-xs text-gray-600">
                        {driverCreatedAt}
                      </td>

                      <td className="px-6 py-4 text-xs font-medium text-gray-800">
                        {driverMobile}
                      </td>

                      <td className="px-6 py-4">
                        <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 border border-emerald-100 shadow-2xs">
                          <PackageCheck className="h-3.5 w-3.5 text-[#0BBF5C]" />
                          <span>{totalDeliveries}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <StatusBadge status={driverStatus} />
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleDriverVerification(driverId, driverLocation)
                            }
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-600 transition-colors hover:border-[#0BBF5C] hover:bg-[#0BBF5C]/10 hover:text-[#0BBF5C]"
                            title="View GPS Location"
                          >
                            <MapPin className="h-4 w-4" />
                          </button>
                          <IconButton
                            variant="view"
                            size="sm"
                            onClick={() => openDriverDetails(driver)}
                            title="View Details"
                          />
                          <IconButton
                            variant="edit"
                            size="sm"
                            onClick={() => openEditModal(driver)}
                            title="Edit Driver"
                          />
                          <IconButton
                            variant="delete"
                            size="sm"
                            onClick={() => handleDeleteDriver(driver)}
                            title="Delete"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-gray-400">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <Users className="h-8 w-8 text-gray-300" />
                      <p className="font-medium text-gray-700">{t("No drivers found")}</p>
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
            pageSizeOptions={[10, 20, 50]}
            onPageSizeChange={(newSize) => {
              setRowsPerPage(newSize);
              setPage(1);
            }}
          />
        )}
      </div>

      <DriverDetailDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        selectedDriver={selectedDriver}
        selectedDriverDetails={selectedDriverDetails}
        onStatusChanged={() => dispatch(fetchAllRideDrivers(page - 1, rowsPerPage))}
      />
    </div>
  );
}

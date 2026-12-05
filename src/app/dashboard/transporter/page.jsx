"use client";

import React, { useEffect, useState } from "react";
import {
  MapPin,
  RefreshCw,
  Download,
  ContactRound,
  BadgeCheck,
  CarFront,
  TrendingUp,
  Users,
  Plus,
  Star,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  deleteDriverProfile,
  fetchAllDrivers,
  fetchDriverDetails,
} from "@/redux/driversActions";
import {
  PageHeader,
  Button,
  StatTile,
  SearchInput,
  SelectInput,
  StatusBadge,
  IconButton,
  TablePagination,
} from "@/Components/ui";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import { hasAdminPermission } from "@/lib/adminPermissions";
import TransporterDetailDrawer from "./TransporterDetailDrawer";
import ReportExportDropdown from "@/Components/reports/ReportExportDropdown";

const PAGE_SIZE_OPTIONS = [8, 10, 20, 50];
const fmtCount = (n) => Number(n || 0).toLocaleString();

export default function TransporterPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [balanceFilter, setBalanceFilter] = useState("ALL");
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(PAGE_SIZE_OPTIONS[1]);

  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated, profile } = useSelector((state) => state.user);
  const canRead = hasAdminPermission(profile, "drivers:read");
  const canManageDriver = hasAdminPermission(profile, "drivers:verify");
  const canDelete = hasAdminPermission(profile, "drivers:block");
  const canExport = hasAdminPermission(profile, "reports:export");
  const {
    drivers,
    loading: driversLoading,
    error: driversError,
    selectedDriverDetails,
    stats,
  } = useSelector((state) => state.drivers);

  const { totalItems = 0 } = useSelector(
    (state) => state.drivers?.pagination || {}
  );

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/");
      return;
    }
    if (canRead) dispatch(fetchAllDrivers(page - 1, rowsPerPage));
  }, [isAuthenticated, canRead, router, dispatch, page, rowsPerPage]);

  useEffect(() => {
    if (driversError) {
      toast.error(driversError);
    }
  }, [driversError]);

  const refresh = () => {
    if (!canRead) return;
    dispatch(fetchAllDrivers(page - 1, rowsPerPage));
  };

  const openDriverDetails = (driver) => {
    if (!canRead) return;
    dispatch(fetchDriverDetails(driver.id || driver._id));
    setSelectedDriver(driver);
    setIsDrawerOpen(true);
  };

  const handleDriverLocation = (driver) => {
    if (!canRead) return;
    const loc =
      driver.location && driver.location.coordinates
        ? `${driver.location.coordinates[0]}, ${driver.location.coordinates[1]}`
        : driver.address;

    if (loc && loc !== "N/A") {
      const googleMapsUrl = `https://www.google.com/maps?q=${encodeURIComponent(
        loc
      )}`;
      window.open(googleMapsUrl, "_blank");
    } else {
      toast.error("Location information is not available");
    }
  };

  const handleDeleteDriver = async (driver) => {
    if (!canDelete) return;
    const name = driver.name || driver.username || "this driver";
    const result = await Swal.fire({
      title: "Delete Driver Profile?",
      text: `Are you sure you want to remove driver "${name}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#EF4444",
    });

    if (result.isConfirmed) {
      const driverId = driver.id || driver._id;
      dispatch(deleteDriverProfile(driverId))
        .then(() => {
          Swal.fire("Deleted!", "Driver profile has been removed.", "success");
          refresh();
        })
        .catch((err) => {
          console.error("Delete failed", err);
          Swal.fire("Failed!", "Could not delete driver profile.", "error");
        });
    }
  };

  const openEditModal = (driver) => {
    if (!canManageDriver) return;
    const dId = driver?.id || driver?._id;
    router.push(`/dashboard/driver/add?id=${dId}&from=transporter`);
  };

  const allDrivers = Array.isArray(drivers) ? drivers : [];
  const filteredDrivers = allDrivers.filter((driver) => {
    const matchesStatus =
      statusFilter === "ALL" ||
      (driver.status || "PENDING").toUpperCase() === statusFilter;
    const w = Number(driver.wallet || 0);
    const matchesBalance =
      balanceFilter === "ALL" ||
      (balanceFilter === "SUFFICIENT" && w > 0) ||
      (balanceFilter === "INSUFFICIENT" && w <= 0);
    const matchesSearch =
      !search.trim() ||
      [driver.name, driver.username, driver.phone, driver.mobile]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(search.toLowerCase()));
    return matchesStatus && matchesBalance && matchesSearch;
  });

  const exportCsv = () => {
    if (!canExport) return;
    const header = ["ID", "Name", "Phone", "Wallet (FCFA)", "Status", "Registered"];
    const lines = filteredDrivers.map((d) =>
      [
        d.id || d._id || "",
        d.name || d.username || d.user?.name || d.user?.username || "",
        d.phone || d.mobile || d.user?.phone || "",
        Number(d.wallet || 0),
        d.status || "PENDING",
        d.createdAt ? new Date(d.createdAt).toLocaleDateString() : "",
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "drivers.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ride Drivers"
        subtitle="Manage passenger ride-hailing drivers (RIDEDRIVER), vehicle credentials, verifications, and compliance"
        actions={
          <div className="flex items-center gap-2">
            <ReportExportDropdown domain="earnings" />
            <Button
              icon={Plus}
              disabled={!canManageDriver}
              title={canManageDriver ? undefined : "Add Ride Driver · Not allowed"}
              onClick={() => router.push("/dashboard/driver/add?from=transporter")}
            >
              Add Ride Driver
            </Button>
          </div>
        }
      />

      {/* Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          title="Registered Ride Drivers"
          value={fmtCount(stats?.totalDrivers ?? totalItems)}
          subtitle="RIDEDRIVER accounts"
          icon={ContactRound}
          color="blue"
        />
        <StatTile
          title="Verified Ride Drivers"
          value={fmtCount(stats?.verifiedDrivers ?? 0)}
          subtitle="Cleared for rides"
          icon={BadgeCheck}
          color="emerald"
        />
        <StatTile
          title="Active Vehicle Tiers"
          value={fmtCount(stats?.activeTiers ?? 0)}
          subtitle="Operational fleets"
          icon={CarFront}
          color="purple"
        />
        <StatTile
          title="Growth Velocity"
          value={stats?.velocity == null ? "—" : `+${stats?.velocity}%`}
          subtitle="New applications"
          icon={TrendingUp}
          color="amber"
        />
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="w-full sm:w-72">
            <SearchInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch("")}
              placeholder="Search ride driver by name, phone..."
            />
          </div>
          <div className="w-full sm:w-56">
            <SelectInput
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: "ALL", label: "All Statuses" },
                { value: "PENDING", label: "Pending Verification" },
                { value: "VERIFIED", label: "Verified Active" },
                { value: "SUSPENDED", label: "Suspended" },
              ]}
            />
          </div>
          <div className="w-full sm:w-56">
            <SelectInput
              value={balanceFilter}
              onChange={(e) => setBalanceFilter(e.target.value)}
              options={[
                { value: "ALL", label: "All Wallet Balances" },
                { value: "SUFFICIENT", label: "Sufficient / Eligible (> 0)" },
                { value: "INSUFFICIENT", label: "Low / Ineligible (≤ 0)" },
              ]}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={refresh}
            disabled={!canRead || driversLoading}
            title={canRead ? "Refresh" : "Refresh · Not allowed"}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-700 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RefreshCw
              className={`h-4 w-4 ${driversLoading ? "animate-spin" : ""}`}
            />
          </button>
          <button
            onClick={exportCsv}
            disabled={!canExport || !filteredDrivers.length}
            title={canExport ? "Export CSV" : "Export CSV · Not allowed"}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-700 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Table Card */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-gray-100 bg-gray-50/75 text-xs font-semibold uppercase tracking-wider text-gray-600">
              <tr>
                <th className="px-6 py-3.5">Ride Driver</th>
                <th className="px-6 py-3.5">Rating</th>
                <th className="px-6 py-3.5">Registered</th>
                <th className="px-6 py-3.5">Phone</th>
                <th className="px-6 py-3.5">Wallet Balance</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {driversLoading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-gray-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#0BBF5C] border-t-transparent" />
                      <span>Loading drivers...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredDrivers.length > 0 ? (
                filteredDrivers.map((driver) => {
                  const driverId = driver.id || driver._id;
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
                  const driverWallet = Number(driver.wallet || 0);
                  const driverRating = Number(driver.avgRating ?? driver.rating ?? 0);
                  const driverReviews = Number(driver.totalReviews ?? 0);

                  return (
                    <tr
                      key={driverId}
                      className="transition-colors hover:bg-gray-50/70"
                    >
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
                              <p className="font-semibold text-gray-900">
                                {driverName}
                              </p>
                              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
                                RIDEDRIVER
                              </span>
                            </div>
                            {driver.email && driver.email !== driverName ? (
                              <p className="text-xs text-gray-400 truncate">
                                {driver.email}
                              </p>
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

                      <td className="px-6 py-4 text-xs">
                        <div className="flex flex-col gap-0.5">
                          <span
                            className={
                              driverWallet <= 0
                                ? "font-extrabold text-rose-600"
                                : "font-extrabold text-gray-900"
                            }
                          >
                            {driverWallet.toLocaleString()} FCFA
                          </span>
                          {driverWallet <= 0 ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-500">
                              ● Low / Blocked
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600">
                              ● Ready for rides
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <StatusBadge status={driverStatus} />
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDriverLocation(driver)}
                            disabled={!canRead}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-600 transition-colors hover:border-[#0BBF5C] hover:bg-[#0BBF5C]/10 hover:text-[#0BBF5C] disabled:cursor-not-allowed disabled:opacity-50"
                            title={canRead ? "View GPS Location" : "View GPS Location · Not allowed"}
                          >
                            <MapPin className="h-4 w-4" />
                          </button>
                          <IconButton
                            variant="view"
                            size="sm"
                            onClick={() => openDriverDetails(driver)}
                            disabled={!canRead}
                            title={canRead ? "View Details (Drawer)" : "View Details · Not allowed"}
                          />
                          <IconButton
                            variant="edit"
                            size="sm"
                            onClick={() => openEditModal(driver)}
                            disabled={!canManageDriver}
                            title={canManageDriver ? "Edit Driver" : "Edit Driver · Not allowed"}
                          />
                          <IconButton
                            variant="delete"
                            size="sm"
                            onClick={() => handleDeleteDriver(driver)}
                            disabled={!canDelete}
                            title={canDelete ? "Delete" : "Delete Driver · Not allowed"}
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
                      <p className="font-medium text-gray-700">No riders found</p>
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
            totalPages={Math.ceil(totalItems / rowsPerPage) || 1}
            totalItems={totalItems}
            pageSize={rowsPerPage}
            onPageChange={setPage}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            onPageSizeChange={(newSize) => {
              setRowsPerPage(newSize);
              setPage(1);
            }}
          />
        )}
      </div>

      {/* Right-side slide-over details drawer */}
      <TransporterDetailDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        selectedDriver={selectedDriver}
        selectedDriverDetails={selectedDriverDetails}
        onStatusChanged={refresh}
      />
    </div>
  );
}

"use client";

import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { Check, XCircle, PlusCircle, Star } from "lucide-react";
import { toast } from "react-toastify";
import { BaseDrawer, Button, StatusBadge } from "@/Components/ui";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import { apiCall } from "@/lib/apiCall";
import DriverDocumentsCarousel from "./DriverDocumentsCarousel";
import currencySign from "@/utils/currencySign";
import { formatFullAddress } from "@/utils/addressFormatter";
import { updateDriverStatus, fetchDriverDetails } from "@/redux/driversActions";

function resolveCountry(d) {
  const raw = String(d.country || "").trim();
  const addr = String(d.address || "").trim();
  const phone = String(d.phone || d.mobile || "").trim();
  const sin = String(d.sin_number || "").trim();
  const canadaRegex =
    /\b(Canada|Ontario|Toronto|Vancouver|Calgary|Edmonton|Montreal|Quebec|Ottawa|Winnipeg|Hamilton|Halifax|Mississauga|Brampton|Surrey|Richmond|Burnaby|Markham|Vaughan|Gatineau|Kitchener|London|Windsor|Victoria|Regina|Saskatoon|AB|BC|MB|NB|NL|NS|NT|NU|ON|PE|QC|SK|YT|[A-Za-z]\d[A-Za-z]\s?\d[A-Za-z]\d)\b/i;
  const known = [
    "Canada", "United States", "USA", "United Kingdom", "UK", "India", "France",
    "Germany", "Australia", "Cameroon", "Nigeria", "Ghana", "Kenya", "South Africa",
    "United Arab Emirates", "UAE", "Saudi Arabia", "Qatar", "Mexico", "Brazil",
  ];
  if (addr) {
    for (const c of known) {
      const reg = new RegExp(`(^|[,\\s])${c}($|[,\\s])`, "i");
      if (reg.test(addr)) {
        if (c.toUpperCase() === "USA") return "United States";
        if (c.toUpperCase() === "UK") return "United Kingdom";
        if (c.toUpperCase() === "UAE") return "United Arab Emirates";
        return c;
      }
    }
    if (canadaRegex.test(addr)) return "Canada";
  }
  if (sin) return "Canada";
  const isBogusCameroon =
    raw.toLowerCase() === "cameroon" &&
    (sin ||
      canadaRegex.test(addr) ||
      phone.startsWith("+1") ||
      (!addr.toLowerCase().includes("cameroon") && (addr.length > 0 || sin)));
  if (raw && !isBogusCameroon) return raw;
  if (phone.startsWith("+237")) return "Cameroon";
  if (phone.startsWith("+1")) return "Canada";
  return raw || "Cameroon";
}

export default function TransporterDetailDrawer({
  isOpen,
  onClose,
  selectedDriver,
  selectedDriverDetails,
  onStatusChanged,
}) {
  const dispatch = useDispatch();
  const profile = useSelector((state) => state.user?.profile);

  const isSuperAdmin =
    Boolean(profile?.is_super_admin) ||
    profile?.admin_role?.slug === "superadmin" ||
    profile?.admin_role?.permissions?.includes("*");
  const perms = Array.isArray(profile?.admin_role?.permissions)
    ? profile.admin_role.permissions
    : [];
  const canVerify =
    isSuperAdmin ||
    perms.includes("*") ||
    perms.includes("drivers:verify") ||
    perms.includes("drivers:*");

  if (!selectedDriver) return null;

  const d = { ...(selectedDriver || {}), ...(selectedDriverDetails || {}) };
  const displayName = d.name || d.username || "Driver Details";
  const status = (d.status || "").toUpperCase();
  const vehicleName = [d.vehicle_company, d.vehicle_model, d.vehicle_year]
    .filter(Boolean)
    .join(" ");

  const isMongoId = (val) =>
    typeof val === "string" && /^[0-9a-fA-F]{24}$/.test(val.trim());

  const resolvedVehicleType =
    typeof d.vehicle_type === "object" && d.vehicle_type?.name
      ? d.vehicle_type.name
      : typeof d.vehicle_type === "string" && !isMongoId(d.vehicle_type)
        ? d.vehicle_type
        : null;

  const fullTransporterAddress = formatFullAddress(
    d.address
      ? [d.address, d.city, resolveCountry(d)].filter(Boolean).join(", ")
      : [d.city, resolveCountry(d)].filter(Boolean).join(", ")
  );

  const driverRating = Number(d.avgRating ?? d.rating ?? 0);
  const driverReviews = Number(d.totalReviews ?? 0);

  const fields = [
    [
      "Driver Rating",
      driverRating > 0
        ? `★ ${driverRating.toFixed(1)} / 5.0 (${driverReviews} reviews)`
        : "★ 5.0 / 5.0 (New Driver)",
    ],
    ["Phone", d.phone || d.mobile],
    ["Email / Username", d.username],
    ["Address", fullTransporterAddress !== "-" ? fullTransporterAddress : d.address],
    ["SIN Number", d.sin_number],
    ["DL Number", d.dl_number],
    ["National ID No.", d.national_id_no],
    ["Vehicle Type", resolvedVehicleType],
    ["Vehicle", vehicleName],
    ["Vehicle Colour", d.vehicle_colour],
    ["Number Plate", d.number_plate_no],
    [
      "Availability",
      d.is_online === undefined ? null : d.is_online ? "Online" : "Offline",
    ],
  ].filter(
    ([, v]) =>
      v !== null &&
      v !== undefined &&
      String(v).trim() !== "" &&
      !isMongoId(String(v))
  );

  const handleVerify = () => {
    if (profile && !canVerify) {
      Swal.fire({
        title: "Not Authorized",
        text: "You are not authorized to do it.",
        icon: "warning",
        isDanger: false,
        confirmText: "OK",
        confirmButtonText: "OK",
        showCancelButton: false,
      });
      return;
    }

    dispatch(updateDriverStatus(d.id || d._id, "verify"))
      .then(() => {
        onStatusChanged?.();
        onClose();
      })
      .catch((err) => console.error("Verification failed", err));
  };

  const handleSuspend = () => {
    if (profile && !canVerify) {
      Swal.fire({
        title: "Not Authorized",
        text: "You are not authorized to do it.",
        icon: "warning",
        isDanger: false,
        confirmText: "OK",
        confirmButtonText: "OK",
        showCancelButton: false,
      });
      return;
    }

    dispatch(updateDriverStatus(d.id || d._id, "suspend"))
      .then(() => {
        onStatusChanged?.();
        onClose();
      })
      .catch((err) => console.error("Suspension failed", err));
  };

  const handleAdminTopup = async () => {
    const targetProfileId = String(d._id || d.id || d.user || "").trim();
    if (!targetProfileId) {
      toast.error("Driver profile ID not found");
      return;
    }

    const { value: formValues } = await Swal.fire({
      title: "Credit Driver Wallet",
      html:
        '<p class="text-xs text-gray-500 mb-2">Deposit funds to driver prepaid wallet (for NAVIO ride commissions)</p>' +
        '<input id="swal-topup-amount" type="number" min="100" step="100" placeholder="Amount (FCFA, e.g. 5000)" class="swal2-input">' +
        '<input id="swal-topup-notes" placeholder="Notes (e.g. Office Cash Deposit)" class="swal2-input">',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Deposit Funds",
      confirmButtonColor: "#0BBF5C",
      cancelButtonText: "Cancel",
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        const popup = Swal.getPopup();
        const amountEl = popup?.querySelector("#swal-topup-amount") || document.getElementById("swal-topup-amount");
        const notesEl = popup?.querySelector("#swal-topup-notes") || document.getElementById("swal-topup-notes");
        const rawAmount = amountEl?.value ? amountEl.value.trim() : "";
        const notes = notesEl?.value ? notesEl.value.trim() : "";

        const numAmount = Number(rawAmount);
        if (!rawAmount || isNaN(numAmount) || numAmount <= 0) {
          Swal.showValidationMessage("Please enter a valid amount greater than 0 FCFA");
          return false;
        }

        try {
          const res = await apiCall({
            method: "POST",
            url: "/driver/wallet/admin-topup",
            data: {
              driverProfileId: targetProfileId,
              amount: numAmount,
              notes,
              reason: "Admin Manual Deposit",
            },
          });
          return { amount: numAmount, notes, res };
        } catch (apiErr) {
          Swal.showValidationMessage(apiErr.message || "Failed to credit driver wallet");
          return false;
        }
      },
      allowOutsideClick: () => !Swal.isLoading(),
    });

    if (formValues && formValues.amount) {
      // Instantly update the local wallet display in the open drawer
      d.wallet = Number(d.wallet || 0) + Number(formValues.amount);
      toast.success(
        `Successfully credited ${Number(formValues.amount).toLocaleString()} FCFA to driver wallet`
      );
      dispatch(fetchDriverDetails(targetProfileId));
      onStatusChanged?.();
    }
  };

  return (
    <BaseDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={displayName}
      subtitle={
        d.phone || d.mobile
          ? `Ride Driver (RIDEDRIVER) • ${d.phone || d.mobile}`
          : "Ride Driver Profile (RIDEDRIVER)"
      }
      width="400px"
      footer={
        <div className="flex w-full gap-2.5">
          {(status === "PENDING" || status === "SUSPENDED") && (
            <Button
              variant="primary"
              className="flex-1 text-xs py-2"
              icon={Check}
              onClick={handleVerify}
            >
              Verify Ride Driver
            </Button>
          )}
          {(status === "PENDING" || status === "VERIFIED") && (
            <Button
              variant="danger"
              className="flex-1 text-xs py-2"
              icon={XCircle}
              onClick={handleSuspend}
            >
              Suspend Ride Driver
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {/* Profile Header */}
        <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50/70 p-3">
          {d.image ? (
            <img
              src={d.image}
              alt={displayName}
              className="h-12 w-12 rounded-full object-cover ring-2 ring-[#0BBF5C]/30 shrink-0"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-700">
              {displayName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-bold text-gray-900">
                {displayName}
              </h3>
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
                RIDEDRIVER
              </span>
              <StatusBadge status={status} />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-gray-500">{d.phone || d.mobile || "No phone"}</span>
              <span className="text-gray-300">•</span>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-900 font-bold text-xs">
                <Star className="h-3 w-3 fill-amber-400 text-amber-500 shrink-0" />
                <span>{driverRating > 0 ? driverRating.toFixed(1) : "5.0"}</span>
              </div>
              <span className="text-[11px] text-gray-400">
                {driverReviews > 0 ? `(${driverReviews} reviews)` : "(New)"}
              </span>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-4 gap-2">
          <div className="rounded-xl border border-gray-100 bg-gray-50 p-2.5 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
              Total Rides
            </p>
            <p className="mt-0.5 text-sm font-bold text-gray-900">
              {d.totalRides ?? d.totalTrips ?? d.ridesCount ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50 p-2.5 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
              Rating
            </p>
            <div className="mt-0.5 flex items-center justify-center gap-1">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500 shrink-0" />
              <span className="text-sm font-bold text-gray-900">
                {driverRating > 0 ? driverRating.toFixed(1) : "5.0"}
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50 p-2.5 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
              Earnings
            </p>
            <p className="mt-0.5 text-sm font-bold text-emerald-700">
              {currencySign(d.totalEarnings || 0)}
            </p>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50 p-2.5 text-center flex flex-col justify-between items-center">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                Wallet
              </p>
              <p className={Number(d.wallet || 0) <= 0 ? "mt-0.5 text-sm font-extrabold text-rose-600" : "mt-0.5 text-sm font-extrabold text-gray-900"}>
                {currencySign(d.wallet || 0)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleAdminTopup}
              className="mt-1 inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#0BBF5C] hover:bg-emerald-100 transition-colors cursor-pointer border border-emerald-200"
            >
              <PlusCircle className="size-3" /> Top Up
            </button>
          </div>
        </div>

        {/* Details Grid */}
        <div>
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-400">
            Account & Vehicle Information
          </h4>
          <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-xl border border-gray-100 bg-white p-3">
            {fields.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <p className="text-[10px] font-medium text-gray-400">{label}</p>
                <p className="break-words text-xs font-semibold text-gray-800">
                  {String(value)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Documents */}
        <div>
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-400">
            Uploaded Documents
          </h4>
          <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
            <DriverDocumentsCarousel selectedDriverDetails={d} />
          </div>
        </div>
      </div>
    </BaseDrawer>
  );
}

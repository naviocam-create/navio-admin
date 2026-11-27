"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  Store,
  User,
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  MapPin,
  Clock,
  Calendar,
  FileText,
  UploadCloud,
  CheckCircle2,
  X,
  ShieldCheck,
  Building2,
  CreditCard,
  Compass,
  Loader2,
} from "lucide-react";
import { createFoodSeller } from "@/redux/foodSeller";
import { apiCall } from "@/lib/apiCall";
import { CURRENCY_SIGN } from "@/utils/constants";
import MapboxLocationPicker from "@/Components/MapboxLocationPicker";
import CustomTimePicker from "@/Components/ui/inputs/CustomTimePicker";
import CountryCodePicker from "@/Components/ui/inputs/CountryCodePicker";

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const normalizeDay = (d) => {
  const map = {
    Mon: "Monday",
    Tue: "Tuesday",
    Wed: "Wednesday",
    Thu: "Thursday",
    Fri: "Friday",
    Sat: "Saturday",
    Sun: "Sunday",
  };
  return map[d] || d;
};

function AddFoodSellerForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.user);

  const editId = searchParams.get("id");
  const isEditMode = Boolean(editId);

  const [isLoadingSeller, setIsLoadingSeller] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Uploading states
  const [uploadingState, setUploadingState] = useState({
    store_logo: false,
    store_cover_img: false,
    store_doc: false,
    national_id: false,
  });

  // Form Fields
  const [formData, setFormData] = useState({
    // Store Info
    store_name: "",
    store_logo: "",
    store_cover_img: "",
    tax_no: "",
    currency: "XAF",
    opeing_time: "09:00 AM",
    close_time: "10:00 PM",
    available_days: [...DAYS_OF_WEEK],

    // Account & Owner Info
    username: "",
    countryCode: "+237",
    country: "Cameroon",
    phone: "",
    email: "",
    password: "",

    // Address & Geo Location (Default: Douala, Littoral, Cameroon)
    address: "",
    lat: "4.051056",
    lng: "9.767869",

    // Legal / Documents
    national_id_no: "",
    national_id: "",
    store_doc: "",

    // Status
    status: "VERIFIED",
  });

  // If in Edit Mode (id in URL), fetch seller details and populate form
  useEffect(() => {
    if (!editId) return;
    const fetchSeller = async () => {
      setIsLoadingSeller(true);
      try {
        const res = await apiCall({
          method: "GET",
          url: `/getProfileById/${editId}`,
        });
        const s = res?.data || res?.newresponse || res;
        if (s) {
          const rawDial =
            typeof s.countryCode === "object"
              ? s.countryCode?.dial || s.countryCode?.numeric
              : s.countryCode;
          let cleanDial = rawDial
            ? String(rawDial).replace(/^\+/, "").trim()
            : "";
          if (!cleanDial && s.phone) {
            const ph = String(s.phone).trim();
            if (ph.startsWith("+237") || ph.startsWith("237")) cleanDial = "237";
            else if (ph.startsWith("+225") || ph.startsWith("225")) cleanDial = "225";
          }
          if (!cleanDial) cleanDial = "237";
          const coords = s.location?.coordinates || [];

          setFormData({
            store_name: s.store_name || "",
            store_logo: s.store_logo || "",
            store_cover_img: s.store_cover_img || "",
            tax_no: s.tax_no || "",
            currency: s.currency || (cleanDial === "225" ? "XOF" : "XAF"),
            opeing_time: s.opeing_time || "09:00 AM",
            close_time: s.close_time || "10:00 PM",
            available_days:
              Array.isArray(s.available_days) && s.available_days.length > 0
                ? s.available_days.map(normalizeDay)
                : [...DAYS_OF_WEEK],
            username: s.name || s.username || "",
            countryCode: `+${cleanDial}`,
            country: s.country || (cleanDial === "237" ? "Cameroon" : cleanDial === "225" ? "Côte d'Ivoire" : "Cameroon"),
            phone: s.phone || s.mobile || "",
            email: s.email || "",
            password: "",
            address: s.address || "",
            lat: coords[1] ? String(coords[1]) : "4.051056",
            lng: coords[0] ? String(coords[0]) : "9.767869",
            national_id_no: s.national_id_no || "",
            national_id: s.national_id || "",
            store_doc: s.store_doc || "",
            status: (s.status || "VERIFIED").toUpperCase(),
          });
        }
      } catch (err) {
        console.error("Failed to load seller details:", err);
        toast.error("Failed to load seller details");
      } finally {
        setIsLoadingSeller(false);
      }
    };
    fetchSeller();
  }, [editId]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const toggleDay = (day) => {
    setFormData((prev) => {
      const exists = prev.available_days.includes(day);
      const nextDays = exists
        ? prev.available_days.filter((d) => d !== day)
        : [...prev.available_days, day];
      return { ...prev, available_days: nextDays };
    });
  };

  const handleSelectAllDays = () => {
    setFormData((prev) => ({
      ...prev,
      available_days:
        prev.available_days.length === DAYS_OF_WEEK.length
          ? []
          : [...DAYS_OF_WEEK],
    }));
  };

  // Upload single file helper
  const handleFileUpload = async (field, file) => {
    if (!file) return;

    setUploadingState((prev) => ({ ...prev, [field]: true }));
    try {
      const uploadData = new FormData();
      uploadData.append("file", file);

      const res = await apiCall({
        method: "POST",
        url: "/user/fileupload",
        data: uploadData,
      });

      const fileUrl = res?.data?.file || res?.file || "";
      if (fileUrl) {
        handleChange(field, fileUrl);
        toast.success("File uploaded successfully");
      } else {
        toast.error("Failed to get uploaded file URL");
      }
    } catch (error) {
      console.error(`Upload error for ${field}:`, error);
      toast.error(error.message || "File upload failed");
    } finally {
      setUploadingState((prev) => ({ ...prev, [field]: false }));
    }
  };

  // Auto-detect current browser location
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData((prev) => ({
          ...prev,
          lat: String(pos.coords.latitude.toFixed(6)),
          lng: String(pos.coords.longitude.toFixed(6)),
        }));
        toast.success("Coordinates captured from device location!");
      },
      (err) => {
        console.warn("Geolocation error:", err);
        toast.error("Could not retrieve location. Please input manually.");
      },
      { timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validations
    if (!formData.store_name.trim()) {
      toast.error("Restaurant / Store name is required");
      return;
    }
    if (!formData.username.trim()) {
      toast.error("Owner / Manager name is required");
      return;
    }
    if (!formData.phone.trim()) {
      toast.error("Phone number is required");
      return;
    }
    if (!isEditMode) {
      if (!formData.password) {
        toast.error("Account password is required for seller portal login");
        return;
      }
      if (formData.password.length < 6) {
        toast.error("Password must be at least 6 characters long");
        return;
      }
    } else if (formData.password && formData.password.trim().length < 6) {
      toast.error("Password must be at least 6 characters long if changed");
      return;
    }
    if (!formData.address.trim()) {
      toast.error("Store physical address is required");
      return;
    }
    if (!formData.store_logo) {
      toast.error("Restaurant Logo is compulsory. Please upload store logo.");
      return;
    }
    if (!formData.store_cover_img) {
      toast.error(
        "Store Cover / Banner photo is compulsory. Please upload banner image."
      );
      return;
    }
    if (!formData.national_id) {
      toast.error(
        "National ID / Passport document is compulsory. Please upload National ID."
      );
      return;
    }
    if (!formData.store_doc) {
      toast.error(
        "Business License / Store certificate is compulsory. Please upload store document."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const rawDial =
        typeof formData.countryCode === "object"
          ? formData.countryCode?.dial || formData.countryCode?.numeric
          : formData.countryCode;
      const cleanDial = rawDial
        ? String(rawDial).replace(/^\+/, "").trim()
        : "237";
      const dialCode = `+${cleanDial}`;

      const payload = {
        store_name: formData.store_name.trim(),
        username: formData.username.trim(),
        phone: formData.phone.trim(),
        countryCode: dialCode,
        country: dialCode === "+237" ? "Cameroon" : dialCode === "+225" ? "Côte d'Ivoire" : (formData.country || "Cameroon"),
        email: formData.email.trim()
          ? formData.email.trim().toLowerCase()
          : undefined,
        address: formData.address.trim(),
        tax_no: formData.tax_no.trim() || undefined,
        currency: formData.currency || (dialCode === "+225" ? "XOF" : "XAF"),
        opeing_time: formData.opeing_time,
        close_time: formData.close_time,
        available_days: formData.available_days,
        store_logo: formData.store_logo || undefined,
        store_cover_img: formData.store_cover_img || undefined,
        store_doc: formData.store_doc || undefined,
        national_id_no: formData.national_id_no.trim() || undefined,
        national_id: formData.national_id || undefined,
        status: formData.status,
      };

      if (formData.password && formData.password.trim().length >= 6) {
        payload.password = formData.password.trim();
      }

      if (formData.lat && formData.lng) {
        payload.location = {
          type: "Point",
          coordinates: [
            parseFloat(formData.lng) || 0,
            parseFloat(formData.lat) || 0,
          ],
        };
      }

      if (isEditMode) {
        await apiCall({
          method: "PUT",
          url: `/admin/profile/${editId}`,
          data: payload,
        });
        toast.success("Restaurant updated successfully!");
      } else {
        await dispatch(createFoodSeller(payload));
      }

      router.push("/dashboard/seller");
    } catch (error) {
      console.error("Save seller error:", error);
      toast.error(error.message || "Failed to save seller details");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header with Navigation */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/dashboard/seller"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#0BBF5C] transition-colors mb-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Restaurants
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 flex items-center gap-2.5">
            <Store className="h-8 w-8 text-[#0BBF5C]" />
            {isEditMode ? "Edit Restaurant" : "Add New Restaurant"}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {isEditMode
              ? "Update restaurant information, operating hours, login password, and verification documents."
              : "Onboard a partner restaurant with full store profile, login credentials, and verification status."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/seller"
            className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
          >
            Cancel
          </Link>
          <button
            type="submit"
            form="add-food-seller-form"
            disabled={isSubmitting || isLoadingSeller}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0BBF5C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#09a650] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isEditMode ? "Updating Restaurant..." : "Creating Restaurant..."}
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                {isEditMode ? "Update Restaurant" : "Create Restaurant"}
              </>
            )}
          </button>
        </div>
      </div>

      {isLoadingSeller ? (
        <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-gray-200 bg-white p-12 shadow-sm">
          <Loader2 className="h-8 w-8 animate-spin text-[#0BBF5C]" />
          <p className="text-sm font-medium text-gray-600">
            Loading restaurant profile details...
          </p>
        </div>
      ) : (
        <form
          id="add-food-seller-form"
          onSubmit={handleSubmit}
          className="space-y-6"
        >
          {/* SECTION 1: STORE & RESTAURANT DETAILS */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#0BBF5C]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  Restaurant & Store Details
                </h2>
                <p className="text-xs text-gray-500">
                  Brand identity, operational hours, and storefront configuration
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Store Name */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold text-gray-700">
                  Restaurant / Store Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Store className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Le Boukarou Lounge, Akwa Delice Douala"
                    value={formData.store_name}
                    onChange={(e) => handleChange("store_name", e.target.value)}
                    className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm text-gray-800 placeholder-gray-400 focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20"
                  />
                </div>
              </div>

              {/* Currency */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">
                  Default Currency
                </label>
                <select
                  value={formData.currency}
                  onChange={(e) => handleChange("currency", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 py-2.5 px-3 text-sm text-gray-800 focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20 bg-white"
                >
                  <option value="XAF">FCFA (XAF) - Central Africa / Cameroon</option>
                  <option value="XOF">FCFA (XOF) - West Africa</option>
                  <option value="USD">USD ($) - US Dollar</option>
                  <option value="EUR">EUR (€) - Euro</option>
                  <option value="GBP">GBP (£) - British Pound</option>
                </select>
              </div>

              {/* Tax No */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">
                  Tax / Business Reg. No (NIF / RC)
                </label>
                <div className="relative">
                  <CreditCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="e.g. CM-DLA-01-2024-B12-9988"
                    value={formData.tax_no}
                    onChange={(e) => handleChange("tax_no", e.target.value)}
                    className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm text-gray-800 placeholder-gray-400 focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20"
                  />
                </div>
              </div>

              {/* Opening Time */}
              <CustomTimePicker
                label="Opening Time"
                value={formData.opeing_time}
                onChange={(val) => handleChange("opeing_time", val)}
                placeholder="e.g. 09:00 AM"
                presets={[
                  "07:00 AM",
                  "08:00 AM",
                  "08:30 AM",
                  "09:00 AM",
                  "09:30 AM",
                  "10:00 AM",
                  "11:00 AM",
                  "12:00 PM",
                ]}
                helperText="Store opens to customers"
              />

              {/* Closing Time */}
              <CustomTimePicker
                label="Closing Time"
                value={formData.close_time}
                onChange={(val) => handleChange("close_time", val)}
                placeholder="e.g. 10:00 PM"
                presets={[
                  "08:00 PM",
                  "08:30 PM",
                  "09:00 PM",
                  "09:30 PM",
                  "10:00 PM",
                  "10:30 PM",
                  "11:00 PM",
                  "11:30 PM",
                  "12:00 AM",
                ]}
                helperText="Store stops accepting orders"
              />

              {/* Operating Days */}
              <div className="space-y-2 md:col-span-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#0BBF5C]" />
                    Operating Days of Week
                  </label>
                  <button
                    type="button"
                    onClick={handleSelectAllDays}
                    className="text-xs font-medium text-[#0BBF5C] hover:underline cursor-pointer"
                  >
                    {formData.available_days.length === DAYS_OF_WEEK.length
                      ? "Deselect All"
                      : "Select All (7 Days)"}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {DAYS_OF_WEEK.map((day) => {
                    const selected = formData.available_days.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`cursor-pointer rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                          selected
                            ? "border-[#0BBF5C] bg-[#0BBF5C] text-white shadow-sm"
                            : "border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Store Logo Upload */}
              <div className="space-y-2 md:col-span-1">
                <label className="text-xs font-semibold text-gray-700">
                  Store Logo <span className="text-red-500">*</span>
                </label>
                <div className="rounded-xl border border-dashed border-gray-300 p-4 text-center hover:border-[#0BBF5C] transition-colors bg-gray-50/50">
                  {formData.store_logo ? (
                    <div className="relative mx-auto h-24 w-24 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={formData.store_logo}
                        alt="Logo preview"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleChange("store_logo", "")}
                        className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white hover:bg-black"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center cursor-pointer">
                      <UploadCloud className="h-8 w-8 text-gray-400 mb-1" />
                      <span className="text-xs font-semibold text-gray-700">
                        {uploadingState.store_logo
                          ? "Uploading..."
                          : "Upload Logo"}
                      </span>
                      <span className="text-[11px] text-gray-400">
                        PNG, JPG, WebP
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingState.store_logo}
                        onChange={(e) =>
                          handleFileUpload("store_logo", e.target.files?.[0])
                        }
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Store Cover Image Upload */}
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs font-semibold text-gray-700">
                  Store Cover / Banner Image <span className="text-red-500">*</span>
                </label>
                <div className="rounded-xl border border-dashed border-gray-300 p-4 text-center hover:border-[#0BBF5C] transition-colors bg-gray-50/50">
                  {formData.store_cover_img ? (
                    <div className="relative h-24 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={formData.store_cover_img}
                        alt="Cover preview"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleChange("store_cover_img", "")}
                        className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white hover:bg-black"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center cursor-pointer py-2">
                      <UploadCloud className="h-8 w-8 text-gray-400 mb-1" />
                      <span className="text-xs font-semibold text-gray-700">
                        {uploadingState.store_cover_img
                          ? "Uploading..."
                          : "Upload Banner Image"}
                      </span>
                      <span className="text-[11px] text-gray-400">
                        Landscape 16:9 banner preview
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingState.store_cover_img}
                        onChange={(e) =>
                          handleFileUpload(
                            "store_cover_img",
                            e.target.files?.[0]
                          )
                        }
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: OWNER ACCOUNT & LOGIN CREDENTIALS */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  Owner Account & Portal Credentials
                </h2>
                <p className="text-xs text-gray-500">
                  Contact information and authentication password for merchant dashboard login
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Owner Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">
                  Owner / Manager Full Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Amadou Kouadio"
                    value={formData.username}
                    onChange={(e) => handleChange("username", e.target.value)}
                    className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm text-gray-800 placeholder-gray-400 focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20"
                  />
                </div>
              </div>

              {/* Mobile / Phone with Country Code */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <div className="flex h-11 items-center rounded-lg border border-gray-200 bg-white px-2.5 transition-all focus-within:border-[#0BBF5C] focus-within:ring-2 focus-within:ring-[#0BBF5C]/20 shadow-xs">
                  <CountryCodePicker
                    value={formData.countryCode}
                    onChange={(c) => {
                      const dial =
                        typeof c === "object" ? c?.dial || c?.numeric : c;
                      const clean = dial
                        ? String(dial).replace(/^\+/, "").trim()
                        : "237";
                      handleChange("countryCode", `+${clean}`);
                      if (clean === "237") {
                        handleChange("country", "Cameroon");
                        if (formData.currency === "XOF") {
                          handleChange("currency", "XAF");
                        }
                      } else if (clean === "225") {
                        handleChange("country", "Côte d'Ivoire");
                        if (formData.currency === "XAF") {
                          handleChange("currency", "XOF");
                        }
                      }
                    }}
                  />
                  <div className="w-px h-5 bg-gray-200 mx-2 shrink-0" />
                  <Phone className="pointer-events-none h-4 w-4 text-gray-400 shrink-0 mr-1.5" />
                  <input
                    type="tel"
                    required
                    placeholder="670809101"
                    value={formData.phone}
                    onChange={(e) =>
                      handleChange("phone", e.target.value.replace(/[^\d\s-]/g, ""))
                    }
                    className="w-full bg-transparent py-2 text-sm text-gray-800 placeholder-gray-400 outline-none"
                  />
                </div>
              </div>

              {/* Email Address */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">
                  Email Address (Optional)
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="email"
                    placeholder="seller@restaurant.com"
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm text-gray-800 placeholder-gray-400 focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5 md:col-span-2 lg:col-span-3 max-w-md">
                <label className="text-xs font-semibold text-gray-700">
                  Portal Login Password{" "}
                  {isEditMode ? (
                    <span className="text-gray-400 font-normal">
                      (Leave blank to keep current)
                    </span>
                  ) : (
                    <span className="text-red-500">*</span>
                  )}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required={!isEditMode}
                    placeholder={
                      isEditMode
                        ? "Enter new password (optional)"
                        : "Minimum 6 characters"
                    }
                    value={formData.password}
                    onChange={(e) => handleChange("password", e.target.value)}
                    className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-10 text-sm text-gray-800 placeholder-gray-400 focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-gray-400">
                  {isEditMode
                    ? "Only fill this if you want to reset or update the merchant's portal login password."
                    : "Seller will use this password alongside their phone number to log into their merchant dashboard."}
                </p>
              </div>
            </div>
          </div>

          {/* SECTION 3: PHYSICAL ADDRESS & GEO LOCATION (POWERED BY MAPBOX) */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-900">
                    Physical Address & Location Pin
                  </h2>
                  <p className="text-xs text-gray-500">
                    Search address or drag the map pin to pinpoint exact store location
                  </p>
                </div>
              </div>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                <Compass className="h-3.5 w-3.5 text-[#0BBF5C]" />
                Mapbox Live Tracking
              </span>
            </div>

            <div className="space-y-6">
              {/* Interactive Mapbox Map Component */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#0BBF5C]" />
                    Pinpoint Exact Store Location on Map
                  </label>
                  <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    Click or drag marker to set location
                  </span>
                </div>
                <MapboxLocationPicker
                  lat={formData.lat}
                  lng={formData.lng}
                  address={formData.address}
                  onChange={({ lat, lng, address: newAddr, countryCode: detectedCountry, country: detectedCountryName }) => {
                    setFormData((prev) => {
                      const next = {
                        ...prev,
                        lat: String(lat),
                        lng: String(lng),
                        address: newAddr || prev.address,
                      };
                      if (detectedCountry === "CM") {
                        next.countryCode = "+237";
                        next.country = "Cameroon";
                        if (prev.currency === "XOF") next.currency = "XAF";
                      } else if (detectedCountry === "CI") {
                        next.countryCode = "+225";
                        next.country = "Côte d'Ivoire";
                        if (prev.currency === "XAF") next.currency = "XOF";
                      } else if (detectedCountryName) {
                        next.country = detectedCountryName;
                      }
                      return next;
                    });
                  }}
                />
              </div>

              <div className="space-y-1.5 pt-2">
                {/* Full Address */}
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-gray-700">
                    Full Street Address / Location Description{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  {formData.lat && formData.lng ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      <CheckCircle2 className="h-3 w-3 text-[#0BBF5C]" />
                      Map Pin Active
                    </span>
                  ) : (
                    <span className="text-[11px] text-gray-400">
                      Auto-filled from map selection, you can edit/append details
                    </span>
                  )}
                </div>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <textarea
                    rows={2}
                    required
                    placeholder="Search on map above or type full store address..."
                    value={formData.address}
                    onChange={(e) => handleChange("address", e.target.value)}
                    className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm text-gray-800 placeholder-gray-400 focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 4: KYC DOCUMENTS & VERIFICATION STATUS */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  KYC Verification & Account Status
                </h2>
                <p className="text-xs text-gray-500">
                  Legal documents and initial verification state for onboarding
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* National ID Number */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">
                  National ID / Passport Number
                </label>
                <div className="relative">
                  <FileText className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="e.g. C0123456789"
                    value={formData.national_id_no}
                    onChange={(e) =>
                      handleChange("national_id_no", e.target.value)
                    }
                    className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm text-gray-800 placeholder-gray-400 focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20"
                  />
                </div>
              </div>

              {/* Initial Account Status */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">
                  Account Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => handleChange("status", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 py-2.5 px-3 text-sm text-gray-800 focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20 bg-white"
                >
                  <option value="VERIFIED">
                    VERIFIED (Active immediately in customer app)
                  </option>
                  <option value="PENDING">
                    PENDING (Requires admin review before going live)
                  </option>
                  <option value="SUSPENDED">
                    SUSPENDED (Temporarily disabled)
                  </option>
                </select>
              </div>

              {/* National ID Document Upload */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-700">
                  National ID Document <span className="text-red-500">*</span>
                </label>
                <div className="rounded-xl border border-dashed border-gray-300 p-4 text-center hover:border-[#0BBF5C] transition-colors bg-gray-50/50">
                  {formData.national_id ? (
                    <div className="relative h-20 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm flex items-center justify-center p-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={formData.national_id}
                        alt="National ID"
                        className="h-full w-auto object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => handleChange("national_id", "")}
                        className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white hover:bg-black"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center cursor-pointer py-1">
                      <UploadCloud className="h-6 w-6 text-gray-400 mb-1" />
                      <span className="text-xs font-semibold text-gray-700">
                        {uploadingState.national_id
                          ? "Uploading..."
                          : "Upload National ID"}
                      </span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        disabled={uploadingState.national_id}
                        onChange={(e) =>
                          handleFileUpload("national_id", e.target.files?.[0])
                        }
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Store License / Registration Doc */}
              <div className="space-y-2 md:col-span-2 lg:col-span-3">
                <label className="text-xs font-semibold text-gray-700">
                  Business License / Store Certificate (Store Doc){" "}
                  <span className="text-red-500">*</span>
                </label>
                <div className="rounded-xl border border-dashed border-gray-300 p-4 text-center hover:border-[#0BBF5C] transition-colors bg-gray-50/50">
                  {formData.store_doc ? (
                    <div className="relative h-20 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm flex items-center justify-center p-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={formData.store_doc}
                        alt="Store Document"
                        className="h-full w-auto object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => handleChange("store_doc", "")}
                        className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white hover:bg-black"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center cursor-pointer py-1">
                      <UploadCloud className="h-6 w-6 text-gray-400 mb-1" />
                      <span className="text-xs font-semibold text-gray-700">
                        {uploadingState.store_doc
                          ? "Uploading..."
                          : "Upload Business License / Certificate"}
                      </span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        disabled={uploadingState.store_doc}
                        onChange={(e) =>
                          handleFileUpload("store_doc", e.target.files?.[0])
                        }
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* BOTTOM ACTION BAR */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
            <Link
              href="/dashboard/seller"
              className="rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting || isLoadingSeller}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0BBF5C] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#09a650] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isEditMode ? "Updating Restaurant..." : "Creating Restaurant..."}
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  {isEditMode ? "Update Restaurant" : "Create Restaurant"}
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function AddFoodSellerPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#0BBF5C]" />
        </div>
      }
    >
      <AddFoodSellerForm />
    </Suspense>
  );
}

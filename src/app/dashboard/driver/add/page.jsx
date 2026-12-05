"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  MapPin,
  Calendar,
  CheckCircle2,
  ShieldCheck,
  Car,
  Bike,
  Compass,
  Loader2,
  CarFront,
  Sparkles,
} from "lucide-react";
import {
  TextInput,
  NumberInput,
  SelectInput,
  ImageUpload,
  CountryCodePicker,
  Button,
} from "@/Components/ui";
import { createDriver } from "@/redux/driversActions";
import { apiCall } from "@/lib/apiCall";
import { hasAdminPermission } from "@/lib/adminPermissions";
import MapboxLocationPicker from "@/Components/MapboxLocationPicker";

function AddDriverForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useDispatch();

  const selectedModule = useSelector((state) => state.module?.selectedModule);
  const { isAuthenticated, profile } = useSelector((state) => state.user);
  const canManageDriver = hasAdminPermission(profile, "drivers:verify");
  const canChangeStatus = hasAdminPermission(profile, "drivers:block");

  // Single unified Add/Edit Driver form: determine initial role from 'from' or 'module' param
  const fromParam = searchParams.get("from") || searchParams.get("module") || "";
  const editId = searchParams.get("id");
  const isEditMode = Boolean(editId);
  const [isLoadingDriver, setIsLoadingDriver] = useState(false);

  const initialFood = fromParam === "driver" || fromParam === "food";
  const initialRide = fromParam === "transporter" || fromParam === "ride";

  // Checkbox states: Ride Driver and Food Delivery Driver (supports single role or both roles)
  const [isRideDriver, setIsRideDriver] = useState(
    initialFood ? false : true
  );
  const [isFoodDriver, setIsFoodDriver] = useState(
    initialRide ? false : true
  );

  const [vehicleTypes, setVehicleTypes] = useState([]);
  const [isLoadingVehicles, setIsLoadingVehicles] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Uploading states
  const [uploadingState, setUploadingState] = useState({
    image: false,
    vehicle_image: false,
    number_plate_image: false,
    dl_image: false,
    national_id: false,
    address_support_letter: false,
    background_check_document: false,
  });

  // Form Fields
  const [formData, setFormData] = useState({
    // Account & Personal Info
    username: "",
    countryCode: "+237",
    phone: "",
    email: "",
    password: "",
    dob: "",
    image: "",

    // Address & Geo Location (Default: Douala, Cameroon)
    address: "",
    country: "Cameroon",
    lat: "4.051056",
    lng: "9.767869",

    // Vehicle Info
    vehicle_type: "",
    vehicle_company: "",
    vehicle_model: "",
    vehicle_colour: "",
    vehicle_year: new Date().getFullYear().toString(),
    number_plate_no: "",
    vehicle_image: "",
    number_plate_image: "",

    // License & Compliance Docs
    dl_number: "",
    dl_image: "",
    national_id_no: "",
    national_id: "",
    sin_number: "",
    address_support_letter: "",
    background_check_document: "",

    // Status & Settings
    status: "VERIFIED",
  });

  // If in Edit Mode (id in URL), fetch driver details and populate form
  useEffect(() => {
    if (!editId) return;
    const fetchDriver = async () => {
      setIsLoadingDriver(true);
      try {
        const res = await apiCall({
          method: "GET",
          url: `/getProfileById/${editId}`,
        });
        const d = res?.data || res?.newresponse || res;
        if (d) {
          const vTypeId =
            typeof d.vehicle_type === "object"
              ? d.vehicle_type?._id
              : d.vehicle_type || "";

          const dRole = (d.role || "").toUpperCase();
          setIsRideDriver(dRole === "RIDEDRIVER" || Boolean(d.enableBothRoles));
          setIsFoodDriver(dRole === "DELIVERYRIDER" || Boolean(d.enableBothRoles));

          const rawDial =
            typeof d.countryCode === "object"
              ? d.countryCode?.dial || d.countryCode?.numeric
              : d.countryCode;
          let cleanDial = rawDial ? String(rawDial).replace(/^\+/, "").trim() : "";
          if (!cleanDial && d.phone) {
            const ph = String(d.phone).trim();
            if (ph.startsWith("+237") || ph.startsWith("237")) cleanDial = "237";
            else if (ph.startsWith("+225") || ph.startsWith("225")) cleanDial = "225";
          }
          if (!cleanDial) cleanDial = "237";
          const coords = d.location?.coordinates || [];

          setFormData({
            username: d.name || d.username || "",
            countryCode: `+${cleanDial}`,
            phone: d.phone || d.mobile || "",
            email: d.email || "",
            password: "",
            dob: d.dob ? String(d.dob).slice(0, 10) : "",
            image: d.image || "",
            address: d.address || "",
            country: d.country || (cleanDial === "225" ? "Côte d'Ivoire" : "Cameroon"),
            lat: coords[1] ? String(coords[1]) : "4.051056",
            lng: coords[0] ? String(coords[0]) : "9.767869",
            vehicle_type: vTypeId,
            vehicle_company: d.vehicle_company || "",
            vehicle_model: d.vehicle_model || "",
            vehicle_colour: d.vehicle_colour || "",
            vehicle_year: d.vehicle_year || new Date().getFullYear().toString(),
            number_plate_no: d.number_plate_no || "",
            vehicle_image: d.vehicle_image || "",
            number_plate_image: d.number_plate_image || "",
            dl_number: d.dl_number || "",
            dl_image: d.dl_image || "",
            national_id_no: d.national_id_no || "",
            national_id: d.national_id || "",
            sin_number: d.sin_number || "",
            address_support_letter: d.address_support_letter || "",
            background_check_document: d.background_check_document || "",
            status: (d.status || "VERIFIED").toUpperCase(),
          });
        }
      } catch (err) {
        console.error("Failed to load driver details:", err);
        toast.error("Failed to load driver details");
      } finally {
        setIsLoadingDriver(false);
      }
    };
    fetchDriver();
  }, [editId]);

  // Fetch available Vehicle Types (TRUCKTYPE) based on driver roles (Food vs Ride)
  useEffect(() => {
    const fetchVehicles = async () => {
      setIsLoadingVehicles(true);
      try {
        let query = "";
        if (isFoodDriver && !isRideDriver) {
          query = "?module=food";
        } else if (isRideDriver && !isFoodDriver) {
          query = "?module=ride";
        }
        const res = await apiCall({
          method: "GET",
          url: `/getalltrucktype${query}`,
        });
        const types = res?.data || res?.newresponse || [];
        const validTypes = Array.isArray(types) ? types : [];
        setVehicleTypes(validTypes);
        if (validTypes.length > 0) {
          setFormData((prev) => {
            const hasExisting = validTypes.some((t) => t._id === prev.vehicle_type);
            return hasExisting ? prev : { ...prev, vehicle_type: validTypes[0]._id };
          });
        }
      } catch (err) {
        console.error("Failed to fetch vehicle categories:", err);
      } finally {
        setIsLoadingVehicles(false);
      }
    };
    fetchVehicles();
  }, [isFoodDriver, isRideDriver]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canManageDriver) return;

    if (!isRideDriver && !isFoodDriver) {
      toast.error("Please select at least one driver role (Ride Driver or Food Delivery Driver)");
      return;
    }
    if (!formData.username.trim()) {
      toast.error("Please enter the driver's full name");
      return;
    }
    if (!formData.phone.trim()) {
      toast.error("Please enter a valid phone number");
      return;
    }

    // Email Validation: required & valid format
    const emailVal = formData.email.trim();
    if (!emailVal) {
      toast.error("Please enter the driver's email address");
      return;
    }
    const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!EMAIL_REGEX.test(emailVal)) {
      toast.error("Please enter a valid email address (e.g. driver@example.com)");
      return;
    }

    // Password Validation
    if (!isEditMode) {
      if (!formData.password || formData.password.length < 6) {
        toast.error("Password must be at least 6 characters long");
        return;
      }
    } else {
      if (formData.password && formData.password.trim().length > 0 && formData.password.trim().length < 6) {
        toast.error("Password must be at least 6 characters if you wish to change it");
        return;
      }
    }

    // Profile Photo Validation
    if (!formData.image) {
      toast.error("Please upload the driver's profile photo / avatar");
      return;
    }

    // Vehicle Details & Vehicle Document Uploads Validation
    if (!formData.vehicle_type) {
      toast.error("Please select a vehicle category / type");
      return;
    }
    if (!formData.number_plate_no.trim()) {
      toast.error("Please enter the vehicle number plate");
      return;
    }
    if (!formData.vehicle_image) {
      toast.error("Please upload the vehicle photo");
      return;
    }
    if (!formData.number_plate_image) {
      toast.error("Please upload the number plate document / photo");
      return;
    }

    // Legal & Compliance Document Uploads Validation
    if (!formData.dl_number.trim()) {
      toast.error("Please enter the driver license number");
      return;
    }
    if (!formData.dl_image) {
      toast.error("Please upload the driving license document");
      return;
    }
    if (!formData.national_id_no.trim()) {
      toast.error("Please enter the national ID / passport number");
      return;
    }
    if (!formData.national_id) {
      toast.error("Please upload the national ID / passport document");
      return;
    }
    if (!formData.address_support_letter) {
      toast.error("Please upload proof of address / utility document");
      return;
    }

    setIsSubmitting(true);
    try {
      // Role mapping:
      // Both selected: targetRole = "RIDEDRIVER", enableBothRoles = true (creates both RIDEDRIVER and DELIVERYRIDER)
      // Only ride: targetRole = "RIDEDRIVER", enableBothRoles = false
      // Only food: targetRole = "DELIVERYRIDER", enableBothRoles = false
      const targetRole = isRideDriver ? "RIDEDRIVER" : "DELIVERYRIDER";
      const enableBoth = Boolean(isRideDriver && isFoodDriver);

      const rawDial =
        typeof formData.countryCode === "object"
          ? formData.countryCode?.dial || formData.countryCode?.numeric
          : formData.countryCode;
      const cleanDial = rawDial ? String(rawDial).replace(/^\+/, "").trim() : "237";
      const dialCode = `+${cleanDial || "237"}`;

      const payload = {
        role: targetRole,
        enableBothRoles: enableBoth,
        username: formData.username.trim(),
        countryCode: dialCode,
        phone: formData.phone.trim(),
        email: formData.email.trim() ? formData.email.trim().toLowerCase() : undefined,
        dob: formData.dob || undefined,
        image: formData.image || undefined,

        address: formData.address.trim() || undefined,
        country: formData.country.trim() || (dialCode === "+237" ? "Cameroon" : dialCode === "+225" ? "Côte d'Ivoire" : "Cameroon"),
        location: {
          type: "Point",
          coordinates: [
            parseFloat(formData.lng) || 9.767869,
            parseFloat(formData.lat) || 4.051056,
          ],
        },

        vehicle_type: formData.vehicle_type || undefined,
        vehicle_company: formData.vehicle_company.trim() || undefined,
        vehicle_model: formData.vehicle_model.trim() || undefined,
        vehicle_colour: formData.vehicle_colour.trim() || undefined,
        vehicle_year: formData.vehicle_year || undefined,
        number_plate_no: formData.number_plate_no.trim() || undefined,
        vehicle_image: formData.vehicle_image || undefined,
        number_plate_image: formData.number_plate_image || undefined,

        dl_number: formData.dl_number.trim() || undefined,
        dl_image: formData.dl_image || undefined,
        national_id_no: formData.national_id_no.trim() || undefined,
        national_id: formData.national_id || undefined,
        sin_number: formData.sin_number.trim() || undefined,
        address_support_letter: formData.address_support_letter || undefined,
        background_check_document: formData.background_check_document || undefined,

        status: canChangeStatus ? formData.status : isEditMode ? undefined : "VERIFIED",
      };

      if (formData.password && formData.password.trim().length >= 6) {
        payload.password = formData.password.trim();
      }

      if (isEditMode) {
        await apiCall({
          method: "PUT",
          url: `/admin/profile/${editId}`,
          data: payload,
        });
        toast.success("Driver updated successfully!");
      } else {
        await dispatch(createDriver(payload));
      }

      if (fromParam === "driver" || (!isRideDriver && isFoodDriver)) {
        router.push("/dashboard/driver");
      } else {
        router.push("/dashboard/transporter");
      }
    } catch (error) {
      console.error("Save driver failed:", error);
      toast.error(error.message || "Failed to save driver details");
    } finally {
      setIsSubmitting(false);
    }
  };

  const backLink =
    fromParam === "driver" ? "/dashboard/driver" : "/dashboard/transporter";

  const vehicleTypeOptions = [
    { value: "", label: "Select vehicle category..." },
    ...vehicleTypes.map((vt) => {
      const modTag = vt.module === "food" ? " [Food Delivery]" : vt.module === "both" ? " [Shared]" : "";
      return {
        value: vt._id,
        label: `${vt.name}${modTag} (${vt.maxPassengers || 4} passengers • ${vt.ratePerKm || 0} FCFA/km)`,
      };
    }),
  ];

  const statusOptions = [
    { value: "VERIFIED", label: "VERIFIED (Active - Ready for trips)" },
    { value: "PENDING", label: "PENDING (Documents under review)" },
    { value: "SUSPENDED", label: "SUSPENDED (Temporarily disabled)" },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* TOP HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-gray-100 pb-5">
        <div>
          <Link
            href={backLink}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors mb-2"
          >
            <ArrowLeft className="h-4 w-4" /> Back to{" "}
            {fromParam === "driver" ? "Food Delivery Drivers" : "Ride Drivers"}
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
              {isEditMode ? "Edit Driver" : "Add Driver"}
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {isEditMode
              ? "Update driver account credentials, vehicle information, documents, and service roles."
              : "Register and onboard a new driver. Choose Ride Driver (RIDEDRIVER), Food Delivery Driver (DELIVERYRIDER), or assign both service roles."}
          </p>
        </div>

        {/* ACTIVE ROLE SUMMARY BADGE */}
        <div className="flex items-center gap-2">
          {isRideDriver && isFoodDriver ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              Dual Role: Ride Driver (RIDEDRIVER) + Food Delivery (DELIVERYRIDER)
            </span>
          ) : isRideDriver ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-800 shadow-2xs">
              <Car className="h-3.5 w-3.5 text-blue-600" />
              Single Role: Ride Driver (RIDEDRIVER)
            </span>
          ) : isFoodDriver ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 shadow-2xs">
              <Bike className="h-3.5 w-3.5 text-amber-600" />
              Single Role: Food Delivery Driver (DELIVERYRIDER)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-800 shadow-2xs">
              Please select at least one role below
            </span>
          )}
        </div>
      </div>

      {isLoadingDriver ? (
        <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-gray-100 bg-white p-12 shadow-sm">
          <Loader2 className="h-8 w-8 animate-spin text-[#0BBF5C]" />
          <span className="mt-3 text-sm font-medium text-gray-600">Loading driver details...</span>
        </div>
      ) : (
      <form onSubmit={handleSubmit} className="space-y-8">
        {/* DRIVER SERVICE ROLES SELECTION */}
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#0BBF5C]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">Driver Service Roles</h2>
                <p className="text-xs text-gray-500">
                  Select whether this driver will operate Ride trips, Food delivery orders, or both roles simultaneously.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsRideDriver(true);
                  setIsFoodDriver(true);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                  isRideDriver && isFoodDriver
                    ? "bg-[#0BBF5C] text-white shadow-xs"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                Both Roles
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Checkbox 1: Ride Driver */}
            <div
              onClick={() => {
                const next = !isRideDriver;
                if (!next && !isFoodDriver) {
                  toast.warning("Driver must have at least one active role");
                  return;
                }
                setIsRideDriver(next);
              }}
              className={`relative flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                isRideDriver
                  ? "border-[#0BBF5C] bg-emerald-50/40 ring-1 ring-[#0BBF5C]/30 shadow-xs"
                  : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/60"
              }`}
            >
              <input
                type="checkbox"
                checked={isRideDriver}
                onChange={() => {}}
                className="h-4 w-4 rounded border-gray-300 text-[#0BBF5C] focus:ring-[#0BBF5C] mt-1 pointer-events-none"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 shrink-0">
                    <Car className="h-4 w-4" />
                  </div>
                  <span className="font-bold text-sm text-gray-900">Ride Driver</span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    RIDEDRIVER
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">
                  Can accept and fulfill passenger ride bookings, cab requests, and private taxi trips.
                </p>
              </div>
            </div>

            {/* Checkbox 2: Food Delivery Driver */}
            <div
              onClick={() => {
                const next = !isFoodDriver;
                if (!next && !isRideDriver) {
                  toast.warning("Driver must have at least one active role");
                  return;
                }
                setIsFoodDriver(next);
              }}
              className={`relative flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                isFoodDriver
                  ? "border-[#0BBF5C] bg-emerald-50/40 ring-1 ring-[#0BBF5C]/30 shadow-xs"
                  : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/60"
              }`}
            >
              <input
                type="checkbox"
                checked={isFoodDriver}
                onChange={() => {}}
                className="h-4 w-4 rounded border-gray-300 text-[#0BBF5C] focus:ring-[#0BBF5C] mt-1 pointer-events-none"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-700 shrink-0">
                    <Bike className="h-4 w-4" />
                  </div>
                  <span className="font-bold text-sm text-gray-900">Food Delivery Driver</span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    DELIVERYRIDER
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">
                  Can receive and deliver restaurant meal orders, food items, and express delivery packages.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 1: PERSONAL & ACCOUNT INFO */}
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5 border-b border-gray-100 pb-4 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#0BBF5C]">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Driver Account & Personal Details</h2>
              <p className="text-xs text-gray-500">Contact information, login credentials, and profile image</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* Full Name */}
            <TextInput
              label="Full Name"
              required
              placeholder="e.g. Jean Kouassi"
              value={formData.username}
              onChange={(e) => handleChange("username", e.target.value)}
              icon={User}
            />

            {/* Phone Number with Country Code */}
            <div className="space-y-1.5">
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-medium text-gray-800">
                  Mobile Number <span className="text-rose-500">*</span>
                </label>
              </div>
              <div className="flex gap-2">
                <div className="w-28 shrink-0">
                  <CountryCodePicker
                    value={formData.countryCode}
                    onChange={(code) => {
                      const dial = typeof code === "object" ? code?.dial || code?.numeric : code;
                      const countryName = typeof code === "object" ? code?.name : "";
                      const clean = dial ? String(dial).replace(/^\+/, "").trim() : "237";
                      setFormData((prev) => ({
                        ...prev,
                        countryCode: `+${clean}`,
                        ...(clean === "237" ? { country: "Cameroon" } : clean === "225" ? { country: "Côte d'Ivoire" } : (countryName && !prev.country ? { country: countryName } : {})),
                      }));
                    }}
                  />
                </div>
                <div className="flex-1">
                  <TextInput
                    placeholder="670809101"
                    value={formData.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    icon={Phone}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Email Address */}
            <TextInput
              label="Email Address"
              type="email"
              required
              placeholder="e.g. driver@example.com"
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
              icon={Mail}
            />

            {/* Password */}
            <TextInput
              label={isEditMode ? "Account Password (Optional)" : "Temporary Password"}
              type={showPassword ? "text" : "password"}
              required={!isEditMode}
              placeholder={isEditMode ? "Leave blank to keep existing password" : "At least 6 characters"}
              value={formData.password}
              onChange={(e) => handleChange("password", e.target.value)}
              icon={Lock}
              rightIcon={showPassword ? EyeOff : Eye}
              onRightIconClick={() => setShowPassword(!showPassword)}
              helperText={isEditMode ? "Leave empty if not changing password" : "At least 6 characters"}
            />

            {/* Date of Birth */}
            <TextInput
              label="Date of Birth"
              type="date"
              value={formData.dob}
              onChange={(e) => handleChange("dob", e.target.value)}
              icon={Calendar}
            />

            {/* Driver Profile Image Upload */}
            <ImageUpload
              label="Driver Avatar / Photo"
              required
              value={formData.image}
              onChange={(file) => handleFileUpload("image", file)}
              onRemove={() => handleChange("image", "")}
              helperText={uploadingState.image ? "Uploading..." : "PNG, JPG up to 10MB"}
              disabled={uploadingState.image}
              previewHeight="h-20"
            />
          </div>
        </div>

        {/* SECTION 2: OPERATING LOCATION & ADDRESS */}
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5 border-b border-gray-100 pb-4 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Base Location & Operational Area</h2>
              <p className="text-xs text-gray-500">
                Driver address and geographic coordinates for ride dispatch & nearby orders
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <TextInput
              label="Street / City Address"
              placeholder="e.g. Akwa Commercial District, Douala"
              value={formData.address}
              onChange={(e) => handleChange("address", e.target.value)}
              icon={MapPin}
            />

            <TextInput
              label="Country"
              placeholder="Cameroon"
              value={formData.country}
              onChange={(e) => handleChange("country", e.target.value)}
              icon={Compass}
            />

            {/* Mapbox Location Picker */}
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-gray-800">
                Pin Base Location on Map (Latitude / Longitude)
              </label>
              <MapboxLocationPicker
                lat={parseFloat(formData.lat) || 4.051056}
                lng={parseFloat(formData.lng) || 9.767869}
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
                    } else if (detectedCountry === "CI") {
                      next.countryCode = "+225";
                      next.country = "Côte d'Ivoire";
                    } else if (detectedCountryName) {
                      next.country = detectedCountryName;
                    }
                    return next;
                  });
                }}
              />
            </div>
          </div>
        </div>

        {/* SECTION 3: VEHICLE INFORMATION */}
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5 border-b border-gray-100 pb-4 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <CarFront className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Vehicle Specification & Credentials</h2>
              <p className="text-xs text-gray-500">
                Category, company, license plate number, and vehicle photographs
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* Vehicle Category (TRUCKTYPE) */}
            <SelectInput
              label="Vehicle Category / Type"
              required
              value={formData.vehicle_type}
              onChange={(e) => handleChange("vehicle_type", e.target.value)}
              options={vehicleTypeOptions}
              placeholder="Select category..."
            />

            {/* Vehicle Brand / Make */}
            <TextInput
              label="Make / Company"
              placeholder="e.g. Toyota / Yamaha / Honda"
              value={formData.vehicle_company}
              onChange={(e) => handleChange("vehicle_company", e.target.value)}
            />

            {/* Vehicle Model */}
            <TextInput
              label="Vehicle Model"
              placeholder="e.g. Corolla / Yaris / NMAX"
              value={formData.vehicle_model}
              onChange={(e) => handleChange("vehicle_model", e.target.value)}
            />

            {/* Vehicle Color */}
            <TextInput
              label="Color"
              placeholder="e.g. White / Yellow / Black"
              value={formData.vehicle_colour}
              onChange={(e) => handleChange("vehicle_colour", e.target.value)}
            />

            {/* Manufacturing Year */}
            <NumberInput
              label="Model Year"
              min="1990"
              max={new Date().getFullYear() + 1}
              placeholder="2022"
              value={formData.vehicle_year}
              onChange={(e) => handleChange("vehicle_year", e.target.value)}
            />

            {/* Plate Number */}
            <TextInput
              label="Number Plate"
              required
              placeholder="e.g. 1234-AB-01"
              value={formData.number_plate_no}
              onChange={(e) => handleChange("number_plate_no", e.target.value)}
              inputClassName="font-mono uppercase"
            />

            {/* Vehicle Image Upload */}
            <ImageUpload
              label="Vehicle Photo"
              required
              value={formData.vehicle_image}
              onChange={(file) => handleFileUpload("vehicle_image", file)}
              onRemove={() => handleChange("vehicle_image", "")}
              helperText={uploadingState.vehicle_image ? "Uploading..." : "PNG, JPG up to 10MB"}
              disabled={uploadingState.vehicle_image}
              previewHeight="h-24"
            />

            {/* Number Plate Photo Upload */}
            <ImageUpload
              label="Plate Photo / Document"
              required
              value={formData.number_plate_image}
              onChange={(file) => handleFileUpload("number_plate_image", file)}
              onRemove={() => handleChange("number_plate_image", "")}
              helperText={uploadingState.number_plate_image ? "Uploading..." : "PNG, JPG up to 10MB"}
              disabled={uploadingState.number_plate_image}
              previewHeight="h-24"
            />
          </div>
        </div>

        {/* SECTION 4: DRIVER LICENSE & LEGAL COMPLIANCE */}
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5 border-b border-gray-100 pb-4 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Legal Documents & Compliance</h2>
              <p className="text-xs text-gray-500">
                Driver license, national ID / passport, and verification records
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <TextInput
              label="Driver License Number"
              required
              placeholder="e.g. DL-987654321"
              value={formData.dl_number}
              onChange={(e) => handleChange("dl_number", e.target.value)}
            />

            <TextInput
              label="National ID / Passport Number"
              required
              placeholder="e.g. C0123456789"
              value={formData.national_id_no}
              onChange={(e) => handleChange("national_id_no", e.target.value)}
            />

            <TextInput
              label="Insurance / SIN Number"
              placeholder="e.g. INS-45892"
              value={formData.sin_number}
              onChange={(e) => handleChange("sin_number", e.target.value)}
            />

            {/* DL Document Upload */}
            <ImageUpload
              label="Driving License Document"
              required
              value={formData.dl_image}
              onChange={(file) => handleFileUpload("dl_image", file)}
              onRemove={() => handleChange("dl_image", "")}
              helperText={uploadingState.dl_image ? "Uploading..." : "Front/Back of Driver License"}
              disabled={uploadingState.dl_image}
              previewHeight="h-24"
            />

            {/* National ID Document Upload */}
            <ImageUpload
              label="National ID Card / Passport"
              required
              value={formData.national_id}
              onChange={(file) => handleFileUpload("national_id", file)}
              onRemove={() => handleChange("national_id", "")}
              helperText={uploadingState.national_id ? "Uploading..." : "Official Government ID"}
              disabled={uploadingState.national_id}
              previewHeight="h-24"
            />

            {/* Address Proof Upload */}
            <ImageUpload
              label="Proof of Address / Utility"
              required
              value={formData.address_support_letter}
              onChange={(file) => handleFileUpload("address_support_letter", file)}
              onRemove={() => handleChange("address_support_letter", "")}
              helperText={uploadingState.address_support_letter ? "Uploading..." : "Utility bill or certificate"}
              disabled={uploadingState.address_support_letter}
              previewHeight="h-24"
            />
          </div>
        </div>

        {/* SECTION 5: ACCOUNT VERIFICATION STATUS */}
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5 border-b border-gray-100 pb-4 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#0BBF5C]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Account Verification Status</h2>
              <p className="text-xs text-gray-500">Initial verification state for trip dispatch and order assignments</p>
            </div>
          </div>

          <div className="max-w-md">
            <SelectInput
              label="Verification Status"
              value={formData.status}
              onChange={(e) => handleChange("status", e.target.value)}
              options={statusOptions}
              disabled={!canManageDriver || !canChangeStatus}
            />
          </div>
        </div>

        {/* BOTTOM ACTION BAR */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
          <Button
            variant="secondary"
            onClick={() => router.push(backLink)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!canManageDriver}
            loading={isSubmitting}
            icon={CheckCircle2}
          >
            {!canManageDriver ? "Save · Not allowed" : isEditMode ? "Update Driver" : "Create & Verify Driver"}
          </Button>
        </div>
      </form>
      )}
    </div>
  );
}

export default function AddDriverPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#0BBF5C]" />
        </div>
      }
    >
      <AddDriverForm />
    </Suspense>
  );
}

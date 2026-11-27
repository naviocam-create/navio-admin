"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  CarFront,
  Soup,
  History,
  Save,
  ReceiptText,
  Truck,
  Sparkles,
  Info,
  MapPin,
  Gauge,
  Calculator,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  updateTaxRate,
  updateDeliveryFee,
  getTaxRate,
} from "@/redux/taxAction";
import {
  PageHeader,
  ToggleSwitch,
  NumberInput,
  Button,
  Tabs,
} from "@/Components/ui";
import { CURRENCY_SIGN } from "@/utils/constants";
import currencySign from "@/utils/currencySign";

const TAX_PRESETS = [5, 10, 12, 15];
const DELIVERY_FEE_PRESETS = [0, 20, 30, 40, 50, 100, 200, 500];
const PER_KM_PRESETS = [25, 50, 75, 100, 150, 200];
const BASE_FEE_PRESETS = [0, 50, 100, 200, 500];
const BASE_KM_PRESETS = [0, 1, 2, 3, 5];
const MIN_AMOUNT_PRESETS = [299, 499, 500, 699, 999, 1500];

const MODULES = [
  {
    key: "rideOnlineTax",
    module: "ride",
    title: "Ride Hailing Tax",
    subtitle: "Transport fares, surge fees & mileage rates",
    icon: CarFront,
    iconWrap: "border-emerald-100 bg-emerald-50 text-emerald-700",
    scope: "Effective across all city zones",
    tagIcon: CarFront,
    tag: "Per Fare",
  },
  {
    key: "foodTaxRate",
    module: "food",
    title: "Food Delivery Tax",
    subtitle: "Restaurant orders & kitchen service fees",
    icon: Soup,
    iconWrap: "border-amber-100 bg-amber-50 text-orange-600",
    scope: "Effective across all registered kitchens",
    tagIcon: ReceiptText,
    tag: "Itemized",
  },
];

export default function TaxPage() {
  const [activeTab, setActiveTab] = useState("tax");
  const [taxInput, settaxInput] = useState({
    foodTaxRate: "",
    rideOnlineTax: "",
    deliveryFeeType: "fixed",
    deliveryFeeEnabled: true,
    deliveryFee: 40,
    deliveryFeePerKm: 50,
    baseDeliveryFee: 0,
    baseDeliveryDistanceKm: 0,
    freeDeliveryMinimumAmount: 499,
  });
  const [isLoading, setIsLoading] = useState(false);
  const lastRate = useRef({});

  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.user);
  const { taxlist } = useSelector((state) => state.taxSlice);
  const selectedModule = useSelector((state) => state.module?.selectedModule);

  const currentModuleType =
    selectedModule?.type ||
    (typeof window !== "undefined"
      ? (() => {
          try {
            return JSON.parse(localStorage.getItem("selectedModule") || "{}")?.type;
          } catch (e) {
            return null;
          }
        })()
      : null);

  // Delivery fee is only for food module. If module is ride, delivery tab is hidden.
  const canViewDelivery = !currentModuleType || currentModuleType === "food";

  const visibleModules = MODULES.filter((m) => {
    if (!currentModuleType) return true;
    return m.module === currentModuleType;
  });

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/");
    }
    dispatch(getTaxRate());
  }, [isAuthenticated, router, dispatch]);

  useEffect(() => {
    if (taxlist) {
      settaxInput({
        foodTaxRate: taxlist.foodTaxRate ?? "",
        rideOnlineTax: taxlist.rideOnlineTax ?? "",
        deliveryFeeType: taxlist.deliveryFeeType || "fixed",
        deliveryFeeEnabled:
          taxlist.deliveryFeeEnabled !== undefined
            ? Boolean(taxlist.deliveryFeeEnabled)
            : true,
        deliveryFee:
          taxlist.deliveryFee !== undefined ? Number(taxlist.deliveryFee) : 40,
        deliveryFeePerKm:
          taxlist.deliveryFeePerKm !== undefined ? Number(taxlist.deliveryFeePerKm) : 50,
        baseDeliveryFee:
          taxlist.baseDeliveryFee !== undefined ? Number(taxlist.baseDeliveryFee) : 0,
        baseDeliveryDistanceKm:
          taxlist.baseDeliveryDistanceKm !== undefined ? Number(taxlist.baseDeliveryDistanceKm) : 0,
        freeDeliveryMinimumAmount:
          taxlist.freeDeliveryMinimumAmount !== undefined
            ? Number(taxlist.freeDeliveryMinimumAmount)
            : 499,
      });
    }
  }, [taxlist]);

  // If active tab was delivery but module switched to ride, redirect back to tax
  useEffect(() => {
    if (!canViewDelivery && activeTab === "delivery") {
      setActiveTab("tax");
    }
  }, [canViewDelivery, activeTab]);

  const setRate = (key, value) => {
    if (Number(value) > 0) lastRate.current[key] = value;
    settaxInput((prev) => ({ ...prev, [key]: value }));
  };

  const toggleModule = (key, on) => {
    if (on) {
      setRate(key, lastRate.current[key] || taxlist?.[key] || 10);
    } else {
      if (Number(taxInput?.[key]) > 0) lastRate.current[key] = taxInput[key];
      settaxInput((prev) => ({ ...prev, [key]: 0 }));
    }
  };

  const isTaxDirty = visibleModules.some(
    (m) => String(taxInput?.[m.key] ?? "") !== String(taxlist?.[m.key] ?? "")
  );

  const isDeliveryDirty =
    Boolean(taxInput.deliveryFeeEnabled) !==
      Boolean(taxlist?.deliveryFeeEnabled ?? true) ||
    String(taxInput.deliveryFeeType || "fixed") !==
      String(taxlist?.deliveryFeeType || "fixed") ||
    String(taxInput.deliveryFee) !==
      String(taxlist?.deliveryFee !== undefined ? taxlist.deliveryFee : 40) ||
    String(taxInput.deliveryFeePerKm) !==
      String(taxlist?.deliveryFeePerKm !== undefined ? taxlist.deliveryFeePerKm : 50) ||
    String(taxInput.baseDeliveryFee) !==
      String(taxlist?.baseDeliveryFee !== undefined ? taxlist.baseDeliveryFee : 0) ||
    String(taxInput.baseDeliveryDistanceKm) !==
      String(taxlist?.baseDeliveryDistanceKm !== undefined ? taxlist.baseDeliveryDistanceKm : 0) ||
    String(taxInput.freeDeliveryMinimumAmount) !==
      String(taxlist?.freeDeliveryMinimumAmount !== undefined ? taxlist.freeDeliveryMinimumAmount : 499);

  const isDirty = activeTab === "delivery" ? isDeliveryDirty : isTaxDirty;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (activeTab === "delivery") {
      const fee = Number(taxInput.deliveryFee);
      const feePerKm = Number(taxInput.deliveryFeePerKm);
      const baseFee = Number(taxInput.baseDeliveryFee || 0);
      const baseKm =
        taxInput.baseDeliveryDistanceKm === "" ||
        taxInput.baseDeliveryDistanceKm === null ||
        taxInput.baseDeliveryDistanceKm === undefined
          ? 0
          : Number(taxInput.baseDeliveryDistanceKm);
      const minAmount = Number(taxInput.freeDeliveryMinimumAmount);

      if (taxInput.deliveryFeeType === "fixed" && (isNaN(fee) || fee < 0)) {
        toast.error("Delivery fee cannot be negative");
        return;
      }
      if (taxInput.deliveryFeeType === "per_km") {
        if (isNaN(feePerKm) || feePerKm < 0) {
          toast.error("Per km rate cannot be negative");
          return;
        }
        if (isNaN(baseFee) || baseFee < 0) {
          toast.error("Base delivery fee cannot be negative");
          return;
        }
        // Base distance is optional / not required; only validate if negative
        if (!isNaN(baseKm) && baseKm < 0) {
          toast.error("Base distance cannot be negative");
          return;
        }
      }
      if (isNaN(minAmount) || minAmount < 0) {
        toast.error("Free delivery minimum amount cannot be negative");
        return;
      }

      setIsLoading(true);
      try {
        const payload = {
          enabled: Boolean(taxInput.deliveryFeeEnabled),
          deliveryFeeType: taxInput.deliveryFeeType || "fixed",
          deliveryFee: fee,
          deliveryFeePerKm: feePerKm,
          baseDeliveryFee: baseFee,
          baseDeliveryDistanceKm: baseKm,
          freeDeliveryMinimumAmount: minAmount,
        };
        const res = await dispatch(updateDeliveryFee(payload));
        if (res?.status || res?.success || res?.data) {
          toast.success(res?.message || res?.data?.message || "Delivery fee updated successfully!");
        }
      } catch (error) {
        console.error("Save delivery fee failed", error);
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // Tax tab: Save ONLY tax rates
    setIsLoading(true);
    try {
      const payload = {
        foodTaxRate: Number(taxInput.foodTaxRate || 0),
        rideOnlineTax: Number(taxInput.rideOnlineTax || 0),
      };
      const res = await dispatch(updateTaxRate(payload));
      if (res?.status || res?.data) {
        toast.success(res?.data?.message || res?.message || "Tax Rates updated successfully!");
      }
    } catch (error) {
      console.error("Save tax rates failed", error);
    } finally {
      setIsLoading(false);
    }
  };

  const updatedAt = taxlist?.updatedAt
    ? new Date(taxlist.updatedAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  const tabOptions = [
    { key: "tax", label: "Tax Rates" },
    ...(canViewDelivery ? [{ key: "delivery", label: "Delivery Fee (Food)" }] : []),
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PageHeader
        title="Settings & Pricing Configuration"
        subtitle="Manage global tax rates and food delivery fee rules applied dynamically at checkout"
        badge="Live In Checkout"
        actions={
          updatedAt && (
            <span className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-medium text-gray-600">
              <History className="h-3.5 w-3.5 text-gray-500" />
              Last updated: <span className="font-semibold text-gray-800">{updatedAt}</span>
            </span>
          )
        }
      />

      {/* Role / Module aware Sub-Tabs */}
      {canViewDelivery && (
        <div className="flex items-center justify-between border-b border-gray-200 pb-3">
          <Tabs
            tabs={tabOptions}
            activeTab={activeTab}
            onChange={(key) => setActiveTab(key)}
          />
          <span className="text-xs text-gray-500 hidden sm:inline">
            Role scope: <span className="font-semibold text-gray-800 capitalize">{currentModuleType || "Global Admin"}</span>
          </span>
        </div>
      )}

      {/* TAB 1: TAX RATES */}
      {activeTab === "tax" && (
        <div
          className={`grid grid-cols-1 items-start gap-6 ${
            visibleModules.length > 1 ? "lg:grid-cols-2" : "max-w-2xl"
          }`}
        >
          {visibleModules.map((m) => {
            const raw = taxInput?.[m.key];
            const rate = raw === "" || raw == null ? "" : raw;
            const enabled = Number(rate) > 0;
            const TagIcon = m.tagIcon;

            return (
              <div
                key={m.key}
                className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`flex h-12 w-12 items-center justify-center rounded-xl border ${m.iconWrap}`}
                    >
                      <m.icon className="h-6 w-6" />
                    </span>
                    <div>
                      <h2 className="text-lg font-bold tracking-tight text-gray-900">
                        {m.title}
                      </h2>
                      <p className="text-xs text-gray-500">{m.subtitle}</p>
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={enabled}
                    onChange={(on) => toggleModule(m.key, on)}
                    size="md"
                  />
                </div>

                <div className="mt-6">
                  <NumberInput
                    label="Calculated Percentage"
                    min="0"
                    step="any"
                    required
                    value={rate}
                    onChange={(e) => setRate(m.key, e.target.value)}
                    suffix="%"
                    placeholder="0.00"
                    inputClassName="text-lg font-semibold"
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-gray-500">Quick Presets:</span>
                  {TAX_PRESETS.map((p) => {
                    const active = Number(rate) === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setRate(m.key, p)}
                        className={`cursor-pointer rounded-lg border px-3 py-1 text-xs font-semibold transition-all ${
                          active
                            ? "border-[#0BBF5C] bg-[#0BBF5C]/10 text-[#0BBF5C]"
                            : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        {p}%
                      </button>
                    );
                  })}
                </div>

                {enabled && (
                  <p className="mt-3 text-[11px] text-gray-500">
                    Currency example: On a <span className="font-semibold text-gray-800">{currencySign(1000)}</span> order, tax is <span className="font-semibold text-emerald-600">{currencySign((1000 * Number(rate || 0)) / 100)}</span>.
                  </p>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-4 text-xs">
                  <span className="inline-flex items-center gap-2 text-gray-700">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        enabled ? "bg-emerald-500" : "bg-gray-300"
                      }`}
                    />
                    {enabled ? (
                      <>
                        Active rate:{" "}
                        <span className="font-semibold text-gray-900">{Number(rate)}%</span>
                        <span className="text-gray-300">•</span> {m.scope}
                      </>
                    ) : (
                      <span className="text-gray-400">Tax disabled for this module</span>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0BBF5C]">
                    <TagIcon className="h-3.5 w-3.5" /> {m.tag}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: DELIVERY FEE CONFIGURATION (ONLY FOR FOOD) */}
      {activeTab === "delivery" && canViewDelivery && (
        <div className="max-w-3xl space-y-6">
          <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
            {/* Header with Enable/Disable Toggle */}
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-5">
              <div className="flex items-center gap-3.5">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-[#0BBF5C]">
                  <Truck className="h-6 w-6" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold tracking-tight text-gray-900">
                      Food Delivery Fee Configuration
                    </h2>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      Food Ordering Only
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    Set standard delivery fee and minimum subtotal in currency ({CURRENCY_SIGN.trim()}) required for automatic free delivery.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-gray-600">
                  {taxInput.deliveryFeeEnabled ? "Enabled" : "Disabled"}
                </span>
                <ToggleSwitch
                  checked={Boolean(taxInput.deliveryFeeEnabled)}
                  onChange={(checked) =>
                    settaxInput((prev) => ({ ...prev, deliveryFeeEnabled: checked }))
                  }
                  size="md"
                />
              </div>
            </div>

            {/* Mode Switcher: Fixed Delivery Fee vs Per-KM Distance Rate */}
            <div className="mt-6 border-b border-gray-100 pb-5">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2.5">
                Delivery Fee Model
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => settaxInput((prev) => ({ ...prev, deliveryFeeType: "fixed" }))}
                  className={`relative flex items-start gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                    taxInput.deliveryFeeType === "fixed"
                      ? "border-[#0BBF5C] bg-[#0BBF5C]/5 ring-2 ring-[#0BBF5C]/20 shadow-sm"
                      : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/50"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      taxInput.deliveryFeeType === "fixed"
                        ? "border-[#0BBF5C] bg-[#0BBF5C]"
                        : "border-gray-300 bg-white"
                    }`}
                  >
                    {taxInput.deliveryFeeType === "fixed" && (
                      <div className="h-1.5 w-1.5 rounded-full bg-white" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-gray-900">
                      <ReceiptText className="h-4 w-4 text-[#0BBF5C]" />
                      Fixed Delivery Fee
                    </div>
                    <div className="text-xs text-gray-500 mt-1 leading-relaxed">
                      Charge a flat, fixed fee for all deliveries regardless of distance.
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => settaxInput((prev) => ({ ...prev, deliveryFeeType: "per_km" }))}
                  className={`relative flex items-start gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                    taxInput.deliveryFeeType === "per_km"
                      ? "border-[#0BBF5C] bg-[#0BBF5C]/5 ring-2 ring-[#0BBF5C]/20 shadow-sm"
                      : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/50"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      taxInput.deliveryFeeType === "per_km"
                        ? "border-[#0BBF5C] bg-[#0BBF5C]"
                        : "border-gray-300 bg-white"
                    }`}
                  >
                    {taxInput.deliveryFeeType === "per_km" && (
                      <div className="h-1.5 w-1.5 rounded-full bg-white" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-gray-900">
                      <MapPin className="h-4 w-4 text-[#0BBF5C]" />
                      Per-KM Distance Rate
                    </div>
                    <div className="text-xs text-gray-500 mt-1 leading-relaxed">
                      Calculate delivery fee dynamically based on real distance (km) between restaurant & customer.
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* FORM FIELDS DEPENDING ON MODE */}
            {taxInput.deliveryFeeType === "fixed" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                {/* Field 1: Standard Delivery Fee */}
                <div className="space-y-3">
                  <NumberInput
                    label={`Fixed Delivery Fee (${CURRENCY_SIGN.trim()})`}
                    min="0"
                    step="any"
                    required
                    suffix={CURRENCY_SIGN.trim()}
                    value={taxInput.deliveryFee}
                    onChange={(e) =>
                      settaxInput((prev) => ({
                        ...prev,
                        deliveryFee: e.target.value,
                      }))
                    }
                    placeholder="40"
                    inputClassName="text-lg font-semibold"
                  />

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] font-medium text-gray-500">Presets:</span>
                    {DELIVERY_FEE_PRESETS.map((fee) => (
                      <button
                        key={fee}
                        type="button"
                        onClick={() =>
                          settaxInput((prev) => ({ ...prev, deliveryFee: fee }))
                        }
                        className={`cursor-pointer rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-all ${
                          Number(taxInput.deliveryFee) === fee
                            ? "border-[#0BBF5C] bg-[#0BBF5C]/10 text-[#0BBF5C]"
                            : "border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        {fee === 0 ? "Free (0)" : `${CURRENCY_SIGN.trim()} ${fee}`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Field 2: Free Delivery Minimum Order Amount */}
                <div className="space-y-3">
                  <NumberInput
                    label={`Minimum Order for Free Delivery (${CURRENCY_SIGN.trim()})`}
                    min="0"
                    step="any"
                    required
                    suffix={CURRENCY_SIGN.trim()}
                    value={taxInput.freeDeliveryMinimumAmount}
                    onChange={(e) =>
                      settaxInput((prev) => ({
                        ...prev,
                        freeDeliveryMinimumAmount: e.target.value,
                      }))
                    }
                    placeholder="499"
                    inputClassName="text-lg font-semibold"
                  />

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] font-medium text-gray-500">Presets:</span>
                    {MIN_AMOUNT_PRESETS.map((minVal) => (
                      <button
                        key={minVal}
                        type="button"
                        onClick={() =>
                          settaxInput((prev) => ({
                            ...prev,
                            freeDeliveryMinimumAmount: minVal,
                          }))
                        }
                        className={`cursor-pointer rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-all ${
                          Number(taxInput.freeDeliveryMinimumAmount) === minVal
                            ? "border-[#0BBF5C] bg-[#0BBF5C]/10 text-[#0BBF5C]"
                            : "border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        {CURRENCY_SIGN.trim()} {minVal}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6 mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Field 1: Per-KM Rate */}
                  <div className="space-y-3">
                    <NumberInput
                      label={`Rate Per Kilometer (${CURRENCY_SIGN.trim()}/km)`}
                      min="0"
                      step="any"
                      required
                      suffix={`${CURRENCY_SIGN.trim()}/km`}
                      value={taxInput.deliveryFeePerKm}
                      onChange={(e) =>
                        settaxInput((prev) => ({
                          ...prev,
                          deliveryFeePerKm: e.target.value,
                        }))
                      }
                      placeholder="50"
                      inputClassName="text-lg font-semibold"
                    />

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] font-medium text-gray-500">Presets:</span>
                      {PER_KM_PRESETS.map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() =>
                            settaxInput((prev) => ({ ...prev, deliveryFeePerKm: rate }))
                          }
                          className={`cursor-pointer rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-all ${
                            Number(taxInput.deliveryFeePerKm) === rate
                              ? "border-[#0BBF5C] bg-[#0BBF5C]/10 text-[#0BBF5C]"
                              : "border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100"
                          }`}
                        >
                          {rate} {CURRENCY_SIGN.trim()}/km
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Field 2: Free Delivery Minimum Order Amount */}
                  <div className="space-y-3">
                    <NumberInput
                      label={`Minimum Order for Free Delivery (${CURRENCY_SIGN.trim()})`}
                      min="0"
                      step="any"
                      required
                      suffix={CURRENCY_SIGN.trim()}
                      value={taxInput.freeDeliveryMinimumAmount}
                      onChange={(e) =>
                        settaxInput((prev) => ({
                          ...prev,
                          freeDeliveryMinimumAmount: e.target.value,
                        }))
                      }
                      placeholder="499"
                      inputClassName="text-lg font-semibold"
                    />

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] font-medium text-gray-500">Presets:</span>
                      {MIN_AMOUNT_PRESETS.map((minVal) => (
                        <button
                          key={minVal}
                          type="button"
                          onClick={() =>
                            settaxInput((prev) => ({
                              ...prev,
                              freeDeliveryMinimumAmount: minVal,
                            }))
                          }
                          className={`cursor-pointer rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-all ${
                            Number(taxInput.freeDeliveryMinimumAmount) === minVal
                              ? "border-[#0BBF5C] bg-[#0BBF5C]/10 text-[#0BBF5C]"
                              : "border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100"
                          }`}
                        >
                          {CURRENCY_SIGN.trim()} {minVal}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-gray-100">
                  {/* Field 3: Base Delivery Fee */}
                  <div className="space-y-3">
                    <NumberInput
                      label={`Base Delivery Fee (${CURRENCY_SIGN.trim()}) (Optional)`}
                      min="0"
                      step="any"
                      suffix={CURRENCY_SIGN.trim()}
                      value={taxInput.baseDeliveryFee}
                      onChange={(e) =>
                        settaxInput((prev) => ({
                          ...prev,
                          baseDeliveryFee: e.target.value,
                        }))
                      }
                      placeholder="0"
                      inputClassName="text-lg font-semibold"
                    />
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] font-medium text-gray-500">Presets:</span>
                      {BASE_FEE_PRESETS.map((bFee) => (
                        <button
                          key={bFee}
                          type="button"
                          onClick={() =>
                            settaxInput((prev) => ({ ...prev, baseDeliveryFee: bFee }))
                          }
                          className={`cursor-pointer rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-all ${
                            Number(taxInput.baseDeliveryFee) === bFee
                              ? "border-[#0BBF5C] bg-[#0BBF5C]/10 text-[#0BBF5C]"
                              : "border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100"
                          }`}
                        >
                          {CURRENCY_SIGN.trim()} {bFee}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-gray-400">
                      Initial starting charge added to order before extra distance is added.
                    </p>
                  </div>

                  {/* Field 4: Base Distance Included */}
                  <div className="space-y-3">
                    <NumberInput
                      label="Base Distance Included (km) (Optional)"
                      min="0"
                      step="any"
                      suffix="km"
                      value={taxInput.baseDeliveryDistanceKm === 0 ? "" : (taxInput.baseDeliveryDistanceKm ?? "")}
                      onChange={(e) =>
                        settaxInput((prev) => ({
                          ...prev,
                          baseDeliveryDistanceKm: e.target.value === "" ? "" : e.target.value,
                        }))
                      }
                      placeholder="0 (Optional - not required)"
                      inputClassName="text-lg font-semibold"
                    />
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] font-medium text-gray-500">Presets:</span>
                      {BASE_KM_PRESETS.map((bKm) => (
                        <button
                          key={bKm}
                          type="button"
                          onClick={() =>
                            settaxInput((prev) => ({ ...prev, baseDeliveryDistanceKm: bKm }))
                          }
                          className={`cursor-pointer rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-all ${
                            Number(taxInput.baseDeliveryDistanceKm) === bKm
                              ? "border-[#0BBF5C] bg-[#0BBF5C]/10 text-[#0BBF5C]"
                              : "border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100"
                          }`}
                        >
                          {bKm} km
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-gray-400">
                      Optional: Distance covered by base fee. If left blank or 0, distance calculation starts from 0 km.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Expected Behavior Live Rule Card with Currency Formatting */}
            <div className="mt-6 rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                <Sparkles className="h-4 w-4 text-[#0BBF5C]" />
                Live Checkout Calculation Preview
              </div>
              <div className="text-xs text-emerald-900/90 space-y-2">
                {!taxInput.deliveryFeeEnabled ? (
                  <div className="font-semibold text-amber-700">
                    Delivery fee is currently <strong>DISABLED</strong>: All customer orders will receive <strong>FREE delivery ({currencySign(0)})</strong>.
                  </div>
                ) : taxInput.deliveryFeeType === "fixed" ? (
                  <ul className="space-y-1.5 list-disc list-inside">
                    <li>
                      <strong>Fixed Mode Active</strong>: All deliveries charged flat standard fee of <strong>{currencySign(taxInput.deliveryFee)}</strong>.
                    </li>
                    <li>
                      Cart subtotal equal to or above <strong>{currencySign(taxInput.freeDeliveryMinimumAmount)}</strong>: delivery fee is automatically <strong>FREE ({currencySign(0)})</strong>.
                    </li>
                  </ul>
                ) : (
                  <div className="space-y-2">
                    <p>
                      <strong>Per-KM Mode Active</strong>: Base Fee <strong>{currencySign(taxInput.baseDeliveryFee || 0)}</strong>
                      {Number(taxInput.baseDeliveryDistanceKm) > 0 ? ` (first ${taxInput.baseDeliveryDistanceKm} km included)` : ""} + <strong>{taxInput.deliveryFeePerKm || 0} {CURRENCY_SIGN.trim()}/km</strong>.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-medium text-[11px]">
                      {[2, 5, 10].map((dist) => {
                        const baseFee = Number(taxInput.baseDeliveryFee || 0);
                        const baseKm = Number(taxInput.baseDeliveryDistanceKm || 0);
                        const rate = Number(taxInput.deliveryFeePerKm || 0);
                        const extraKm = Math.max(0, dist - baseKm);
                        const calculated = dist <= baseKm && baseFee > 0 ? baseFee : baseFee + extraKm * rate;
                        return (
                          <div key={dist} className="rounded-lg bg-white/80 border border-emerald-200/60 p-2 text-center">
                            <span className="text-gray-500 block">{dist} km delivery:</span>
                            <span className="font-bold text-emerald-700">{currencySign(calculated)}</span>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-emerald-700 font-semibold pt-1">
                      ⭐ Subtotal ≥ {currencySign(taxInput.freeDeliveryMinimumAmount)} automatically unlocks FREE delivery.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Save Button */}
      <div className="flex justify-end pt-2">
        <Button
          type="submit"
          variant="primary"
          disabled={isLoading || !isDirty}
          loading={isLoading}
          icon={Save}
        >
          {activeTab === "delivery" ? "Save Delivery Fee" : "Save Tax Rates"}
        </Button>
      </div>
    </form>
  );
}

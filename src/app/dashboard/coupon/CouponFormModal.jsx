"use client";

import { useLanguage } from "@/hooks/use-language";
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Car, Utensils } from "lucide-react";
import {
  BaseModal,
  TextInput,
  NumberInput,
  Textarea,
  SelectInput,
  ToggleSwitch,
  Button,
} from "@/Components/ui";
import { createcoupon, fetchAllCoupons, updateCoupon } from "@/redux/couponAction";

const DISCOUNT_TYPE_OPTIONS = [
  { value: "PERCENTAGE", label: "Percentage (%)" },
  { value: "FIXED", label: "Fixed Amount" },
];

function formatDateForInput(dateVal) {
  if (!dateVal) return "";
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return "";
    return d.toISOString().split("T")[0];
  } catch {
    return "";
  }
}

export default function CouponFormModal({
  isOpen,
  onClose,
  editingCoupon,
  moduleService = "FOOD",
}) {
  const { t } = useLanguage();
  const dispatch = useDispatch();
  const { loading } = useSelector((state) => state.foodCoupons);

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState("PERCENTAGE");
  const [discount, setDiscount] = useState("");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [startDate, setStartDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [totalUsageLimit, setTotalUsageLimit] = useState("");
  const [perUserLimit, setPerUserLimit] = useState(1);
  const [firstOrderOnly, setFirstOrderOnly] = useState(false);
  const [isActive, setIsActive] = useState(true);

  const activeService = String(moduleService || "FOOD").toUpperCase();

  useEffect(() => {
    if (editingCoupon) {
      setName(editingCoupon.name || "");
      setCode(editingCoupon.code || "");
      setDescription(editingCoupon.description || "");
      setDiscountType(editingCoupon.discountType || "PERCENTAGE");
      setDiscount(editingCoupon.discount ?? "");
      setMaxDiscount(editingCoupon.maxDiscount ?? "");
      setMinAmount(editingCoupon.minAmount ?? "");
      setStartDate(formatDateForInput(editingCoupon.startDate));
      setExpiryDate(formatDateForInput(editingCoupon.expiryDate));
      setTotalUsageLimit(editingCoupon.totalUsageLimit ?? "");
      setPerUserLimit(editingCoupon.perUserLimit ?? 1);
      setFirstOrderOnly(Boolean(editingCoupon.firstOrderOnly));
      setIsActive(editingCoupon.isActive !== false);
    } else {
      setName("");
      setCode("");
      setDescription("");
      setDiscountType("PERCENTAGE");
      setDiscount("");
      setMaxDiscount("");
      setMinAmount("");
      setStartDate(new Date().toISOString().split("T")[0]);
      setExpiryDate("");
      setTotalUsageLimit("");
      setPerUserLimit(1);
      setFirstOrderOnly(false);
      setIsActive(true);
    }
  }, [editingCoupon, isOpen, activeService]);

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    if (!name.trim()) return toast.error("Coupon name is required");
    if (!code.trim()) return toast.error("Coupon code is required");
    if (discount === "" || discount == null || isNaN(discount)) {
      return toast.error("Valid discount amount is required");
    }

    const resolvedDiscountType =
      typeof discountType === "object" && discountType?.target
        ? discountType.target.value
        : typeof discountType === "string"
        ? discountType
        : "PERCENTAGE";

    if (resolvedDiscountType === "PERCENTAGE" && (Number(discount) <= 0 || Number(discount) > 100)) {
      return toast.error("Percentage discount must be between 1 and 100%");
    }

    const data = {
      name: name.trim(),
      code: code.trim().toUpperCase(),
      description: description.trim(),
      serviceType: editingCoupon?._id ? (editingCoupon.serviceType || activeService) : activeService,
      discountType: resolvedDiscountType,
      discount: Number(discount),
      maxDiscount: maxDiscount !== "" && maxDiscount != null ? Number(maxDiscount) : null,
      minAmount: minAmount !== "" && minAmount != null ? Number(minAmount) : 0,
      startDate: startDate ? new Date(startDate) : new Date(),
      expiryDate: expiryDate ? new Date(expiryDate) : null,
      totalUsageLimit: totalUsageLimit !== "" && totalUsageLimit != null ? Number(totalUsageLimit) : null,
      perUserLimit: perUserLimit ? Number(perUserLimit) : 1,
      firstOrderOnly,
      isActive,
    };

    if (editingCoupon?._id) {
      dispatch(updateCoupon(editingCoupon._id, data))
        .then(() => {
          toast.success("Coupon updated successfully");
          dispatch(fetchAllCoupons(activeService));
          onClose();
        })
        .catch((error) => {
          console.error("Error updating coupon:", error);
          toast.error("Failed to update coupon");
        });
    } else {
      dispatch(createcoupon(data))
        .then(() => {
          toast.success("Coupon created successfully");
          dispatch(fetchAllCoupons(activeService));
          onClose();
        })
        .catch((error) => {
          console.error("Error creating coupon:", error);
          toast.error("Failed to create coupon");
        });
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={t(editingCoupon ? "Edit Coupon" : activeService === "RIDE" ? "Create Ride Coupon" : "Create Food Coupon")}
      subtitle={`Configure discount coupon applicable exclusively to ${activeService === "RIDE" ? "rides" : "food orders"}`}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            loading={loading}
          >
            {editingCoupon ? "Update Coupon" : "Create Coupon"}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[72vh] overflow-y-auto pr-1">
        {/* Module Scope Banner */}
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-gray-50 border border-gray-200/80">
          <div className={`p-1.5 rounded-lg ${activeService === "RIDE" ? "bg-indigo-50 text-indigo-600" : "bg-emerald-50 text-emerald-600"}`}>
            {activeService === "RIDE" ? <Car className="h-4 w-4" /> : <Utensils className="h-4 w-4" />}
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-xs font-semibold text-gray-900">
              Service: {activeService === "RIDE" ? "Ride Coupon" : "Food Coupon"}
            </span>
            <p className="text-[11px] text-gray-500">
              This coupon is automatically created for and applied to {activeService === "RIDE" ? "Ride bookings" : "Food orders"}.
            </p>
          </div>
          <span className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full ${
            activeService === "RIDE" ? "bg-indigo-100 text-indigo-700" : "bg-emerald-100 text-emerald-700"
          }`}>
            {activeService === "RIDE" ? "RIDE ONLY" : "FOOD ONLY"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextInput
            label="Coupon Name"
            required
            placeholder="e.g. Summer Kickoff Special"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <TextInput
            label="Coupon Code"
            required
            placeholder="e.g. SUMMER25"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            helperText="Auto-uppercased unique code"
          />
        </div>

        <Textarea
          label="Description / Terms"
          placeholder="Brief terms or offer description for customers..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SelectInput
            label="Discount Type"
            options={DISCOUNT_TYPE_OPTIONS}
            value={typeof discountType === "object" && discountType?.target ? discountType.target.value : discountType}
            onChange={(e) => {
              const val = typeof e === "object" && e?.target ? e.target.value : e;
              setDiscountType(val);
            }}
          />

          <NumberInput
            label={discountType === "PERCENTAGE" ? "Discount Rate (%)" : "Discount Amount"}
            required
            placeholder={discountType === "PERCENTAGE" ? "e.g. 20" : "e.g. 5"}
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
            min="0"
            max={discountType === "PERCENTAGE" ? "100" : undefined}
            step="any"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <NumberInput
            label="Max Discount Cap"
            placeholder={discountType === "PERCENTAGE" ? "e.g. 10 (Leave blank for no cap)" : "Optional cap"}
            value={maxDiscount}
            onChange={(e) => setMaxDiscount(e.target.value)}
            min="0"
            step="any"
            helperText="Max discount limit in currency"
          />

          <NumberInput
            label="Minimum Order / Ride Amount"
            placeholder="e.g. 15 (0 for no minimum)"
            value={minAmount}
            onChange={(e) => setMinAmount(e.target.value)}
            min="0"
            step="any"
            helperText="Required cart or fare subtotal"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextInput
            type="date"
            label="Start Date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />

          <TextInput
            type="date"
            label="Expiry Date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            helperText="Leave empty for no expiry"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <NumberInput
            label="Total Usage Limit (Global)"
            placeholder="e.g. 100 (Blank for unlimited)"
            value={totalUsageLimit}
            onChange={(e) => setTotalUsageLimit(e.target.value)}
            min="0"
            helperText="Max total redemptions across all users"
          />

          <NumberInput
            label="Per-User Usage Limit"
            placeholder="e.g. 1"
            value={perUserLimit}
            onChange={(e) => setPerUserLimit(e.target.value)}
            min="1"
            helperText="Max times one user can use this coupon"
          />
        </div>

        <div className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/70 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-800">First Order / Ride Only</p>
              <p className="text-xs text-gray-500">Only eligible for new customers who have not placed an order or ride yet</p>
            </div>
            <ToggleSwitch
              checked={firstOrderOnly}
              onChange={setFirstOrderOnly}
            />
          </div>

          <div className="border-t border-gray-200/60 pt-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-800">Active Status</p>
              <p className="text-xs text-gray-500">Customers can immediately apply this coupon when active</p>
            </div>
            <ToggleSwitch
              checked={isActive}
              onChange={setIsActive}
            />
          </div>
        </div>
      </form>
    </BaseModal>
  );
}

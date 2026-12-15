"use client";

import { useLanguage } from "@/hooks/use-language";
import React, { useEffect, useState } from "react";
import {
  CreditCard,
  Banknote,
  Save,
  CircleCheck,
  AlertCircle,
  Info,
  Check,
  RotateCcw,
  RefreshCw,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";
import {
  createRidePaymentOption,
  getRidePaymentOption,
  updateRidePaymentOption,
} from "@/redux/ridePaymentOptionAction";
import { PageHeader, Button } from "@/Components/ui";

const METHODS = [
  {
    key: "online",
    title: "Online Payment (Orange Money & MTN MoMo)",
    description: "Allow users to pay online using Cameroon Mobile Money (Orange Money & MTN MoMo) or card rails.",
    how: "When enabled, passengers can pay digitally using MTN Mobile Money (Moala API) and Orange Money Cameroon at trip completion.",
    icon: CreditCard,
  },
  {
    key: "cash",
    title: "Cash Payment",
    description: "Allow users to pay driver in cash upon arrival and trip completion.",
    how: "When enabled, passengers can choose to pay the fare directly to the driver with cash upon arrival at their destination.",
    icon: Banknote,
  },
  {
    key: "stripe",
    title: "Stripe Payment (Credit / Debit Card)",
    description: "Allow users to pay with international & local Visa, Mastercard, AMEX cards powered by Stripe.",
    how: "When enabled, passengers and customers can pay securely via Stripe Card rails on website and mobile applications.",
    icon: CreditCard,
  },
];

export default function RidePaymentOptionsPage() {
  const { t } = useLanguage();
  const [onlinePayment, setOnlinePayment] = useState(false);
  const [cashPayment, setCashPayment] = useState(false);
  const [stripePayment, setStripePayment] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [momoBalance, setMomoBalance] = useState(null);
  const [loadingMomoBalance, setLoadingMomoBalance] = useState(false);

  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.user);
  const { paymentData } = useSelector((state) => state.ridePaymentOption);

  const fetchMomoBalance = async () => {
    setLoadingMomoBalance(true);
    try {
      const res = await apiCall({ url: "/momo/balance", method: "GET" });
      if (res && res.data !== undefined) {
        const bal =
          typeof res.data === "object" && res.data !== null
            ? res.data.balance ?? res.data.amount ?? 0
            : res.data;
        setMomoBalance(bal);
      }
    } catch (err) {
      console.warn("Failed to fetch MoMo balance:", err);
    } finally {
      setLoadingMomoBalance(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/");
    }
    dispatch(getRidePaymentOption());
    fetchMomoBalance();
  }, [isAuthenticated, router, dispatch]);

  useEffect(() => {
    if (paymentData) {
      setOnlinePayment(paymentData.online || false);
      setCashPayment(paymentData.cash || false);
      setStripePayment(paymentData.stripe || false);
    }
  }, [paymentData]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!onlinePayment && !cashPayment && !stripePayment) {
      toast.error("Please select at least one payment option");
      return;
    }

    setIsLoading(true);
    const data = {
      online: onlinePayment,
      cash: cashPayment,
      stripe: stripePayment,
    };

    if (paymentData?._id) {
      data.id = paymentData?._id;
    }

    try {
      const res = await dispatch(
        paymentData?._id
          ? updateRidePaymentOption(data)
          : createRidePaymentOption(data)
      );
      if (res?.status) {
        toast.success(res?.data?.message || "Payment options saved successfully!");
      }
    } catch (error) {
      toast.error("Failed to save payment options");
      console.error("Save failed", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getSelectedOptions = () => {
    const options = [];
    if (onlinePayment) options.push("Online Payment (MoMo / OM)");
    if (cashPayment) options.push("Cash Payment");
    if (stripePayment) options.push("Stripe Payment (Card)");
    return options;
  };

  const handleReset = () => {
    setOnlinePayment(paymentData?.online || false);
    setCashPayment(paymentData?.cash || false);
    setStripePayment(paymentData?.stripe || false);
  };

  const values = { online: onlinePayment, cash: cashPayment, stripe: stripePayment };
  const setters = { online: setOnlinePayment, cash: setCashPayment, stripe: setStripePayment };
  const selected = getSelectedOptions();
  const isDirty =
    onlinePayment !== (paymentData?.online || false) ||
    cashPayment !== (paymentData?.cash || false) ||
    stripePayment !== (paymentData?.stripe || false);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ride Payment Gateways"
        subtitle="Configure accepted passenger checkout payment methods across ride-hailing applications"
        badge="Active Checkout"
      />

      {/* Live Gateway Channels & MoMo Float Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500">Integrated Payment Rails</span>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-xs font-bold text-orange-900">
                <span className="size-2 rounded-full bg-emerald-500" />
                Orange Money
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900">
                <span className="size-2 rounded-full bg-emerald-500" />
                MTN MoMo (Moala)
              </span>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                stripePayment
                  ? "bg-blue-50 border-blue-200 text-blue-900"
                  : "bg-gray-50 border-gray-200 text-gray-400 opacity-60"
              }`}>
                <span className={`size-2 rounded-full ${stripePayment ? "bg-emerald-500" : "bg-gray-400"}`} />
                Stripe Card
              </span>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            Active
          </span>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/60 to-white p-5 shadow-xs flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold text-amber-900">MTN MoMo Live Float</span>
            </div>
            <p className="text-xl font-extrabold text-amber-950 mt-1 font-mono">
              {momoBalance !== null ? `${Number(momoBalance).toLocaleString("fr-FR")} FCFA` : "— FCFA"}
            </p>
            <span className="text-[11px] text-amber-800/80 font-medium">Moala Merchant Payout Account</span>
          </div>
          <button
            type="button"
            onClick={fetchMomoBalance}
            disabled={loadingMomoBalance}
            className="p-2 rounded-xl text-amber-900 bg-amber-100/70 hover:bg-amber-200/80 transition-colors cursor-pointer"
            title="Refresh Live MoMo Balance"
          >
            <RefreshCw className={`size-4 ${loadingMomoBalance ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7"
      >
        <div className="border-b border-gray-100 pb-4">
          <h2 className="text-lg font-bold text-gray-900">Select Payment Methods</h2>
          <p className="mt-0.5 text-xs text-gray-500">
            Choose which checkout methods are available to passengers when booking trips
          </p>
        </div>

        <div className="mt-6 space-y-3">
          {METHODS.map((m) => {
            const checked = values[m.key];
            return (
              <label
                key={m.key}
                className={`flex cursor-pointer items-center gap-4 rounded-xl border p-5 transition-all ${
                  checked
                    ? "border-emerald-200 bg-emerald-50/40 shadow-sm"
                    : "border-gray-200 bg-gray-50/50 hover:bg-gray-50"
                }`}
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                    checked
                      ? "border-emerald-200 bg-emerald-100 text-[#0BBF5C]"
                      : "border-gray-200 bg-white text-gray-500"
                  }`}
                >
                  <m.icon className="h-5 w-5" />
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-bold text-gray-900">{m.title}</span>
                  <span className="block text-xs text-gray-500">{m.description}</span>
                </span>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => setters[m.key](e.target.checked)}
                  className="sr-only"
                />
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-lg border transition-all ${
                    checked
                      ? "border-[#0BBF5C] bg-[#0BBF5C] text-white shadow-sm"
                      : "border-gray-300 bg-white"
                  }`}
                >
                  {checked ? <Check className="h-4 w-4 stroke-[3]" /> : null}
                </span>
              </label>
            );
          })}
        </div>

        {selected.length > 0 ? (
          <div className="mt-6 flex flex-col gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
              <CircleCheck className="h-4 w-4 text-[#0BBF5C]" />
              <span>
                Enabled: <span className="font-bold">{selected.join(" & ")}</span>
              </span>
            </div>
            <span className="text-xs text-emerald-700">
              {selected.length === 3
                ? "All payment methods will be available on website and apps"
                : selected.length === 2
                ? "Selected methods will be shown on passenger app & website"
                : t("Only {method} will be available", { method: selected[0] })}
            </span>
          </div>
        ) : (
          <div className="mt-6 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>Please select at least one method to allow bookings.</span>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-gray-100 pt-5">
          <Button
            type="button"
            variant="ghost"
            onClick={handleReset}
            disabled={!isDirty || isLoading}
            icon={RotateCcw}
          >
            Reset
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isLoading || selected.length === 0}
            loading={isLoading}
            icon={Save}
          >
            Save Payment Options
          </Button>
        </div>
      </form>

      {/* Info Guide */}
      <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <h3 className="text-base font-bold text-gray-900">How Gateways Work</h3>
        <p className="mt-0.5 text-xs text-gray-500">
          Payment flow behavior for passenger ride bookings
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {METHODS.map((m) => (
            <div key={m.key} className="rounded-xl border border-gray-100 bg-gray-50/60 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
                <m.icon className="h-4 w-4 text-[#0BBF5C]" />
                {m.title}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-gray-600">{m.how}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 text-xs text-blue-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
          <p>
            Passengers can toggle between active payment methods directly in the Navio Mobile app before confirming their ride.
          </p>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useLanguage } from "@/hooks/use-language";
import React from "react";
import {
  CarFront,
  FileBadge,
  Users,
  Tag,
  Check,
  Layers,
  UtensilsCrossed,
} from "lucide-react";
import { FcfaIcon } from "@/Components/icons/FcfaIcon";
import currencySign from "@/utils/currencySign";
import { BaseDrawer, Button } from "@/Components/ui";

export default function VehicleDetailModal({ selectedTruck, isMicro, onClose }) {
  const { lang, t: translate } = useLanguage();
  if (!selectedTruck) return null;

  const t = selectedTruck;
  const active = String(t.status || "Active").toLowerCase() === "active";
  const micro = isMicro ? isMicro(t) : Number(t?.maxPassengers) <= 2;
  const seats = Number(t.maxPassengers) || 0;
  const mod = String(t.module || "ride").toLowerCase();

  const moduleConfig = {
    food: {
      label: "Food Delivery",
      desc: "Courier & Food Orders",
      badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
      icon: UtensilsCrossed,
      bookingText: "Food delivery couriers can use this vehicle type for orders.",
    },
    ride: {
      label: "Ride Booking",
      desc: "Passenger Rides",
      badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
      icon: CarFront,
      bookingText: "Riders can choose this vehicle type when requesting a ride.",
    },
    both: {
      label: "Ride & Food Delivery",
      desc: "Shared Category",
      badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
      icon: Layers,
      bookingText: "Available for both passenger rides and food delivery orders.",
    },
  }[mod] || {
    label: "Ride Booking",
    desc: "Passenger Rides",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
    icon: CarFront,
    bookingText: "Riders can choose this vehicle type when requesting a ride.",
  };

  const ModIcon = moduleConfig.icon;

  return (
    <BaseDrawer
      isOpen={true}
      onClose={onClose}
      title={t.name || "Vehicle Details"}
      subtitle={`Tier Class • ${active ? "Active" : "Inactive"} • ${moduleConfig.label}`}
      width="md"
      footer={
        <div className="flex w-full justify-end">
          <Button variant="secondary" onClick={onClose} className="w-full">
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Hero */}
        <div className="relative flex flex-col items-center overflow-hidden rounded-2xl border border-emerald-100 bg-gradient-to-b from-emerald-50/60 to-white px-4 py-7">
          <span className="pointer-events-none absolute top-1/2 left-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-100/70" />
          <span className="pointer-events-none absolute top-1/2 left-1/2 h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-100" />
          {t.vehicleimg ? (
            <img
              src={t.vehicleimg}
              alt={t.name}
              className="relative h-28 w-44 object-contain"
            />
          ) : (
            <CarFront className="relative h-16 w-16 text-emerald-700" />
          )}
          <div className="relative mt-3 flex items-center gap-2">
            <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              {active ? "Active Tier" : t.status || "Inactive"}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider ${moduleConfig.badgeClass}`}
            >
              <ModIcon className="h-3 w-3" />
              {moduleConfig.label}
            </span>
          </div>
          <div className="relative mt-1.5 text-xl font-bold text-gray-900">
            {t.name}
          </div>
        </div>

        {/* Facts */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-gray-500">
              <FileBadge className="h-4 w-4 text-emerald-600" /> Vehicle Name
            </div>
            <div className="mt-1.5 text-base font-semibold text-gray-900">
              {t.name}
            </div>
            <div className="text-xs text-gray-500">
              {micro ? "Micro-mobility" : "Standard fleet"}
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-gray-500">
              <Layers className="h-4 w-4 text-emerald-600" /> Service Module
            </div>
            <div className="mt-1.5 text-base font-semibold text-gray-900">
              {moduleConfig.label}
            </div>
            <div className="text-xs text-gray-500">{moduleConfig.desc}</div>
          </div>

          <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-gray-500">
              <Users className="h-4 w-4 text-emerald-600" /> Max Capacity
            </div>
            <div className="mt-1.5 text-base font-semibold text-gray-900">
              {seats} Passenger{seats === 1 ? "" : "s"}
            </div>
            <div className="text-xs text-gray-500">
              Seats {seats} {seats === 1 ? "rider" : "riders"}
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-gray-500">
              <FcfaIcon className="h-4 w-4 text-emerald-600" /> Base Pickup Fare
            </div>
            <div className="mt-1.5 text-base font-semibold text-gray-900">
              {currencySign(t.base_fare || 0)}
            </div>
            <div className="text-xs text-emerald-700">Initial flag drop fare</div>
          </div>

          <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-gray-500">
              <FcfaIcon className="h-4 w-4 text-emerald-600" /> Rate Per Km
            </div>
            <div className="mt-1.5 text-base font-semibold text-gray-900">
              {currencySign(t.ratePerKm)}{" "}
              <span className="text-xs font-normal text-gray-400">/ km</span>
            </div>
            <div className="text-xs text-emerald-700">Standard metered base</div>
          </div>

          <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 sm:col-span-2">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-gray-500">
              <Tag className="h-4 w-4 text-emerald-600" /> Added On
            </div>
            <div className="mt-1.5 text-base font-semibold text-gray-900">
              {t.createdAt ? new Date(t.createdAt).toLocaleDateString(lang) : "—"}
            </div>
            <div className="text-xs text-gray-500">
              {t.updatedAt ? translate("Updated {date}", { date: new Date(t.updatedAt).toLocaleDateString(lang) }) : ""}
            </div>
          </div>
        </div>

        {/* Availability */}
        <div
          className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${
            active ? "border-emerald-200 bg-emerald-50" : "border-gray-200 bg-gray-50"
          }`}
        >
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white ${
              active ? "bg-[#0BBF5C]" : "bg-gray-400"
            }`}
          >
            <Check className="h-4 w-4" />
          </span>
          <div className="text-sm">
            <div className="font-semibold text-gray-900">
              {active ? "Available for service" : "Not available for service"}
            </div>
            <div className="text-xs text-gray-600">
              {active ? moduleConfig.bookingText : "This vehicle type is currently inactive."}
            </div>
          </div>
        </div>
      </div>
    </BaseDrawer>
  );
}

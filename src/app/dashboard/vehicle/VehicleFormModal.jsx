"use client";

import React from "react";
import { CarFront, User, Layers } from "lucide-react";
import {
  BaseModal,
  TextInput,
  NumberInput,
  SelectInput,
  ImageUpload,
  Button,
} from "@/Components/ui";

const MODULE_OPTIONS = [
  { value: "ride", label: "Ride Booking (Passengers)" },
  { value: "food", label: "Food Delivery (Orders & Courier)" },
  { value: "both", label: "Both (Ride & Food Delivery)" },
];

export default function VehicleFormModal({
  isEditing,
  singleTruck,
  truckName,
  setTruckName,
  truckModule = "ride",
  setTruckModule,
  maxPassengers,
  setMaxPassengers,
  baseFare,
  setBaseFare,
  ratePerKm,
  setRatePerKm,
  image,
  setImage,
  loading,
  onSubmit,
  onClose,
}) {
  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title={isEditing ? "Update Vehicle Type" : "Add Vehicle Type"}
      subtitle="Configure category tier, service module (Ride / Food), passenger capacity, base pickup fare, and rate per km."
      badge={isEditing ? "Edit Tier" : "New Tier"}
      icon={CarFront}
      maxWidth="max-w-xl"
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <TextInput
          label="Vehicle Name"
          required
          icon={CarFront}
          value={truckName}
          onChange={(e) => setTruckName(e.target.value)}
          placeholder="e.g. NAVIO Comfort"
          helperText="Category identifier"
        />

        <SelectInput
          label="Service Module"
          required
          icon={Layers}
          value={truckModule || "ride"}
          onChange={(e) => setTruckModule && setTruckModule(e.target.value)}
          options={MODULE_OPTIONS}
          helperText="Select which service uses this vehicle category"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <NumberInput
            label="Maximum Passengers"
            required
            icon={User}
            min="1"
            step="1"
            suffix="Seats"
            helperText="Capacity"
            value={maxPassengers}
            onChange={(e) => setMaxPassengers(e.target.value)}
            placeholder="4"
          />

          <NumberInput
            label="Base Fare"
            prefix="FCFA"
            step="1"
            helperText="Pickup Tariff"
            value={baseFare}
            onChange={(e) => setBaseFare && setBaseFare(e.target.value)}
            placeholder="500"
          />

          <NumberInput
            label="Rate Per Km"
            required
            prefix="FCFA"
            suffix="/ km"
            step="1"
            helperText="Distance Rate"
            value={ratePerKm}
            onChange={(e) => setRatePerKm(e.target.value)}
            placeholder="250"
          />
        </div>

        <ImageUpload
          label="Vehicle Image"
          helperText="PNG, JPG, SVG up to 10MB"
          value={image || (isEditing ? singleTruck?.vehicleimg : null)}
          onChange={(file) => setImage(file)}
          onRemove={() => setImage(null)}
        />

        <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={loading}
            disabled={loading}
          >
            {isEditing ? "Update" : "Save"}
          </Button>
        </div>
      </form>
    </BaseModal>
  );
}

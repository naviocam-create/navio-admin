"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiCall } from "@/lib/apiCall";
import { useLanguage } from "@/hooks/use-language";
import { MAPBOX_TOKEN } from "@/Components/MapboxLocationPicker";
import { toast } from "react-toastify";
import {
  Moon,
  TrendingUp,
  MapPin,
  Plus,
  Trash2,
  Save,
  RefreshCw,
} from "lucide-react";

function createCircleGeoJSON(centerLng, centerLat, radiusKm, points = 48) {
  const coords = [];
  const distanceX = radiusKm / (111.32 * Math.cos((centerLat * Math.PI) / 180));
  const distanceY = radiusKm / 110.574;

  for (let i = 0; i < points; i++) {
    const theta = (i / points) * (2 * Math.PI);
    const x = distanceX * Math.cos(theta);
    const y = distanceY * Math.sin(theta);
    coords.push([centerLng + x, centerLat + y]);
  }
  coords.push(coords[0]);
  return coords;
}

export default function PricingZonesAdminPage() {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [config, setConfig] = useState({
    nightPricingEnabled: false,
    nightStartHour: 22,
    nightEndHour: 6,
    nightMultiplier: 1.25,
    peakPricingEnabled: false,
    peakMultiplier: 1.2,
    peakWindows: [
      { label: "Morning Peak", startHour: 7, endHour: 10 },
      { label: "Evening Peak", startHour: 17, endHour: 20 },
    ],
    timezoneOffsetMinutes: 60,
    serviceZonesEnabled: false,
    serviceZones: [],
    extraChargeRates: {
      extraStopFee: 500,
      routeChangeFee: 1000,
      waitingFeePerMin: 100,
      tollFee: 500,
    },
  });

  const [newZone, setNewZone] = useState({
    name: "",
    centerLat: 4.0511,
    centerLng: 9.7043,
    radiusKm: 15,
  });

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const pickerMarkerRef = useRef(null);

  const fetchConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiCall({
        method: "GET",
        url: "/admin/rides/pricing-zones",
      });
      const payload = res?.data || res;
      if (payload) {
        setConfig({
          nightPricingEnabled: Boolean(payload.nightPricingEnabled),
          nightStartHour: payload.nightStartHour ?? 22,
          nightEndHour: payload.nightEndHour ?? 6,
          nightMultiplier: payload.nightMultiplier ?? 1.25,
          peakPricingEnabled: Boolean(payload.peakPricingEnabled),
          peakMultiplier: payload.peakMultiplier ?? 1.2,
          peakWindows: Array.isArray(payload.peakWindows)
            ? payload.peakWindows
            : [],
          timezoneOffsetMinutes: payload.timezoneOffsetMinutes ?? 60,
          serviceZonesEnabled: Boolean(payload.serviceZonesEnabled),
          serviceZones: Array.isArray(payload.serviceZones)
            ? payload.serviceZones
            : [],
          extraChargeRates: payload.extraChargeRates || {
            extraStopFee: 500,
            routeChangeFee: 1000,
            waitingFeePerMin: 100,
            tollFee: 500,
          },
        });
      }
    } catch (err) {
      toast.error(err.message || t("Failed to load pricing & zones settings"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  // Initialize Mapbox map for Service Zones
  useEffect(() => {
    let mapInstance = null;
    let isMounted = true;

    async function initMap() {
      if (!mapContainerRef.current) return;
      try {
        const mapboxgl = (await import("mapbox-gl")).default;
        await import("mapbox-gl/dist/mapbox-gl.css");
        if (!isMounted || !mapContainerRef.current) return;

        mapboxgl.accessToken = MAPBOX_TOKEN;
        mapInstance = new mapboxgl.Map({
          container: mapContainerRef.current,
          style: "mapbox://styles/mapbox/streets-v12",
          center: [Number(newZone.centerLng) || 9.7043, Number(newZone.centerLat) || 4.0511],
          zoom: 10,
        });

        mapInstance.addControl(new mapboxgl.NavigationControl(), "top-right");

        const marker = new mapboxgl.Marker({ color: "#059669", draggable: true })
          .setLngLat([Number(newZone.centerLng) || 9.7043, Number(newZone.centerLat) || 4.0511])
          .addTo(mapInstance);

        marker.on("dragend", () => {
          const lngLat = marker.getLngLat();
          setNewZone((prev) => ({
            ...prev,
            centerLat: Number(lngLat.lat.toFixed(6)),
            centerLng: Number(lngLat.lng.toFixed(6)),
          }));
        });

        mapInstance.on("click", (e) => {
          const { lng, lat } = e.lngLat;
          marker.setLngLat([lng, lat]);
          setNewZone((prev) => ({
            ...prev,
            centerLat: Number(lat.toFixed(6)),
            centerLng: Number(lng.toFixed(6)),
          }));
        });

        mapInstance.on("load", () => {
          mapInstance.addSource("service-zones", {
            type: "geojson",
            data: { type: "FeatureCollection", features: [] },
          });
          mapInstance.addLayer({
            id: "service-zones-fill",
            type: "fill",
            source: "service-zones",
            paint: {
              "fill-color": [
                "case",
                ["boolean", ["get", "isActive"], true],
                "#10B981",
                "#9CA3AF",
              ],
              "fill-opacity": 0.22,
            },
          });
          mapInstance.addLayer({
            id: "service-zones-outline",
            type: "line",
            source: "service-zones",
            paint: {
              "line-color": [
                "case",
                ["boolean", ["get", "isActive"], true],
                "#059669",
                "#6B7280",
              ],
              "line-width": 2,
            },
          });
        });

        pickerMarkerRef.current = marker;
        mapRef.current = mapInstance;
      } catch (err) {
        console.error("Mapbox init error:", err);
      }
    }

    initMap();
    return () => {
      isMounted = false;
      if (mapInstance) mapInstance.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update GeoJSON circles whenever serviceZones changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const updateSource = () => {
      const src = map.getSource("service-zones");
      if (!src) return;
      const features = (config.serviceZones || []).map((z) => ({
        type: "Feature",
        properties: { name: z.name, isActive: z.isActive !== false },
        geometry: {
          type: "Polygon",
          coordinates: [
            createCircleGeoJSON(
              Number(z.centerLng),
              Number(z.centerLat),
              Number(z.radiusKm || 15)
            ),
          ],
        },
      }));
      src.setData({ type: "FeatureCollection", features });
    };

    if (map.isStyleLoaded()) {
      updateSource();
    } else {
      map.once("load", updateSource);
    }
  }, [config.serviceZones]);

  const handleAddZone = () => {
    if (!newZone.name.trim()) {
      toast.error(t("Please enter a zone name"));
      return;
    }
    const zone = {
      name: newZone.name.trim(),
      centerLat: Number(newZone.centerLat),
      centerLng: Number(newZone.centerLng),
      radiusKm: Math.max(0.5, Number(newZone.radiusKm) || 15),
      isActive: true,
    };
    setConfig((prev) => ({
      ...prev,
      serviceZones: [...(prev.serviceZones || []), zone],
    }));
    setNewZone((prev) => ({ ...prev, name: "" }));
  };

  const handleToggleZone = (index) => {
    setConfig((prev) => ({
      ...prev,
      serviceZones: prev.serviceZones.map((z, i) =>
        i === index ? { ...z, isActive: z.isActive === false } : z
      ),
    }));
  };

  const handleDeleteZone = (index) => {
    setConfig((prev) => ({
      ...prev,
      serviceZones: prev.serviceZones.filter((_, i) => i !== index),
    }));
  };

  const handleAddPeakWindow = () => {
    setConfig((prev) => ({
      ...prev,
      peakWindows: [
        ...(prev.peakWindows || []),
        { label: "Peak Hour", startHour: 12, endHour: 14 },
      ],
    }));
  };

  const handleUpdatePeakWindow = (index, field, value) => {
    setConfig((prev) => ({
      ...prev,
      peakWindows: prev.peakWindows.map((w, i) =>
        i === index ? { ...w, [field]: value } : w
      ),
    }));
  };

  const handleDeletePeakWindow = (index) => {
    setConfig((prev) => ({
      ...prev,
      peakWindows: prev.peakWindows.filter((_, i) => i !== index),
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await apiCall({
        method: "PUT",
        url: "/admin/rides/pricing-zones",
        data: {
          ...config,
          nightStartHour: Number(config.nightStartHour),
          nightEndHour: Number(config.nightEndHour),
          nightMultiplier: Number(config.nightMultiplier),
          peakMultiplier: Number(config.peakMultiplier),
          timezoneOffsetMinutes: Number(config.timezoneOffsetMinutes),
          peakWindows: (config.peakWindows || []).map((w) => ({
            label: w.label,
            startHour: Number(w.startHour),
            endHour: Number(w.endHour),
          })),
          extraChargeRates: {
            extraStopFee: Number(config.extraChargeRates?.extraStopFee) || 0,
            routeChangeFee: Number(config.extraChargeRates?.routeChangeFee) || 0,
            waitingFeePerMin: Number(config.extraChargeRates?.waitingFeePerMin) || 0,
            tollFee: Number(config.extraChargeRates?.tollFee) || 0,
          },
        },
      });
      toast.success(
        res?.message || t("Pricing & service zones updated successfully")
      );
      if (res?.config) {
        setConfig((prev) => ({ ...prev, ...res.config }));
      }
    } catch (err) {
      toast.error(err.message || t("Failed to save pricing & zones"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className=" max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t("Night/Peak Pricing & Service Zones")}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t("Configure dynamic night/peak fare multipliers and restrict ride coverage to active map zones.")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchConfig}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            {t("Refresh")}
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? t("Saving...") : t("Save Settings")}
          </button>
        </div>
      </div>

      {/* Night & Peak Pricing Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Night Pricing */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Moon className="w-5 h-5 text-emerald-600" />
              <h2 className="text-base font-semibold text-slate-900">
                {t("Night Pricing")}
              </h2>
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.nightPricingEnabled}
                onChange={(e) =>
                  setConfig({ ...config, nightPricingEnabled: e.target.checked })
                }
                className="w-4 h-4 rounded text-emerald-600"
              />
              {t("Enabled")}
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t("Start Hour (0-23)")}
              </label>
              <input
                type="number"
                min={0}
                max={23}
                value={config.nightStartHour}
                onChange={(e) =>
                  setConfig({ ...config, nightStartHour: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t("End Hour (0-23)")}
              </label>
              <input
                type="number"
                min={0}
                max={23}
                value={config.nightEndHour}
                onChange={(e) =>
                  setConfig({ ...config, nightEndHour: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t("Multiplier (e.g. 1.25 = +25%)")}
              </label>
              <input
                type="number"
                step="0.05"
                min={1}
                max={5}
                value={config.nightMultiplier}
                onChange={(e) =>
                  setConfig({ ...config, nightMultiplier: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Peak Pricing */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-amber-600" />
              <h2 className="text-base font-semibold text-slate-900">
                {t("Peak Hour Pricing")}
              </h2>
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.peakPricingEnabled}
                onChange={(e) =>
                  setConfig({ ...config, peakPricingEnabled: e.target.checked })
                }
                className="w-4 h-4 rounded text-emerald-600"
              />
              {t("Enabled")}
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t("Peak Multiplier (e.g. 1.20 = +20%)")}
              </label>
              <input
                type="number"
                step="0.05"
                min={1}
                max={5}
                value={config.peakMultiplier}
                onChange={(e) =>
                  setConfig({ ...config, peakMultiplier: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t("Timezone Offset (mins, UTC+1 = 60)")}
              </label>
              <input
                type="number"
                value={config.timezoneOffsetMinutes}
                onChange={(e) =>
                  setConfig({ ...config, timezoneOffsetMinutes: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                {t("Peak Windows")}
              </span>
              <button
                type="button"
                onClick={handleAddPeakWindow}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                <Plus className="w-3.5 h-3.5" />
                {t("Add Window")}
              </button>
            </div>
            {(config.peakWindows || []).map((w, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={w.label}
                  onChange={(e) =>
                    handleUpdatePeakWindow(idx, "label", e.target.value)
                  }
                  placeholder={t("Label")}
                  className="col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={w.startHour}
                  onChange={(e) =>
                    handleUpdatePeakWindow(idx, "startHour", e.target.value)
                  }
                  className="col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={w.endHour}
                  onChange={(e) =>
                    handleUpdatePeakWindow(idx, "endHour", e.target.value)
                  }
                  className="col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleDeletePeakWindow(idx)}
                  className="col-span-1 text-rose-500 hover:text-rose-700 flex justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Extra Ride Charge Rates */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <h2 className="text-base font-semibold text-slate-900 mb-1">
          {t("Extra Ride Charge Rates (FCFA)")}
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          {t("Fixed rates enforced by backend when extra stop, route change, waiting fee, or toll is added during an active ride.")}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t("Extra Stop Fee (FCFA)")}
            </label>
            <input
              type="number"
              min={0}
              value={config.extraChargeRates?.extraStopFee ?? 500}
              onChange={(e) =>
                setConfig({
                  ...config,
                  extraChargeRates: {
                    ...config.extraChargeRates,
                    extraStopFee: e.target.value,
                  },
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t("Route Change Fee (FCFA)")}
            </label>
            <input
              type="number"
              min={0}
              value={config.extraChargeRates?.routeChangeFee ?? 1000}
              onChange={(e) =>
                setConfig({
                  ...config,
                  extraChargeRates: {
                    ...config.extraChargeRates,
                    routeChangeFee: e.target.value,
                  },
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t("Waiting Fee / Min (FCFA)")}
            </label>
            <input
              type="number"
              min={0}
              value={config.extraChargeRates?.waitingFeePerMin ?? 100}
              onChange={(e) =>
                setConfig({
                  ...config,
                  extraChargeRates: {
                    ...config.extraChargeRates,
                    waitingFeePerMin: e.target.value,
                  },
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t("Toll Fee (FCFA)")}
            </label>
            <input
              type="number"
              min={0}
              value={config.extraChargeRates?.tollFee ?? 500}
              onChange={(e) =>
                setConfig({
                  ...config,
                  extraChargeRates: {
                    ...config.extraChargeRates,
                    tollFee: e.target.value,
                  },
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Service Zones */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-emerald-600" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {t("Service Zones (Geofencing)")}
              </h2>
              <p className="text-xs text-slate-500">
                {t("Click on the map to pick zone center, set radius in km, and add zone.")}
              </p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={config.serviceZonesEnabled}
              onChange={(e) =>
                setConfig({ ...config, serviceZonesEnabled: e.target.checked })
              }
              className="w-4 h-4 rounded text-emerald-600"
            />
            {t("Enforce Active Service Zones")}
          </label>
        </div>

        {/* Add Zone Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <input
            type="text"
            value={newZone.name}
            onChange={(e) => setNewZone({ ...newZone, name: e.target.value })}
            placeholder={t("Zone Name (e.g. Douala Center)")}
            className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
          />
          <input
            type="number"
            step="0.0001"
            value={newZone.centerLat}
            onChange={(e) =>
              setNewZone({ ...newZone, centerLat: e.target.value })
            }
            placeholder={t("Latitude")}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
          />
          <input
            type="number"
            step="0.0001"
            value={newZone.centerLng}
            onChange={(e) =>
              setNewZone({ ...newZone, centerLng: e.target.value })
            }
            placeholder={t("Longitude")}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={0.5}
              max={500}
              step="0.5"
              value={newZone.radiusKm}
              onChange={(e) =>
                setNewZone({ ...newZone, radiusKm: e.target.value })
              }
              placeholder={t("Radius (km)")}
              className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
            />
            <button
              type="button"
              onClick={handleAddZone}
              className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
            >
              <Plus className="w-4 h-4" />
              {t("Add")}
            </button>
          </div>
        </div>

        {/* Mapbox Map */}
        <div
          ref={mapContainerRef}
          className="w-full h-80 rounded-xl overflow-hidden border border-slate-200"
        />

        {/* Zones Table */}
        {(config.serviceZones || []).length > 0 && (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">{t("Zone Name")}</th>
                  <th className="px-4 py-3">{t("Center (Lat, Lng)")}</th>
                  <th className="px-4 py-3">{t("Radius")}</th>
                  <th className="px-4 py-3">{t("Status")}</th>
                  <th className="px-4 py-3 text-right">{t("Action")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {config.serviceZones.map((zone, idx) => (
                  <tr key={zone._id || idx} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {zone.name}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {Number(zone.centerLat).toFixed(4)},{" "}
                      {Number(zone.centerLng).toFixed(4)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {zone.radiusKm} km
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleZone(idx)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${zone.isActive !== false
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                          }`}
                      >
                        {zone.isActive !== false ? t("Active") : t("Inactive")}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteZone(idx)}
                        className="text-rose-500 hover:text-rose-700"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

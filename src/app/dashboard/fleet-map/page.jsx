"use client";

import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import {
  Navigation,
  Radio,
  MapPin,
  Battery,
  BatteryCharging,
  BatteryLow,
  Gauge,
  Compass,
  Phone,
  Car,
  Search,
  Filter,
  RotateCw,
  Maximize2,
  ExternalLink,
  ShieldCheck,
  Layers,
  ChevronRight,
  X,
  Clock,
  ArrowUpRight,
  User,
  SlidersHorizontal,
  ChevronLeft,
  AlertCircle,
  Eye,
  CheckCircle2,
  Play,
  Pause,
  Sparkles,
  Bike,
  CarFront,
  Crown,
  Building2,
  Utensils,
  Zap,
  LocateFixed,
  Star,
} from "lucide-react";
import { apiCall } from "@/lib/apiCall";
import { toast } from "react-toastify";
import { useLanguage } from "@/hooks/use-language";
import { BaseDrawer } from "@/Components/ui/drawer/BaseDrawer";
import { MAPBOX_TOKEN } from "@/Components/MapboxLocationPicker";
import { io } from "socket.io-client";
import Link from "next/link";

// Douala operational center [lng, lat]
const DOUALA_CENTER = [9.767869, 4.051056];
// Yaoundé operational center [lng, lat]
const YAOUNDE_CENTER = [11.5180, 3.8667];

/**
 * Status color palette definition
 * 🟢 Green = FREE (Online & Available)
 * 🟠 Orange = EN_ROUTE (En route to pickup)
 * 🔵 Blue = ON_TRIP (In transit with passenger)
 * ⚪ Grey = OFFLINE
 */
const STATUS_CONFIG = {
  FREE: {
    label: "Free / Online",
    color: "#10B981", // Emerald-500
    borderClass: "border-emerald-500",
    bgClass: "bg-emerald-500",
    textClass: "text-emerald-700",
    badgeBg: "bg-emerald-50 border-emerald-200 text-emerald-700",
    dotClass: "bg-emerald-500 shadow-[0_0_10px_#10B981]",
    pulse: true,
  },
  EN_ROUTE: {
    label: "En Route to Pickup",
    color: "#F97316", // Amber / Orange-500
    borderClass: "border-amber-500",
    bgClass: "bg-amber-500",
    textClass: "text-amber-700",
    badgeBg: "bg-amber-50 border-amber-200 text-amber-700",
    dotClass: "bg-amber-500 shadow-[0_0_10px_#F97316]",
    pulse: true,
  },
  ON_TRIP: {
    label: "On Trip (Passenger on Board)",
    color: "#3B82F6", // Blue-500
    borderClass: "border-blue-500",
    bgClass: "bg-blue-500",
    textClass: "text-blue-700",
    badgeBg: "bg-blue-50 border-blue-200 text-blue-700",
    dotClass: "bg-blue-500 shadow-[0_0_10px_#3B82F6]",
    pulse: true,
  },
  OFFLINE: {
    label: "Offline",
    color: "#94A3B8", // Slate-400
    borderClass: "border-slate-400",
    bgClass: "bg-slate-400",
    textClass: "text-slate-600",
    badgeBg: "bg-slate-100 border-slate-200 text-slate-600",
    dotClass: "bg-slate-400",
    pulse: false,
  },
};

/**
 * Return compass cardinal name from degrees
 */
function getCompassHeading(degrees = 0) {
  const directions = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  const val = Math.round(degrees / 22.5) % 16;
  return `${directions[val]} (${Math.round(degrees)}°)`;
}


function getVehicleSvgIcon(category, color = "#1E293B") {
  if (category === "MOTO") {

    return `
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="5.5" cy="17.5" r="3.5"/>
        <circle cx="18.5" cy="17.5" r="3.5"/>
        <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-3-3 4-3 2 3h4"/>
      </svg>
    `;
  }
  if (category === "VIP") {

    return `
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H7.5c-.7 0-1.4.3-1.8.8L3.5 10.3C2.6 10.6 2 11.4 2 12.3V16c0 .6.4 1 1 1h2"/>
        <circle cx="7" cy="17" r="2.5"/>
        <circle cx="17" cy="17" r="2.5"/>
        <path d="M5 11l2-3h5l2 3"/>
      </svg>
    `;
  }

  return `
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M10 2h4l1 3H9l1-3z" fill="${color}" fill-opacity="0.25"/>
      <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H8c-.7 0-1.3.3-1.8.7L4 10.3C3.1 10.6 2.5 11.4 2.5 12.3V16c0 .6.4 1 1 1h2"/>
      <circle cx="7" cy="17" r="2.5"/>
      <circle cx="17" cy="17" r="2.5"/>
      <path d="M5 11l2-3h10l2 3"/>
    </svg>
  `;
}

export default function FleetMapPage() {
  const { t } = useLanguage();

  // State
  const [drivers, setDrivers] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    free: 0,
    en_route: 0,
    on_trip: 0,
    offline: 0,
    food_count: 0,
    ride_count: 0,
    both_count: 0,
    moto_count: 0,
    taxi_count: 0,
    vip_count: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [socketConnected, setSocketConnected] = useState(false);
  const [lastTelemetryUpdate, setLastTelemetryUpdate] = useState(null);

  // Filters & Search
  const [selectedStatusFilter, setSelectedStatusFilter] = useState("ALL"); // ALL, FREE, EN_ROUTE, ON_TRIP, OFFLINE
  const [selectedServiceFilter, setSelectedServiceFilter] = useState("ALL"); // ALL, RIDE, FOOD, BOTH
  const [selectedVehicleFilter, setSelectedVehicleFilter] = useState("ALL"); // ALL, MOTO, TAXI, VIP
  const [searchQuery, setSearchQuery] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showLegendMobile, setShowLegendMobile] = useState(false);

  // Auto-open roster sidebar only on desktop viewports
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth >= 1024) {
      setIsSidebarOpen(true);
    }
  }, []);

  // Selected driver for Telemetry Drawer
  const [selectedDriver, setSelectedDriver] = useState(null);

  // Simulation State
  const [isSimulating, setIsSimulating] = useState(false);
  const simulationTimerRef = useRef(null);
  const hasAutoFittedRef = useRef(false);

  // Refs
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const mapboxglRef = useRef(null);
  const markersRef = useRef(new Map()); // driver_id -> mapboxgl.Marker instance
  const socketRef = useRef(null);
  const driversMapRef = useRef(new Map()); // driver_id -> driver object

  // Keep driversMapRef in sync
  useEffect(() => {
    const map = new Map();
    drivers.forEach((d) => map.set(d.driver_id, d));
    driversMapRef.current = map;
  }, [drivers]);

  // Keep selectedDriver in sync with incoming telemetry
  useEffect(() => {
    if (selectedDriver) {
      const fresh = driversMapRef.current.get(selectedDriver.driver_id);
      if (fresh) {
        setSelectedDriver(fresh);
      }
    }
  }, [drivers]);

  /**
   * Fetch live fleet snapshot from backend
   */
  const fetchLiveFleet = useCallback(async (quiet = false) => {
    try {
      if (!quiet) setIsLoading(true);
      const res = await apiCall({
        method: "GET",
        url: "/admin/fleet/live",
      });

      if (res) {
        const payload = res.data?.data || res.data || res;
        const list = Array.isArray(payload.drivers)
          ? payload.drivers
          : Array.isArray(res.drivers)
          ? res.drivers
          : [];
        const stats = payload.summary || res.summary || {};
        setDrivers(list);
        setSummary(stats);
        setLastTelemetryUpdate(new Date());

        // Automatically fit bounds to encompass active/online drivers on first load
        if (list.length > 0 && !hasAutoFittedRef.current) {
          hasAutoFittedRef.current = true;
          setTimeout(() => {
            if (mapRef.current && mapboxglRef.current) {
              const activeDrivers = list.filter(
                (d) => d.status === "FREE" || d.status === "EN_ROUTE" || d.status === "ON_TRIP"
              );
              const targetList = activeDrivers.length > 0 ? activeDrivers : list;
              const bounds = new mapboxglRef.current.LngLatBounds();
              let count = 0;
              targetList.forEach((d) => {
                if (d.coordinates && Array.isArray(d.coordinates) && d.coordinates.length >= 2) {
                  const [lng, lat] = d.coordinates;
                  if (!isNaN(lng) && !isNaN(lat) && (lng !== 0 || lat !== 0)) {
                    bounds.extend([lng, lat]);
                    count++;
                  }
                }
              });
              if (count > 0) {
                const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
                mapRef.current.fitBounds(bounds, {
                  padding: isMobile
                    ? { top: 50, bottom: 50, left: 20, right: 20 }
                    : { top: 80, bottom: 80, left: isSidebarOpen ? 340 : 80, right: 80 },
                  maxZoom: 14.5,
                  duration: 1200,
                });
              }
            }
          }, 600);
        }
      }
    } catch (err) {
      console.error("[FleetMap] Failed to fetch fleet state:", err);
      if (!quiet) {
        toast.error(t("Failed to load live fleet coordinates"));
      }
    } finally {
      if (!quiet) setIsLoading(false);
    }
  }, [t, isSidebarOpen]);

  /**
   * Initialize Mapbox GL instance
   */
  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      try {
        const mapboxgl = (await import("mapbox-gl")).default;
        mapboxglRef.current = mapboxgl;
        mapboxgl.accessToken = MAPBOX_TOKEN;

        if (!mapContainerRef.current || mapRef.current) return;

        const map = new mapboxgl.Map({
          container: mapContainerRef.current,
          style: "mapbox://styles/mapbox/streets-v12",
          center: DOUALA_CENTER,
          zoom: 12.2,
          pitch: 30, // 30 deg slant for realistic fleet overview
        });

        // Add standard navigation controls (zoom, compass)
        map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), "top-right");

        // Add fullscreen control
        map.addControl(new mapboxgl.FullscreenControl(), "top-right");

        map.on("load", () => {
          if (!isMounted) return;
          mapRef.current = map;
          // Trigger resize once container dimensions settle
          map.resize();
          // Initial REST hydration
          fetchLiveFleet();
        });
      } catch (err) {
        console.error("[FleetMap] Mapbox initialization failed:", err);
      }
    }

    initMap();

    return () => {
      isMounted = false;
      if (markersRef.current) {
        markersRef.current.forEach((marker) => marker.remove());
        markersRef.current.clear();
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [fetchLiveFleet]);

  // Handle map container resize whenever sidebar collapses or expands
  useEffect(() => {
    const timer = setTimeout(() => {
      if (mapRef.current) {
        mapRef.current.resize();
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [isSidebarOpen]);

  // Adaptive Polling Fallback:
  // When WebSocket stream is unavailable/reconnecting, poll live fleet every 5 seconds.
  // When WebSocket stream is connected, poll every 20 seconds as background reconciliation.
  useEffect(() => {
    const pollInterval = socketConnected ? 20000 : 5000;
    const intervalId = setInterval(() => {
      fetchLiveFleet(true); // quiet background poll
    }, pollInterval);

    return () => clearInterval(intervalId);
  }, [socketConnected, fetchLiveFleet]);

  /**
   * Initialize WebSocket Stream connection (Socket.io)
   */
  useEffect(() => {
    const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/v1/api/";
    const socketBase = rawApiUrl.replace(/\/v1\/api\/?$/, "");

    const socket = io(socketBase, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketConnected(true);
      // Join live fleet telemetry room
      socket.emit("join_admin_fleet");
    });

    socket.io?.on("reconnect", () => {
      setSocketConnected(true);
      socket.emit("join_admin_fleet");
      fetchLiveFleet(true);
    });

    socket.on("disconnect", () => {
      setSocketConnected(false);
    });

    // 5-second Driver Telemetry event from driver pings
    socket.on("fleet_driver_telemetry", (packet) => {
      if (!packet || !packet.driver_id) return;
      setLastTelemetryUpdate(new Date());

      setDrivers((prev) => {
        const index = prev.findIndex((d) => d.driver_id === packet.driver_id);
        if (index >= 0) {
          const updated = [...prev];
          const old = updated[index];
          updated[index] = {
            ...old,
            ...packet,
            service_type: packet.service_type || old.service_type,
            coordinates: packet.coordinates || old.coordinates,
            telemetry: {
              ...old.telemetry,
              ...(packet.telemetry || {}),
              last_ping: new Date(),
            },
            status: packet.status || old.status,
            active_ride: packet.active_ride !== undefined ? packet.active_ride : old.active_ride,
          };
          return updated;
        } else {
          // New driver came online
          return [packet, ...prev];
        }
      });
    });

    // Ride lifecycle events: driver accepted/started/completed ride
    socket.on("fleet_ride_event", () => {
      // Re-hydrate quietly to keep active rides in exact sync
      fetchLiveFleet(true);
    });

    socket.on("food_order_updated", () => {
      fetchLiveFleet(true);
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.emit("leave_admin_fleet");
        socketRef.current.disconnect();
      }
    };
  }, [fetchLiveFleet]);

  /**
   * Filter drivers list based on status, service type (Ride / Food / Both), vehicle category, and search query
   */
  const filteredDrivers = useMemo(() => {
    return drivers.filter((driver) => {
      // Status filter
      if (selectedStatusFilter !== "ALL" && driver.status !== selectedStatusFilter) {
        return false;
      }
      // Service filter (FOOD, RIDE, BOTH)
      if (selectedServiceFilter !== "ALL") {
        if (selectedServiceFilter === "BOTH" && driver.service_type !== "BOTH") {
          return false;
        }
        if (selectedServiceFilter === "FOOD" && driver.service_type !== "FOOD" && driver.service_type !== "BOTH") {
          return false;
        }
        if (selectedServiceFilter === "RIDE" && driver.service_type !== "RIDE" && driver.service_type !== "BOTH") {
          return false;
        }
      }
      // Vehicle type filter
      if (selectedVehicleFilter !== "ALL" && driver.vehicle_category !== selectedVehicleFilter) {
        return false;
      }
      // Text search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nameMatch = (driver.name || "").toLowerCase().includes(q);
        const phoneMatch = (driver.phone || "").toLowerCase().includes(q);
        const plateMatch = (driver.vehicle?.plate || "").toLowerCase().includes(q);
        const modelMatch = (driver.vehicle?.model || "").toLowerCase().includes(q);
        const serviceMatch = (driver.service_type || "").toLowerCase().includes(q);
        const rideMatch = (driver.active_ride?.order_id || "").toLowerCase().includes(q);
        if (!nameMatch && !phoneMatch && !plateMatch && !modelMatch && !serviceMatch && !rideMatch) {
          return false;
        }
      }
      return true;
    });
  }, [drivers, selectedStatusFilter, selectedServiceFilter, selectedVehicleFilter, searchQuery]);

  /**
   * Sync Mapbox Markers with filtered drivers
   */
  useEffect(() => {
    const map = mapRef.current;
    const mapboxgl = mapboxglRef.current;
    if (!map || !mapboxgl) return;

    const currentMarkers = markersRef.current;
    const activeDriverIds = new Set(filteredDrivers.map((d) => d.driver_id));

    // Remove markers that are no longer in filtered list
    for (const [id, marker] of currentMarkers.entries()) {
      if (!activeDriverIds.has(id)) {
        marker.remove();
        currentMarkers.delete(id);
      }
    }

    // Add or update markers
    filteredDrivers.forEach((driver) => {
      const coords = driver.coordinates;
      if (!coords || !Array.isArray(coords) || coords.length !== 2) return;
      const [lng, lat] = coords;
      if (isNaN(lng) || isNaN(lat)) return;

      const statusConf = STATUS_CONFIG[driver.status] || STATUS_CONFIG.OFFLINE;
      const bearing = driver.telemetry?.bearing || 0;
      const vehicleCategory = driver.vehicle_category || "TAXI";

      if (currentMarkers.has(driver.driver_id)) {
        // Update existing marker
        const marker = currentMarkers.get(driver.driver_id);
        marker.setLngLat([lng, lat]);

        // Update bearing arrow & status style on DOM element
        const el = marker.getElement();
        if (el) {
          // Update status color ring
          el.style.borderColor = statusConf.color;
          // Rotate vehicle icon or bearing pointer
          const iconWrap = el.querySelector(".navio-marker-icon");
          if (iconWrap) {
            iconWrap.style.transform = `rotate(${bearing}deg)`;
          }
          // Update tooltip
          const tooltip = el.querySelector(".navio-marker-tooltip");
          if (tooltip) {
            tooltip.textContent = `${driver.name} (${
              driver.service_type === "BOTH"
                ? "Dual: Ride+Food"
                : driver.service_type === "FOOD"
                ? "Food Delivery"
                : "Rides"
            }) • ${driver.telemetry?.speed || 0} km/h • ${driver.status}`;
          }
        }
      } else {
        // Create custom DOM Marker
        const el = document.createElement("div");
        el.className = "navio-driver-marker-wrap relative cursor-pointer group select-none";
        el.style.width = "48px";
        el.style.height = "48px";

        // HTML Inner Content
        const isOnline = driver.status !== "OFFLINE";
        const pulseEffect = isOnline
          ? `<div class="absolute -inset-1.5 rounded-full animate-ping opacity-35" style="background-color: ${statusConf.color}"></div>`
          : "";

        const serviceBadgeHtml =
          driver.service_type === "FOOD"
            ? `<div class="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-orange-500 text-white flex items-center justify-center text-[9px] shadow border border-white" title="Food Delivery">🍔</div>`
            : driver.service_type === "BOTH"
            ? `<div class="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-purple-600 text-white flex items-center justify-center text-[9px] shadow border border-white" title="Dual Service (Ride + Food)">⚡</div>`
            : `<div class="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[9px] shadow border border-white" title="Rides">🚗</div>`;

        el.innerHTML = `
          ${pulseEffect}
          <div class="navio-marker-pin relative flex items-center justify-center w-full h-full bg-white rounded-full shadow-lg border-2 transition-transform duration-200 group-hover:scale-110" style="border-color: ${statusConf.color}">
            <!-- Service type badge -->
            ${serviceBadgeHtml}
            <!-- Directional pointer arrow -->
            <div class="navio-marker-icon flex items-center justify-center w-full h-full transition-transform duration-300" style="transform: rotate(${bearing}deg)">
              ${getVehicleSvgIcon(vehicleCategory, statusConf.color)}
            </div>
            <!-- Battery mini-pill -->
            <div class="absolute -bottom-1 -right-1 px-1 py-0.2 bg-gray-900 text-[9px] font-bold text-white rounded-full flex items-center shadow">
              ${driver.telemetry?.battery ?? 90}%
            </div>
            <!-- Mini status badge dot -->
            <div class="absolute -top-1 -right-1 w-3 h-3 rounded-full border border-white" style="background-color: ${statusConf.color}"></div>
          </div>
          <!-- Hover Tooltip -->
          <div class="navio-marker-tooltip absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2.5 py-1 bg-gray-900/95 backdrop-blur text-white text-xs font-medium rounded-md whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 shadow-md">
            ${driver.name} (${
              driver.service_type === "BOTH"
                ? "Dual: Ride+Food"
                : driver.service_type === "FOOD"
                ? "Food Delivery"
                : "Rides"
            }) • ${driver.telemetry?.speed || 0} km/h • ${driver.status}
          </div>
        `;

        // Click handler to open Telemetry Drawer
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          setSelectedDriver(driver);
          // Pan camera to driver
          map.flyTo({
            center: [lng, lat],
            zoom: Math.max(map.getZoom(), 15),
            speed: 1.2,
          });
        });

        const newMarker = new mapboxgl.Marker({
          element: el,
          anchor: "center",
        })
          .setLngLat([lng, lat])
          .addTo(map);

        currentMarkers.set(driver.driver_id, newMarker);
      }
    });
  }, [filteredDrivers]);

  /**
   * Status filter click handler that auto-centers map on matching drivers
   */
  const handleSelectStatusFilter = (status) => {
    const nextStatus = selectedStatusFilter === status ? "ALL" : status;
    setSelectedStatusFilter(nextStatus);

    setTimeout(() => {
      if (!mapRef.current || !mapboxglRef.current) return;
      const targetDrivers =
        nextStatus === "ALL"
          ? drivers
          : drivers.filter((d) => d.status === nextStatus);

      if (targetDrivers.length === 1 && targetDrivers[0].coordinates) {
        handleFocusDriver(targetDrivers[0]);
      } else if (targetDrivers.length > 1) {
        fitFleetBounds(targetDrivers);
      }
    }, 150);
  };

  /**
   * Instantly focus on online drivers
   */
  const handleFocusOnlineDrivers = () => {
    const activeDrivers = drivers.filter(
      (d) => d.status === "FREE" || d.status === "EN_ROUTE" || d.status === "ON_TRIP"
    );
    if (!activeDrivers.length) {
      toast.info(t("No active or online drivers right now"));
      return;
    }
    if (activeDrivers.length === 1 && activeDrivers[0].coordinates) {
      handleFocusDriver(activeDrivers[0]);
      toast.success(t(`Focused on online driver: ${activeDrivers[0].name}`));
    } else {
      fitFleetBounds(activeDrivers);
      toast.success(t(`Framed ${activeDrivers.length} active drivers on map`));
    }
  };

  /**
   * Fit map camera bounds to encompass all visible drivers
   */
  const fitFleetBounds = useCallback((driverList = filteredDrivers) => {
    if (!mapRef.current || !mapboxglRef.current) return;
    const targetList = driverList && driverList.length > 0 ? driverList : drivers;
    if (!targetList || !targetList.length) {
      handleResetDouala();
      return;
    }

    const bounds = new mapboxglRef.current.LngLatBounds();
    let validCount = 0;

    targetList.forEach((d) => {
      if (d.coordinates && Array.isArray(d.coordinates) && d.coordinates.length >= 2) {
        const [lng, lat] = d.coordinates;
        if (!isNaN(lng) && !isNaN(lat) && (lng !== 0 || lat !== 0)) {
          bounds.extend([lng, lat]);
          validCount++;
        }
      }
    });

    if (validCount > 0) {
      const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
      mapRef.current.fitBounds(bounds, {
        padding: isMobile
          ? { top: 40, bottom: 40, left: 20, right: 20 }
          : { top: 90, bottom: 90, left: isSidebarOpen ? 360 : 90, right: 90 },
        maxZoom: 14.5,
        duration: 1200,
      });
    } else {
      handleResetDouala();
    }
  }, [filteredDrivers, drivers, isSidebarOpen]);

  /**
   * Center map on Douala city view
   */
  const handleResetDouala = () => {
    if (!mapRef.current) return;
    mapRef.current.flyTo({
      center: DOUALA_CENTER,
      zoom: 12.5,
      pitch: 30,
      speed: 1.2,
    });
  };

  /**
   * Center map on Yaounde city view
   */
  const handleResetYaounde = () => {
    if (!mapRef.current) return;
    mapRef.current.flyTo({
      center: YAOUNDE_CENTER,
      zoom: 12.5,
      pitch: 30,
      speed: 1.2,
    });
  };

  /**
   * Toggle Live Simulation Test: Simulates real GPS movement and 5s pings
   */
  const toggleSimulation = () => {
    if (isSimulating) {
      if (simulationTimerRef.current) {
        clearInterval(simulationTimerRef.current);
        simulationTimerRef.current = null;
      }
      setIsSimulating(false);
      toast.info(t("Live movement simulation stopped"));
      return;
    }

    const onlineDriver =
      drivers.find((d) => d.status === "FREE" || d.status === "ON_TRIP" || d.status === "EN_ROUTE") ||
      drivers[0];

    if (!onlineDriver || !onlineDriver.coordinates) {
      toast.warn(t("No driver loaded to simulate"));
      return;
    }

    setIsSimulating(true);
    toast.success(t(`Simulating live movement for ${onlineDriver.name}... Watch the marker move!`));

    // Focus camera on target driver
    handleFocusDriver(onlineDriver);

    let curLng = onlineDriver.coordinates[0];
    let curLat = onlineDriver.coordinates[1];
    let curBearing = onlineDriver.telemetry?.bearing || 50;
    let curSpeed = 34;
    let curBattery = onlineDriver.telemetry?.battery || 92;

    simulationTimerRef.current = setInterval(() => {
      // Step ~35m in bearing direction
      const rad = (curBearing * Math.PI) / 180;
      const step = 0.00035;
      curLng += Math.sin(rad) * step;
      curLat += Math.cos(rad) * step;
      curBearing = Math.round((curBearing + (Math.random() * 24 - 12) + 360) % 360);
      curSpeed = Math.floor(25 + Math.random() * 30);
      curBattery = Math.max(15, curBattery - 0.05);

      const simPacket = {
        driver_id: onlineDriver.driver_id,
        user_id: onlineDriver.user_id,
        name: onlineDriver.name,
        phone: onlineDriver.phone,
        avatar: onlineDriver.avatar,
        status: onlineDriver.status === "OFFLINE" ? "FREE" : onlineDriver.status,
        vehicle_category: onlineDriver.vehicle_category,
        coordinates: [Number(curLng.toFixed(6)), Number(curLat.toFixed(6))],
        telemetry: {
          speed: curSpeed,
          bearing: curBearing,
          battery: Math.round(curBattery),
          last_ping: new Date(),
        },
        active_ride: onlineDriver.active_ride,
      };

      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.emit("driver_telemetry", simPacket);
      } else {
        setDrivers((prev) =>
          prev.map((d) => (d.driver_id === simPacket.driver_id ? { ...d, ...simPacket } : d))
        );
      }
    }, 2500);
  };

  useEffect(() => {
    return () => {
      if (simulationTimerRef.current) {
        clearInterval(simulationTimerRef.current);
      }
    };
  }, []);

  /**
   * Fly map to a specific driver
   */
  const handleFocusDriver = (driver) => {
    setSelectedDriver(driver);
    if (!mapRef.current || !driver.coordinates || !Array.isArray(driver.coordinates) || driver.coordinates.length < 2) return;
    const [lng, lat] = driver.coordinates;
    if (typeof lng !== "number" || typeof lat !== "number" || isNaN(lng) || isNaN(lat)) return;
    mapRef.current.flyTo({
      center: [lng, lat],
      zoom: 15.5,
      pitch: 45,
      speed: 1.4,
    });
  };

  return (
    <div className="relative flex flex-col h-[calc(100dvh-120px)] md:h-[calc(100dvh-100px)] w-full overflow-hidden bg-slate-900 rounded-2xl shadow-xl">
      {/* ================= TOP TELEMETRY SUMMARY HEADER ================= */}
      <div className="relative z-10 shrink-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-gray-200 dark:border-slate-800 px-3 sm:px-4 py-2 sm:py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          {/* Title & Live Status */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 shrink-0">
              <Navigation className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h1 className="text-sm sm:text-base font-bold text-gray-900 dark:text-white truncate">
                  {t("Admin Live Fleet Map & Telemetry")}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-semibold shrink-0 ${
                    socketConnected
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-300"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-300"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-500 ${
                      socketConnected ? "animate-ping" : "animate-pulse"
                    }`}
                  />
                  {socketConnected ? t("Live 5s Stream") : t("Live Polling (5s)")}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-gray-500 dark:text-slate-400 truncate">
                Douala Metro Hub • Redis Geo + WebSocket Telemetry
                {lastTelemetryUpdate && (
                  <span className="ml-1 sm:ml-2 text-gray-400 font-mono">
                    (ping: {new Date(lastTelemetryUpdate).toLocaleTimeString()})
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Quick Stat Tiles */}
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 max-w-full no-scrollbar shrink-0">
            {/* Total */}
            <div className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 bg-gray-100 dark:bg-slate-800 rounded-lg text-xs font-semibold text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-slate-700 shrink-0">
              <Layers className="w-3.5 h-3.5 text-gray-500" />
              <span>{t("Total")}:</span>
              <span className="font-bold text-gray-900 dark:text-white">{summary?.total ?? drivers.length}</span>
            </div>

            {/* Free (Green) */}
            <button
              onClick={() => handleSelectStatusFilter("FREE")}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold border transition-all shrink-0 cursor-pointer ${
                selectedStatusFilter === "FREE"
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_#10B981] animate-pulse" />
              <span>{t("Free")}:</span>
              <span className="font-bold">{summary?.free ?? 0}</span>
            </button>

            {/* En Route (Orange) */}
            <button
              onClick={() => handleSelectStatusFilter("EN_ROUTE")}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold border transition-all shrink-0 cursor-pointer ${
                selectedStatusFilter === "EN_ROUTE"
                  ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                  : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-500 shadow-[0_0_6px_#F97316]" />
              <span>{t("En Route")}:</span>
              <span className="font-bold">{summary?.en_route ?? 0}</span>
            </button>

            {/* On Trip (Blue) */}
            <button
              onClick={() => handleSelectStatusFilter("ON_TRIP")}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold border transition-all shrink-0 cursor-pointer ${
                selectedStatusFilter === "ON_TRIP"
                  ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                  : "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_6px_#3B82F6]" />
              <span>{t("On Trip")}:</span>
              <span className="font-bold">{summary?.on_trip ?? 0}</span>
            </button>

            {/* Offline (Grey) */}
            <button
              onClick={() => handleSelectStatusFilter("OFFLINE")}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold border transition-all shrink-0 cursor-pointer ${
                selectedStatusFilter === "OFFLINE"
                  ? "bg-slate-600 text-white border-slate-600 shadow-sm"
                  : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-slate-400" />
              <span>{t("Offline")}:</span>
              <span className="font-bold">{summary?.offline ?? 0}</span>
            </button>

            {/* Vertical Separator */}
            <div className="h-5 w-px bg-gray-200 dark:bg-slate-700 shrink-0 mx-0.5" />

            {/* Service Filters: Rides, Food, Both */}
            <button
              onClick={() => setSelectedServiceFilter(selectedServiceFilter === "RIDE" ? "ALL" : "RIDE")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all shrink-0 cursor-pointer ${
                selectedServiceFilter === "RIDE"
                  ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                  : "bg-blue-50/70 text-blue-700 border-blue-200 hover:bg-blue-100"
              }`}
              title={t("Filter Ride Hailing Drivers")}
            >
              <Car className="w-3 h-3 text-current" />
              <span>{t("Rides")}:</span>
              <span className="font-bold">{summary?.ride_count ?? 0}</span>
            </button>

            <button
              onClick={() => setSelectedServiceFilter(selectedServiceFilter === "FOOD" ? "ALL" : "FOOD")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all shrink-0 cursor-pointer ${
                selectedServiceFilter === "FOOD"
                  ? "bg-orange-600 text-white border-orange-600 shadow-sm"
                  : "bg-orange-50/70 text-orange-700 border-orange-200 hover:bg-orange-100"
              }`}
              title={t("Filter Food Delivery Riders")}
            >
              <Utensils className="w-3 h-3 text-current" />
              <span>{t("Food")}:</span>
              <span className="font-bold">{summary?.food_count ?? 0}</span>
            </button>

            <button
              onClick={() => setSelectedServiceFilter(selectedServiceFilter === "BOTH" ? "ALL" : "BOTH")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all shrink-0 cursor-pointer ${
                selectedServiceFilter === "BOTH"
                  ? "bg-purple-600 text-white border-purple-600 shadow-sm"
                  : "bg-purple-50/70 text-purple-700 border-purple-200 hover:bg-purple-100"
              }`}
              title={t("Filter Dual Drivers (Rides & Food Delivery)")}
            >
              <Zap className="w-3 h-3 text-current" />
              <span>{t("Both")}:</span>
              <span className="font-bold">{summary?.both_count ?? 0}</span>
            </button>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Quick Focus Online Drivers Button */}
            {summary.free > 0 && (
              <button
                onClick={handleFocusOnlineDrivers}
                title={t("Pan camera directly to online drivers")}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition shrink-0 cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5 animate-pulse" />
                <span>{t("Focus Online")} ({summary.free})</span>
              </button>
            )}

            {/* Fit All Fleet bounds */}
            <button
              onClick={() => fitFleetBounds()}
              title={t("Zoom to fit all fleet drivers")}
              className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 shadow-sm transition shrink-0 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">{t("Fit All")}</span>
            </button>

            {/* Quick City Presets (Desktop) */}
            <div className="hidden lg:flex items-center rounded-lg border border-gray-300 bg-white p-0.5 text-xs">
              <button
                onClick={handleResetDouala}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium text-gray-700 hover:bg-gray-100 transition cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Douala</span>
              </button>
              <button
                onClick={handleResetYaounde}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium text-gray-700 hover:bg-gray-100 transition cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                <span>Yaoundé</span>
              </button>
            </div>

            {/* Live Movement Simulator Toggle (Single Instance) */}
            <button
              onClick={toggleSimulation}
              title={isSimulating ? t("Stop Simulation") : t("Simulate live GPS movement and telemetries")}
              className={`flex items-center gap-1 px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg border shadow-sm transition shrink-0 ${isSimulating
                  ? "bg-amber-500 text-white border-amber-600 animate-pulse"
                  : "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100"
                }`}
            >
              {isSimulating ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t("Stop Sim")}</span>
                  <span className="sm:hidden">{t("Stop")}</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span className="hidden sm:inline">{t("Simulate Movement")}</span>
                  <span className="sm:hidden">{t("Sim")}</span>
                </>
              )}
            </button>

            {/* Refresh Snapshot */}
            <button
              onClick={() => fetchLiveFleet(false)}
              disabled={isLoading}
              title={t("Refresh Telemetry")}
              className="p-1.5 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 shadow-sm transition disabled:opacity-50 shrink-0"
            >
              <RotateCw className={`w-4 h-4 ${isLoading ? "animate-spin text-emerald-600" : ""}`} />
            </button>

            {/* Toggle Sidebar */}
            <button
              onClick={() => setIsSidebarOpen((prev) => !prev)}
              className={`flex items-center gap-1 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg border shadow-sm transition shrink-0 ${isSidebarOpen
                  ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                  : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">{isSidebarOpen ? t("Hide List") : t("Show List")}</span>
              <span className="sm:hidden">{isSidebarOpen ? t("Hide") : t("List")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================= MAIN MAP + COLLAPSIBLE FLEET ROSTER ================= */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        {/* MAPBOX CONTAINER */}
        <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-0" />

        {/* QUICK FOCUS ONLINE DRIVERS BUTTON (Floating on top of Map) */}
        {summary.free > 0 && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 pointer-events-auto">
            <button
              onClick={handleFocusOnlineDrivers}
              className="flex items-center gap-2 px-3.5 sm:px-4 py-1.5 sm:py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-full text-xs font-bold shadow-xl border-2 border-white transition-all cursor-pointer hover:shadow-emerald-500/25"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
              <span>{t("View Online Drivers")} ({summary.free})</span>
              <LocateFixed className="w-4 h-4 ml-0.5" />
            </button>
          </div>
        )}

        {/* MAP FLOATING LEGEND (Bottom Left) */}
        <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 z-10 pointer-events-auto">
          {/* Mobile Collapsed Button */}
          {!showLegendMobile && (
            <button
              onClick={() => setShowLegendMobile(true)}
              className="sm:hidden px-2.5 py-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-xl border border-gray-200 dark:border-slate-800 shadow-lg text-xs font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t("Legend")}</span>
            </button>
          )}

          {/* Legend Box: always visible on desktop (sm+), toggled on mobile */}
          <div className={`${showLegendMobile ? "block" : "hidden sm:block"} p-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-xl border border-gray-200 dark:border-slate-800 shadow-xl max-w-[270px] sm:max-w-xs transition-all`}>
            <div className="flex items-center justify-between text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">
              <span>{t("Marker Legend & Vehicle Codes")}</span>
              <button
                onClick={() => setShowLegendMobile(false)}
                className="sm:hidden p-0.5 text-gray-400 hover:text-gray-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-500 border border-white shadow-sm" />
                <span className="font-medium text-gray-700 dark:text-gray-300">{t("Free (Online)")}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-amber-500 border border-white shadow-sm" />
                <span className="font-medium text-gray-700 dark:text-gray-300">{t("En Route")}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-blue-500 border border-white shadow-sm" />
                <span className="font-medium text-gray-700 dark:text-gray-300">{t("On Trip")}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-slate-400 border border-white shadow-sm" />
                <span className="font-medium text-gray-700 dark:text-gray-300">{t("Offline")}</span>
              </div>
            </div>
            {/* Service & Vehicle Codes Footer */}
            <div className="mt-2.5 pt-2 border-t border-gray-100 dark:border-slate-800 space-y-1.5 text-[11px] text-gray-500">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Car className="w-3.5 h-3.5 text-blue-600" />
                  <span>Rides ({summary?.ride_count ?? 0})</span>
                </span>
                <span className="flex items-center gap-1">
                  <Utensils className="w-3.5 h-3.5 text-orange-500" />
                  <span>Food ({summary?.food_count ?? 0})</span>
                </span>
                <span className="flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-purple-600" />
                  <span>Dual ({summary?.both_count ?? 0})</span>
                </span>
              </div>
              <div className="flex items-center justify-between text-gray-400">
                <span className="flex items-center gap-1">
                  <Bike className="w-3 h-3 text-emerald-600" />
                  <span>Moto ({summary?.moto_count ?? 0})</span>
                </span>
                <span className="flex items-center gap-1">
                  <CarFront className="w-3 h-3 text-amber-500" />
                  <span>Taxi ({summary?.taxi_count ?? 0})</span>
                </span>
                <span className="flex items-center gap-1">
                  <Crown className="w-3 h-3 text-blue-500" />
                  <span>VIP ({summary?.vip_count ?? 0})</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ================= COLLAPSIBLE FLEET ROSTER SIDEBAR ================= */}
        {isSidebarOpen && (
          <div className="absolute top-2 left-2 right-2 bottom-6 sm:top-4 sm:left-4 sm:right-auto sm:bottom-20 z-20 w-auto sm:w-80 max-w-[calc(100vw-16px)] sm:max-w-xs bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden transition-all duration-300">
            {/* Sidebar Search & Filter Bar */}
            <div className="p-3 border-b border-gray-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-emerald-600" />
                  {t("Fleet Roster")} ({filteredDrivers.length})
                </span>
                <button
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search Input */}
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder={t("Filter driver, phone, plate...")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Service Category Tabs (ALL, RIDES, FOOD, BOTH) */}
              <div className="space-y-1 pt-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500 block">
                  {t("Service Category")}
                </span>
                <div className="grid grid-cols-4 gap-1">
                  <button
                    onClick={() => setSelectedServiceFilter("ALL")}
                    className={`py-1 px-1 rounded-md text-[10px] font-bold border transition text-center cursor-pointer ${
                      selectedServiceFilter === "ALL"
                        ? "bg-gray-900 text-white border-gray-900 shadow-2xs"
                        : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    {t("All")}
                  </button>
                  <button
                    onClick={() => setSelectedServiceFilter("RIDE")}
                    className={`py-1 px-1 rounded-md text-[10px] font-bold border transition text-center cursor-pointer ${
                      selectedServiceFilter === "RIDE"
                        ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                        : "bg-blue-50/70 text-blue-700 border-blue-200 hover:bg-blue-100"
                    }`}
                  >
                    🚗 {t("Rides")}
                  </button>
                  <button
                    onClick={() => setSelectedServiceFilter("FOOD")}
                    className={`py-1 px-1 rounded-md text-[10px] font-bold border transition text-center cursor-pointer ${
                      selectedServiceFilter === "FOOD"
                        ? "bg-orange-600 text-white border-orange-600 shadow-2xs"
                        : "bg-orange-50/70 text-orange-700 border-orange-200 hover:bg-orange-100"
                    }`}
                  >
                    🍔 {t("Food")}
                  </button>
                  <button
                    onClick={() => setSelectedServiceFilter("BOTH")}
                    className={`py-1 px-1 rounded-md text-[10px] font-bold border transition text-center cursor-pointer ${
                      selectedServiceFilter === "BOTH"
                        ? "bg-purple-600 text-white border-purple-600 shadow-2xs"
                        : "bg-purple-50/70 text-purple-700 border-purple-200 hover:bg-purple-100"
                    }`}
                  >
                    ⚡ {t("Both")}
                  </button>
                </div>
              </div>

              {/* Vehicle Category Filter Buttons */}
              <div className="flex items-center gap-1 pt-0.5">
                <button
                  onClick={() => setSelectedVehicleFilter("ALL")}
                  className={`flex-1 py-1 px-1.5 rounded-md text-[11px] font-semibold border transition text-center cursor-pointer ${
                    selectedVehicleFilter === "ALL"
                      ? "bg-gray-900 text-white border-gray-900"
                      : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  {t("All")}
                </button>
                <button
                  onClick={() => setSelectedVehicleFilter("MOTO")}
                  className={`flex-1 py-1 px-1.5 rounded-md text-[11px] font-semibold border transition text-center cursor-pointer ${
                    selectedVehicleFilter === "MOTO"
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  <span className="flex items-center justify-center gap-1">
                    <Bike className="w-3 h-3" />
                    <span>{t("Moto")}</span>
                  </span>
                </button>
                <button
                  onClick={() => setSelectedVehicleFilter("TAXI")}
                  className={`flex-1 py-1 px-1.5 rounded-md text-[11px] font-semibold border transition text-center cursor-pointer ${
                    selectedVehicleFilter === "TAXI"
                      ? "bg-amber-600 text-white border-amber-600"
                      : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  <span className="flex items-center justify-center gap-1">
                    <CarFront className="w-3 h-3" />
                    <span>{t("Taxi")}</span>
                  </span>
                </button>
                <button
                  onClick={() => setSelectedVehicleFilter("VIP")}
                  className={`flex-1 py-1 px-1.5 rounded-md text-[11px] font-semibold border transition text-center cursor-pointer ${
                    selectedVehicleFilter === "VIP"
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  <span className="flex items-center justify-center gap-1">
                    <Crown className="w-3 h-3" />
                    <span>{t("VIP")}</span>
                  </span>
                </button>
              </div>
            </div>

            {/* Drivers Scrollable List */}
            <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-800 p-1">
              {filteredDrivers.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-400">
                  <p>{t("No drivers matching filter.")}</p>
                </div>
              ) : (
                filteredDrivers.map((driver) => {
                  const conf = STATUS_CONFIG[driver.status] || STATUS_CONFIG.OFFLINE;
                  const isSelected = selectedDriver?.driver_id === driver.driver_id;
                  const isOnline = driver.status !== "OFFLINE";

                  return (
                    <div
                      key={driver.driver_id}
                      onClick={() => handleFocusDriver(driver)}
                      className={`group p-2.5 rounded-xl cursor-pointer transition-all flex items-center justify-between gap-2.5 ${
                        isSelected
                          ? "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700"
                          : "hover:bg-gray-50 dark:hover:bg-slate-800/60"
                      }`}
                    >
                      {/* Driver Avatar + Vehicle Pin */}
                      <div className="relative shrink-0">
                        {driver.avatar ? (
                          <img
                            src={driver.avatar}
                            alt={driver.name}
                            className={`w-10 h-10 rounded-full object-cover border ${
                              isOnline ? "ring-2 ring-emerald-500" : "border-gray-200"
                            }`}
                          />
                        ) : (
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${
                              isOnline
                                ? "bg-emerald-100 text-emerald-800 ring-2 ring-emerald-500"
                                : "bg-gradient-to-br from-gray-100 to-gray-200 dark:from-slate-700 dark:to-slate-800 text-gray-700 dark:text-gray-200"
                            }`}
                          >
                            {driver.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 ${
                            conf.bgClass
                          } ${isOnline ? "animate-pulse" : ""}`}
                        />
                      </div>

                      {/* Info Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                            {driver.name}
                          </span>
                          {driver.verified && (
                            <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                          )}
                          <div className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-amber-50 border border-amber-200/80 text-amber-900 font-bold text-[10px] shrink-0 ml-auto">
                            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500 shrink-0" />
                            <span>
                              {driver.avgRating || driver.rating
                                ? Number(driver.avgRating || driver.rating).toFixed(1)
                                : "5.0"}
                            </span>
                          </div>
                        </div>

                        {/* Service Type Tag */}
                        <div className="flex items-center gap-1 mt-0.5">
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-bold ${
                              driver.service_type === "BOTH"
                                ? "bg-purple-50 text-purple-700 border border-purple-200"
                                : driver.service_type === "FOOD"
                                ? "bg-orange-50 text-orange-700 border border-orange-200"
                                : "bg-blue-50 text-blue-700 border border-blue-200"
                            }`}
                          >
                            {driver.service_type === "BOTH" ? (
                              <>
                                <Sparkles className="w-2.5 h-2.5 text-purple-600" />
                                <span>Dual (Ride+Food)</span>
                              </>
                            ) : driver.service_type === "FOOD" ? (
                              <>
                                <Utensils className="w-2.5 h-2.5 text-orange-600" />
                                <span>Food Delivery</span>
                              </>
                            ) : (
                              <>
                                <Car className="w-2.5 h-2.5 text-blue-600" />
                                <span>Rides</span>
                              </>
                            )}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-gray-500 dark:text-slate-400 truncate mt-0.5">
                          <span className="flex items-center gap-1">
                            {driver.vehicle_category === "MOTO" ? (
                              <>
                                <Bike className="w-3 h-3 text-emerald-600" />
                                <span>Moto</span>
                              </>
                            ) : driver.vehicle_category === "VIP" ? (
                              <>
                                <Crown className="w-3 h-3 text-blue-600" />
                                <span>VIP</span>
                              </>
                            ) : (
                              <>
                                <CarFront className="w-3 h-3 text-amber-500" />
                                <span>Taxi</span>
                              </>
                            )}
                          </span>
                          <span>•</span>
                          <span className="font-mono">{driver.vehicle?.plate || "N/A"}</span>
                        </div>
                      </div>

                      {/* Live Telemetry Pill */}
                      <div className="text-right shrink-0">
                        <div className="text-xs font-bold text-gray-900 dark:text-white font-mono">
                          {driver.telemetry?.speed || 0} km/h
                        </div>
                        <div className="flex items-center justify-end gap-1 text-[10px] text-gray-400 font-mono">
                          <Battery className="w-3 h-3" />
                          {driver.telemetry?.battery ?? 90}%
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* LOADING OVERLAY */}
        {isLoading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
            <div className="px-5 py-3 rounded-2xl bg-white dark:bg-slate-900 shadow-2xl flex items-center gap-3 border border-gray-200 dark:border-slate-700">
              <RotateCw className="w-5 h-5 text-emerald-600 animate-spin" />
              <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                {t("Hydrating Live Fleet Coordinates...")}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* ================= INTERACTIVE TELEMETRY CARD / DRAWER ================= */}
      {selectedDriver && (
        <BaseDrawer
          isOpen={Boolean(selectedDriver)}
          onClose={() => setSelectedDriver(null)}
          title={t("Driver Telemetry & Live Tracker")}
          subtitle={`Telemetry Ping • ${selectedDriver.name}`}
          width="max-w-md"
        >
          <div className="space-y-4 p-1">
            {/* 1. DRIVER PROFILE BANNER */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#0B1714] via-[#0F221B] to-[#071317] text-white relative overflow-hidden shadow-sm border border-emerald-950/40">
              <div className="flex items-center gap-3.5">
                <div className="relative shrink-0">
                  {selectedDriver.avatar ? (
                    <img
                      src={selectedDriver.avatar}
                      alt={selectedDriver.name}
                      className="w-14 h-14 rounded-2xl object-cover ring-2 ring-[#0BBF5C]/40 shadow-sm"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-[#0BBF5C] flex items-center justify-center font-bold text-xl border border-[#0BBF5C]/30 shadow-sm">
                      {selectedDriver.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  {/* Status Indicator Dot */}
                  <span
                    className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-[#0B1714] ${
                      STATUS_CONFIG[selectedDriver.status]?.bgClass || "bg-slate-400"
                    }`}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-bold text-white truncate">
                      {selectedDriver.name}
                    </h2>
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-400/20 border border-amber-400/30 text-amber-300 font-bold text-xs shrink-0">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                      <span>{selectedDriver.avgRating || selectedDriver.rating ? Number(selectedDriver.avgRating || selectedDriver.rating).toFixed(1) : "5.0"}</span>
                      {selectedDriver.totalReviews !== undefined && (
                        <span className="text-[10px] text-amber-200/70 font-normal">({selectedDriver.totalReviews})</span>
                      )}
                    </div>
                    {selectedDriver.verified && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#0BBF5C]/20 text-[#0BBF5C] border border-[#0BBF5C]/30">
                        <ShieldCheck className="w-3 h-3" />
                        {t("Verified")}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-emerald-100/70 font-mono mt-0.5">
                    {selectedDriver.phone || "No phone listed"}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        selectedDriver.status === "FREE"
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                          : selectedDriver.status === "EN_ROUTE"
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                          : selectedDriver.status === "ON_TRIP"
                          ? "bg-blue-500/20 text-blue-300 border border-blue-500/40"
                          : "bg-white/10 text-gray-200 border border-white/20"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          STATUS_CONFIG[selectedDriver.status]?.dotClass || "bg-slate-400"
                        }`}
                      />
                      {STATUS_CONFIG[selectedDriver.status]?.label || selectedDriver.status}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        selectedDriver.service_type === "BOTH"
                          ? "bg-purple-500/25 text-purple-200 border border-purple-400/40"
                          : selectedDriver.service_type === "FOOD"
                          ? "bg-orange-500/25 text-orange-200 border border-orange-400/40"
                          : "bg-blue-500/25 text-blue-200 border border-blue-400/40"
                      }`}
                    >
                      {selectedDriver.service_type === "BOTH" ? (
                        <>
                          <Zap className="w-3 h-3 text-purple-300" />
                          <span>Dual (Ride + Food)</span>
                        </>
                      ) : selectedDriver.service_type === "FOOD" ? (
                        <>
                          <Utensils className="w-3 h-3 text-orange-300" />
                          <span>Food Delivery Rider</span>
                        </>
                      ) : (
                        <>
                          <Car className="w-3 h-3 text-blue-300" />
                          <span>Ride Hailing Driver</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. REAL-TIME TELEMETRY GAUGES GRID */}
            <div className="grid grid-cols-3 gap-2.5">
              {/* SPEED GAUGE */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col items-center justify-center text-center shadow-2xs hover:bg-slate-100/60 transition-colors">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#0BBF5C] border border-emerald-200/60 flex items-center justify-center mb-1.5">
                  <Gauge className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{t("Speed")}</span>
                <span className="text-lg font-black font-mono text-slate-900 mt-0.5">
                  {selectedDriver.telemetry?.speed || 0}
                </span>
                <span className="text-[10px] font-semibold text-slate-400 font-mono">km/h</span>
              </div>

              {/* HEADING / BEARING */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col items-center justify-center text-center shadow-2xs hover:bg-slate-100/60 transition-colors">
                <div
                  className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 border border-amber-200/60 flex items-center justify-center mb-1.5 transition-transform"
                  style={{ transform: `rotate(${selectedDriver.telemetry?.bearing || 0}deg)` }}
                >
                  <Compass className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{t("Heading")}</span>
                <span className="text-xs font-bold font-mono text-slate-900 mt-1">
                  {getCompassHeading(selectedDriver.telemetry?.bearing || 0)}
                </span>
              </div>

              {/* BATTERY LEVEL */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col items-center justify-center text-center shadow-2xs hover:bg-slate-100/60 transition-colors">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/60 flex items-center justify-center mb-1.5">
                  <BatteryCharging className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{t("Battery")}</span>
                <span className="text-lg font-black font-mono text-slate-900 mt-0.5">
                  {selectedDriver.telemetry?.battery ?? 92}%
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60 mt-1">
                  {t("Healthy")}
                </span>
              </div>
            </div>

            {/* 3. VEHICLE SPECIFICATIONS */}
            <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-emerald-50 text-[#0BBF5C] flex items-center justify-center">
                    <Car className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                    {t("Vehicle Information")}
                  </span>
                </div>
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-50 border border-slate-200 text-slate-700">
                  {selectedDriver.vehicle_category === "MOTO" ? (
                    <>
                      <Bike className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Motorcycle</span>
                    </>
                  ) : selectedDriver.vehicle_category === "VIP" ? (
                    <>
                      <Crown className="w-3.5 h-3.5 text-indigo-600" />
                      <span className="text-indigo-700 font-bold">VIP Sedan</span>
                    </>
                  ) : (
                    <>
                      <CarFront className="w-3.5 h-3.5 text-amber-600" />
                      <span>Standard Taxi</span>
                    </>
                  )}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-gray-400 block text-[11px] font-semibold uppercase tracking-wide">{t("Plate Number")}</span>
                  <span className="font-bold font-mono text-gray-900 text-sm mt-0.5 block">
                    {selectedDriver.vehicle?.plate || "N/A"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[11px] font-semibold uppercase tracking-wide">{t("Model & Make")}</span>
                  <span className="font-semibold text-gray-800 mt-0.5 block">
                    {selectedDriver.vehicle?.company} {selectedDriver.vehicle?.model || selectedDriver.vehicle?.type_name}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[11px] font-semibold uppercase tracking-wide">{t("Color")}</span>
                  <span className="font-semibold text-gray-800 mt-0.5 block">
                    {selectedDriver.vehicle?.color || "Yellow / White"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[11px] font-semibold uppercase tracking-wide">{t("Capacity & Tariff")}</span>
                  <span className="font-semibold text-gray-800 mt-0.5 block">
                    {selectedDriver.vehicle?.maxPassengers || 4} pax • {selectedDriver.vehicle?.ratePerKm || 0} FCFA/km
                  </span>
                </div>
              </div>
            </div>

            {/* 4. ACTIVE RIDE LINK (IF ENGAGED) */}
            {selectedDriver.active_ride ? (
              <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200/80 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse" />
                    <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">
                      {t("Active Ride Ongoing")}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold text-blue-700 bg-blue-100/80 px-2.5 py-0.5 rounded-md border border-blue-200">
                    {selectedDriver.active_ride.order_id || selectedDriver.active_ride.ride_id}
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500 font-medium">{t("Passenger")}:</span>
                    <span className="font-bold text-gray-900">
                      {selectedDriver.active_ride.passenger_name}
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-1 bg-white/70 p-2.5 rounded-xl border border-blue-100">
                    <div className="flex items-start gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1 shrink-0" />
                      <span className="text-gray-700 truncate font-medium">
                        {selectedDriver.active_ride.pickup_address}
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="w-2 h-2 rounded-full bg-rose-500 mt-1 shrink-0" />
                      <span className="text-gray-700 truncate font-medium">
                        {selectedDriver.active_ride.dropoff_address}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-1">
                  <Link
                    href={`/dashboard/orders?search=${encodeURIComponent(
                      selectedDriver.active_ride.order_id || selectedDriver.active_ride.ride_id
                    )}`}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition"
                  >
                    <span>{t("Inspect Ride in Orders Dashboard")}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 flex items-center gap-3 text-xs text-emerald-900 shadow-2xs">
                <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center text-[#0BBF5C] shrink-0 shadow-2xs">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <span className="font-medium">
                  {t("No active trip currently assigned. Driver is available for bookings.")}
                </span>
              </div>
            )}

            {/* 5. DIRECT QUICK ACTIONS FOOTER */}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => handleFocusDriver(selectedDriver)}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold border border-slate-200 transition-colors shadow-2xs cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-[#0BBF5C]" />
                <span>{t("Center Camera on Driver")}</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                {/* Call Driver */}
                <a
                  href={selectedDriver.phone ? `tel:${selectedDriver.phone}` : "#"}
                  className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold border transition-colors shadow-2xs ${
                    selectedDriver.phone
                      ? "bg-white hover:bg-gray-50 text-gray-800 border-gray-200 cursor-pointer"
                      : "opacity-40 pointer-events-none bg-gray-50 text-gray-400 border-gray-200"
                  }`}
                >
                  <Phone className="w-4 h-4 text-[#0BBF5C]" />
                  <span>{t("Call Driver")}</span>
                </a>

                {/* View Full Profile */}
                <Link
                  href={`/dashboard/transporter?search=${encodeURIComponent(selectedDriver.name)}`}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 bg-[#0BBF5C] hover:bg-[#09a650] text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  <User className="w-4 h-4" />
                  <span>{t("Driver Profile")}</span>
                </Link>
              </div>
            </div>
          </div>
        </BaseDrawer>
      )}
    </div>
  );
}


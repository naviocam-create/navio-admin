"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Search,
  MapPin,
  Compass,
  Loader2,
  X,
  Navigation,
  Check,
} from "lucide-react";

export const GOOGLE_KEY =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
  process.env.NEXT_PUBLIC_GOOGLE_KEY ||
  "";

export const MAPBOX_TOKEN =
  process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ||
  process.env.NEXT_PUBLIC_MAPBOX_KEY ||
  "";

// Default coordinates: Douala, Littoral, Cameroon (Navio primary operational market)
const DEFAULT_CENTER = [9.767869, 4.051056]; // [lng, lat]

export default function MapboxLocationPicker({
  lat,
  lng,
  address,
  onChange,
  height = "380px",
  readOnly = false,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const searchContainerRef = useRef(null);
  const skipSearchRef = useRef(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Close suggestions on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target)
      ) {
        setShowSuggestions(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Initialize Map
  useEffect(() => {
    let isMounted = true;
    let mapInstance = null;

    async function initMap() {
      try {
        const mapboxgl = (await import("mapbox-gl")).default;
        mapboxgl.accessToken = MAPBOX_TOKEN;

        if (!mapContainerRef.current || !isMounted) return;

        const initialLng = parseFloat(lng) || DEFAULT_CENTER[0];
        const initialLat = parseFloat(lat) || DEFAULT_CENTER[1];
        const hasInitialCoords = Boolean(lat && lng);

        mapInstance = new mapboxgl.Map({
          container: mapContainerRef.current,
          style: "mapbox://styles/mapbox/streets-v12",
          center: [initialLng, initialLat],
          zoom: hasInitialCoords ? 15 : 12,
          attributionControl: false,
        });

        // Add standard navigation controls
        mapInstance.addControl(
          new mapboxgl.NavigationControl({ showCompass: true }),
          "top-right"
        );

        // Custom Navio Pin element
        const pinEl = document.createElement("div");
        pinEl.className = "navio-map-pin cursor-grab active:cursor-grabbing";
        pinEl.innerHTML = `
          <div style="position: relative; display: flex; flex-direction: column; align-items: center; transform: translate(0, -50%);">
            <div style="background-color: #0BBF5C; color: white; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(11, 191, 92, 0.45); border: 2.5px solid #ffffff;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
            </div>
            <div style="width: 8px; height: 8px; background-color: #0BBF5C; border-radius: 50%; margin-top: -3px; box-shadow: 0 0 0 3px rgba(11, 191, 92, 0.3);"></div>
          </div>
        `;

        const markerInstance = new mapboxgl.Marker({
          element: pinEl,
          draggable: !readOnly,
        })
          .setLngLat([initialLng, initialLat])
          .addTo(mapInstance);

        markerRef.current = markerInstance;
        mapRef.current = mapInstance;

        // When marker is dragged
        markerInstance.on("dragend", async () => {
          const pos = markerInstance.getLngLat();
          const newLat = Number(pos.lat.toFixed(6));
          const newLng = Number(pos.lng.toFixed(6));

          // Reverse geocode to get human address and detected country
          const geo = await reverseGeocode(newLng, newLat);
          if (onChange) {
            onChange({
              lat: newLat,
              lng: newLng,
              address: geo.placeName || address,
              countryCode: geo.countryCode,
              country: geo.countryName,
            });
          }
        });

        // When user clicks anywhere on map
        mapInstance.on("click", async (e) => {
          if (readOnly) return;
          const { lng: clickLng, lat: clickLat } = e.lngLat;
          const newLat = Number(clickLat.toFixed(6));
          const newLng = Number(clickLng.toFixed(6));

          markerInstance.setLngLat([newLng, newLat]);

          const geo = await reverseGeocode(newLng, newLat);
          if (onChange) {
            onChange({
              lat: newLat,
              lng: newLng,
              address: geo.placeName || address,
              countryCode: geo.countryCode,
              country: geo.countryName,
            });
          }
        });

        mapInstance.on("load", () => {
          if (isMounted) setMapLoaded(true);
        });
      } catch (err) {
        console.error("Mapbox init failed:", err);
      }
    }

    initMap();

    return () => {
      isMounted = false;
      if (mapInstance) {
        mapInstance.remove();
      }
    };
  }, []);

  // Update marker if lat/lng props change from outside
  useEffect(() => {
    if (mapRef.current && markerRef.current && lat && lng) {
      const curLat = parseFloat(lat);
      const curLng = parseFloat(lng);
      if (!isNaN(curLat) && !isNaN(curLng)) {
        markerRef.current.setLngLat([curLng, curLat]);
        mapRef.current.easeTo({
          center: [curLng, curLat],
          duration: 600,
        });
      }
    }
  }, [lat, lng]);

  // Reverse Geocode Helper (Google Geocoding API with Mapbox Fallback)
  const reverseGeocode = async (targetLng, targetLat) => {
    // 1. Primary: Google Geocoding API with GOOGLE_KEY
    try {
      const gUrl = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${targetLat},${targetLng}&key=${GOOGLE_KEY}`;
      const gRes = await fetch(gUrl);
      if (gRes.ok) {
        const gData = await gRes.json();
        if (gData?.results?.length > 0) {
          const res = gData.results[0];
          let countryCode = "";
          let countryName = "";
          res.address_components?.forEach((c) => {
            if (c.types?.includes("country")) {
              countryCode = c.short_name?.toUpperCase() || "";
              countryName = c.long_name || "";
            }
          });
          return {
            placeName: res.formatted_address || "",
            countryCode,
            countryName,
          };
        }
      }
    } catch (e) {
      console.warn("Google reverse geocode error, attempting Mapbox fallback:", e);
    }

    // 2. Fallback: Mapbox Geocoding
    try {
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${targetLng},${targetLat}.json?access_token=${MAPBOX_TOKEN}&types=poi,address,neighborhood,locality,place,country&limit=1`;
      const res = await fetch(url);
      const data = await res.json();
      if (data?.features?.length > 0) {
        const feat = data.features[0];
        const countryCtx = feat.context?.find((c) => c.id?.startsWith("country")) ||
          (feat.id?.startsWith("country") ? feat : null);
        const countryCode = countryCtx?.short_code?.toUpperCase() || "";
        const countryName = countryCtx?.text || "";
        return {
          placeName: feat.place_name || "",
          countryCode,
          countryName,
        };
      }
    } catch (e) {
      console.warn("Mapbox fallback reverse geocode failed:", e);
    }
    return { placeName: "", countryCode: "", countryName: "" };
  };

  // Search Address / Place Autocomplete (Google Places API New + Google Geocoding with GOOGLE_KEY)
  useEffect(() => {
    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      return;
    }

    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const cleanQuery = searchQuery.trim();
        const results = [];

        // 1. Google Places API (New) Autocomplete
        try {
          const autoRes = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Goog-Api-Key": GOOGLE_KEY,
            },
            body: JSON.stringify({
              input: cleanQuery,
              languageCode: "fr",
            }),
          });

          if (autoRes.ok) {
            const autoData = await autoRes.json();
            const preds = autoData.suggestions || [];

            for (const item of preds.slice(0, 5)) {
              const p = item.placePrediction;
              if (!p) continue;
              const placeId = p.placeId;
              const mainText = p.structuredFormat?.mainText?.text || p.text?.text || cleanQuery;
              const fullText = p.text?.text || mainText;

              // Resolve coordinates via Google Geocoding or Details
              let coords = [DEFAULT_CENTER[0], DEFAULT_CENTER[1]];
              try {
                const geoRes = await fetch(
                  `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
                    fullText
                  )}&key=${GOOGLE_KEY}`
                );
                if (geoRes.ok) {
                  const geoData = await geoRes.json();
                  if (geoData?.results?.length > 0) {
                    const loc = geoData.results[0].geometry.location;
                    coords = [loc.lng, loc.lat];
                  }
                }
              } catch {}

              results.push({
                id: placeId || `g-${Math.random()}`,
                text: mainText,
                place_name: fullText,
                center: coords,
                context: [{ id: "country", short_code: "CM", text: "Cameroon" }],
              });
            }
          }
        } catch (autoErr) {
          console.warn("Google Places Autocomplete error:", autoErr);
        }

        // 2. Direct Google Geocoding API if Autocomplete returned few/no items
        if (results.length === 0) {
          try {
            const geoRes = await fetch(
              `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
                cleanQuery
              )}&key=${GOOGLE_KEY}`
            );
            if (geoRes.ok) {
              const geoData = await geoRes.json();
              if (geoData?.results?.length > 0) {
                geoData.results.slice(0, 5).forEach((r, idx) => {
                  let countryCode = "CM";
                  let countryName = "Cameroon";
                  r.address_components?.forEach((c) => {
                    if (c.types?.includes("country")) {
                      countryCode = c.short_name?.toUpperCase() || "";
                      countryName = c.long_name || "";
                    }
                  });
                  results.push({
                    id: r.place_id || `geo-${idx}`,
                    text: cleanQuery,
                    place_name: r.formatted_address,
                    center: [r.geometry.location.lng, r.geometry.location.lat],
                    context: [{ id: "country", short_code: countryCode, text: countryName }],
                  });
                });
              }
            }
          } catch (gErr) {
            console.warn("Google Geocoding fallback error:", gErr);
          }
        }

        setSuggestions(results);
        setShowSuggestions(results.length > 0);
      } catch (err) {
        console.error("Geocoding search failed:", err);
      } finally {
        setIsSearching(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Handle Selection of Autocomplete Suggestion
  const handleSelectSuggestion = (feature) => {
    const [featureLng, featureLat] = feature.center;
    const cleanLat = Number(featureLat.toFixed(6));
    const cleanLng = Number(featureLng.toFixed(6));
    const placeName = feature.place_name;

    skipSearchRef.current = true;
    setSearchQuery(placeName);
    setSuggestions([]);
    setShowSuggestions(false);

    if (markerRef.current) {
      markerRef.current.setLngLat([cleanLng, cleanLat]);
    }

    if (mapRef.current) {
      mapRef.current.flyTo({
        center: [cleanLng, cleanLat],
        zoom: 16,
        essential: true,
      });
    }

    const countryCtx = feature.context?.find((c) => c.id?.startsWith("country")) ||
      (feature.id?.startsWith("country") ? feature : null);
    const countryCode = countryCtx?.short_code?.toUpperCase() || "";
    const countryName = countryCtx?.text || "";

    if (onChange) {
      onChange({
        lat: cleanLat,
        lng: cleanLng,
        address: placeName,
        countryCode,
        country: countryName,
      });
    }
  };

  // Locate Me Button
  const handleLocateMe = () => {
    if (!navigator.geolocation) return;

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const myLat = Number(pos.coords.latitude.toFixed(6));
        const myLng = Number(pos.coords.longitude.toFixed(6));

        if (markerRef.current) {
          markerRef.current.setLngLat([myLng, myLat]);
        }
        if (mapRef.current) {
          mapRef.current.flyTo({
            center: [myLng, myLat],
            zoom: 16,
            essential: true,
          });
        }

        const geo = await reverseGeocode(myLng, myLat);
        if (onChange) {
          onChange({
            lat: myLat,
            lng: myLng,
            address: geo.placeName || address,
            countryCode: geo.countryCode,
            country: geo.countryName,
          });
        }
        setIsLocating(false);
      },
      (err) => {
        console.warn("Location error:", err);
        setIsLocating(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  return (
    <div className="space-y-3">
      {/* Search Input on Map */}
      <div className="relative" ref={searchContainerRef}>
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search address, landmark, or street to pinpoint..."
            value={searchQuery}
            onChange={(e) => {
              skipSearchRef.current = false;
              setSearchQuery(e.target.value);
            }}
            onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
            className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-10 text-sm text-gray-800 placeholder-gray-400 focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20 bg-white shadow-sm"
          />
          {isSearching ? (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-gray-400" />
          ) : searchQuery ? (
            <button
              type="button"
              onClick={() => {
                skipSearchRef.current = true;
                setSearchQuery("");
                setSuggestions([]);
                setShowSuggestions(false);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Suggestion Dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-xl">
            {suggestions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSuggestion(item)}
                className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-emerald-50/70 border-b border-gray-100 last:border-0 cursor-pointer"
              >
                <MapPin className="h-4 w-4 shrink-0 text-[#0BBF5C] mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-800 truncate">
                    {item.text}
                  </div>
                  <div className="text-gray-500 text-[11px] truncate">
                    {item.place_name}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Map Container */}
      <div className="relative overflow-hidden rounded-2xl border border-gray-200 shadow-inner bg-gray-100">
        <div ref={mapContainerRef} style={{ width: "100%", height }} />

        {/* Overlay Helper Instructions Badge */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden sm:flex items-center gap-2 rounded-lg bg-black/75 px-3 py-1.5 text-xs text-white backdrop-blur-md shadow-md">
          <Navigation className="h-3.5 w-3.5 text-[#0BBF5C]" />
          <span>Click anywhere or drag the green marker to adjust location</span>
        </div>

        {/* Floating Locate Me Button */}
        <button
          type="button"
          onClick={handleLocateMe}
          disabled={isLocating}
          title="Locate my position"
          className="absolute top-3 left-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white shadow-md border border-gray-200 text-gray-700 hover:text-[#0BBF5C] hover:border-[#0BBF5C] transition-all"
        >
          {isLocating ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#0BBF5C]" />
          ) : (
            <Compass className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}

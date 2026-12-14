"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, Search, Loader2 } from "lucide-react";
import "leaflet/dist/leaflet.css";

interface GeocodePlace {
  displayName: string;
  lat: number;
  lng: number;
}

interface LocationPickerProps {
  address: string;
  lat: number;
  lng: number;
  onChange: (next: { address: string; lat: number; lng: number }) => void;
  label?: string;
}

export function LocationPicker({
  address,
  lat,
  lng,
  onChange,
  label = "Address & Map Pin",
}: LocationPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markerRef = useRef<import("leaflet").Marker | null>(null);
  const [query, setQuery] = useState(address);
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<GeocodePlace[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    setQuery(address);
  }, [address]);

  useEffect(() => {
    let active = true;
    async function initMap() {
      if (!mapContainerRef.current || mapRef.current) return;
      const L = (await import("leaflet")).default;
      if (!active || !mapContainerRef.current) return;

      const map = L.map(mapContainerRef.current).setView([lat, lng], 13);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      const pinIcon = L.divIcon({
        className: "foodbridge-pin",
        html: `<div style="width:26px;height:26px;border-radius:9999px;background:#15803d;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });

      const marker = L.marker([lat, lng], { icon: pinIcon, draggable: true }).addTo(map);

      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        onChange({
          address: query || address,
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
        });
      });

      map.on("click", (e: import("leaflet").LeafletMouseEvent) => {
        const nextLat = Number(e.latlng.lat.toFixed(6));
        const nextLng = Number(e.latlng.lng.toFixed(6));
        marker.setLatLng([nextLat, nextLng]);
        onChange({
          address: query || address,
          lat: nextLat,
          lng: nextLng,
        });
      });

      mapRef.current = map;
      markerRef.current = marker;
    }

    initMap();

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.setView([lat, lng], mapRef.current.getZoom());
    }
  }, [lat, lng]);

  async function handleSearch() {
    if (query.trim().length < 2) {
      setSearchError("Type at least 2 characters to search an address.");
      return;
    }
    setSearchError(null);
    setSearching(true);
    try {
      const res = await fetch(
        `/api/geocode?q=${encodeURIComponent(query.trim())}`
      );
      const data = (await res.json()) as { results?: GeocodePlace[] };
      setResults(data.results ?? []);
      if (!data.results?.length) {
        setSearchError("No locations found. Click the map to drop a pin manually.");
      }
    } catch {
      setSearchError("Lookup failed. You can click the map directly to place the pin.");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-800">{label}</label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <MapPin
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              onChange({ address: next, lat, lng });
            }}
            placeholder="e.g. Koramangala 4th Block, Bengaluru"
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400"
          />
        </div>
        <button
          type="button"
          onClick={handleSearch}
          disabled={searching}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-60"
        >
          {searching ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="h-4 w-4" aria-hidden="true" />
          )}
          Find
        </button>
      </div>

      {searchError && (
        <p className="text-xs text-amber-800" role="status">
          {searchError}
        </p>
      )}

      {results.length > 0 && (
        <ul
          className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-white divide-y divide-slate-100 shadow-sm"
          aria-label="Address suggestions"
        >
          {results.map((item, idx) => (
            <li key={`${item.lat}-${item.lng}-${idx}`}>
              <button
                type="button"
                onClick={() => {
                  setQuery(item.displayName);
                  setResults([]);
                  onChange({
                    address: item.displayName,
                    lat: Number(item.lat.toFixed(6)),
                    lng: Number(item.lng.toFixed(6)),
                  });
                }}
                className="w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-emerald-50"
              >
                {item.displayName}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div
        ref={mapContainerRef}
        className="h-48 w-full overflow-hidden rounded-xl border border-slate-200"
        aria-label="Interactive location pin map"
      />
      <p className="text-xs text-slate-500">
        Click anywhere on the map or drag the green pin to adjust coordinates ({lat.toFixed(4)}, {lng.toFixed(4)}).
      </p>
    </div>
  );
}

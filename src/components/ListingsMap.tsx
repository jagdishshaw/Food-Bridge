"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { ListingWithContext } from "@/types/domain";
import { getCountdownInfo } from "@/lib/domain/expiry";

interface ListingsMapProps {
  ngoLat: number;
  ngoLng: number;
  ngoName: string;
  listings: ListingWithContext[];
  selectedId?: string | null;
  onSelectListing?: (id: string) => void;
}

export function ListingsMap({
  ngoLat,
  ngoLng,
  ngoName,
  listings,
  selectedId,
  onSelectListing,
}: ListingsMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerGroupRef = useRef<import("leaflet").LayerGroup | null>(null);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import("leaflet")).default;
      if (!active || !containerRef.current) return;

      const map = L.map(containerRef.current).setView([ngoLat, ngoLng], 12);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;
    }

    init();

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, [ngoLat, ngoLng]);

  useEffect(() => {
    let active = true;
    async function renderPins() {
      if (!mapRef.current || !layerGroupRef.current) return;
      const L = (await import("leaflet")).default;
      if (!active || !mapRef.current || !layerGroupRef.current) return;

      const group = layerGroupRef.current;
      group.clearLayers();

      const ngoIcon = L.divIcon({
        className: "ngo-home-pin",
        html: `<div style="width:28px;height:28px;border-radius:9999px;background:#1d4ed8;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;color:#fff;font-size:11px;font-weight:700;">NGO</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      L.marker([ngoLat, ngoLng], { icon: ngoIcon })
        .addTo(group)
        .bindPopup(`<strong>${ngoName}</strong><br/>Your pickup base`);

      const bounds = L.latLngBounds([[ngoLat, ngoLng]]);

      for (const item of listings) {
        const countdown = getCountdownInfo(item.safeUntil);
        const bg =
          item.id === selectedId
            ? "#0f172a"
            : countdown.urgency === "critical"
              ? "#dc2626"
              : countdown.urgency === "warning"
                ? "#d97706"
                : "#15803d";

        const icon = L.divIcon({
          className: "food-listing-pin",
          html: `<div style="width:24px;height:24px;border-radius:9999px;background:${bg};border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        const marker = L.marker([item.lat, item.lng], { icon }).addTo(group);
        marker.bindPopup(
          `<div style="min-width:180px;">
            <strong style="font-size:13px;">${item.title}</strong><br/>
            <span style="color:#475569;font-size:12px;">${item.donorOrgName}</span><br/>
            <span style="font-size:12px;">${item.quantity} ${item.unit} &bull; ${item.distanceKm ?? "?"} km</span><br/>
            <span style="color:#b45309;font-size:11px;font-weight:600;">${countdown.label}</span>
          </div>`
        );
        marker.on("click", () => {
          onSelectListing?.(item.id);
        });
        bounds.extend([item.lat, item.lng]);
      }

      if (listings.length > 0) {
        mapRef.current.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
      }
    }

    renderPins();
    return () => {
      active = false;
    };
  }, [listings, ngoLat, ngoLng, ngoName, selectedId, onSelectListing]);

  return (
    <div
      ref={containerRef}
      className="h-[420px] w-full overflow-hidden rounded-2xl border border-emerald-900/15 bg-emerald-50/40 shadow-sm"
      aria-label="Interactive map of nearby surplus food listings"
    />
  );
}

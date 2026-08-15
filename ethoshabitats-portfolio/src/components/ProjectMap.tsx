"use client";

import { useEffect, useRef } from "react";

interface ProjectMapProps {
  latitude: number;
  longitude: number;
  title: string;
}

export default function ProjectMap({ latitude, longitude, title }: ProjectMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !mapContainerRef.current) return;

    let active = true;

    // Load leaflet dynamically to avoid Next.js SSR build errors
    Promise.all([
      import("leaflet"),
      import("leaflet/dist/leaflet.css")
    ]).then(([L]) => {
      if (!active || !mapContainerRef.current) return;

      // Clean up previous instance if it exists
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      // Initialize map instance
      const map = L.map(mapContainerRef.current, {
        center: [latitude, longitude],
        zoom: 13,
        zoomControl: false,
        // CartoDB's tile terms require attribution — kept on, just styled
        // small enough not to fight the Swiss-grid aesthetic.
        attributionControl: true,
        scrollWheelZoom: false, // disable scroll zoom to keep page scroll smooth
        dragging: !L.Browser.mobile, // disable dragging on mobile if needed, but let's keep it responsive
      });

      map.attributionControl.setPrefix(false);

      // Add a sleek light-themed tile layer (CartoDB Positron)
      L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      }).addTo(map);

      // Custom marker matching Swiss design aesthetic: a clean black circle dot with white outline
      L.circleMarker([latitude, longitude], {
        radius: 7,
        fillColor: "#171717",
        color: "#FFFFFF",
        weight: 2,
        opacity: 1,
        fillOpacity: 1,
      }).addTo(map);

      mapInstanceRef.current = map;
    });

    return () => {
      active = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [latitude, longitude]);

  return (
    <div
      className="w-full h-full relative overflow-hidden bg-[#F7F7F7]"
      role="img"
      aria-label={`Map showing the location of ${title}`}
    >
      <div ref={mapContainerRef} className="w-full h-full absolute inset-0 z-10" />
    </div>
  );
}

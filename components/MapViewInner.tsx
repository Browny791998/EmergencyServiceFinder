"use client";

import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface ServiceMarker {
  id: string;
  name: string;
  phone: string;
  address: string;
  type: "hospital" | "police" | "fire";
  isOpen24h: boolean;
  status: string;
  location: {
    coordinates: { lng: number; lat: number };
  };
}

// Colored SVG pin icons
function makeIcon(color: string, size: number = 24) {
  const h = size * 1.5;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="${size}" height="${h}">
      <path d="M12 0C5.373 0 0 5.373 0 12c0 9 12 24 12 24s12-15 12-24C24 5.373 18.627 0 12 0z"
            fill="${color}" stroke="#fff" stroke-width="1.5"/>
      <circle cx="12" cy="12" r="5" fill="#fff"/>
    </svg>`;
  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [size, h],
    iconAnchor: [size / 2, h],
    popupAnchor: [0, -h],
  });
}

const ICONS: Record<ServiceMarker["type"], L.DivIcon> = {
  hospital: makeIcon("#ef4444"),
  police:   makeIcon("#3b82f6"),
  fire:     makeIcon("#f97316"),
};

const ICONS_SELECTED: Record<ServiceMarker["type"], L.DivIcon> = {
  hospital: makeIcon("#ef4444", 34),
  police:   makeIcon("#3b82f6", 34),
  fire:     makeIcon("#f97316", 34),
};

const USER_ICON = makeIcon("#8b5cf6");

// Flies to user location on first fix
function FlyToUser({ position }: { position: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo(position, 14, { duration: 1.2 });
  }, [map, position]);
  return null;
}

// Flies to selected service and opens its popup
function FlyToService({
  service,
  markerRefs,
}: {
  service: ServiceMarker | null;
  markerRefs: React.MutableRefObject<Map<string, L.Marker>>;
}) {
  const map = useMap();
  const prevId = useRef<string | null>(null);

  useEffect(() => {
    if (!service || service.id === prevId.current) return;
    prevId.current = service.id;

    const { lat, lng } = service.location.coordinates;
    map.flyTo([lat, lng], 16, { duration: 1.0 });

    // Open popup after the fly animation completes
    const timer = setTimeout(() => {
      const marker = markerRefs.current.get(service.id);
      marker?.openPopup();
    }, 1100);

    return () => clearTimeout(timer);
  }, [map, service, markerRefs]);

  return null;
}

interface MapViewInnerProps {
  services: ServiceMarker[];
  selectedId?: string | null;
}

export default function MapViewInner({ services, selectedId }: MapViewInnerProps) {
  const [userPosition, setUserPosition] = useState<[number, number] | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const markerRefs = useRef<Map<string, L.Marker>>(new Map());

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserPosition([pos.coords.latitude, pos.coords.longitude]),
      () => setLocationError("Location access denied. Showing default view."),
      { timeout: 8000 }
    );
  }, []);

  const defaultCenter: [number, number] = userPosition ?? [16.8661, 96.1951];
  const selectedService = selectedId ? services.find((s) => s.id === selectedId) ?? null : null;

  return (
    <div className="relative w-full h-full">
      {locationError && (
        <p className="absolute top-2 left-1/2 -translate-x-1/2 z-[1000] bg-yellow-100 text-yellow-800 text-xs px-3 py-1 rounded shadow">
          {locationError}
        </p>
      )}

      <MapContainer
        center={defaultCenter}
        zoom={13}
        className="w-full h-full"
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <FlyToUser position={userPosition} />
        <FlyToService service={selectedService} markerRefs={markerRefs} />

        {/* User location */}
        {userPosition && (
          <Marker position={userPosition} icon={USER_ICON}>
            <Popup>
              <span className="font-semibold">You are here</span>
            </Popup>
          </Marker>
        )}

        {/* Service markers */}
        {services.map((service) => {
          const isSelected = service.id === selectedId;
          return (
            <Marker
              key={service.id}
              position={[service.location.coordinates.lat, service.location.coordinates.lng]}
              icon={isSelected ? ICONS_SELECTED[service.type] : ICONS[service.type]}
              zIndexOffset={isSelected ? 1000 : 0}
              ref={(ref) => {
                if (ref) markerRefs.current.set(service.id, ref);
                else markerRefs.current.delete(service.id);
              }}
            >
              <Popup>
                <div className="text-sm min-w-[180px] p-1">
                  <p className="font-bold text-slate-900 dark:text-white text-base mb-1">{service.name}</p>
                  <p className="text-slate-500 dark:text-slate-400 capitalize text-xs font-semibold mb-2">{service.type}</p>
                  
                  <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-2 mt-2">
                    <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                      {service.address}
                    </p>
                    <a
                      href={`tel:${service.phone}`}
                      className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1.5 font-bold text-xs"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h2.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      {service.phone}
                    </a>
                    {service.isOpen24h && (
                      <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded w-fit">
                        <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                        Open 24h
                      </span>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}

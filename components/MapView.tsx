import dynamic from "next/dynamic";
import type { ServiceMarker } from "./MapViewInner";

// Leaflet accesses window/document — must be client-side only
const MapViewInner = dynamic(() => import("./MapViewInner"), { ssr: false });

interface MapViewProps {
  services?: ServiceMarker[];
  selectedId?: string | null;
  className?: string;
}

export default function MapView({ services = [], selectedId, className = "h-[500px] w-full" }: MapViewProps) {
  return (
    <div className={className}>
      <MapViewInner services={services} selectedId={selectedId} />
    </div>
  );
}

export type { ServiceMarker };

"use client";

import { useEffect, useState, useMemo } from "react";
import { gql } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import Link from "next/link";
import MapView, { ServiceMarker } from "@/components/MapView";

const SERVICE_FIELDS = `
  id name type phone address isOpen24h status
  location { coordinates { lat lng } }
`;

const GET_ALL_SERVICES = gql`
  query GetAllServices($type: ServiceType) {
    getAllServices(type: $type) { ${SERVICE_FIELDS} }
  }
`;

const NEARBY_SERVICES = gql`
  query NearbyServices($lat: Float!, $lng: Float!, $maxDistance: Int, $type: ServiceType) {
    nearbyServices(lat: $lat, lng: $lng, maxDistance: $maxDistance, type: $type) {
      ${SERVICE_FIELDS}
    }
  }
`;

const SEARCH_SERVICES = gql`
  query SearchServices($keyword: String!) {
    searchServices(keyword: $keyword) { ${SERVICE_FIELDS} }
  }
`;

type FilterType = "all" | "hospital" | "police" | "fire";

const TYPE_LABELS: Record<FilterType, string> = {
  all: "All Services",
  hospital: "Hospitals",
  police: "Police",
  fire: "Fire Station",
};

const TYPE_COLORS: Record<string, string> = {
  hospital: "bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400",
  police:   "bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400",
  fire:     "bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400",
};

const FILTER_ACTIVE: Record<FilterType, string> = {
  all:      "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-lg shadow-slate-900/20",
  hospital: "bg-rose-500 text-white shadow-lg shadow-rose-500/30",
  police:   "bg-blue-500 text-white shadow-lg shadow-blue-500/30",
  fire:     "bg-amber-500 text-white shadow-lg shadow-amber-500/30",
};

const RADIUS_OPTIONS = [
  { label: "1 km",  value: 1000  },
  { label: "5 km",  value: 5000  },
  { label: "10 km", value: 10000 },
  { label: "20 km", value: 20000 },
];

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function HomePage() {
  const [userPos, setUserPos]           = useState<{ lat: number; lng: number } | null>(null);
  const [locError, setLocError]         = useState(false);
  const [filter, setFilter]             = useState<FilterType>("all");
  const [keyword, setKeyword]           = useState("");
  const [debouncedKeyword, setDebounced]= useState("");
  const [selectedId, setSelectedId]     = useState<string | null>(null);
  const [nearbyOnly, setNearbyOnly]     = useState(false);
  const [radius, setRadius]             = useState(5000); 

  // Geolocation
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (p) => setUserPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => {
        setUserPos({ lat: 16.8661, lng: 96.1951 }); // fallback: Yangon
        setLocError(true);
      }
    );
  }, []);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebounced(keyword), 400);
    return () => clearTimeout(t);
  }, [keyword]);

  const isSearching = debouncedKeyword.trim().length > 0;
  const typeVar = filter === "all" ? undefined : filter;

  // ── Queries ────────────────────────────────────────────────────────────────

  const allResult = useQuery<{ getAllServices: ServiceMarker[] }>(GET_ALL_SERVICES, {
    variables: { type: typeVar },
    skip: isSearching || nearbyOnly,
  });

  const nearbyResult = useQuery<{ nearbyServices: ServiceMarker[] }>(NEARBY_SERVICES, {
    variables: { lat: userPos?.lat, lng: userPos?.lng, maxDistance: radius, type: typeVar },
    skip: isSearching || !nearbyOnly || !userPos,
  });

  const searchResult = useQuery<{ searchServices: ServiceMarker[] }>(SEARCH_SERVICES, {
    variables: { keyword: debouncedKeyword },
    skip: !isSearching,
  });

  const loading = isSearching
    ? searchResult.loading
    : nearbyOnly
    ? nearbyResult.loading
    : allResult.loading;

  const error = isSearching
    ? searchResult.error
    : nearbyOnly
    ? nearbyResult.error
    : allResult.error;

  const filtered = useMemo(() => {
    const rawServices: ServiceMarker[] = isSearching
      ? (searchResult.data?.searchServices ?? [])
      : nearbyOnly
      ? (nearbyResult.data?.nearbyServices ?? [])
      : (allResult.data?.getAllServices ?? []);
    return filter === "all" ? rawServices : rawServices.filter((s) => s.type === filter);
  }, [
    isSearching, nearbyOnly, filter,
    searchResult.data,
    nearbyResult.data,
    allResult.data,
  ]);

  const sorted = useMemo(() => {
    if (!userPos) return filtered;
    return [...filtered].sort(
      (a, b) =>
        haversineKm(userPos.lat, userPos.lng, a.location.coordinates.lat, a.location.coordinates.lng) -
        haversineKm(userPos.lat, userPos.lng, b.location.coordinates.lat, b.location.coordinates.lng)
    );
  }, [filtered, userPos]);

  return (
    <div className="flex flex-col h-screen bg-slate-50 dark:bg-slate-950 font-sans">
      {/* ── Header ── */}
      <header className="flex-none bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center gap-6 flex-wrap z-20">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <span className="text-xl">🚑</span>
          </div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-400 whitespace-nowrap">
            Emergency Finder
          </h1>
        </div>

        {/* Search */}
        <div className="flex-1 min-w-[240px] max-w-xl relative group">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </span>
          <input
            type="text"
            placeholder="Search for hospitals, police stations..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="input-premium pl-12 pr-10 text-base"
          />
          {keyword && (
            <button
              onClick={() => setKeyword("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l18 18" />
              </svg>
            </button>
          )}
        </div>

        {/* ── Right Actions ── */}
        <div className="flex items-center gap-4">
          <Link
            href="/admin/add-service"
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 active:scale-95 transition-all shadow-lg shadow-indigo-600/20"
          >
            <span>+</span>
            <span className="text-sm">Add Service</span>
          </Link>
        </div>
      </header>

      {/* ── Body ── */}
      <div className="flex flex-1 overflow-hidden flex-col md:flex-row bg-slate-50 dark:bg-slate-950">
        {/* Sidebar */}
        <aside className="w-full md:w-[400px] flex-none border-r border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden bg-white/50 dark:bg-slate-900/30 backdrop-blur-sm">
          
          {/* Filters Area */}
          <div className="p-6 border-b border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap gap-2">
              {(Object.keys(TYPE_LABELS) as FilterType[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setFilter(t)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300 ${
                    filter === t 
                      ? FILTER_ACTIVE[t] 
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {TYPE_LABELS[t]}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-4">
              <button
                onClick={() => {
                  if (locError) return;
                  setNearbyOnly((v) => !v);
                }}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                  nearbyOnly
                    ? "bg-emerald-500 text-white border-emerald-500 shadow-lg shadow-emerald-500/20"
                    : locError
                    ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400"
                }`}
              >
                <span>{nearbyOnly ? "🟢" : "📍"}</span>
                <span>{nearbyOnly ? "Nearby Services" : "Show Nearby"}</span>
              </button>

              {nearbyOnly && (
                <div className="relative">
                  <select
                    value={radius}
                    onChange={(e) => setRadius(Number(e.target.value))}
                    className="appearance-none bg-slate-100 dark:bg-slate-800 border-none rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-emerald-500/50 pr-10"
                  >
                    {RADIUS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="px-6 py-3 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {loading ? "Searching..." : `${sorted.length} results found`}
            </span>
          </div>

          <ul className="flex-1 overflow-y-auto px-4 py-2 space-y-3">
            {error && (
              <div className="p-8 text-center">
                <div className="text-4xl mb-3">⚠️</div>
                <p className="text-slate-500 font-medium">Failed to load services</p>
                <button 
                  onClick={() => window.location.reload()}
                  className="mt-4 text-indigo-500 font-semibold hover:underline"
                >Try again</button>
              </div>
            )}

            {!loading && !error && sorted.length === 0 && (
              <div className="p-12 text-center">
                <div className="text-4xl mb-4 opacity-20">🔍</div>
                <p className="text-slate-400 font-medium">
                  {nearbyOnly
                    ? `No services within ${RADIUS_OPTIONS.find((o) => o.value === radius)?.label}`
                    : "No services found matching your search"}
                </p>
              </div>
            )}

            {loading &&
              Array.from({ length: 4 }).map((_, i) => (
                <li key={i} className="premium-card p-5 animate-pulse space-y-3">
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-full w-2/3" />
                  <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded-full w-1/2" />
                  <div className="flex gap-2">
                    <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded-full w-16" />
                    <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded-full w-12" />
                  </div>
                </li>
              ))}

            {!loading &&
              sorted.map((service) => {
                const distKm = userPos
                  ? haversineKm(
                      userPos.lat, userPos.lng,
                      service.location.coordinates.lat, service.location.coordinates.lng
                    )
                  : null;

                const isSelected = selectedId === service.id;

                return (
                  <li
                    key={service.id}
                    onClick={() => setSelectedId(service.id)}
                    className={`premium-card p-5 cursor-pointer group hover:border-indigo-500/50 ${
                      isSelected ? "ring-2 ring-indigo-500 border-transparent bg-indigo-50/50 dark:bg-indigo-500/5" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                           <span className={`w-2 h-2 rounded-full ${
                             service.type === 'hospital' ? 'bg-rose-500' : 
                             service.type === 'police' ? 'bg-blue-500' : 'bg-amber-500'
                           }`} />
                           <p className="text-base font-bold text-slate-900 dark:text-white truncate leading-tight">
                             {service.name} 
                           </p>
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400 truncate flex items-center gap-1.5">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 flex-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          </svg>
                          {service.address}
                        </p>
                        <div className="flex items-center gap-4 mt-4">
                          <a
                            href={`tel:${service.phone}`}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1.5 text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h2.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                            </svg>
                            {service.phone}
                          </a>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span className={`text-[10px] uppercase font-bold px-2.5 py-1 rounded-lg tracking-wider ${TYPE_COLORS[service.type]}`}>
                          {service.type}
                        </span>
                        {distKm !== null && (
                          <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                            {distKm < 1 ? `${Math.round(distKm * 1000)}m` : `${distKm.toFixed(1)}km`}
                          </span>
                        )}
                        {service.isOpen24h && (
                          <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded">
                            <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                            24h
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
          </ul>
        </aside>

        {/* Map */}
        <main className="flex-1 relative">
           <MapView services={sorted} selectedId={selectedId} className="w-full h-full" />
           
           {/* Floating controls overlay */}
           <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2">
             <button 
               onClick={() => window.location.reload()}
               className="w-12 h-12 glass-panel rounded-2xl flex items-center justify-center text-slate-700 dark:text-slate-200 shadow-xl hover:scale-110 active:scale-90"
               title="Refresh"
             >
               <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
               </svg>
             </button>
           </div>
        </main>
      </div>
    </div>
  );
}

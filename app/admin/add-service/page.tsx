"use client";

import { useState } from "react";
import { gql } from "@apollo/client";
import { useMutation } from "@apollo/client/react";
import Link from "next/link";

const ADD_SERVICE = gql`
  mutation AddService($input: ServiceInput!) {
    addService(input: $input) {
      id
      name
    }
  }
`;

type ServiceType = "hospital" | "police" | "fire";
type ServiceStatus = "active" | "inactive" | "temporarily_closed";

interface FormState {
  name: string;
  type: ServiceType;
  phone: string;
  address: string;
  lat: string;
  lng: string;
  isOpen24h: boolean;
  status: ServiceStatus;
  category: string;
}

const INITIAL: FormState = {
  name: "",
  type: "hospital",
  phone: "",
  address: "",
  lat: "",
  lng: "",
  isOpen24h: false,
  status: "active",
  category: "",
};

const TYPE_OPTIONS: { value: ServiceType; label: string; icon: string; color: string; activeColor: string }[] = [
  { value: "hospital", label: "Hospital",        icon: "🏥", color: "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400 border-rose-100", activeColor: "border-rose-500 ring-4 ring-rose-500/10 bg-rose-50 dark:bg-rose-500/20" },
  { value: "police",   label: "Police Station",  icon: "🚔", color: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400 border-blue-100", activeColor: "border-blue-500 ring-4 ring-blue-500/10 bg-blue-50 dark:bg-blue-500/20" },
  { value: "fire",     label: "Fire Station",    icon: "🚒", color: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400 border-amber-100", activeColor: "border-amber-500 ring-4 ring-amber-500/10 bg-amber-50 dark:bg-amber-500/20" },
];

const CATEGORY_SUGGESTIONS: Record<ServiceType, string[]> = {
  hospital: ["General Hospital", "Specialist Hospital", "Children's Hospital", "Emergency Clinic", "Maternity Hospital"],
  police:   ["Police Station", "Traffic Police", "Township Police"],
  fire:     ["Fire Station", "Rescue Unit"],
};

function Field({ label, required, error, children }: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300">
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      {children}
      {error && <p className="text-xs font-semibold text-rose-500 flex items-center gap-1">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
        {error}
      </p>}
    </div>
  );
}

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "className"> & {
  error?: boolean;
};

function Input({ error, ...rest }: InputProps) {
  return (
    <input
      {...rest}
      className={`input-premium ${error ? "border-rose-400 focus:ring-rose-500/20 focus:border-rose-500" : ""} ${rest.disabled ? "opacity-50 cursor-not-allowed" : ""}`}
    />
  );
}

export default function AddServicePage() {
  const [form, setForm] = useState<FormState>(INITIAL);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [success, setSuccess] = useState<string | null>(null);

  const [addService, { loading }] = useMutation<{ addService: { id: string; name: string } }>(ADD_SERVICE, {
    onCompleted: (data) => {
      setSuccess(`"${data.addService.name}" added successfully!`);
      setForm(INITIAL);
      setErrors({});
    },
    onError: (err) => {
      setErrors({ name: err.message });
    },
  });

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    if (success) setSuccess(null);
  }

  function validate(): boolean {
    const e: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim())    e.name    = "Name is required.";
    if (!form.phone.trim())   e.phone   = "Phone is required.";
    if (!form.address.trim()) e.address = "Address is required.";
    if (!form.category.trim()) e.category = "Category is required.";

    const lat = parseFloat(form.lat);
    const lng = parseFloat(form.lng);
    if (!form.lat.trim() || isNaN(lat) || lat < -90  || lat > 90)
      e.lat = "Enter a valid latitude (-90 to 90).";
    if (!form.lng.trim() || isNaN(lng) || lng < -180 || lng > 180)
      e.lng = "Enter a valid longitude (-180 to 180).";

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    addService({
      variables: {
        input: {
          name:      form.name.trim(),
          type:      form.type,
          phone:     form.phone.trim(),
          address:   form.address.trim(),
          lat:       parseFloat(form.lat),
          lng:       parseFloat(form.lng),
          isOpen24h: form.isOpen24h,
          status:    form.status,
          category:  form.category.trim(),
        },
      },
    });
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans">
      {/* Header */}
      <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all hover:scale-105"
          >
            ←
          </Link>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Add Emergency Service</h1>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-6 py-12">
        {/* Success banner */}
        {success && (
          <div className="mb-8 flex items-center justify-between bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-2xl px-6 py-4 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex items-center gap-3">
              <span className="text-xl">✨</span>
              <p className="text-sm text-emerald-700 dark:text-emerald-400 font-bold">{success}</p>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/"
                className="text-xs font-bold text-emerald-600 dark:text-emerald-400 underline decoration-emerald-500/30 underline-offset-4 hover:decoration-emerald-500"
              >
                View on Map
              </Link>
              <button
                onClick={() => setSuccess(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-8">

          {/* ── Service Type ── */}
          <section className="premium-card p-8 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold">1</div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Service Category</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    set("type", opt.value);
                    set("category", "");
                  }}
                  className={`flex items-center gap-4 p-4 rounded-2xl border-2 transition-all group ${
                    form.type === opt.value
                      ? opt.activeColor
                      : "border-slate-100 dark:border-slate-800 text-slate-500 hover:border-slate-200 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                  }`}
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-sm ${opt.color}`}>
                    {opt.icon}
                  </div>
                  <div className="text-left">
                    <p className={`text-sm font-bold ${form.type === opt.value ? 'text-slate-900' : 'text-slate-600 dark:text-slate-400'}`}>{opt.label}</p>
                    <p className="text-[10px] uppercase font-bold tracking-wider opacity-60">Primary</p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* ── Basic Info ── */}
          <section className="premium-card p-8 space-y-8">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold">2</div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">General Information</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="md:col-span-2">
                <Field label="Service Name" required error={errors.name}>
                  <Input
                    type="text"
                    placeholder="e.g. City Central Emergency Clinic"
                    value={form.name}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => set("name", e.target.value)}
                    error={!!errors.name}
                  />
                </Field>
              </div>

              <div className="md:col-span-2">
                <Field label="Specific Category" required error={errors.category}>
                  <div className="space-y-4">
                    <Input
                      type="text"
                      placeholder="e.g. Specialized Trauma Center"
                      value={form.category}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => set("category", e.target.value)}
                      error={!!errors.category}
                    />
                    <div className="flex flex-wrap gap-2">
                      {CATEGORY_SUGGESTIONS[form.type].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => set("category", cat)}
                          className={`text-xs px-4 py-2 rounded-xl font-bold transition-all ${
                            form.category === cat
                              ? "bg-slate-900 text-white dark:bg-white dark:text-black shadow-lg shadow-slate-900/10"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                </Field>
              </div>

              <Field label="Direct Phone Line" required error={errors.phone}>
                <Input
                  type="tel"
                  placeholder="e.g. +95 9..."
                  value={form.phone}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => set("phone", e.target.value)}
                  error={!!errors.phone}
                />
              </Field>

              <div className="md:col-span-2">
                <Field label="Full Physical Address" required error={errors.address}>
                  <textarea
                    rows={3}
                    placeholder="Detailed location address..."
                    value={form.address}
                    onChange={(e) => set("address", e.target.value)}
                    className={`input-premium resize-none ${errors.address ? "border-rose-400 focus:ring-rose-500/20 focus:border-rose-500" : ""}`}
                  />
                </Field>
              </div>
            </div>
          </section>

          {/* ── Location ── */}
          <section className="premium-card p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold">3</div>
                <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Precise Location</h2>
              </div>
              <a
                href="https://www.google.com/maps"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                <span>Find Coordinates</span>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z" />
                  <path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z" />
                </svg>
              </a>
            </div>
            
            <div className="grid grid-cols-2 gap-6">
              <Field label="Latitude" required error={errors.lat}>
                <Input
                  type="number"
                  step="any"
                  placeholder="16.7967"
                  value={form.lat}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => set("lat", e.target.value)}
                  error={!!errors.lat}
                />
              </Field>
              <Field label="Longitude" required error={errors.lng}>
                <Input
                  type="number"
                  step="any"
                  placeholder="96.1475"
                  value={form.lng}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => set("lng", e.target.value)}
                  error={!!errors.lng}
                />
              </Field>
            </div>
          </section>

          {/* ── Hours & Status ── */}
          <section className="premium-card p-8 space-y-8">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold">4</div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Operation Details</h2>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between p-6 rounded-2xl bg-indigo-50/50 dark:bg-indigo-500/5 border border-indigo-100 dark:border-indigo-500/10 gap-6">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all ${form.isOpen24h ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'}`}>
                  ⏰
                </div>
                <div>
                  <p className="text-base font-bold text-slate-900 dark:text-white">Around-the-Clock Service</p>
                  <p className="text-xs text-slate-500">Service is available 24 hours a day</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => set("isOpen24h", !form.isOpen24h)}
                className={`w-16 h-8 rounded-full transition-all relative ${
                  form.isOpen24h ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"
                }`}
              >
                <div
                  className={`absolute top-1 w-6 h-6 bg-white rounded-full shadow-sm transition-all ${
                    form.isOpen24h ? "left-9" : "left-1"
                  }`}
                />
              </button>
            </div>

            <Field label="Current Operating Status">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(["active", "inactive", "temporarily_closed"] as ServiceStatus[]).map((s) => {
                  const labels: Record<ServiceStatus, string> = {
                    active: "Active Service",
                    inactive: "Inactive",
                    temporarily_closed: "Closed Temporarily",
                  };
                  const activeStyles: Record<ServiceStatus, string> = {
                    active: "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 ring-4 ring-emerald-500/10",
                    inactive: "border-slate-400 bg-slate-50 text-slate-600 dark:bg-slate-500/10 dark:text-slate-400 ring-4 ring-slate-500/10",
                    temporarily_closed: "border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 ring-4 ring-amber-500/10",
                  };
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => set("status", s)}
                      className={`text-xs font-bold py-4 px-4 rounded-2xl border-2 transition-all ${
                        form.status === s ? activeStyles[s] : "border-slate-100 dark:border-slate-800 text-slate-400 hover:border-slate-200 dark:hover:border-slate-700"
                      }`}
                    >
                      {labels[s]}
                    </button>
                  );
                })}
              </div>
            </Field>
          </section>

          {/* ── Submit ── */}
          <div className="pt-4">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-5 bg-indigo-600 text-white font-bold rounded-2xl shadow-xl shadow-indigo-600/20 hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all text-base flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <span>✨</span>
                  Register Emergency Service
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}

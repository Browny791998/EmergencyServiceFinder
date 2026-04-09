/**
 * Seed script — inserts sample emergency services for Yangon, Myanmar.
 * Run with:  npm run seed
 */

import mongoose from "mongoose";
import * as dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error("❌  MONGODB_URI is not set in .env.local");
  process.exit(1);
}

// ─── Schema (inline so the script runs standalone) ────────────────────────────

const ServiceSchema = new mongoose.Schema(
  {
    name:     { type: String, required: true },
    type:     { type: String, enum: ["hospital", "police", "fire"], required: true },
    phone:    { type: String, required: true },
    address:  { type: String, required: true },
    location: {
      type:        { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    isOpen24h: { type: Boolean, default: false },
    status:    { type: String, enum: ["active", "inactive", "temporarily_closed"], default: "active" },
    category:  { type: String, required: true },
  },
  { timestamps: true }
);
ServiceSchema.index({ location: "2dsphere" });

const Service =
  mongoose.models.Service ?? mongoose.model("Service", ServiceSchema);

// ─── Seed data ────────────────────────────────────────────────────────────────
// Coordinates are [longitude, latitude] (GeoJSON order)

const services = [
  // ── Hospitals ──────────────────────────────────────────────────────────────
  {
    name: "Yangon General Hospital",
    type: "hospital",
    phone: "+95 1 256 112",
    address: "Bogyoke Aung San Road, Latha Township, Yangon",
    location: { type: "Point", coordinates: [96.1475, 16.7967] },
    isOpen24h: true,
    status: "active",
    category: "General Hospital",
  },
  {
    name: "Thingangyun Sanpya Hospital",
    type: "hospital",
    phone: "+95 1 578 044",
    address: "Thitsar Road, Thingangyun Township, Yangon",
    location: { type: "Point", coordinates: [96.1953, 16.8419] },
    isOpen24h: true,
    status: "active",
    category: "General Hospital",
  },
  {
    name: "North Okkalapa General Hospital",
    type: "hospital",
    phone: "+95 1 640 322",
    address: "Thitsar Road, North Okkalapa Township, Yangon",
    location: { type: "Point", coordinates: [96.1744, 16.8744] },
    isOpen24h: true,
    status: "active",
    category: "General Hospital",
  },
  {
    name: "Insein General Hospital",
    type: "hospital",
    phone: "+95 1 640 055",
    address: "Insein Road, Insein Township, Yangon",
    location: { type: "Point", coordinates: [96.1069, 16.8997] },
    isOpen24h: true,
    status: "active",
    category: "General Hospital",
  },
  {
    name: "Mandalay Specialist Hospital Yangon",
    type: "hospital",
    phone: "+95 1 513 788",
    address: "Kyun Taw Road, Kamayut Township, Yangon",
    location: { type: "Point", coordinates: [96.1319, 16.8233] },
    isOpen24h: false,
    status: "active",
    category: "Specialist Hospital",
  },

  // ── Police Stations ────────────────────────────────────────────────────────
  {
    name: "Pabedan Police Station",
    type: "police",
    phone: "+95 1 246 248",
    address: "Merchant Road, Pabedan Township, Yangon",
    location: { type: "Point", coordinates: [96.1582, 16.7837] },
    isOpen24h: true,
    status: "active",
    category: "Police Station",
  },
  {
    name: "Hlaing Police Station",
    type: "police",
    phone: "+95 1 516 044",
    address: "Hlaing Township, Yangon",
    location: { type: "Point", coordinates: [96.1053, 16.8436] },
    isOpen24h: true,
    status: "active",
    category: "Police Station",
  },
  {
    name: "South Dagon Police Station",
    type: "police",
    phone: "+95 1 590 223",
    address: "South Dagon Township, Yangon",
    location: { type: "Point", coordinates: [96.2214, 16.8131] },
    isOpen24h: true,
    status: "active",
    category: "Police Station",
  },

  // ── Fire Stations ──────────────────────────────────────────────────────────
  {
    name: "Yangon Central Fire Station",
    type: "fire",
    phone: "+95 1 191",
    address: "Anawrahta Road, Kyauktada Township, Yangon",
    location: { type: "Point", coordinates: [96.1658, 16.7906] },
    isOpen24h: true,
    status: "active",
    category: "Fire Station",
  },
  {
    name: "Thingangyun Fire Station",
    type: "fire",
    phone: "+95 1 577 191",
    address: "Thitsar Road, Thingangyun Township, Yangon",
    location: { type: "Point", coordinates: [96.1994, 16.8406] },
    isOpen24h: true,
    status: "active",
    category: "Fire Station",
  },
  {
    name: "Insein Fire Station",
    type: "fire",
    phone: "+95 1 641 191",
    address: "Insein Road, Insein Township, Yangon",
    location: { type: "Point", coordinates: [96.1022, 16.9033] },
    isOpen24h: true,
    status: "active",
    category: "Fire Station",
  },
];

// ─── Run ──────────────────────────────────────────────────────────────────────

async function seed() {
  console.log("🔌  Connecting to MongoDB…");
  await mongoose.connect(MONGODB_URI as string);
  console.log("✅  Connected.");

  // Clear existing services so re-running is idempotent
  const deleted = await Service.deleteMany({});
  console.log(`🗑   Cleared ${deleted.deletedCount} existing service(s).`);

  const inserted = await Service.insertMany(services);
  console.log(`🌱  Seeded ${inserted.length} services:`);

  const counts = { hospital: 0, police: 0, fire: 0 };
  for (const s of inserted) {
    counts[s.type as keyof typeof counts]++;
    console.log(`     • [${s.type.padEnd(8)}] ${s.name}`);
  }
  console.log(
    `\n📊  Summary: ${counts.hospital} hospitals, ${counts.police} police stations, ${counts.fire} fire stations.`
  );

  await mongoose.disconnect();
  console.log("👋  Done.");
}

seed().catch((err) => {
  console.error("❌  Seed failed:", err.message);
  process.exit(1);
});

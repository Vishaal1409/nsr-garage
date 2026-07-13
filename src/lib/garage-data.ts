// Shared helpers, constants, and types used across the app.
// Data itself comes from the database (see src/lib/api.ts).
import type { Database } from "@/integrations/supabase/types";

export type VehicleRow = Database["public"]["Tables"]["vehicles"]["Row"];
export type DocumentRow = Database["public"]["Tables"]["documents"]["Row"];
export type ServiceRow = Database["public"]["Tables"]["services"]["Row"];
export type FuelRow = Database["public"]["Tables"]["fuel_logs"]["Row"];
export type NoteRow = Database["public"]["Tables"]["notes"]["Row"];
export type ReminderRow = Database["public"]["Tables"]["reminders"]["Row"];

export const daysUntil = (dateStr: string | null | undefined) => {
  if (!dateStr) return Number.POSITIVE_INFINITY;
  const target = new Date(dateStr).getTime();
  const now = new Date().setHours(0, 0, 0, 0);
  return Math.round((target - now) / 86400000);
};

export const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

export const NOTE_CATEGORIES = [
  "Tyre Change",
  "Battery Replacement",
  "Repair",
  "Accessory Installation",
  "Insurance Renewal",
  "Custom Note",
] as const;
export type NoteCategory = (typeof NOTE_CATEGORIES)[number];

export const DOCUMENT_TYPES = [
  "RC",
  "Insurance",
  "PUC",
  "Service Bill",
  "Battery Warranty",
  "Tyre Warranty",
  "Purchase Invoice",
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const VEHICLE_TYPES = ["car", "motorcycle", "scooter"] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];

export function vehicleTypeLabel(t: VehicleType): string {
  return t === "car" ? "Car" : t === "motorcycle" ? "Motorcycle" : "Scooter";
}

// Bundled fallback images for the seeded default vehicles.
import kiaAsset from "@/assets/kia-carens.png.asset.json";
import reAsset from "@/assets/royal-enfield.png.asset.json";
import activaAsset from "@/assets/honda-activa.png.asset.json";

const FALLBACKS: { match: RegExp; url: string }[] = [
  { match: /kia|carens/i, url: kiaAsset.url },
  { match: /enfield|classic/i, url: reAsset.url },
  { match: /activa|honda/i, url: activaAsset.url },
];

export function fallbackVehicleImage(name: string): string {
  for (const f of FALLBACKS) if (f.match.test(name)) return f.url;
  return kiaAsset.url;
}

// Compute a coarse health score from insurance/PUC and last service.
export function computeHealth(
  v: VehicleRow,
  services: ServiceRow[],
  reminders: ReminderRow[] = [],
): { score: number; factors: { label: string; ok: boolean; detail: string }[] } {
  const factors: { label: string; ok: boolean; detail: string }[] = [];
  let score = 100;

  if (v.insurance_expiry) {
    const d = daysUntil(v.insurance_expiry);
    if (d < 0) { score -= 30; factors.push({ label: "Insurance", ok: false, detail: `${Math.abs(d)}d overdue` }); }
    else if (d < 30) { score -= 12; factors.push({ label: "Insurance", ok: false, detail: `expires in ${d}d` }); }
    else factors.push({ label: "Insurance", ok: true, detail: "valid" });
  } else {
    factors.push({ label: "Insurance", ok: false, detail: "not set" });
    score -= 8;
  }

  if (v.puc_expiry) {
    const d = daysUntil(v.puc_expiry);
    if (d < 0) { score -= 15; factors.push({ label: "PUC", ok: false, detail: `${Math.abs(d)}d overdue` }); }
    else if (d < 15) { score -= 6; factors.push({ label: "PUC", ok: false, detail: `expires in ${d}d` }); }
    else factors.push({ label: "PUC", ok: true, detail: "valid" });
  } else {
    factors.push({ label: "PUC", ok: false, detail: "not set" });
    score -= 5;
  }

  const last = [...services].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  if (last) {
    const monthsSince = Math.floor((Date.now() - new Date(last.date).getTime()) / (30 * 86400000));
    if (monthsSince >= 12) { score -= 15; factors.push({ label: "Service", ok: false, detail: `${monthsSince}mo since last` }); }
    else if (monthsSince >= 6) { score -= 6; factors.push({ label: "Service", ok: false, detail: `${monthsSince}mo since last` }); }
    else factors.push({ label: "Service", ok: true, detail: `last on ${formatDate(last.date)}` });
  } else {
    factors.push({ label: "Service", ok: false, detail: "none logged" });
    score -= 10;
  }

  const pending = reminders.filter((r) => r.vehicle_id === v.id && r.status === "pending");
  const overdue = pending.filter((r) => daysUntil(r.due_date) < 0).length;
  const soon = pending.filter((r) => { const d = daysUntil(r.due_date); return d >= 0 && d <= 30; }).length;
  if (overdue > 0) { score -= Math.min(20, overdue * 8); factors.push({ label: "Reminders", ok: false, detail: `${overdue} overdue` }); }
  else if (soon > 0) { score -= Math.min(10, soon * 3); factors.push({ label: "Reminders", ok: false, detail: `${soon} due soon` }); }
  else if (pending.length > 0) factors.push({ label: "Reminders", ok: true, detail: `${pending.length} upcoming` });
  else factors.push({ label: "Reminders", ok: true, detail: "none pending" });

  return { score: Math.max(0, Math.min(100, score)), factors };
}

export function computeMileage(fuel: FuelRow[]): { mileage: number; distance: number; litres: number } | null {
  const sorted = [...fuel]
    .filter((f) => typeof f.odometer === "number")
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  if (sorted.length < 2) return null;
  const distance = (sorted[sorted.length - 1].odometer ?? 0) - (sorted[0].odometer ?? 0);
  const litres = sorted.slice(1).reduce((s, f) => s + Number(f.litres), 0);
  if (distance <= 0 || litres <= 0) return null;
  return { mileage: distance / litres, distance, litres };
}

export type VehicleStatusBadge = { label: string; tone: "ok" | "warn" | "danger" };

export function vehicleStatusBadges(v: VehicleRow): VehicleStatusBadge[] {
  const badges: VehicleStatusBadge[] = [];
  if (v.insurance_expiry) {
    const d = daysUntil(v.insurance_expiry);
    if (d < 0) badges.push({ label: "Insurance Expired", tone: "danger" });
    else if (d < 30) badges.push({ label: "Insurance Expiring", tone: "warn" });
    else badges.push({ label: "Insurance Valid", tone: "ok" });
  }
  if (v.puc_expiry) {
    const d = daysUntil(v.puc_expiry);
    if (d < 0) badges.push({ label: "PUC Expired", tone: "danger" });
    else if (d < 15) badges.push({ label: "PUC Expiring", tone: "warn" });
  }
  return badges;
}
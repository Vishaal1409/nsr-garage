import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Bell,
  Fuel,
  Wrench,
  ShieldCheck,
  Upload,
  StickyNote,
  Car as CarIcon,
  Leaf,
  Gauge,
} from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { VehicleImage } from "@/components/VehicleImage";
import { HealthRing } from "@/components/HealthRing";
import { DocumentForm } from "@/components/forms/DocumentForm";
import { ServiceForm } from "@/components/forms/ServiceForm";
import { FuelForm } from "@/components/forms/FuelForm";
import { NoteForm } from "@/components/forms/NoteForm";
import { VehicleForm } from "@/components/forms/VehicleForm";
import {
  daysUntil,
  formatINR,
  formatDate,
  computeHealth,
  type VehicleRow,
  type ServiceRow,
} from "@/lib/garage-data";
import { useVehicles, useServices, useFuelLogs, useReminders } from "@/lib/api";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const { data: vehicles = [], isLoading, isError, refetch } = useVehicles();
  const { data: services = [] } = useServices();
  const { data: fuel = [] } = useFuelLogs();
  const { data: reminders = [] } = useReminders();

  const [open, setOpen] = useState<null | "doc" | "service" | "fuel" | "note" | "vehicle">(null);

  const byId = useMemo(
    () => Object.fromEntries(vehicles.map((v) => [v.id, v])),
    [vehicles],
  );

  const servicesByVehicle = useMemo(() => {
    const m: Record<string, ServiceRow[]> = {};
    for (const s of services) (m[s.vehicle_id] ||= []).push(s);
    return m;
  }, [services]);

  const upcoming = useMemo(() => {
    const list: { id: string; type: string; dueDate: string; vehicle: VehicleRow }[] = [];
    for (const v of vehicles) {
      if (v.insurance_expiry) list.push({ id: `${v.id}-ins`, type: "Insurance Expiry", dueDate: v.insurance_expiry, vehicle: v });
      if (v.puc_expiry) list.push({ id: `${v.id}-puc`, type: "PUC Expiry", dueDate: v.puc_expiry, vehicle: v });
    }
    return list.sort((a, b) => daysUntil(a.dueDate) - daysUntil(b.dueDate)).slice(0, 3);
  }, [vehicles]);

  const recentServices = useMemo(
    () =>
      [...services]
        .sort((a, b) => (a.date < b.date ? 1 : -1))
        .slice(0, 3)
        .map((sv) => ({
          id: sv.id,
          vehicle: byId[sv.vehicle_id],
          date: sv.date,
          cost: Number(sv.cost),
          label: sv.description || sv.service_center || "Service",
        })),
    [services, byId],
  );

  const recentFuel = useMemo(
    () =>
      [...fuel]
        .sort((a, b) => (a.date < b.date ? 1 : -1))
        .slice(0, 3)
        .map((fu) => ({
          id: fu.id,
          vehicle: byId[fu.vehicle_id],
          date: fu.date,
          cost: Number(fu.cost),
          litres: Number(fu.litres),
        })),
    [fuel, byId],
  );

  return (
    <AppShell>
      <PageHeader subtitle="Welcome back" title="NSR Garage" />

      {isError && (
        <div className="mx-5 mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <p className="font-semibold">Couldn't load your garage</p>
          <p className="mt-0.5 text-xs opacity-90">Check your connection and try again.</p>
          <button onClick={() => refetch()} className="mt-2 rounded-md bg-destructive px-3 py-1.5 text-xs font-semibold text-destructive-foreground">
            Retry
          </button>
        </div>
      )}

      {/* Summary stats */}
      <section className="px-5 pt-4">
        <div className="grid grid-cols-3 gap-2">
          <StatCard
            icon={<CarIcon className="h-4 w-4" />}
            label="Vehicles"
            value={vehicles.length.toString()}
            tone="primary"
          />
          <StatCard
            icon={<Bell className="h-4 w-4" />}
            label="Reminders"
            value={upcoming.length.toString()}
            tone={upcoming.some((u) => daysUntil(u.dueDate) < 0) ? "danger" : upcoming.length ? "warn" : "ok"}
          />
          <StatCard
            icon={<Gauge className="h-4 w-4" />}
            label="This month"
            value={formatINR(
              [...services, ...fuel]
                .filter((e) => {
                  const d = new Date(e.date);
                  const n = new Date();
                  return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
                })
                .reduce((s, e) => s + Number(e.cost), 0),
            )}
            tone="ok"
          />
        </div>
      </section>

      <section className="px-5 pt-6">
        <h2 className="text-xl font-bold tracking-tight">Your vehicles</h2>
        {isLoading ? (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="aspect-[4/3] animate-pulse rounded-xl bg-secondary" />
            ))}
          </div>
        ) : vehicles.length === 0 ? (
          <button
            onClick={() => setOpen("vehicle")}
            className="surface-card mt-3 flex w-full items-center gap-3 p-5 text-left"
          >
            <div className="grid h-11 w-11 place-items-center rounded-xl gradient-primary text-primary-foreground">
              <CarIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">Add your first vehicle</p>
              <p className="text-xs text-muted-foreground">Start tracking documents, service and fuel.</p>
            </div>
          </button>
        ) : (
          <>
            <div className="mt-3 space-y-3">
              {vehicles.map((v) => {
                const h = computeHealth(v, servicesByVehicle[v.id] ?? [], reminders);
                return (
                  <Link
                    key={v.id}
                    to="/vehicles/$id"
                    params={{ id: v.id }}
                    className="surface-card block overflow-hidden active:scale-[0.99] transition-transform"
                  >
                    <div className="relative aspect-[16/9] overflow-hidden">
                      <VehicleImage v={v} className="h-full w-full object-cover" width={1024} height={576} />
                      <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/10 to-transparent" />
                      <div className="absolute right-3 top-3">
                        <HealthRing score={h.score} size={56} />
                      </div>
                      <div className="absolute inset-x-4 bottom-3">
                        <p className="truncate text-lg font-bold leading-tight text-foreground">{v.name}</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="rounded-md border border-border bg-background/80 px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-foreground">
                            {v.registration_number}
                          </span>
                          <span className="truncate text-sm text-muted-foreground">
                            {v.odometer.toLocaleString("en-IN")} km
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Expiry countdowns */}
      {vehicles.length > 0 && (
        <section className="px-5 pt-6">
          <h2 className="text-xl font-bold tracking-tight">Expiry countdown</h2>
          <div className="mt-3 space-y-2">
            {vehicles.map((v) => (
              <ExpiryCard key={v.id} v={v} />
            ))}
          </div>
        </section>
      )}

      <section className="px-5 pt-6">
        <h2 className="text-xl font-bold tracking-tight">Quick actions</h2>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <QuickAction icon={<Upload className="h-6 w-6" />} label="Upload document" onClick={() => setOpen("doc")} />
          <QuickAction icon={<Wrench className="h-6 w-6" />} label="Add service" onClick={() => setOpen("service")} />
          <QuickAction icon={<Fuel className="h-6 w-6" />} label="Add fuel" onClick={() => setOpen("fuel")} />
          <QuickAction icon={<StickyNote className="h-6 w-6" />} label="Add note" onClick={() => setOpen("note")} />
        </div>
      </section>

      {upcoming.length > 0 && (
        <section className="px-5 pt-6">
          <SectionTitle title="Upcoming reminders" to="/reminders" />
          <div className="mt-3 space-y-2">
            {upcoming.map((r) => {
              const d = daysUntil(r.dueDate);
              const overdue = d < 0;
              const soon = d >= 0 && d <= 14;
              return (
                <div key={r.id} className="surface-card flex items-center gap-3 p-4">
                  <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
                    overdue ? "bg-destructive/15 text-destructive" : soon ? "bg-warning/15 text-warning" : "bg-success/15 text-success"
                  }`}>
                    <Bell className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{r.type}</p>
                    <p className="truncate text-xs text-muted-foreground">{r.vehicle.name}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-medium">
                      {overdue ? `${Math.abs(d)}d overdue` : d === 0 ? "Today" : `in ${d}d`}
                    </p>
                    <p className="text-[10px] text-muted-foreground">{formatDate(r.dueDate)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {recentServices.length > 0 && (
        <section className="px-5 pt-6">
          <SectionTitle title="Recent services" to="/records" />
          <div className="mt-3 space-y-2">
            {recentServices.map((s) => (
              <div key={s.id} className="surface-card flex items-center gap-3 p-3">
                {s.vehicle ? (
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl">
                    <VehicleImage v={s.vehicle} className="h-full w-full object-cover" width={88} height={88} />
                  </div>
                ) : (
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent">
                    <Wrench className="h-5 w-5 text-primary" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{s.label}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {s.vehicle?.name ?? "Vehicle"} · {formatDate(s.date)}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-semibold">{formatINR(s.cost)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {recentFuel.length > 0 && (
        <section className="px-5 pb-8 pt-6">
          <SectionTitle title="Recent fuel" to="/records" />
          <div className="mt-3 space-y-2">
            {recentFuel.map((f) => (
              <div key={f.id} className="surface-card flex items-center gap-3 p-3">
                {f.vehicle ? (
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl">
                    <VehicleImage v={f.vehicle} className="h-full w-full object-cover" width={88} height={88} />
                  </div>
                ) : (
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent">
                    <Fuel className="h-5 w-5 text-primary" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{f.litres.toFixed(1)} L</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {f.vehicle?.name ?? "Vehicle"} · {formatDate(f.date)}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-semibold">{formatINR(f.cost)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <VehicleForm open={open === "vehicle"} onClose={() => setOpen(null)} />
      <DocumentForm open={open === "doc"} onClose={() => setOpen(null)} />
      <ServiceForm open={open === "service"} onClose={() => setOpen(null)} />
      <FuelForm open={open === "fuel"} onClose={() => setOpen(null)} />
      <NoteForm open={open === "note"} onClose={() => setOpen(null)} />
    </AppShell>
  );
}

function QuickAction({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="surface-card flex items-center gap-3 px-4 py-4 text-left active:scale-[0.98] transition-transform">
      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl gradient-primary text-primary-foreground">{icon}</div>
      <span className="text-base font-semibold leading-tight">{label}</span>
    </button>
  );
}

function StatCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "primary" | "ok" | "warn" | "danger";
}) {
  const chip =
    tone === "danger" ? "bg-destructive/15 text-destructive"
      : tone === "warn" ? "bg-warning/15 text-warning"
        : tone === "ok" ? "bg-success/15 text-success"
          : "gradient-primary text-primary-foreground";
  return (
    <div className="surface-card p-3">
      <div className={`grid h-8 w-8 place-items-center rounded-lg ${chip}`}>{icon}</div>
      <p className="mt-2 text-lg font-semibold leading-tight">{value}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

function ExpiryCard({ v }: { v: VehicleRow }) {
  const ins = v.insurance_expiry ? daysUntil(v.insurance_expiry) : null;
  const puc = v.puc_expiry ? daysUntil(v.puc_expiry) : null;
  return (
    <Link
      to="/vehicles/$id"
      params={{ id: v.id }}
      className="surface-card flex items-center gap-3 p-3 active:scale-[0.99] transition-transform"
    >
      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
        <VehicleImage v={v} className="h-full w-full object-cover" width={112} height={112} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{v.name}</p>
        <div className="mt-1 flex gap-2">
          <CountdownPill icon={<ShieldCheck className="h-3 w-3" />} label="Insurance" days={ins} />
          <CountdownPill icon={<Leaf className="h-3 w-3" />} label="PUC" days={puc} />
        </div>
      </div>
    </Link>
  );
}

function CountdownPill({ icon, label, days }: { icon: React.ReactNode; label: string; days: number | null }) {
  let tone = "bg-muted text-muted-foreground";
  let text = "—";
  if (days === null) {
    text = "Not set";
  } else if (days < 0) {
    tone = "bg-destructive/15 text-destructive";
    text = `${Math.abs(days)}d overdue`;
  } else if (days <= 30) {
    tone = "bg-warning/15 text-warning";
    text = days === 0 ? "Today" : `${days}d left`;
  } else {
    tone = "bg-success/15 text-success";
    text = `${days}d left`;
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>
      {icon}
      <span>{label}</span>
      <span className="opacity-80">· {text}</span>
    </span>
  );
}

function SectionTitle({ title, to }: { title: string; to?: string }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      {to && <Link to={to} className="text-sm font-semibold text-primary">See all</Link>}
    </div>
  );
}
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Wrench, Fuel, Receipt, FileText, BarChart3, Download } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";
import { AppShell, PageHeader } from "@/components/AppShell";
import { EmptyState } from "@/components/EmptyState";
import { formatINR, formatDate } from "@/lib/garage-data";
import { useVehicles, useServices, useFuelLogs, useDocuments } from "@/lib/api";
import { exportServiceHistoryPdf, exportFuelHistoryPdf } from "@/lib/pdf-export";

export const Route = createFileRoute("/records")({ component: Records });
type View = "analytics" | "service" | "fuel" | "expenses" | "documents";

function Records() {
  const [view, setView] = useState<View>("analytics");
  const navigate = useNavigate();
  const { data: vehicles = [] } = useVehicles();
  const { data: services = [] } = useServices();
  const { data: fuel = [] } = useFuelLogs();
  const { data: documents = [] } = useDocuments();

  const vName = (id: string) => vehicles.find((v) => v.id === id)?.name ?? "Vehicle";

  return (
    <AppShell>
      <PageHeader title="Records" subtitle="All vehicles" />

      <div className="px-5 pt-4">
        <div className="grid grid-cols-5 gap-1 rounded-2xl bg-secondary p-1">
          {([
            { k: "analytics", label: "Stats", icon: BarChart3 },
            { k: "service", label: "Service", icon: Wrench },
            { k: "fuel", label: "Fuel", icon: Fuel },
            { k: "expenses", label: "Money", icon: Receipt },
            { k: "documents", label: "Docs", icon: FileText },
          ] as const).map((t) => (
            <button key={t.k} onClick={() => setView(t.k)}
              className={`flex flex-col items-center gap-1 rounded-xl py-2.5 text-[10px] font-medium transition-colors ${
                view === t.k ? "bg-card text-foreground shadow" : "text-muted-foreground"
              }`}>
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 px-5 py-5">
        {view === "analytics" && <Analytics services={services} fuel={fuel} vehicles={vehicles} />}

        {view === "service" && services.length > 0 && (
          <ExportBar label={`Export ${services.length} services`} onClick={() => exportServiceHistoryPdf(services, vehicles, "All vehicles")} />
        )}
        {view === "service" && services.map((s) => (
          <div key={s.id} className="surface-card p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold">{vName(s.vehicle_id)}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {s.service_center || "—"} · {formatDate(s.date)}
                </p>
              </div>
              <p className="text-sm font-semibold">{formatINR(Number(s.cost))}</p>
            </div>
            {s.description && <p className="mt-2 text-sm text-muted-foreground">{s.description}</p>}
          </div>
        ))}

        {view === "fuel" && fuel.length > 0 && (
          <ExportBar label={`Export ${fuel.length} fuel entries`} onClick={() => exportFuelHistoryPdf(fuel, vehicles, "All vehicles")} />
        )}
        {view === "fuel" && fuel.map((f) => (
          <div key={f.id} className="surface-card flex items-center justify-between p-4">
            <div>
              <p className="text-sm font-semibold">{vName(f.vehicle_id)}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {Number(f.litres).toFixed(1)} L · {formatDate(f.date)}
              </p>
            </div>
            <p className="text-sm font-semibold">{formatINR(Number(f.cost))}</p>
          </div>
        ))}

        {view === "expenses" && (
          <ExpensesList services={services} fuel={fuel} vName={vName} />
        )}

        {view === "documents" && documents.map((d) => (
          <div key={d.id} className="surface-card flex items-center gap-3 p-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{d.document_type}</p>
              <p className="truncate text-xs text-muted-foreground">
                {vName(d.vehicle_id)} · {formatDate(d.upload_date)}
              </p>
            </div>
          </div>
        ))}

        {view === "service" && services.length === 0 && (
          <EmptyState
            icon={Wrench}
            title="No services logged yet"
            body="Track every workshop visit, oil change and repair — with cost, odometer and notes."
            action={vehicles[0] ? { label: "Log a service", icon: Wrench, onClick: () => navigate({ to: "/vehicles/$id", params: { id: vehicles[0].id } }) } : undefined}
          />
        )}
        {view === "fuel" && fuel.length === 0 && (
          <EmptyState
            icon={Fuel}
            title="No fuel entries yet"
            body="Add fill-ups to see mileage, cost per km and monthly fuel spending."
            action={vehicles[0] ? { label: "Add a fill-up", icon: Fuel, onClick: () => navigate({ to: "/vehicles/$id", params: { id: vehicles[0].id } }) } : undefined}
          />
        )}
        {view === "documents" && documents.length === 0 && (
          <EmptyState
            icon={FileText}
            title="No documents uploaded"
            body="Keep RC, insurance, PUC and service bills safe — accessible anywhere, anytime."
            action={vehicles[0] ? { label: "Upload document", icon: FileText, onClick: () => navigate({ to: "/vehicles/$id", params: { id: vehicles[0].id } }) } : undefined}
          />
        )}
      </div>
    </AppShell>
  );
}

function ExpensesList({
  services, fuel, vName,
}: {
  services: ReturnType<typeof useServices>["data"] & object;
  fuel: ReturnType<typeof useFuelLogs>["data"] & object;
  vName: (id: string) => string;
}) {
  const rows = useMemo(() => {
    const arr: { id: string; date: string; type: "Service" | "Fuel"; amount: number; note: string; vehicle: string }[] = [];
    (services ?? []).forEach((s) => arr.push({
      id: `s-${s.id}`, date: s.date, type: "Service", amount: Number(s.cost),
      note: s.description || s.service_center || "Service", vehicle: vName(s.vehicle_id),
    }));
    (fuel ?? []).forEach((f) => arr.push({
      id: `f-${f.id}`, date: f.date, type: "Fuel", amount: Number(f.cost),
      note: `${Number(f.litres).toFixed(1)} L`, vehicle: vName(f.vehicle_id),
    }));
    return arr.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [services, fuel, vName]);

  if (rows.length === 0) return (
    <EmptyState size="sm" icon={Receipt} title="No expenses tracked" body="Once you log fuel or services, every rupee appears here." />
  );
  return (
    <>
      {rows.map((e) => (
        <div key={e.id} className="surface-card flex items-center justify-between p-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold">{e.type} · {e.vehicle}</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{e.note} · {formatDate(e.date)}</p>
          </div>
          <p className="shrink-0 text-sm font-semibold">{formatINR(e.amount)}</p>
        </div>
      ))}
    </>
  );
}

const FUEL_COLOR = "#5eb0ff";
const SERVICE_COLOR = "#f4c95d";

type RangeKey = "30d" | "3m" | "6m" | "1y" | "all";
const RANGES: { k: RangeKey; label: string; days: number | null }[] = [
  { k: "30d", label: "30 days", days: 30 },
  { k: "3m", label: "3 months", days: 90 },
  { k: "6m", label: "6 months", days: 180 },
  { k: "1y", label: "1 year", days: 365 },
  { k: "all", label: "All time", days: null },
];

function Analytics({
  services, fuel, vehicles,
}: {
  services: ReturnType<typeof useServices>["data"] & object;
  fuel: ReturnType<typeof useFuelLogs>["data"] & object;
  vehicles: ReturnType<typeof useVehicles>["data"] & object;
}) {
  const [vehicleId, setVehicleId] = useState<"all" | string>("all");
  const [range, setRange] = useState<RangeKey>("1y");

  const cutoff = useMemo(() => {
    const r = RANGES.find((x) => x.k === range)!;
    if (r.days == null) return null;
    const d = new Date();
    d.setDate(d.getDate() - r.days);
    d.setHours(0, 0, 0, 0);
    return d;
  }, [range]);

  const inRange = (dateStr: string) => (cutoff ? new Date(dateStr) >= cutoff : true);
  const inVehicle = (id: string) => vehicleId === "all" || id === vehicleId;

  const fServices = (services ?? []).filter((s) => inRange(s.date) && inVehicle(s.vehicle_id));
  const fFuel = (fuel ?? []).filter((f) => inRange(f.date) && inVehicle(f.vehicle_id));

  const totalService = fServices.reduce((s, x) => s + Number(x.cost), 0);
  const totalFuel = fFuel.reduce((s, x) => s + Number(x.cost), 0);
  const total = totalService + totalFuel;

  // Build month buckets covering the selected range (up to current month)
  const months = useMemo(() => {
    const end = new Date();
    end.setDate(1); end.setHours(0, 0, 0, 0);
    const start = cutoff ? new Date(cutoff) : (() => {
      const dates = [...fServices, ...fFuel].map((e) => new Date(e.date).getTime());
      const min = dates.length ? Math.min(...dates) : end.getTime();
      const d = new Date(min); d.setDate(1); d.setHours(0, 0, 0, 0);
      return d;
    })();
    start.setDate(1);
    const out: { key: string; label: string; fuel: number; service: number }[] = [];
    const cursor = new Date(start);
    const cap = 24;
    while (cursor <= end && out.length < cap) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
      out.push({
        key,
        label: cursor.toLocaleString("en-IN", { month: "short" }),
        fuel: 0,
        service: 0,
      });
      cursor.setMonth(cursor.getMonth() + 1);
    }
    const idx = Object.fromEntries(out.map((m, i) => [m.key, i]));
    for (const s of fServices) {
      const k = s.date.slice(0, 7);
      if (idx[k] != null) out[idx[k]].service += Number(s.cost);
    }
    for (const f of fFuel) {
      const k = f.date.slice(0, 7);
      if (idx[k] != null) out[idx[k]].fuel += Number(f.cost);
    }
    return out;
  }, [fServices, fFuel, cutoff]);

  const byVehicle = (vehicles ?? []).map((v) => ({
    name: v.name.split(" ")[0],
    fuel: fFuel.filter((f) => f.vehicle_id === v.id).reduce((s, e) => s + Number(e.cost), 0),
    service: fServices.filter((s) => s.vehicle_id === v.id).reduce((sm, e) => sm + Number(e.cost), 0),
  }));

  const byType = [
    { name: "Fuel", value: totalFuel },
    { name: "Service", value: totalService },
  ];

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="space-y-2">
        <div className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1">
          <FilterChip active={vehicleId === "all"} onClick={() => setVehicleId("all")}>All vehicles</FilterChip>
          {(vehicles ?? []).map((v) => (
            <FilterChip key={v.id} active={vehicleId === v.id} onClick={() => setVehicleId(v.id)}>
              {v.name.split(" ")[0]}
            </FilterChip>
          ))}
        </div>
        <div className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1">
          {RANGES.map((r) => (
            <FilterChip key={r.k} active={range === r.k} onClick={() => setRange(r.k)}>{r.label}</FilterChip>
          ))}
        </div>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-3 gap-2">
        <StatTile label="Total" value={formatINR(total)} accent="var(--color-primary)" />
        <StatTile label="Fuel" value={formatINR(totalFuel)} accent={FUEL_COLOR} />
        <StatTile label="Service" value={formatINR(totalService)} accent={SERVICE_COLOR} />
      </div>

      {/* Monthly stacked chart */}
      <div className="surface-card p-4">
        <p className="mb-3 text-sm font-semibold">Monthly spend</p>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={months} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <XAxis dataKey="label" tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: "var(--color-accent)" }}
                contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 12, fontSize: 12 }}
                formatter={(v, n) => [formatINR(Number(v ?? 0)), String(n)]} />
              <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
              <Bar dataKey="fuel" stackId="a" fill={FUEL_COLOR} radius={[0, 0, 0, 0]} name="Fuel" />
              <Bar dataKey="service" stackId="a" fill={SERVICE_COLOR} radius={[6, 6, 0, 0]} name="Service" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Breakdown pie */}
      {total > 0 && (
        <div className="surface-card p-4">
          <p className="mb-3 text-sm font-semibold">Fuel vs Service</p>
          <div className="flex items-center gap-4">
            <div className="h-32 w-32 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={byType} dataKey="value" innerRadius={30} outerRadius={55} paddingAngle={2}>
                    <Cell fill={FUEL_COLOR} stroke="var(--color-card)" strokeWidth={2} />
                    <Cell fill={SERVICE_COLOR} stroke="var(--color-card)" strokeWidth={2} />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-1.5">
              {byType.map((t, i) => (
                <div key={t.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: i === 0 ? FUEL_COLOR : SERVICE_COLOR }} />
                    {t.name}
                  </span>
                  <span className="font-semibold">{formatINR(t.value)}</span>
                </div>
              ))}
              <div className="mt-1 flex items-center justify-between border-t border-border pt-1.5 text-xs">
                <span className="text-muted-foreground">Total</span>
                <span className="font-semibold">{formatINR(total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Spend by vehicle */}
      {vehicleId === "all" && byVehicle.some((r) => r.fuel + r.service > 0) && (
        <div className="surface-card p-4">
          <p className="mb-3 text-sm font-semibold">Spend by vehicle</p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byVehicle} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: "var(--color-accent)" }}
                  contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 12, fontSize: 12 }}
                  formatter={(v, n) => [formatINR(Number(v ?? 0)), String(n)]} />
                <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
                <Bar dataKey="fuel" stackId="a" fill={FUEL_COLOR} name="Fuel" />
                <Bar dataKey="service" stackId="a" fill={SERVICE_COLOR} name="Service" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {total === 0 && (
        <EmptyState size="sm" icon={BarChart3} title="No data in this range" body="Try a wider date range or a different vehicle to see spending trends." />
      )}
    </div>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-muted-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function StatTile({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="surface-card p-3">
      <div className="flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full" style={{ background: accent }} />
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      </div>
      <p className="mt-1 text-base font-bold leading-tight">{value}</p>
    </div>
  );
}

function ExportBar({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card/60 py-3 text-sm font-semibold text-primary active:scale-[0.99]"
    >
      <Download className="h-4 w-4" />
      {label} as PDF
    </button>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Bell, ShieldCheck, BadgeCheck } from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { EmptyState } from "@/components/EmptyState";
import { daysUntil, formatDate, type VehicleRow } from "@/lib/garage-data";
import { useVehicles } from "@/lib/api";

export const Route = createFileRoute("/reminders")({ component: Reminders });

type Item = { id: string; type: string; dueDate: string; vehicle: VehicleRow };

function Reminders() {
  const { data: vehicles = [] } = useVehicles();
  const items = useMemo(() => {
    const list: Item[] = [];
    for (const v of vehicles) {
      if (v.insurance_expiry) list.push({ id: `${v.id}-ins`, type: "Insurance Expiry", dueDate: v.insurance_expiry, vehicle: v });
      if (v.puc_expiry) list.push({ id: `${v.id}-puc`, type: "PUC Expiry", dueDate: v.puc_expiry, vehicle: v });
    }
    return list.sort((a, b) => daysUntil(a.dueDate) - daysUntil(b.dueDate));
  }, [vehicles]);

  const overdue = items.filter((r) => daysUntil(r.dueDate) < 0);
  const soon = items.filter((r) => { const d = daysUntil(r.dueDate); return d >= 0 && d <= 30; });
  const later = items.filter((r) => daysUntil(r.dueDate) > 30);

  return (
    <AppShell>
      <PageHeader title="Reminders" subtitle="Stay on top" />
      <div className="space-y-6 px-5 py-5">
        {items.length === 0 && (
          <EmptyState
            icon={Bell}
            title="You're all clear"
            body="Add insurance or PUC expiry dates on your vehicles and reminders will show up here."
          />
        )}
        {overdue.length > 0 && <Group title="Overdue" items={overdue} tone="danger" />}
        {soon.length > 0 && <Group title="Next 30 days" items={soon} tone="warn" />}
        {later.length > 0 && <Group title="Upcoming" items={later} tone="ok" />}
      </div>
    </AppShell>
  );
}

function iconFor(type: string) {
  if (type === "Insurance Expiry") return ShieldCheck;
  if (type === "PUC Expiry") return BadgeCheck;
  return Bell;
}

function Group({ title, items, tone }: { title: string; items: Item[]; tone: "danger" | "warn" | "ok" }) {
  const badge = tone === "danger" ? "bg-destructive/15 text-destructive"
    : tone === "warn" ? "bg-warning/15 text-warning"
      : "bg-success/15 text-success";
  return (
    <section>
      <div className="mb-3 flex items-center gap-2">
        <span className={`grid h-6 w-6 place-items-center rounded-md ${badge}`}>
          <Bell className="h-3.5 w-3.5" />
        </span>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{title}</h2>
      </div>
      <div className="space-y-2">
        {items.map((r) => {
          const d = daysUntil(r.dueDate);
          const Icon = iconFor(r.type);
          return (
            <Link key={r.id} to="/vehicles/$id" params={{ id: r.vehicle.id }}
              className="surface-card flex items-center gap-3 p-4 active:scale-[0.99] transition-transform">
              <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${badge}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{r.type}</p>
                <p className="truncate text-xs text-muted-foreground">{r.vehicle.name}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-xs font-medium">
                  {d < 0 ? `${Math.abs(d)}d overdue` : d === 0 ? "Today" : `in ${d}d`}
                </p>
                <p className="text-[10px] text-muted-foreground">{formatDate(r.dueDate)}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
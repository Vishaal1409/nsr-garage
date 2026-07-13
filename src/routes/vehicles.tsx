import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { ChevronRight, Plus, Car } from "lucide-react";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { VehicleImage } from "@/components/VehicleImage";
import { VehicleForm } from "@/components/forms/VehicleForm";
import { EmptyState } from "@/components/EmptyState";
import { daysUntil } from "@/lib/garage-data";
import { useVehicles } from "@/lib/api";

export const Route = createFileRoute("/vehicles")({ component: VehiclesLayout });

function VehiclesLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (pathname !== "/vehicles") return <Outlet />;

  const { data: vehicles = [], isLoading } = useVehicles();
  const [open, setOpen] = useState(false);

  return (
    <AppShell>
      <PageHeader
        title="Vehicles"
        subtitle="Garage"
        right={
          <button
            onClick={() => setOpen(true)}
            className="grid h-10 w-10 place-items-center rounded-full gradient-primary text-primary-foreground"
            aria-label="Add vehicle"
          >
            <Plus className="h-5 w-5" />
          </button>
        }
      />
      <div className="space-y-4 px-5 pt-5">
        {isLoading && <p className="text-center text-sm text-muted-foreground">Loading…</p>}
        {!isLoading && vehicles.length === 0 && (
          <EmptyState
            icon={Car}
            title="Your garage is empty"
            body="Add your first vehicle to track services, fuel, documents and reminders in one place."
            action={{ label: "Add vehicle", icon: Plus, onClick: () => setOpen(true) }}
          />
        )}
        {vehicles.map((v) => {
          const insDays = v.insurance_expiry ? daysUntil(v.insurance_expiry) : null;
          const pucDays = v.puc_expiry ? daysUntil(v.puc_expiry) : null;
          return (
            <Link
              key={v.id}
              to="/vehicles/$id"
              params={{ id: v.id }}
              className="surface-card block overflow-hidden active:scale-[0.99] transition-transform"
            >
              <div className="relative h-40 w-full overflow-hidden">
                <VehicleImage v={v} className="h-full w-full object-cover" width={1024} height={512} />
                <div className="absolute inset-0 bg-gradient-to-t from-background/90 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4">
                  <div>
                    <p className="text-lg font-bold tracking-tight">{v.name}</p>
                    <p className="text-xs text-muted-foreground">{v.registration_number}</p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </div>
              </div>
              <div className="grid grid-cols-3 divide-x divide-border border-t border-border text-center text-xs">
                <Cell label="Odometer" value={`${v.odometer.toLocaleString("en-IN")} km`} />
                <Cell
                  label="Insurance"
                  value={insDays == null ? "—" : insDays < 0 ? "Expired" : `${insDays}d left`}
                  tone={insDays == null ? "muted" : insDays < 0 ? "danger" : insDays < 30 ? "warn" : "ok"}
                />
                <Cell
                  label="PUC"
                  value={pucDays == null ? "—" : pucDays < 0 ? "Expired" : `${pucDays}d left`}
                  tone={pucDays == null ? "muted" : pucDays < 0 ? "danger" : pucDays < 15 ? "warn" : "ok"}
                />
              </div>
            </Link>
          );
        })}
      </div>

      <VehicleForm open={open} onClose={() => setOpen(false)} />
    </AppShell>
  );
}

function Cell({ label, value, tone = "muted" }: { label: string; value: string; tone?: "muted" | "ok" | "warn" | "danger" }) {
  const cls =
    tone === "danger" ? "text-destructive"
      : tone === "warn" ? "text-warning"
        : tone === "ok" ? "text-success"
          : "text-foreground";
  return (
    <div className="p-3">
      <p className="text-muted-foreground">{label}</p>
      <p className={`mt-0.5 font-semibold ${cls}`}>{value}</p>
    </div>
  );
}
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft, FileText, Wrench, Fuel, StickyNote, ShieldCheck, Pencil,
  BadgeCheck, Gauge, Zap, Disc3, Package, Sparkles, Activity, Car as CarIcon,
  Plus, Paperclip, Download,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { VehicleImage } from "@/components/VehicleImage";
import { HealthRing } from "@/components/HealthRing";
import { EmptyState } from "@/components/EmptyState";
import { DocumentForm } from "@/components/forms/DocumentForm";
import { ServiceForm } from "@/components/forms/ServiceForm";
import { FuelForm } from "@/components/forms/FuelForm";
import { NoteForm } from "@/components/forms/NoteForm";
import { VehicleEditForm } from "@/components/forms/VehicleEditForm";
import {
  daysUntil, formatINR, formatDate, computeHealth, computeMileage, vehicleTypeLabel,
  type VehicleRow, type DocumentRow, type ServiceRow, type FuelRow, type NoteRow, type DocumentType,
} from "@/lib/garage-data";
import {
  useVehicle, useDocuments, useServices, useFuelLogs, useNotes, useSignedUrl, useReminders,
} from "@/lib/api";
import { exportVehicleRecordsPdf } from "@/lib/pdf-export";

export const Route = createFileRoute("/vehicles/$id")({ component: VehicleDetail });

type Tab = "overview" | "documents" | "services" | "fuel" | "expenses" | "notes" | "timeline";

function VehicleDetail() {
  const { id } = Route.useParams();
  const { data: v, isLoading } = useVehicle(id);
  const { data: documents = [] } = useDocuments(id);
  const { data: services = [] } = useServices(id);
  const { data: fuel = [] } = useFuelLogs(id);
  const { data: notes = [] } = useNotes(id);
  const { data: reminders = [] } = useReminders();
  const [tab, setTab] = useState<Tab>("overview");
  const [open, setOpen] = useState<null | "doc" | "service" | "fuel" | "note" | "edit">(null);

  if (isLoading) {
    return (
      <AppShell>
        <div className="animate-pulse">
          <div className="h-56 w-full bg-secondary" />
          <div className="space-y-3 px-5 pt-5">
            <div className="h-4 w-24 rounded bg-secondary" />
            <div className="h-7 w-56 rounded bg-secondary" />
            <div className="h-8 w-40 rounded bg-secondary" />
            <div className="mt-6 h-32 rounded-2xl bg-secondary" />
            <div className="grid grid-cols-2 gap-2">
              <div className="h-20 rounded-2xl bg-secondary" />
              <div className="h-20 rounded-2xl bg-secondary" />
            </div>
          </div>
        </div>
      </AppShell>
    );
  }
  if (!v) return (
    <AppShell>
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 px-5 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-accent"><CarIcon className="h-7 w-7 text-muted-foreground" /></div>
        <p className="text-lg font-semibold">Vehicle not found</p>
        <p className="text-sm text-muted-foreground">It may have been removed or you don't have access.</p>
        <Link to="/vehicles" className="mt-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Back to garage</Link>
      </div>
    </AppShell>
  );

  return (
    <AppShell>
      <div className="relative">
        <VehicleImage v={v} className="h-56 w-full object-cover" width={1024} height={512} />
        <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-transparent to-background" />
        <Link to="/vehicles" className="absolute left-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-background/70 backdrop-blur-xl" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <button
          onClick={() => setOpen("edit")}
          className="absolute right-4 top-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-background/70 px-3.5 backdrop-blur-xl active:scale-95"
          aria-label="Edit vehicle"
        >
          <Pencil className="h-4 w-4" />
          <span className="text-sm font-semibold">Edit</span>
        </button>
        <button
          onClick={() => exportVehicleRecordsPdf(v, services, fuel, documents, notes)}
          className="absolute right-24 top-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-background/70 px-3.5 backdrop-blur-xl active:scale-95"
          aria-label="Export vehicle records as PDF"
        >
          <Download className="h-4 w-4" />
          <span className="text-sm font-semibold">Export</span>
        </button>
      </div>

      <div className="px-5 pt-3">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">{vehicleTypeLabel(v.type)}</p>
        <h1 className="text-2xl font-bold tracking-tight">{v.name}</h1>
        <p className="mt-2 inline-block rounded-lg border-2 border-border bg-accent px-3 py-1 font-mono text-base font-bold tracking-widest">
          {v.registration_number}
        </p>
      </div>

      <div className="sticky top-0 z-10 mt-5 border-y border-border bg-background/90 backdrop-blur-xl">
        <div className="scrollbar-none flex overflow-x-auto px-3">
          {(
            [
              { key: "overview", label: "Overview" },
              { key: "documents", label: "Documents" },
              { key: "services", label: "Services" },
              { key: "fuel", label: "Fuel" },
              { key: "expenses", label: "Expenses" },
              { key: "notes", label: "Notes" },
              { key: "timeline", label: "Timeline" },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`relative shrink-0 px-4 py-3.5 text-sm font-medium ${tab === t.key ? "text-primary" : "text-muted-foreground"}`}
            >
              {t.label}
              {tab === t.key && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-primary" />}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 py-5">
        {tab === "overview" && <OverviewTab v={v} services={services} fuel={fuel} reminders={reminders} />}
        {tab === "documents" && <DocumentsTab docs={documents} onAdd={() => setOpen("doc")} />}
        {tab === "services" && <ServicesTab services={services} onAdd={() => setOpen("service")} />}
        {tab === "fuel" && <FuelTab fuel={fuel} onAdd={() => setOpen("fuel")} />}
        {tab === "expenses" && <ExpensesTab services={services} fuel={fuel} notes={notes} />}
        {tab === "notes" && <NotesTab notes={notes} onAdd={() => setOpen("note")} />}
        {tab === "timeline" && (
          <TimelineTab
            v={v}
            services={services}
            notes={notes}
            fuel={fuel}
            documents={documents}
            reminders={reminders.filter((r) => r.vehicle_id === v.id)}
          />
        )}
      </div>

      <DocumentForm open={open === "doc"} onClose={() => setOpen(null)} vehicleId={v.id} />
      <ServiceForm open={open === "service"} onClose={() => setOpen(null)} vehicleId={v.id} />
      <FuelForm open={open === "fuel"} onClose={() => setOpen(null)} vehicleId={v.id} />
      <NoteForm open={open === "note"} onClose={() => setOpen(null)} vehicleId={v.id} />
      <VehicleEditForm open={open === "edit"} onClose={() => setOpen(null)} vehicle={v} />
    </AppShell>
  );
}

function OverviewTab({ v, services, fuel, reminders }: { v: VehicleRow; services: ServiceRow[]; fuel: FuelRow[]; reminders: import("@/lib/garage-data").ReminderRow[] }) {
  const health = computeHealth(v, services, reminders);
  const insD = v.insurance_expiry ? daysUntil(v.insurance_expiry) : null;
  const pucD = v.puc_expiry ? daysUntil(v.puc_expiry) : null;
  const mileage = computeMileage(fuel);

  return (
    <div className="space-y-5">
      <div className="surface-card p-5">
        <div className="flex items-center gap-5">
          <HealthRing score={health.score} />
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Vehicle health</p>
            <p className="mt-0.5 text-2xl font-bold tracking-tight">
              {health.score >= 85 ? "Excellent" : health.score >= 65 ? "Good" : health.score >= 40 ? "Attention" : "Critical"}
            </p>
          </div>
        </div>
        <div className="mt-4 space-y-1.5">
          {health.factors.map((f) => (
            <div key={f.label} className="flex items-center justify-between text-xs">
              <span className={f.ok ? "text-muted-foreground" : "text-warning"}>{f.label}</span>
              <span className="font-medium">{f.detail}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <MetricCard icon={<Gauge className="h-4 w-4" />} label="Odometer" value={`${v.odometer.toLocaleString("en-IN")} km`} />
        <MetricCard icon={<Fuel className="h-4 w-4" />} label="Mileage" value={mileage ? `${mileage.mileage.toFixed(1)} km/L` : "—"} />
        <MetricCard icon={<ShieldCheck className="h-4 w-4" />} label="Insurance"
          value={insD == null ? "—" : insD < 0 ? "Expired" : `${insD} days`}
          tone={insD == null ? "ok" : insD < 0 ? "danger" : insD < 30 ? "warn" : "ok"} />
        <MetricCard icon={<BadgeCheck className="h-4 w-4" />} label="PUC"
          value={pucD == null ? "—" : pucD < 0 ? "Expired" : `${pucD} days`}
          tone={pucD == null ? "ok" : pucD < 0 ? "danger" : pucD < 15 ? "warn" : "ok"} />
      </div>
    </div>
  );
}

function DocumentsTab({ docs, onAdd }: { docs: DocumentRow[]; onAdd: () => void }) {
  return (
    <div className="space-y-3">
      <AddBtn label="Upload document" onClick={onAdd} />
      {docs.length === 0 && <EmptyState size="sm" icon={FileText} title="No documents yet" body="Upload RC, insurance, PUC or service bills so they're always with you." />}
      <div className="grid grid-cols-2 gap-2">
        {docs.map((d) => <DocCard key={d.id} d={d} />)}
      </div>
    </div>
  );
}

function docIcon(cat: DocumentType) {
  if (cat === "RC") return Package;
  if (cat === "Insurance") return ShieldCheck;
  if (cat === "PUC") return BadgeCheck;
  if (cat === "Service Bill") return Wrench;
  if (cat === "Battery Warranty") return Zap;
  if (cat === "Tyre Warranty") return Disc3;
  return FileText;
}

function DocCard({ d }: { d: DocumentRow }) {
  const { data: url } = useSignedUrl("documents", d.file_url);
  const Icon = docIcon(d.document_type as DocumentType);
  const expD = d.expiry_date ? daysUntil(d.expiry_date) : null;
  const tone: "ok" | "warn" | "danger" | null =
    expD == null ? null : expD < 0 ? "danger" : expD < 30 ? "warn" : "ok";
  return (
    <a href={url ?? "#"} target="_blank" rel="noreferrer" className="surface-card block p-3">
      <div className="flex items-start justify-between">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-accent">
          <Icon className="h-4 w-4 text-primary" />
        </div>
        {tone && (
          <span className={`rounded-full px-2 py-0.5 text-[9px] font-semibold ${
            tone === "danger" ? "bg-destructive/15 text-destructive"
              : tone === "warn" ? "bg-warning/15 text-warning"
                : "bg-success/15 text-success"
          }`}>
            {tone === "danger" ? "Expired" : tone === "warn" ? `${expD}d` : "Valid"}
          </span>
        )}
      </div>
      <p className="mt-3 line-clamp-2 text-sm font-semibold leading-tight">{d.document_type}</p>
      <p className="mt-2 text-[10px] text-muted-foreground">
        {d.expiry_date ? `Expires ${formatDate(d.expiry_date)}` : `Uploaded ${formatDate(d.upload_date)}`}
      </p>
    </a>
  );
}

function ServicesTab({ services, onAdd }: { services: ServiceRow[]; onAdd: () => void }) {
  const total = services.reduce((s, x) => s + Number(x.cost), 0);
  return (
    <div className="space-y-3">
      <div className="surface-card grid grid-cols-2 divide-x divide-border p-4">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Total spent</p>
          <p className="mt-1 text-lg font-bold">{formatINR(total)}</p>
        </div>
        <div className="pl-4">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Services logged</p>
          <p className="mt-1 text-lg font-bold">{services.length}</p>
        </div>
      </div>
      <AddBtn label="Add service" onClick={onAdd} />
      {services.length === 0 && <EmptyState size="sm" icon={Wrench} title="No services logged" body="Add your first workshop visit to start building service history." />}
      {services.map((s) => (
        <div key={s.id} className="surface-card p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold">{s.service_center || "Service"}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {formatDate(s.date)}{typeof s.odometer === "number" ? ` · ${s.odometer.toLocaleString("en-IN")} km` : ""}
              </p>
            </div>
            <p className="shrink-0 text-sm font-semibold">{formatINR(Number(s.cost))}</p>
          </div>
          {s.description && <p className="mt-2 text-sm text-muted-foreground">{s.description}</p>}
        </div>
      ))}
    </div>
  );
}

function FuelTab({ fuel, onAdd }: { fuel: FuelRow[]; onAdd: () => void }) {
  const m = computeMileage(fuel);
  const last = fuel[0];
  return (
    <div className="space-y-3">
      <div className="surface-card p-4">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Average mileage</p>
        <div className="flex items-baseline gap-2">
          <p className="mt-1 text-3xl font-bold tracking-tight text-primary">{m ? m.mileage.toFixed(1) : "—"}</p>
          <p className="text-sm text-muted-foreground">km / litre</p>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {m ? `Over ${m.distance.toLocaleString("en-IN")} km · ${m.litres.toFixed(1)} L` : "Log more fuel entries to calculate"}
        </p>
      </div>

      <AddBtn label="Add fuel entry" onClick={onAdd} />
      {fuel.length === 0 && <EmptyState size="sm" icon={Fuel} title="No fuel entries yet" body="Log fill-ups to calculate mileage and monthly fuel spending." />}
      {last && (
        <div className="grid grid-cols-2 gap-2">
          <div className="surface-card p-3">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Last fill</p>
            <p className="mt-1 text-base font-semibold">
              {Number(last.litres).toFixed(1)} L · {formatINR(Number(last.cost))}
            </p>
            <p className="text-[10px] text-muted-foreground">{formatDate(last.date)}</p>
          </div>
          <div className="surface-card p-3">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Entries</p>
            <p className="mt-1 text-base font-semibold">{fuel.length}</p>
          </div>
        </div>
      )}

      <div className="space-y-2 pt-2">
        {fuel.map((f) => (
          <div key={f.id} className="surface-card flex items-center justify-between p-4">
            <div>
              <p className="text-sm font-semibold">{Number(f.litres).toFixed(1)} L</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {formatDate(f.date)}{typeof f.odometer === "number" ? ` · ${f.odometer.toLocaleString("en-IN")} km` : ""}
              </p>
            </div>
            <p className="text-sm font-semibold">{formatINR(Number(f.cost))}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

type Expense = { id: string; date: string; type: "Fuel" | "Service" | "Insurance"; amount: number; note: string };

function toExpenses(services: ServiceRow[], fuel: FuelRow[], notes: NoteRow[]): Expense[] {
  const list: Expense[] = [];
  services.forEach((s) => list.push({ id: `s-${s.id}`, date: s.date, type: "Service", amount: Number(s.cost), note: s.description || s.service_center || "Service" }));
  fuel.forEach((f) => list.push({ id: `f-${f.id}`, date: f.date, type: "Fuel", amount: Number(f.cost), note: `${Number(f.litres).toFixed(1)} L` }));
  notes.filter((n) => n.category === "Insurance Renewal").forEach((n) => list.push({ id: `n-${n.id}`, date: n.date, type: "Insurance", amount: 0, note: n.description || "Insurance renewal" }));
  return list.sort((a, b) => (a.date < b.date ? 1 : -1));
}

function ExpensesTab({ services, fuel, notes }: { services: ServiceRow[]; fuel: FuelRow[]; notes: NoteRow[] }) {
  const expenses = toExpenses(services, fuel, notes);
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const byType = (["Fuel", "Service", "Insurance"] as const).map((t) => ({
    type: t, amount: expenses.filter((e) => e.type === t).reduce((s, e) => s + e.amount, 0),
  }));
  return (
    <div className="space-y-3">
      <div className="surface-card p-4">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Total spent</p>
        <p className="mt-1 text-3xl font-bold tracking-tight">{formatINR(total)}</p>
        {total > 0 && (
          <>
            <div className="mt-4 flex overflow-hidden rounded-full">
              {byType.map((b) => (
                <div key={b.type} style={{ width: `${(b.amount / total) * 100}%` }}
                  className={`h-2 ${b.type === "Fuel" ? "bg-primary" : b.type === "Service" ? "bg-success" : "bg-warning"}`} />
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between text-xs">
              {byType.map((b) => (
                <div key={b.type} className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${b.type === "Fuel" ? "bg-primary" : b.type === "Service" ? "bg-success" : "bg-warning"}`} />
                  <span className="text-muted-foreground">{b.type}</span>
                  <span className="font-semibold">{formatINR(b.amount)}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      {expenses.length === 0 && <EmptyState size="sm" icon={Sparkles} title="No expenses yet" body="Fuel and service costs will show up here as you log them." />}
      {expenses.map((e) => (
        <div key={e.id} className="surface-card flex items-center justify-between p-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold">{e.type}</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{e.note} · {formatDate(e.date)}</p>
          </div>
          <p className="shrink-0 text-sm font-semibold">{formatINR(e.amount)}</p>
        </div>
      ))}
    </div>
  );
}

function NotesTab({ notes, onAdd }: { notes: NoteRow[]; onAdd: () => void }) {
  return (
    <div className="space-y-3">
      <AddBtn label="Add note" onClick={onAdd} />
      {notes.length === 0 && <EmptyState size="sm" icon={StickyNote} title="No notes yet" body="Save modifications, tips, mechanic contacts or anything worth remembering." />}
      {notes.map((n) => (
        <div key={n.id} className="surface-card p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2 py-1 text-[10px] font-semibold uppercase tracking-wider">
              <StickyNote className="h-3 w-3 text-primary" />
              {n.category}
            </span>
            <span className="text-xs text-muted-foreground">{formatDate(n.date)}</span>
          </div>
          {n.description && <p className="mt-3 text-sm">{n.description}</p>}
          {n.attachment_url && <NoteAttachment path={n.attachment_url} />}
        </div>
      ))}
    </div>
  );
}

function NoteAttachment({ path }: { path: string }) {
  const { data: url } = useSignedUrl("notes-attachments", path);
  return (
    <a href={url ?? "#"} target="_blank" rel="noreferrer"
      className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-border bg-accent px-2 py-1 text-xs text-muted-foreground">
      <Paperclip className="h-3 w-3" /> Attachment
    </a>
  );
}

function TimelineTab({
  v, services, notes, fuel, documents, reminders,
}: {
  v: VehicleRow;
  services: ServiceRow[];
  notes: NoteRow[];
  fuel: FuelRow[];
  documents: DocumentRow[];
  reminders: import("@/lib/garage-data").ReminderRow[];
}) {
  type Item = {
    id: string; date: string; kind: string; title: string; detail?: string; cost?: number; odometer?: number;
  };
  const items: Item[] = [];
  services.forEach((s) => items.push({
    id: `s-${s.id}`, date: s.date, kind: "Service Completed",
    title: s.description || "Service", detail: s.service_center || undefined,
    cost: Number(s.cost), odometer: s.odometer ?? undefined,
  }));
  fuel.forEach((f) => items.push({
    id: `f-${f.id}`, date: f.date, kind: "Fuel",
    title: `${Number(f.litres).toFixed(1)} L filled`,
    cost: Number(f.cost), odometer: f.odometer ?? undefined,
  }));
  notes.forEach((n) => items.push({
    id: `n-${n.id}`, date: n.date, kind: n.category, title: n.description || n.category,
  }));
  documents.forEach((d) => items.push({
    id: `d-${d.id}`, date: d.upload_date, kind: "Document Uploaded",
    title: d.document_type,
    detail: d.expiry_date ? `Expires ${formatDate(d.expiry_date)}` : undefined,
  }));
  reminders.filter((r) => r.status === "done").forEach((r) => items.push({
    id: `r-${r.id}`, date: r.due_date, kind: "Reminder Completed", title: r.title,
  }));
  items.sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <div className="space-y-5">
      <div className="surface-card p-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl gradient-primary">
            <Activity className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Activity history</p>
            <p className="text-sm font-semibold">{items.length} events on {v.name}</p>
          </div>
        </div>
      </div>

      {items.length === 0 && <EmptyState size="sm" icon={Activity} title="No activity yet" body="Services, fuel logs, notes and documents will appear here as a timeline." />}
      <div className="relative pl-10">
        <span className="absolute left-[15px] top-2 bottom-2 w-px bg-border" />
        <ul className="space-y-3">
          {items.map((e) => {
            const Icon = iconForKind(e.kind);
            return (
              <li key={e.id} className="relative">
                <span className="absolute -left-10 top-2 grid h-8 w-8 place-items-center rounded-full ring-4 ring-background bg-primary/15">
                  <Icon className="h-4 w-4 text-primary" />
                </span>
                <div className="surface-card p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{e.kind}</p>
                      <p className="mt-0.5 text-sm font-semibold leading-snug">{e.title}</p>
                      {e.detail && <p className="mt-1 text-xs text-muted-foreground">{e.detail}</p>}
                      <p className="mt-2 text-[10px] text-muted-foreground">
                        {formatDate(e.date)}{typeof e.odometer === "number" ? ` · ${e.odometer.toLocaleString("en-IN")} km` : ""}
                      </p>
                    </div>
                    {typeof e.cost === "number" && e.cost > 0 && (
                      <span className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold bg-primary/15 text-primary">
                        {formatINR(e.cost)}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function iconForKind(kind: string) {
  if (kind === "Fuel") return Fuel;
  if (kind === "Document Uploaded") return FileText;
  if (kind === "Reminder Completed") return BadgeCheck;
  if (kind.includes("Tyre")) return Disc3;
  if (kind.includes("Battery")) return Zap;
  if (kind.includes("Insurance")) return ShieldCheck;
  if (kind.includes("Service")) return Wrench;
  if (kind.includes("Accessory")) return Package;
  if (kind.includes("Repair")) return Wrench;
  if (kind.includes("Purchased")) return CarIcon;
  return Sparkles;
}

function AddBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="surface-card flex w-full items-center justify-center gap-2 py-3 text-sm font-semibold text-primary">
      <Plus className="h-4 w-4" /> {label}
    </button>
  );
}

function MetricCard({ icon, label, value, tone = "ok" }: { icon: React.ReactNode; label: string; value: string; tone?: "ok" | "warn" | "danger" }) {
  const cls = tone === "danger" ? "text-destructive" : tone === "warn" ? "text-warning" : "text-foreground";
  return (
    <div className="surface-card p-3">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {icon}
        <span className="text-[10px] font-medium uppercase tracking-wider">{label}</span>
      </div>
      <p className={`mt-1 text-base font-semibold ${cls}`}>{value}</p>
    </div>
  );
}

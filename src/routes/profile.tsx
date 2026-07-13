import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Bell, Cloud, HelpCircle, LogOut, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useVehicles, useDocuments, useServices, useFuelLogs } from "@/lib/api";

export const Route = createFileRoute("/profile")({ component: Profile });

function Profile() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [email, setEmail] = useState<string>("");
  const { data: vehicles = [] } = useVehicles();
  const { data: documents = [] } = useDocuments();
  const { data: services = [] } = useServices();
  const { data: fuel = [] } = useFuelLogs();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
  }, []);

  const initials = (email || "N S").split("@")[0].slice(0, 2).toUpperCase();

  async function signOut() {
    await supabase.auth.signOut();
    qc.clear();
    navigate({ to: "/auth" });
  }

  return (
    <AppShell>
      <PageHeader title="Profile" subtitle="Account" />

      <div className="px-5 pt-5">
        <div className="surface-card p-5">
          <div className="flex items-center gap-4">
            <div className="grid h-16 w-16 place-items-center rounded-full gradient-primary text-2xl font-bold text-primary-foreground">
              {initials || "NS"}
            </div>
            <div className="min-w-0">
              <p className="text-lg font-semibold truncate">{email || "Signed in"}</p>
              <p className="mt-1 inline-flex rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider">
                Family owner
              </p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2 text-center">
            <Stat label="Vehicles" value={vehicles.length.toString()} />
            <Stat label="Documents" value={documents.length.toString()} />
            <Stat label="Records" value={(services.length + fuel.length).toString()} />
          </div>
        </div>
      </div>

      <div className="px-5 pt-6">
        <MenuGroup title="Preferences">
          <Row icon={<Bell className="h-5 w-5" />} title="Notifications" hint="Insurance, PUC, service" />
          <Row icon={<Cloud className="h-5 w-5" />} title="Backup & sync" hint="Cloud enabled" />
          <Row icon={<HelpCircle className="h-5 w-5" />} title="Help & support" />
        </MenuGroup>

        <MenuGroup title="">
          <button onClick={signOut} className="flex w-full items-center gap-3 px-4 py-4 text-left active:bg-accent/40">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent">
              <LogOut className="h-5 w-5 text-destructive" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-destructive">Sign out</p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
          </button>
        </MenuGroup>

        <p className="pb-6 pt-2 text-center text-xs text-muted-foreground">NSR Garage · v1.0.0</p>
      </div>
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-background/40 p-3">
      <p className="text-lg font-bold">{value}</p>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
    </div>
  );
}

function MenuGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      {title && (
        <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
      )}
      <div className="surface-card divide-y divide-border overflow-hidden">{children}</div>
    </div>
  );
}

function Row({ icon, title, hint }: { icon: React.ReactNode; title: string; hint?: string }) {
  return (
    <button className="flex w-full items-center gap-3 px-4 py-4 text-left active:bg-accent/40">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent">{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        {hint && <p className="truncate text-xs text-muted-foreground">{hint}</p>}
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
    </button>
  );
}
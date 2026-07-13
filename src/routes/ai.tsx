import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Send, TrendingDown, CalendarClock, Wrench, Sparkles, User } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import {
  daysUntil, formatINR, formatDate,
  type VehicleRow, type ServiceRow, type FuelRow,
} from "@/lib/garage-data";
import { useVehicles, useServices, useFuelLogs } from "@/lib/api";

export const Route = createFileRoute("/ai")({
  head: () => ({
    meta: [
      { title: "NSR AI — Your Garage Assistant" },
      { name: "description", content: "AI insights about your family's vehicles." },
    ],
  }),
  component: AIPage,
});

type Msg = { id: string; role: "user" | "assistant"; text: string };

const SUGGESTIONS = [
  { icon: TrendingDown, text: "How much did I spend on my Carens this year?" },
  { icon: CalendarClock, text: "When is my insurance expiring?" },
  { icon: Wrench, text: "Show recent services." },
] as const;

function AIPage() {
  const { data: vehicles = [] } = useVehicles();
  const { data: services = [] } = useServices();
  const { data: fuel = [] } = useFuelLogs();

  const [messages, setMessages] = useState<Msg[]>([{
    id: "hello", role: "assistant",
    text: "Hi! I'm NSR AI. Ask me about your vehicles — spending, renewals, service history, mileage.",
  }]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight, behavior: "smooth" }); }, [messages, thinking]);
  useEffect(() => { inputRef.current?.focus(); }, []);

  const answer = useMemo(
    () => makeAnswerer(vehicles, services, fuel),
    [vehicles, services, fuel],
  );

  const send = (text: string) => {
    const q = text.trim();
    if (!q) return;
    const userMsg: Msg = { id: `u-${Date.now()}`, role: "user", text: q };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setThinking(true);
    setTimeout(() => {
      setMessages((m) => [...m, { id: `a-${Date.now()}`, role: "assistant", text: answer(q) }]);
      setThinking(false);
      inputRef.current?.focus();
    }, 500);
  };

  return (
    <AppShell hideBottomNav>
      <div className="flex h-[100dvh] flex-col">
        <header className="flex items-center gap-3 border-b border-border/60 bg-background/85 px-4 py-3 backdrop-blur-xl">
          <Link to="/" className="grid h-9 w-9 place-items-center rounded-full bg-accent" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="grid h-9 w-9 place-items-center rounded-2xl gradient-primary glow-primary">
            <span className="text-sm font-bold text-primary-foreground">N</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">NSR AI</p>
            <p className="truncate text-[10px] text-muted-foreground">Your garage assistant · online</p>
          </div>
        </header>

        <div ref={scrollerRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-5">
          {messages.map((m) => <MessageBubble key={m.id} msg={m} />)}
          {thinking && (
            <div className="flex items-end gap-2">
              <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full gradient-primary">
                <Sparkles className="h-3.5 w-3.5 text-primary-foreground" />
              </div>
              <div className="rounded-2xl rounded-bl-sm bg-secondary px-4 py-3">
                <span className="flex gap-1"><Dot d={0} /><Dot d={150} /><Dot d={300} /></span>
              </div>
            </div>
          )}
          {messages.length <= 1 && (
            <div className="pt-3">
              <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Try asking</p>
              <div className="space-y-2">
                {SUGGESTIONS.map((s) => (
                  <button key={s.text} onClick={() => send(s.text)}
                    className="surface-card flex w-full items-center gap-3 p-3 text-left active:scale-[0.99] transition-transform">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent">
                      <s.icon className="h-4 w-4 text-primary" />
                    </div>
                    <p className="text-sm font-medium">{s.text}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); send(input); }}
          className="border-t border-border/60 bg-background/90 px-4 pb-6 pt-3 backdrop-blur-xl">
          <div className="flex items-center gap-2 rounded-2xl border border-border bg-secondary px-3 py-2">
            <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)}
              placeholder="Ask NSR AI…"
              className="min-w-0 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground" />
            <button type="submit" disabled={!input.trim() || thinking}
              className="grid h-9 w-9 place-items-center rounded-xl gradient-primary text-primary-foreground disabled:opacity-40"
              aria-label="Send">
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}

function MessageBubble({ msg }: { msg: Msg }) {
  const isUser = msg.role === "user";
  return (
    <div className={`flex items-end gap-2 ${isUser ? "flex-row-reverse" : ""}`}>
      <div className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${isUser ? "bg-accent" : "gradient-primary"}`}>
        {isUser ? <User className="h-3.5 w-3.5 text-foreground" /> : <Sparkles className="h-3.5 w-3.5 text-primary-foreground" />}
      </div>
      <div className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
        isUser ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-secondary text-foreground"
      }`}>
        {msg.text}
      </div>
    </div>
  );
}

function Dot({ d }: { d: number }) {
  return <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground" style={{ animationDelay: `${d}ms` }} />;
}

function makeAnswerer(vehicles: VehicleRow[], services: ServiceRow[], fuel: FuelRow[]) {
  return (q: string): string => {
    const s = q.toLowerCase();
    const year = new Date().getFullYear();
    const findVeh = () => {
      for (const v of vehicles) if (s.includes(v.name.toLowerCase()) || s.includes(v.name.split(" ")[0].toLowerCase())) return v;
      if (/carens|kia|car/.test(s)) return vehicles.find((v) => /carens|kia/i.test(v.name)) ?? null;
      if (/enfield|classic|bike|motorcycle/.test(s)) return vehicles.find((v) => /enfield|classic/i.test(v.name)) ?? null;
      if (/activa|honda|scooter/.test(s)) return vehicles.find((v) => /activa|honda/i.test(v.name)) ?? null;
      return null;
    };

    if (/(spend|spent|cost|expense)/.test(s)) {
      const v = findVeh();
      const svc = v ? services.filter((x) => x.vehicle_id === v.id) : services;
      const fu = v ? fuel.filter((x) => x.vehicle_id === v.id) : fuel;
      const scopeSvc = /year/.test(s) ? svc.filter((x) => x.date.startsWith(String(year))) : svc;
      const scopeFu = /year/.test(s) ? fu.filter((x) => x.date.startsWith(String(year))) : fu;
      const total = scopeSvc.reduce((t, x) => t + Number(x.cost), 0) + scopeFu.reduce((t, x) => t + Number(x.cost), 0);
      const svcTotal = scopeSvc.reduce((t, x) => t + Number(x.cost), 0);
      const fuTotal = scopeFu.reduce((t, x) => t + Number(x.cost), 0);
      const label = /year/.test(s) ? `in ${year}` : "in total";
      return `You've spent ${formatINR(total)} on ${v ? v.name : "all vehicles"} ${label}.\n• Fuel: ${formatINR(fuTotal)}\n• Service: ${formatINR(svcTotal)}`;
    }

    if (/(insurance|policy).*(expir|renew|due)|when.*insurance/.test(s)) {
      const v = findVeh();
      const list = v ? [v] : vehicles;
      return list.map((x) => {
        if (!x.insurance_expiry) return `• ${x.name} — insurance date not set.`;
        const d = daysUntil(x.insurance_expiry);
        const status = d < 0 ? `expired ${Math.abs(d)} days ago` : d === 0 ? "expires today" : `expires in ${d} days`;
        return `• ${x.name} — ${status} (${formatDate(x.insurance_expiry)}).`;
      }).join("\n");
    }

    if (/(service|maintenance).*(recent|last|history)|recent service|show.*service/.test(s)) {
      const v = findVeh();
      const list = (v ? services.filter((x) => x.vehicle_id === v.id) : services).slice(0, 5);
      if (list.length === 0) return "No services logged yet.";
      return "Recent services:\n" + list.map((sv) => {
        const name = vehicles.find((x) => x.id === sv.vehicle_id)?.name ?? "Vehicle";
        return `• ${name} — ${formatDate(sv.date)}${sv.service_center ? ` at ${sv.service_center}` : ""}, ${formatINR(Number(sv.cost))}`;
      }).join("\n");
    }

    if (/puc/.test(s)) {
      const v = findVeh();
      const list = v ? [v] : vehicles;
      return list.map((x) => {
        if (!x.puc_expiry) return `• ${x.name} PUC — date not set.`;
        const d = daysUntil(x.puc_expiry);
        return `• ${x.name} PUC ${d < 0 ? `expired ${Math.abs(d)}d ago` : `valid, ${d}d left`}.`;
      }).join("\n");
    }

    return "I can help with expenses, insurance/PUC renewals, service history, and mileage. Try one of the suggestions.";
  };
}
import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { Home, Car, FileText, Bell, User, Sparkles } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

const tabs = [
  { to: "/", label: "Home", icon: Home },
  { to: "/vehicles", label: "Vehicles", icon: Car },
  { to: "/records", label: "Records", icon: FileText },
  { to: "/reminders", label: "Reminders", icon: Bell },
  { to: "/profile", label: "Profile", icon: User },
] as const;

/**
 * Client-side auth gate. On the auth page, AppShell isn't rendered.
 * Any route wrapped in AppShell redirects to /auth if there's no session.
 */
export function AppShell({ children, hideBottomNav }: { children?: ReactNode; hideBottomNav?: boolean }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "in" | "out">("loading");

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setStatus(data.session ? "in" : "out");
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setStatus(session ? "in" : "out");
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (status === "out") navigate({ to: "/auth" });
  }, [status, navigate]);

  if (status !== "in") {
    return (
      <div className="min-h-dvh bg-background text-foreground flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className={`mx-auto flex min-h-dvh w-full max-w-md flex-col ${hideBottomNav ? "" : "pb-32"}`}>
        <main className="flex-1">{children ?? <Outlet />}</main>
      </div>

      {!hideBottomNav && (
        <Link
          to="/ai"
          aria-label="NSR AI"
          className="fixed bottom-28 left-1/2 z-40 -translate-x-1/2 rounded-full p-[2px] gradient-primary glow-primary"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-background">
            <Sparkles className="h-7 w-7 text-primary" />
          </span>
        </Link>
      )}

      {!hideBottomNav && (
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-popover/95 backdrop-blur-xl">
          <div className="mx-auto grid max-w-md grid-cols-5">
            {tabs.map((t) => {
              const active = t.to === "/" ? pathname === "/" : pathname.startsWith(t.to);
              const Icon = t.icon;
              return (
                <Link
                  key={t.to}
                  to={t.to}
                  className="flex min-h-20 flex-col items-center justify-center gap-1.5 px-1 py-3 text-[13px] font-semibold transition-colors"
                >
                  <Icon
                    className={`h-7 w-7 ${active ? "text-primary" : "text-muted-foreground"}`}
                    strokeWidth={active ? 2.4 : 1.8}
                  />
                  <span className={active ? "text-foreground" : "text-muted-foreground"}>{t.label}</span>
                </Link>
              );
            })}
          </div>
          <div className="h-[env(safe-area-inset-bottom)]" />
        </nav>
      )}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 px-5 pb-4 pt-6 backdrop-blur-xl">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          {subtitle && (
            <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">{subtitle}</p>
          )}
          <h1 className="truncate text-[28px] font-bold tracking-tight text-foreground">{title}</h1>
        </div>
        {right}
      </div>
    </header>
  );
}
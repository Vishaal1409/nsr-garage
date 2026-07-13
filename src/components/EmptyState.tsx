import type { LucideIcon } from "lucide-react";
import { Sparkles } from "lucide-react";

type Props = {
  icon?: LucideIcon;
  title: string;
  body?: string;
  action?: { label: string; onClick: () => void; icon?: LucideIcon };
  size?: "sm" | "md";
};

export function EmptyState({ icon: Icon = Sparkles, title, body, action, size = "md" }: Props) {
  const pad = size === "sm" ? "py-8" : "py-14";
  const tile = size === "sm" ? "h-12 w-12" : "h-16 w-16";
  const iconSize = size === "sm" ? "h-5 w-5" : "h-7 w-7";
  return (
    <div className={`flex flex-col items-center gap-3 px-6 text-center ${pad}`}>
      <div className={`relative grid ${tile} place-items-center rounded-2xl gradient-primary glow-primary`}>
        <Icon className={`${iconSize} text-primary-foreground`} />
        <span className="absolute -inset-2 -z-10 rounded-3xl bg-primary/10 blur-2xl" />
      </div>
      <p className="text-base font-semibold leading-tight">{title}</p>
      {body && <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">{body}</p>}
      {action && (
        <button
          onClick={action.onClick}
          className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground glow-primary active:scale-[0.98] transition-transform"
        >
          {action.icon && <action.icon className="h-4 w-4" />}
          {action.label}
        </button>
      )}
    </div>
  );
}
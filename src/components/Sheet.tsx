import { useEffect, useRef, useState, type ReactNode } from "react";
import { Camera, FileUp, X, Check } from "lucide-react";

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      <div className="relative z-10 mx-auto w-full max-w-md rounded-t-3xl border-t border-border bg-card shadow-2xl">
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-border" />
        <div className="flex items-center justify-between px-5 pb-3 pt-4">
          <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid h-11 w-11 place-items-center rounded-full bg-accent active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[82vh] overflow-y-auto px-5 pb-10">{children}</div>
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  optional,
  children,
}: {
  label: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 flex items-baseline justify-between">
        <span className="text-base font-semibold text-foreground">{label}</span>
        {optional && (
          <span className="text-sm font-normal text-muted-foreground">Optional</span>
        )}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-muted-foreground">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full h-14 rounded-2xl border border-input bg-background px-4 text-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary";

export const selectCls = inputCls + " appearance-none pr-10";

export const textareaCls =
  "w-full min-h-[120px] rounded-2xl border border-input bg-background p-4 text-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary";

export function SubmitBtn({
  loading,
  children,
}: {
  loading?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="mt-4 flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-[0.98] disabled:opacity-60"
    >
      {loading ? "Saving…" : children}
    </button>
  );
}

export function ErrorText({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-base text-destructive"
    >
      {children}
    </p>
  );
}

export function BigFilePicker({
  label,
  file,
  onFile,
  accept,
  photo,
}: {
  label: string;
  file: File | null;
  onFile: (f: File | null) => void;
  accept?: string;
  photo?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const Icon = photo ? Camera : FileUp;

  return (
    <div>
      <input
        ref={ref}
        type="file"
        accept={accept ?? (photo ? "image/*" : undefined)}
        {...(photo ? { capture: "environment" as const } : {})}
        onChange={(e) => onFile(e.target.files?.[0] ?? null)}
        className="sr-only"
      />
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className="flex w-full items-center gap-4 rounded-2xl border-2 border-dashed border-border bg-background p-4 text-left transition active:scale-[0.99]"
      >
        {preview ? (
          <img src={preview} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
        ) : (
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-accent">
            <Icon className="h-7 w-7 text-primary" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          {file ? (
            <>
              <div className="flex items-center gap-1.5 text-base font-semibold text-foreground">
                <Check className="h-4 w-4 text-primary" />
                <span className="truncate">{file.name}</span>
              </div>
              <div className="text-sm text-muted-foreground">Tap to change</div>
            </>
          ) : (
            <>
              <div className="text-lg font-semibold text-foreground">{label}</div>
              <div className="text-sm text-muted-foreground">
                {photo ? "Take a photo or choose from gallery" : "Tap to choose a file"}
              </div>
            </>
          )}
        </div>
      </button>
    </div>
  );
}
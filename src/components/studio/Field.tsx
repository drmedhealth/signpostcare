import type { ReactNode } from "react";

/** Shared input look for the setup wizard (clinic settings only; never patient data). */
export const inputClass =
  "border-line-strong bg-surface text-fg placeholder:text-muted focus:border-fg min-h-12 w-full rounded-xl border-2 px-4 text-[15px] outline-none transition-colors aria-[invalid=true]:border-emergency";

export function Field({
  label,
  hint,
  error,
  children,
  htmlFor,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      {htmlFor ? (
        <label htmlFor={htmlFor} className="text-fg font-bold">
          {label}
        </label>
      ) : (
        <span className="text-fg font-bold">{label}</span>
      )}
      {children}
      {error ? (
        <p role="alert" className="text-emergency text-sm font-medium">
          {error}
        </p>
      ) : hint ? (
        <div className="text-muted text-sm leading-relaxed">{hint}</div>
      ) : null}
    </div>
  );
}

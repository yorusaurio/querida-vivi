import type { ReactNode } from "react";

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  const describedBy = error ? `${htmlFor}-error` : hint ? `${htmlFor}-hint` : undefined;
  return (
    <div className="grid gap-2">
      <label htmlFor={htmlFor} className="text-sm font-medium text-wine">
        {label}
      </label>
      <div data-describedby={describedBy}>{children}</div>
      {hint && !error ? (
        <p id={`${htmlFor}-hint`} className="text-sm text-wine/60">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-sm text-deep" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export const controlClass =
  "min-h-11 w-full rounded-xl border border-wine/15 bg-white px-3 py-2 text-base text-wine outline-none placeholder:text-wine/35 focus:border-raspberry";

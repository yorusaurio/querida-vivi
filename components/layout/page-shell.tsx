import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

export function PageShell({
  children,
  width = "wide",
}: {
  children: ReactNode;
  width?: "narrow" | "reading" | "wide";
}) {
  return (
    <div
      className={cx(
        "mx-auto w-full px-5 py-10 sm:px-8 sm:py-14",
        width === "narrow" && "max-w-lg",
        width === "reading" && "max-w-2xl",
        width === "wide" && "max-w-5xl",
      )}
    >
      {children}
    </div>
  );
}

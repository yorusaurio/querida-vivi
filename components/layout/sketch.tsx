import type { ReactNode } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { letterPaperSwatch } from "@/lib/paper";

const inkShadow = "shadow-[3px_3px_0_0_#f4c9d4]";

export const sketchStamp = `rounded-[1.2rem_1.5rem_1.35rem_1.15rem] border-2 border-wine bg-deep text-ivory ${inkShadow}`;
export const sketchInk = `rounded-[1.15rem_1.55rem_1.2rem_1.65rem] border-2 border-wine bg-white text-wine ${inkShadow}`;
export const sketchDanger = `rounded-[1.2rem_1.45rem_1.15rem_1.5rem] border-2 border-deep bg-white text-deep ${inkShadow}`;
export const sketchCard = `rounded-[1.35rem_1.7rem_1.4rem_1.65rem] border-2 border-wine/80 bg-white ${inkShadow}`;
export const sketchControl =
  "min-h-11 w-full rounded-[0.9rem_1.2rem_1rem_1.25rem] border-2 border-wine/70 bg-white px-3 py-2 text-base text-wine shadow-[2px_2px_0_0_#f4c9d4] outline-none placeholder:text-wine/35 focus:border-raspberry";

export function SketchPage({
  children,
  width = "wide",
}: {
  children: ReactNode;
  width?: "narrow" | "reading" | "wide";
}) {
  return (
    <div className="min-h-[calc(100dvh-7.5rem)] bg-[#fff3ea]">
      <PageShell width={width}>{children}</PageShell>
    </div>
  );
}

export function DrawnHeading({ children }: { children: ReactNode }) {
  return (
    <div className="grid w-fit gap-2">
      <h1 className="font-serif text-4xl leading-none tracking-tight text-wine">{children}</h1>
      <svg className="h-2 w-32 text-raspberry" viewBox="0 0 120 10" fill="none" aria-hidden="true">
        <path
          d="M2 6c12-4 18 4 30 1s16-6 28-2 18 5 30 0 16-4 26-1"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function LetterSheet({ children, paper }: { children: ReactNode; paper?: string | null }) {
  return (
    <div
      className="relative rounded-[1.5rem_1.9rem_1.45rem_1.7rem] border-2 border-wine shadow-[7px_8px_0_0_#f4c9d4]"
      style={{ backgroundColor: letterPaperSwatch(paper) }}
    >
      <div className="pointer-events-none absolute top-5 bottom-5 left-5 w-px bg-raspberry/35 sm:left-9" aria-hidden="true" />
      <div className="relative px-8 py-8 sm:px-14 sm:py-10">{children}</div>
    </div>
  );
}

export function SketchRule() {
  return (
    <svg className="h-4 w-full" viewBox="0 0 1200 24" preserveAspectRatio="none" aria-hidden="true">
      <path
        d="M0 12c50 10 100-8 150 4s100 10 150 0 100-12 150-2 110 12 160 2 90-10 140-2 100 10 150 0 100-8 150 0"
        fill="none"
        stroke="#500115"
        strokeWidth="2.2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

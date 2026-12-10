import type { ReactNode } from "react";
import { DrawnHeading, LetterSheet, SketchPage } from "@/components/layout/sketch";

export function AuthSheet({
  title,
  lede,
  cat,
  children,
}: {
  title: string;
  lede: string;
  cat: string;
  children: ReactNode;
}) {
  return (
    <SketchPage width="narrow">
      <LetterSheet>
        <div className="flex flex-col items-end gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="order-2 w-full sm:order-1 sm:w-auto">
            <DrawnHeading>{title}</DrawnHeading>
          </div>
          <div className="order-1 sm:order-2">
            <CatSeal src={cat} />
          </div>
        </div>
        <p className="mt-5 leading-7 text-wine/70">{lede}</p>
        <div className="mt-6">{children}</div>
      </LetterSheet>
    </SketchPage>
  );
}

function CatSeal({ src }: { src: string }) {
  return (
    <span className="grid size-16 shrink-0 -rotate-6 place-items-center rounded-full border-2 border-dashed border-wine/45 bg-white p-1 shadow-[2px_3px_0_0_#f4c9d4]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="size-full rounded-full object-cover" />
    </span>
  );
}

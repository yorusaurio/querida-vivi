"use client";

import { useEffect, useState } from "react";
import { sketchCard } from "@/components/layout/sketch";

export type CollageItem = {
  key: string;
  name: string;
  kind: "image" | "video";
  src: string | null;
  note: string | null;
  onRemove?: () => void;
  onRetry?: () => void;
};

function frameGrid(count: number) {
  if (count <= 1) return "grid-cols-1 grid-rows-1";
  if (count === 2) return "grid-cols-2 grid-rows-1";
  if (count === 3) return "grid-cols-2 grid-rows-2";
  if (count === 4) return "grid-cols-2 grid-rows-2";
  if (count <= 6) return "grid-cols-3 grid-rows-2";
  if (count <= 9) return "grid-cols-3 grid-rows-3";
  return "grid-cols-5 grid-rows-2";
}

export function MediaCollage({ items }: { items: CollageItem[] }) {
  const [open, setOpen] = useState<{ src: string; name: string } | null>(null);
  if (items.length === 0) return null;

  return (
    <>
      <div className={`grid h-80 gap-1 overflow-hidden p-1 sm:h-96 ${sketchCard} ${frameGrid(items.length)}`}>
        {items.map((item, index) => (
          <CollageTile key={item.key} item={item} span={items.length === 3 && index === 0} fill={items.length > 1} onOpen={setOpen} />
        ))}
      </div>
      {open ? <PhotoLightbox src={open.src} name={open.name} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

function CollageTile({
  item,
  span,
  fill,
  onOpen,
}: {
  item: CollageItem;
  span: boolean;
  fill: boolean;
  onOpen: (photo: { src: string; name: string }) => void;
}) {
  const fit = fill ? "object-cover" : "object-contain";
  return (
    <div className={`relative min-h-0 min-w-0 ${span ? "row-span-2" : ""}`}>
      {item.kind === "image" && item.src ? (
        <button
          type="button"
          className="block h-full w-full"
          aria-label={`Ver ${item.name}`}
          title="Doble clic para verla completa"
          onDoubleClick={() => onOpen({ src: item.src as string, name: item.name })}
          onKeyDown={(event) => {
            if (event.key === "Enter") onOpen({ src: item.src as string, name: item.name });
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.src} alt="" className={`h-full w-full ${fit}`} />
        </button>
      ) : null}
      {item.kind === "video" && item.src ? (
        <video className={`h-full w-full bg-white ${fit}`} controls preload="none" playsInline>
          <source src={item.src} type={item.src.startsWith("blob:") ? undefined : "video/mp4"} />
        </video>
      ) : null}
      {!item.src ? (
        <div className="grid h-full place-items-center bg-white px-3 text-center text-sm text-wine/70">
          <span>{item.note ?? item.name}</span>
        </div>
      ) : null}
      {item.note && item.src ? (
        <p className="pointer-events-none absolute inset-x-2 bottom-2 rounded-full bg-white/90 px-2 py-1 text-center text-xs text-wine">{item.note}</p>
      ) : null}
      {item.onRetry || item.onRemove ? (
        <div className="absolute top-2 right-2 flex gap-1">
          {item.onRetry ? (
            <button type="button" className="rounded-full border-2 border-wine bg-white px-2 py-1 text-xs text-wine" onClick={item.onRetry}>
              Reintentar
            </button>
          ) : null}
          {item.onRemove ? (
            <button
              type="button"
              aria-label={`Quitar ${item.name}`}
              className="grid size-8 place-items-center rounded-full border-2 border-wine bg-white text-lg leading-none text-wine"
              onClick={item.onRemove}
            >
              <span aria-hidden="true">×</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function PhotoLightbox({ src, name, onClose }: { src: string; name: string; onClose: () => void }) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-wine/80 p-4" role="dialog" aria-modal="true" aria-label={name} onClick={onClose}>
      <button
        type="button"
        className="absolute top-4 right-4 min-h-11 rounded-full border-2 border-ivory bg-white px-4 text-sm text-wine"
        onClick={onClose}
      >
        Cerrar
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={name} className="max-h-[90vh] max-w-full object-contain" onClick={(event) => event.stopPropagation()} />
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteMessage } from "@/lib/actions/messages";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export function DeleteMessageButton({ messageId }: { messageId: string }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !dialogRef.current?.querySelector("button:disabled")) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <div className="grid gap-3">
      {error ? <Notice tone="error" drawn>{error}</Notice> : null}
      <Button type="button" variant="inkDanger" onClick={() => setOpen(true)}>
        Eliminar mensaje
      </Button>
      {open ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-wine/45 px-5 backdrop-blur-[2px]"
          onClick={() => {
            if (!pending) setOpen(false);
          }}
        >
          <div
            className="grid w-full max-w-md gap-4 rounded-[1.4rem_1.7rem_1.3rem_1.6rem] border-2 border-wine bg-[#fffdf8] p-6 shadow-[6px_7px_0_0_#f4c9d4] outline-none"
            ref={dialogRef}
            tabIndex={-1}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirmar-borrado"
            aria-describedby="confirmar-borrado-detalle"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="confirmar-borrado" className="font-serif text-2xl text-wine">
              Eliminar mensaje
            </h2>
            <p id="confirmar-borrado-detalle" className="text-sm leading-6 text-wine/75">
              Esta acción elimina el mensaje y sus archivos. No se puede deshacer.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="ink" disabled={pending} onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="button"
                variant="inkDanger"
                disabled={pending}
                onClick={async () => {
                  setPending(true);
                  const result = await deleteMessage(messageId);
                  if (!result.ok) {
                    setError(result.message ?? "No pudimos eliminar el mensaje.");
                    setPending(false);
                    setOpen(false);
                    return;
                  }
                  router.push("/mis-mensajes");
                  router.refresh();
                }}
              >
                {pending ? "Eliminando…" : "Eliminar definitivamente"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

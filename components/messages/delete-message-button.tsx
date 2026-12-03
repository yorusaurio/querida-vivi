"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteMessage } from "@/lib/actions/messages";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export function DeleteMessageButton({ messageId }: { messageId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="grid gap-3">
      {error ? <Notice tone="error">{error}</Notice> : null}
      {open ? (
        <div className="grid gap-3 rounded-2xl border border-deep/20 bg-white p-4" role="alertdialog" aria-labelledby="confirmar-borrado">
          <p id="confirmar-borrado" className="text-sm leading-6">
            Esta acción elimina el mensaje y sus archivos. No se puede deshacer.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="danger"
              disabled={pending}
              onClick={async () => {
                setPending(true);
                const result = await deleteMessage(messageId);
                if (!result.ok) {
                  setError(result.message ?? "No pudimos eliminar el mensaje.");
                  setPending(false);
                  return;
                }
                router.push("/mis-mensajes");
                router.refresh();
              }}
            >
              {pending ? "Eliminando…" : "Eliminar definitivamente"}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <Button type="button" variant="danger" onClick={() => setOpen(true)}>
          Eliminar mensaje
        </Button>
      )}
    </div>
  );
}

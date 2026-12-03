"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  adminDeleteMessage,
  deleteAccount,
  resolveReport,
  setAccountRole,
  setAccountStatus,
  setMessageVisibility,
} from "@/lib/actions/admin";
import type { Role } from "@/lib/auth/access";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

function useResult() {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<"error" | "success">("success");

  async function run(action: () => Promise<{ ok: boolean; message?: string }>) {
    const result = await action();
    setTone(result.ok ? "success" : "error");
    setMessage(result.message ?? null);
    if (result.ok) router.refresh();
  }

  return { message, tone, run };
}

export function AccountControls({ userId, self }: { userId: string; self: boolean }) {
  const { message, tone, run } = useResult();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="grid gap-3">
      {message ? <Notice tone={tone}>{message}</Notice> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" disabled={self} onClick={() => run(() => setAccountStatus(userId, "suspended"))}>
          Suspender
        </Button>
        <Button type="button" variant="secondary" onClick={() => run(() => setAccountStatus(userId, "active"))}>
          Reactivar
        </Button>
        {(["participant", "vivi", "admin"] as Role[]).map((role) => (
          <Button key={role} type="button" variant="ghost" disabled={self && role !== "admin"} onClick={() => run(() => setAccountRole(userId, role))}>
            Rol {role === "participant" ? "participante" : role === "vivi" ? "Vivi" : "admin"}
          </Button>
        ))}
      </div>
      {confirmDelete ? (
        <div className="grid gap-2 rounded-2xl border border-deep/20 p-3" role="alertdialog" aria-label="Confirmar eliminación de cuenta">
          <p className="text-sm">Elige si los mensajes de esta cuenta se conservan.</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" variant="danger" onClick={() => run(() => deleteAccount(userId, false))}>
              Eliminar cuenta y conservar mensajes
            </Button>
            <Button type="button" variant="danger" onClick={() => run(() => deleteAccount(userId, true))}>
              Eliminar cuenta y mensajes
            </Button>
            <Button type="button" variant="secondary" onClick={() => setConfirmDelete(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <Button type="button" variant="danger" disabled={self} onClick={() => setConfirmDelete(true)}>
          Eliminar cuenta
        </Button>
      )}
    </div>
  );
}

export function ModerationControls({ messageId, status }: { messageId: string; status: string }) {
  const { message, tone, run } = useResult();
  const [confirmDelete, setConfirmDelete] = useState(false);
  return (
    <div className="grid gap-2">
      {message ? <Notice tone={tone}>{message}</Notice> : null}
      <div className="flex flex-wrap gap-2">
        {status !== "hidden" ? (
          <Button type="button" variant="secondary" onClick={() => run(() => setMessageVisibility(messageId, "hidden"))}>
            Ocultar
          </Button>
        ) : (
          <Button type="button" variant="secondary" onClick={() => run(() => setMessageVisibility(messageId, "published"))}>
            Restaurar
          </Button>
        )}
        {confirmDelete ? (
          <>
            <Button type="button" variant="danger" onClick={() => run(() => adminDeleteMessage(messageId))}>
              Confirmar eliminación
            </Button>
            <Button type="button" variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancelar
            </Button>
          </>
        ) : (
          <Button type="button" variant="danger" onClick={() => setConfirmDelete(true)}>
            Eliminar
          </Button>
        )}
      </div>
    </div>
  );
}

export function ReportControls({ reportId }: { reportId: string }) {
  const { message, tone, run } = useResult();
  return (
    <div className="grid gap-2">
      {message ? <Notice tone={tone}>{message}</Notice> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="danger" onClick={() => run(() => resolveReport(reportId, "hide"))}>
          Ocultar mensaje
        </Button>
        <Button type="button" variant="secondary" onClick={() => run(() => resolveReport(reportId, "dismiss"))}>
          Cerrar sin ocultar
        </Button>
      </div>
    </div>
  );
}

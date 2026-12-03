import { Suspense } from "react";
import { MessageEditor } from "@/components/messages/message-editor";
import { PageShell } from "@/components/layout/page-shell";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/session";

export const metadata = { title: "Nuevo mensaje" };

export default function NewMessagePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewMessageContent />
    </Suspense>
  );
}

async function NewMessageContent() {
  const profile = await requireUser();
  return (
    <PageShell width="reading">
      <div className="mb-8 grid gap-2">
        <h1 className="font-serif text-4xl">Nuevo mensaje</h1>
        <p className="text-wine/70">No necesitas un título. El mensaje se guarda solo cuando pulsas Guardar borrador.</p>
      </div>
      <MessageEditor userId={profile.id} message={null} attachments={[]} />
    </PageShell>
  );
}

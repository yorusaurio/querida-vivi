import { Suspense } from "react";
import { MessageEditor } from "@/components/messages/message-editor";
import { SketchPage } from "@/components/layout/sketch";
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
    <SketchPage width="reading">
      <MessageEditor userId={profile.id} message={null} attachments={[]} />
    </SketchPage>
  );
}

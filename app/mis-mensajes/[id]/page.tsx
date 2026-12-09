import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DeleteMessageButton } from "@/components/messages/delete-message-button";
import { MessageEditor, type ComposerAttachment } from "@/components/messages/message-editor";
import { SentLetter } from "@/components/messages/sent-letter";
import { ProcessingPoller } from "@/components/messages/processing-poller";
import { SketchPage } from "@/components/layout/sketch";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/session";
import { getOwnMessage, signAttachments } from "@/lib/data/messages";

export const metadata = { title: "Mensaje" };

export default function EditMessagePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditMessageContent params={params} />
    </Suspense>
  );
}

async function EditMessageContent({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireUser();
  const { id } = await params;
  const result = await getOwnMessage(profile.id, id);
  if (!result) notFound();

  const urls = await signAttachments(result.attachments, profile);
  const attachments: ComposerAttachment[] = result.attachments.map((item) => ({
    id: item.id,
    fileName: item.file_name,
    mediaType: item.media_type,
    processingStatus: item.processing_status,
    fileSize: item.file_size,
    originalSize: item.original_size,
    errorMessage: item.error_message,
    url: urls.get(item.id) ?? null,
  }));

  return (
    <SketchPage width="reading">
      <ProcessingPoller active={attachments.some((item) => item.processingStatus === "processing" || item.processingStatus === "uploading")} />
      {result.message.status === "published" ? (
        <SentLetter
          userId={profile.id}
          message={{
            id: result.message.id,
            title: result.message.title,
            content: result.message.content,
            status: "published",
            publishedAt: result.message.published_at,
            paper: result.message.paper,
          }}
          attachments={attachments}
        />
      ) : (
        <MessageEditor
          userId={profile.id}
          message={{
            id: result.message.id,
            title: result.message.title,
            content: result.message.content,
            status: result.message.status,
            paper: result.message.paper,
          }}
          attachments={attachments}
        />
      )}
      <div className="mt-10">
        <DeleteMessageButton messageId={result.message.id} />
      </div>
    </SketchPage>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Images, Save, Send, SquarePen, Video } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createMessage,
  deleteAttachment,
  deleteMessage,
  queueVideoJob,
  registerReadyAttachment,
  retryVideoJob,
  updateMessage,
} from "@/lib/actions/messages";
import { mediaLimits, formatBytes } from "@/lib/media/limits";
import { compressImageInBrowser, readVideoDuration, transcodeVideoInBrowser } from "@/lib/media/browser";
import { extensionForMime } from "@/lib/media/plan";
import { createClient } from "@/lib/supabase/client";
import { messageSchema } from "@/lib/validation/schemas";
import { messageStatusLabel } from "@/lib/format";
import { letterPapers, type LetterPaperId } from "@/lib/paper";
import { LetterSheet, sketchCard, sketchControl, sketchInk, sketchStamp } from "@/components/layout/sketch";
import { MediaCollage, type CollageItem } from "@/components/messages/media-collage";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";

export type ComposerAttachment = {
  id: string;
  fileName: string;
  mediaType: "image" | "video";
  processingStatus: "uploading" | "processing" | "ready" | "failed";
  fileSize: number;
  originalSize: number | null;
  errorMessage: string | null;
  url: string | null;
};

type ComposerValues = {
  title: string;
  content: string;
  intent: "draft" | "published";
};

type TrimState = {
  file: File;
  duration: number;
  start: string;
  end: string;
};

type StagedFile = {
  localId: string;
  file: File;
  fileName: string;
  mediaType: "image" | "video";
  originalSize: number;
  originalMime: string;
  previewUrl: string;
  delivery: "ready" | "queue";
  trimStart: number;
  trimEnd: number | null;
};

function storagePath(userId: string, messageId: string, extension: string) {
  return `${userId}/${messageId}/${crypto.randomUUID()}.${extension}`;
}

export function MessageEditor({
  userId,
  message,
  attachments,
}: {
  userId: string;
  message: {
    id: string;
    title: string | null;
    content: string;
    status: "draft" | "published" | "hidden";
    paper?: string | null;
  } | null;
  attachments: ComposerAttachment[];
}) {
  const router = useRouter();
  const [messageId, setMessageId] = useState(message?.id ?? null);
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeTone, setNoticeTone] = useState<"error" | "success">("success");
  const [progress, setProgress] = useState<string | null>(null);
  const [percent, setPercent] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [trim, setTrim] = useState<TrimState | null>(null);
  const [staged, setStaged] = useState<StagedFile[]>([]);
  const [paper, setPaper] = useState<LetterPaperId>(
    letterPapers.some((item) => item.id === message?.paper) ? (message?.paper as LetterPaperId) : "ivory",
  );
  const stagedRef = useRef<StagedFile[]>([]);
  const imageCount =
    attachments.filter((item) => item.mediaType === "image").length +
    staged.filter((item) => item.mediaType === "image").length;
  const hasVideo =
    attachments.some((item) => item.mediaType === "video") || staged.some((item) => item.mediaType === "video");

  const form = useForm<ComposerValues>({
    resolver: zodResolver(messageSchema),
    defaultValues: {
      title: message?.title ?? "",
      content: message?.content ?? "",
      intent: "draft",
    },
  });

  const hidden = message?.status === "hidden";
  const statusText = useMemo(() => (message ? messageStatusLabel(message.status) : "Nuevo"), [message]);

  function showError(messageText: string) {
    setNoticeTone("error");
    setNotice(messageText);
  }

  useEffect(() => {
    stagedRef.current = staged;
  }, [staged]);

  useEffect(() => {
    return () => {
      for (const item of stagedRef.current) URL.revokeObjectURL(item.previewUrl);
    };
  }, []);

  function stageFile(item: StagedFile) {
    setStaged((current) => [...current, item]);
  }

  function unstage(localId: string) {
    setStaged((current) => {
      const found = current.find((item) => item.localId === localId);
      if (found) URL.revokeObjectURL(found.previewUrl);
      return current.filter((item) => item.localId !== localId);
    });
  }

  async function uploadReadyFile(id: string, file: File, originalSize: number, originalMime: string, mediaType: "image" | "video") {
    const supabase = createClient();
    const path = storagePath(userId, id, extensionForMime(file.type));
    setProgress("Subiendo el archivo…");
    setPercent(null);
    const uploaded = await supabase.storage.from("media").upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (uploaded.error) {
      throw new Error("No pudimos subir el archivo. Inténtalo de nuevo.");
    }
    const registered = await registerReadyAttachment({
      messageId: id,
      storagePath: path,
      fileName: file.name,
      mimeType: file.type,
      mediaType,
      originalSize,
      originalMimeType: originalMime,
    });
    if (!registered.ok) throw new Error(registered.message ?? "No pudimos guardar el archivo.");
  }

  async function prepareImages(files: File[]) {
    const room = mediaLimits.image.maxPerMessage - imageCount;
    if (room <= 0) {
      showError("Este mensaje ya tiene el máximo de 10 fotografías.");
      return;
    }
    const accepted = files.slice(0, room);
    const limited = files.length > room;
    if (limited) {
      showError(`Solo puedes añadir ${room} ${room === 1 ? "fotografía" : "fotografías"} más.`);
    }
    setBusy(true);
    if (!limited) setNotice(null);
    let prepared = 0;
    try {
      for (const file of accepted) {
        setProgress(accepted.length > 1 ? `Preparando fotografías (${prepared + 1} de ${accepted.length})…` : "Preparando la fotografía…");
        const compressed = await compressImageInBrowser(file);
        stageFile({
          localId: crypto.randomUUID(),
          file: compressed.file,
          fileName: file.name,
          mediaType: "image",
          originalSize: compressed.originalSize,
          originalMime: file.type || "image/jpeg",
          previewUrl: URL.createObjectURL(compressed.file),
          delivery: "ready",
          trimStart: 0,
          trimEnd: null,
        });
        prepared += 1;
      }
    } catch (error) {
      showError(error instanceof Error ? error.message : "Hubo un problema al preparar la fotografía. Puedes intentarlo nuevamente.");
    } finally {
      setBusy(false);
      setProgress(null);
      setPercent(null);
    }
  }

  async function prepareVideo(file: File, range: { start: number; end: number } | null) {
    if (hasVideo) {
      showError("Este mensaje ya tiene un video.");
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const duration = range ? range.end - range.start : await readVideoDuration(file);
      if (!range && duration > mediaLimits.video.maxDurationSeconds + 0.2) {
        setTrim({
          file,
          duration,
          start: "0",
          end: String(Math.min(180, Math.floor(duration))),
        });
        showError("Tu video es demasiado largo. Puedes recortarlo o seleccionar una versión más corta.");
        return;
      }
      const clip = range ?? { start: 0, end: duration };
      setProgress("Estamos preparando tu video para que Vivi pueda verlo con buena calidad.");
      const prepared = await transcodeVideoInBrowser(file, clip, (value) => setPercent(Math.round(value * 100)));
      stageFile({
        localId: crypto.randomUUID(),
        file: prepared,
        fileName: file.name,
        mediaType: "video",
        originalSize: file.size,
        originalMime: file.type || "video/mp4",
        previewUrl: URL.createObjectURL(prepared),
        delivery: "ready",
        trimStart: clip.start,
        trimEnd: clip.end,
      });
      setTrim(null);
      setNoticeTone("success");
      setNotice(`Video listo. Pasó de ${formatBytes(file.size)} a ${formatBytes(prepared.size)}. Se guardará cuando pulses Guardar borrador o Publicar para Vivi.`);
    } catch (error) {
      const text = error instanceof Error ? error.message : "Hubo un problema al procesar el archivo. Puedes intentarlo nuevamente.";
      showError(text);
      setTrim((current) => current ?? { file, duration: 0, start: "0", end: "0" });
    } finally {
      setBusy(false);
      setProgress(null);
      setPercent(null);
    }
  }

  function queueOriginal() {
    if (!trim || hasVideo) {
      if (hasVideo) showError("Este mensaje ya tiene un video.");
      return;
    }
    const start = Number(trim.start);
    const end = trim.duration > 0 ? Number(trim.end) : null;
    stageFile({
      localId: crypto.randomUUID(),
      file: trim.file,
      fileName: trim.file.name,
      mediaType: "video",
      originalSize: trim.file.size,
      originalMime: trim.file.type || "video/mp4",
      previewUrl: URL.createObjectURL(trim.file),
      delivery: "queue",
      trimStart: Number.isFinite(start) ? start : 0,
      trimEnd: end !== null && Number.isFinite(end) ? end : null,
    });
    setTrim(null);
    setNoticeTone("success");
    setNotice("El video quedó en este mensaje. Se enviará a preparar cuando pulses Guardar borrador o Publicar para Vivi.");
  }

  async function removeSaved(id: string) {
    const result = await deleteAttachment(id);
    if (!result.ok) showError(result.message ?? "No pudimos quitar el archivo.");
    else router.refresh();
  }

  async function retrySaved(id: string) {
    const result = await retryVideoJob(id);
    if (!result.ok) showError(result.message ?? "No pudimos reintentar.");
    else router.refresh();
  }

  async function storeStagedFiles(id: string, files: StagedFile[]) {
    for (const item of files) {
      if (item.delivery === "queue") {
        const supabase = createClient();
        const extension = item.fileName.split(".").pop()?.toLowerCase() || "mp4";
        const safeExtension = ["mp4", "mov", "webm"].includes(extension) ? extension : "mp4";
        const sourcePath = `${userId}/${id}/${crypto.randomUUID()}-source.${safeExtension}`;
        const uploaded = await supabase.storage.from("incoming").upload(sourcePath, item.file, {
          contentType: item.originalMime || "application/octet-stream",
          upsert: false,
        });
        if (uploaded.error) throw new Error("No pudimos guardar el video para prepararlo. Inténtalo de nuevo.");
        const queued = await queueVideoJob({
          messageId: id,
          sourcePath,
          fileName: item.fileName,
          mimeType: item.originalMime || "video/mp4",
          originalSize: item.originalSize,
          trimStart: item.trimStart,
          trimEnd: item.trimEnd,
        });
        if (!queued.ok) throw new Error(queued.message ?? "No pudimos dejar el video en preparación.");
        continue;
      }
      await uploadReadyFile(id, item.file, item.originalSize, item.originalMime, item.mediaType);
    }
  }

  const tiles: CollageItem[] = [
    ...staged.map((item) => ({
      key: item.localId,
      name: item.fileName,
      kind: item.mediaType,
      src: item.previewUrl,
      note: null,
      onRemove: () => unstage(item.localId),
    })),
    ...attachments.map((item) => ({
      key: item.id,
      name: item.fileName,
      kind: item.mediaType,
      src: item.url,
      note:
        item.processingStatus === "ready"
          ? null
          : item.processingStatus === "failed"
            ? item.errorMessage || "No se pudo preparar"
            : "En preparación",
      onRemove: () => {
        void removeSaved(item.id);
      },
      onRetry:
        item.processingStatus === "failed"
          ? () => {
              void retrySaved(item.id);
            }
          : undefined,
    })),
  ];

  const letterLine =
    "w-full resize-none border-0 bg-transparent px-0 font-serif text-lg text-wine outline-none placeholder:text-wine/30";

  return (
    <LetterSheet paper={paper}>
      {sending ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#fff3ea]/90 px-6 backdrop-blur-[2px]" role="status" aria-live="polite">
          <div className="grid w-full max-w-sm justify-items-center gap-4 rounded-[1.4rem_1.7rem_1.3rem_1.6rem] border-2 border-wine bg-[#fffdf8] px-8 py-10 text-center shadow-[6px_7px_0_0_#f4c9d4]">
            <span className="size-8 animate-spin rounded-full border-2 border-wine/15 border-t-deep motion-reduce:animate-none" aria-hidden="true" />
            <p className="font-serif text-2xl text-wine">Enviando tu mensaje</p>
            <p className="text-sm leading-6 text-wine/70">Estamos guardando tu carta. No cierres esta página.</p>
          </div>
        </div>
      ) : null}
      {sent ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#fff3ea]/90 px-6" role="status">
          <div className="grid w-full max-w-sm justify-items-center gap-4 rounded-[1.4rem_1.7rem_1.3rem_1.6rem] border-2 border-wine bg-[#fffdf8] px-8 py-10 text-center shadow-[6px_7px_0_0_#f4c9d4]">
            <p className="font-serif text-3xl leading-tight text-wine">Mensaje enviado correctamente</p>
            <p className="text-xs leading-5 text-wine/50">Te avisaremos cuando Vivi lo haya revisado.</p>
            <Link href="/mis-mensajes" className={`inline-flex min-h-11 items-center px-4 text-sm font-medium ${sketchStamp}`}>
              Volver a mis mensajes
            </Link>
          </div>
        </div>
      ) : null}
      <div className="grid gap-6">
      <div className="flex items-start justify-between gap-4 pr-8">
        <div className="grid gap-2">
          {message ? null : (
            <>
              <h1 className="flex items-center gap-3 font-serif text-4xl leading-none tracking-tight text-wine">
                <SquarePen className="size-8 shrink-0" aria-hidden="true" />
                Nuevo mensaje
              </h1>
              <svg className="h-2 w-32 text-raspberry" viewBox="0 0 120 10" fill="none" aria-hidden="true">
                <path d="M2 6c12-4 18 4 30 1s16-6 28-2 18 5 30 0 16-4 26-1" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </>
          )}
          {hidden ? <p className="text-sm text-wine/60">Oculto para Vivi</p> : null}
        </div>
        <p className="grid size-16 shrink-0 -rotate-6 place-items-center rounded-full border-2 border-dashed border-raspberry text-center font-serif text-xs leading-tight text-raspberry">
          {statusText}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Color de la carta">
        <span className="mr-1 text-xs text-wine/55">Color</span>
        {letterPapers.map((item) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={paper === item.id}
            aria-label={item.label}
            className={`size-8 rounded-full border-2 ${paper === item.id ? "border-wine shadow-[2px_2px_0_0_#f4c9d4]" : "border-wine/20"}`}
            style={{ backgroundColor: item.swatch }}
            onClick={() => setPaper(item.id)}
          />
        ))}
      </div>
      {notice ? <Notice tone={noticeTone} drawn>{notice}</Notice> : null}
      {progress ? (
        <div className="grid gap-2" aria-live="polite">
          <p className="text-sm text-wine/75">{progress}</p>
          {percent !== null ? (
            <div className="h-1.5 overflow-hidden rounded-full bg-wine/10">
              <div className="h-full bg-raspberry" style={{ width: `${percent}%` }} />
              <span className="sr-only">{percent}%</span>
            </div>
          ) : null}
        </div>
      ) : null}

      <section className="grid gap-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className={`relative cursor-pointer ${sketchInk} inline-flex min-h-11 items-center justify-center gap-2 px-4 text-sm`}>
            <Images className="size-5 shrink-0" aria-hidden="true" />
            Añadir fotografías
            <input
              className="absolute h-px w-px overflow-hidden border-0 p-0 whitespace-nowrap [clip-path:inset(50%)]"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
              multiple
              disabled={busy}
              onChange={(event) => {
                const files = [...(event.target.files ?? [])];
                event.target.value = "";
                if (files.length > 0) void prepareImages(files);
              }}
            />
          </label>
          <label className={`relative cursor-pointer ${sketchInk} inline-flex min-h-11 items-center justify-center gap-2 px-4 text-sm`}>
            <Video className="size-5 shrink-0" aria-hidden="true" />
            Añadir un video
            <input
              className="absolute h-px w-px overflow-hidden border-0 p-0 whitespace-nowrap [clip-path:inset(50%)]"
              type="file"
              accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
              disabled={busy || hasVideo}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void prepareVideo(file, null);
              }}
            />
          </label>
        </div>
        {trim ? (
          <div className={`grid gap-3 p-4 ${sketchCard}`}>
            {trim.duration > mediaLimits.video.maxDurationSeconds ? (
              <>
                <p className="text-sm text-wine/75">
                  El video dura {Math.round(trim.duration)} segundos. Elige un tramo de hasta 3 minutos.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Inicio (segundos)" htmlFor="trim-start">
                    <input id="trim-start" inputMode="decimal" className={sketchControl} value={trim.start} onChange={(event) => setTrim({ ...trim, start: event.target.value })} />
                  </Field>
                  <Field label="Fin (segundos)" htmlFor="trim-end">
                    <input id="trim-end" inputMode="decimal" className={sketchControl} value={trim.end} onChange={(event) => setTrim({ ...trim, end: event.target.value })} />
                  </Field>
                </div>
              </>
            ) : (
              <p className="text-sm text-wine/75">
                No pudimos prepararlo en este dispositivo. Podemos dejarlo en preparación para intentarlo de nuevo.
              </p>
            )}
            <div className="flex flex-col gap-3 sm:flex-row">
              {trim.duration > mediaLimits.video.maxDurationSeconds ? (
                <Button
                  type="button"
                  variant="stamp"
                  disabled={busy}
                  onClick={() => {
                    const start = Number(trim.start);
                    const end = Number(trim.end);
                    if (!Number.isFinite(start) || !Number.isFinite(end) || end - start <= 0 || end - start > 180 || end > trim.duration + 0.2) {
                      showError("El recorte debe durar entre 1 segundo y 3 minutos.");
                      return;
                    }
                    void prepareVideo(trim.file, { start, end });
                  }}
                >
                  Preparar este recorte
                </Button>
              ) : null}
              <Button type="button" variant="ink" disabled={busy} onClick={() => queueOriginal()}>
                Dejarlo en preparación
              </Button>
            </div>
          </div>
        ) : null}
        <MediaCollage items={tiles} />
      </section>

      <form
        className="grid gap-5"
        noValidate
        onSubmit={form.handleSubmit(async (values, event) => {
          if (busy) {
            showError("Todavía estamos preparando un archivo. Espera un momento para guardarlo.");
            return;
          }
          const submitter = (event?.nativeEvent as SubmitEvent | undefined)?.submitter;
          const intent = submitter instanceof HTMLButtonElement && submitter.value === "published" ? "published" : "draft";
          const publishing = intent === "published";
          if (publishing) setSending(true);
          try {
          setNotice(null);
          const files = staged;
          const hasReadySaved = attachments.some((item) => item.processingStatus === "ready");
          const needsFilesBeforePublish =
            intent === "published" && values.content.trim().length === 0 && !hasReadySaved && files.length > 0;
          const saveIntent = needsFilesBeforePublish ? "draft" : intent;
          const existed = Boolean(messageId);
          const result = messageId
            ? await updateMessage(messageId, { ...values, intent: saveIntent, paper })
            : await createMessage({ ...values, intent: saveIntent, paper });
          if (!result.ok) {
            showError(result.message ?? "No pudimos guardar el mensaje.");
            return;
          }
          const id = messageId ?? ("id" in result ? result.id : null);
          if (!id) {
            showError("No pudimos guardar el mensaje.");
            return;
          }
          setMessageId(id);
          try {
            if (files.length > 0) {
              setProgress("Guardando los archivos en tu mensaje…");
              await storeStagedFiles(id, files);
              for (const item of files) URL.revokeObjectURL(item.previewUrl);
              setStaged([]);
            }
          } catch (error) {
            if (!existed) {
              await deleteMessage(id);
              setMessageId(null);
            }
            showError(error instanceof Error ? error.message : "Hubo un problema al guardar los archivos. Puedes intentarlo nuevamente.");
            setProgress(null);
            return;
          }
          setProgress(null);
          if (needsFilesBeforePublish) {
            const published = await updateMessage(id, { ...values, intent: "published", paper });
            if (!published.ok) {
              showError(published.message ?? "Guardamos el borrador, pero no pudimos publicarlo.");
              router.replace(`/mis-mensajes/${id}`);
              router.refresh();
              return;
            }
          }
          if (publishing) {
            setSent(true);
            return;
          }
          if (!existed) {
            router.replace(`/mis-mensajes/${id}`);
            return;
          }
          setNoticeTone("success");
          setNotice("Guardamos el borrador.");
          router.refresh();
          } finally {
            if (publishing) setSending(false);
          }
        })}
      >
        <Field label="Título" htmlFor="title" error={form.formState.errors.title?.message}>
          <input id="title" placeholder="Un título, si quieres" className="w-full border-0 border-b-2 border-wine/25 bg-transparent px-0 pb-1 font-serif text-3xl text-wine outline-none placeholder:text-wine/30" {...form.register("title")} />
        </Field>
        <Field label="Mensaje" htmlFor="content" error={form.formState.errors.content?.message}>
          <textarea
            id="content"
            rows={8}
            placeholder="Querida Vivi,"
            className={`${letterLine} min-h-64`}
            style={{
              lineHeight: "2rem",
              backgroundImage: "repeating-linear-gradient(to bottom, transparent 0, transparent calc(2rem - 1px), rgba(80, 1, 21, 0.16) calc(2rem - 1px), rgba(80, 1, 21, 0.16) 2rem)",
              backgroundAttachment: "local",
            }}
            {...form.register("content")}
          />
        </Field>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit" name="intent" value="draft" variant="ink" className="gap-2" disabled={form.formState.isSubmitting || busy}>
            <Save className="size-5 shrink-0" aria-hidden="true" />
            {form.formState.isSubmitting ? "Guardando…" : "Guardar borrador"}
          </Button>
          <Button type="submit" name="intent" value="published" variant="stamp" className="gap-2" disabled={form.formState.isSubmitting || busy || hidden}>
            <Send className="size-5 shrink-0" aria-hidden="true" />
            {hidden ? "Sigue oculto" : form.formState.isSubmitting ? "Guardando…" : "Publicar para Vivi"}
          </Button>
        </div>
      </form>
      </div>
    </LetterSheet>
  );
}

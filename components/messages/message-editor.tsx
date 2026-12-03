"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
import { Button } from "@/components/ui/button";
import { Field, controlClass } from "@/components/ui/field";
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
  const [trim, setTrim] = useState<TrimState | null>(null);
  const [staged, setStaged] = useState<StagedFile[]>([]);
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
      if (prepared > 0 && !limited) {
        setNoticeTone("success");
        setNotice(
          prepared === 1
            ? "Fotografía lista. Se guardará en este mensaje cuando pulses Guardar borrador o Publicar para Vivi."
            : `${prepared} fotografías listas. Se guardarán juntas en este mensaje cuando pulses Guardar borrador o Publicar para Vivi.`,
        );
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

  return (
    <div className="grid gap-8">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-raspberry">{statusText}</p>
        {hidden ? <p className="text-sm text-wine/60">Oculto para Vivi</p> : null}
      </div>
      {notice ? <Notice tone={noticeTone}>{notice}</Notice> : null}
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
          setNotice(null);
          const files = staged;
          const hasReadySaved = attachments.some((item) => item.processingStatus === "ready");
          const needsFilesBeforePublish =
            intent === "published" && values.content.trim().length === 0 && !hasReadySaved && files.length > 0;
          const saveIntent = needsFilesBeforePublish ? "draft" : intent;
          const existed = Boolean(messageId);
          const result = messageId
            ? await updateMessage(messageId, { ...values, intent: saveIntent })
            : await createMessage({ ...values, intent: saveIntent });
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
            const published = await updateMessage(id, { ...values, intent: "published" });
            if (!published.ok) {
              showError(published.message ?? "Guardamos el borrador, pero no pudimos publicarlo.");
              router.replace(`/mis-mensajes/${id}`);
              router.refresh();
              return;
            }
          }
          if (!existed) {
            router.replace(`/mis-mensajes/${id}`);
            return;
          }
          setNoticeTone("success");
          setNotice(intent === "published" ? "Vivi ya puede leer tu mensaje." : "Guardamos el borrador.");
          router.refresh();
        })}
      >
        <Field label="Título" htmlFor="title" hint="Opcional." error={form.formState.errors.title?.message}>
          <input id="title" className={controlClass} {...form.register("title")} />
        </Field>
        <Field label="Mensaje" htmlFor="content" error={form.formState.errors.content?.message}>
          <textarea id="content" rows={12} className={`${controlClass} min-h-48 py-3`} {...form.register("content")} />
        </Field>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit" name="intent" value="draft" variant="secondary" disabled={form.formState.isSubmitting || busy}>
            {form.formState.isSubmitting ? "Guardando…" : "Guardar borrador"}
          </Button>
          <Button type="submit" name="intent" value="published" disabled={form.formState.isSubmitting || busy || hidden}>
            {hidden ? "Sigue oculto" : form.formState.isSubmitting ? "Guardando…" : "Publicar para Vivi"}
          </Button>
        </div>
      </form>

      <section className="grid gap-4 border-t border-wine/10 pt-6">
        <h2 className="font-serif text-2xl">Fotografías y video</h2>
        <p className="text-sm leading-6 text-wine/65">
          Puedes añadir varias fotografías a este mismo mensaje. No se guarda nada hasta que pulses Guardar borrador o Publicar para Vivi.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-wine/15 px-4 text-sm">
            Añadir fotografías
            <input
              className="sr-only"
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
          <label className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-wine/15 px-4 text-sm">
            Añadir un video
            <input
              className="sr-only"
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
          <div className="grid gap-3 rounded-2xl border border-wine/10 bg-white p-4">
            {trim.duration > mediaLimits.video.maxDurationSeconds ? (
              <>
                <p className="text-sm text-wine/75">
                  El video dura {Math.round(trim.duration)} segundos. Elige un tramo de hasta 3 minutos.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Inicio (segundos)" htmlFor="trim-start">
                    <input id="trim-start" inputMode="decimal" className={controlClass} value={trim.start} onChange={(event) => setTrim({ ...trim, start: event.target.value })} />
                  </Field>
                  <Field label="Fin (segundos)" htmlFor="trim-end">
                    <input id="trim-end" inputMode="decimal" className={controlClass} value={trim.end} onChange={(event) => setTrim({ ...trim, end: event.target.value })} />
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
              <Button type="button" variant="secondary" disabled={busy} onClick={() => queueOriginal()}>
                Dejarlo en preparación
              </Button>
            </div>
          </div>
        ) : null}

        <ul className="grid gap-4">
          {staged.map((item) => (
            <li key={item.localId} className="grid gap-3 rounded-2xl border border-dashed border-wine/20 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{item.fileName}</p>
                  <p className="text-sm text-wine/60">
                    En este mensaje, sin guardar · {formatBytes(item.file.size)}
                  </p>
                </div>
                <Button type="button" variant="danger" onClick={() => unstage(item.localId)}>
                  Quitar
                </Button>
              </div>
              {item.mediaType === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.previewUrl} alt="" className="max-h-80 w-full rounded-xl object-contain" />
              ) : (
                <video className="w-full rounded-xl" controls preload="none" playsInline>
                  <source src={item.previewUrl} />
                </video>
              )}
            </li>
          ))}
          {attachments.map((item) => (
            <li key={item.id} className="grid gap-3 rounded-2xl border border-wine/10 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{item.fileName}</p>
                  <p className="text-sm text-wine/60">
                    {item.processingStatus === "ready"
                      ? "Listo"
                      : item.processingStatus === "failed"
                        ? "No se pudo preparar"
                        : "En preparación"}
                    {item.originalSize ? ` · original ${formatBytes(item.originalSize)}` : ""}
                    {item.fileSize ? ` · final ${formatBytes(item.fileSize)}` : ""}
                  </p>
                  {item.errorMessage ? <p className="text-sm text-deep">{item.errorMessage}</p> : null}
                </div>
                <div className="flex gap-2">
                  {item.processingStatus === "failed" ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={async () => {
                        const result = await retryVideoJob(item.id);
                        if (!result.ok) showError(result.message ?? "No pudimos reintentar.");
                        else router.refresh();
                      }}
                    >
                      Reintentar
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="danger"
                    onClick={async () => {
                      const result = await deleteAttachment(item.id);
                      if (!result.ok) showError(result.message ?? "No pudimos quitar el archivo.");
                      else router.refresh();
                    }}
                  >
                    Quitar
                  </Button>
                </div>
              </div>
              {item.mediaType === "image" && item.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.url} alt="" className="max-h-80 w-full rounded-xl object-contain" loading="lazy" />
              ) : null}
              {item.mediaType === "video" && item.url ? (
                <video className="w-full rounded-xl" controls preload="none" playsInline>
                  <source src={item.url} type="video/mp4" />
                </video>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

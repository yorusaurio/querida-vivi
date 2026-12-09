"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateProfile } from "@/lib/actions/auth";
import { compressImageInBrowser } from "@/lib/media/browser";
import { catAvatarValue, catAvatars, ownAvatarPath } from "@/lib/profile";
import { createClient } from "@/lib/supabase/client";
import { profileSchema, type ProfileInput } from "@/lib/validation/schemas";
import { PersonAvatar } from "@/components/profile/person-avatar";
import { sketchCard, sketchControl } from "@/components/layout/sketch";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";

async function squareAvatar(file: File) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const edge = Math.min(512, side);
  const canvas = document.createElement("canvas");
  canvas.width = edge;
  canvas.height = edge;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Hubo un problema al preparar la fotografía. Puedes intentarlo nuevamente.");
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, edge, edge);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  if (!blob) throw new Error("Hubo un problema al preparar la fotografía. Puedes intentarlo nuevamente.");
  return new File([blob], "avatar.webp", { type: "image/webp" });
}

export function ProfileForm({
  userId,
  fullName,
  lastName,
  avatar,
  photoUrl,
}: {
  userId: string;
  fullName: string;
  lastName: string;
  avatar: string;
  photoUrl: string | null;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<"error" | "success">("success");
  const [choice, setChoice] = useState(avatar);
  const [file, setFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState<"closed" | "options" | "cats">("closed");
  const pickerRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const form = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName, lastName, avatar },
  });

  const preview = localPreview ?? (choice.startsWith("cat:") ? catAvatars.find((cat) => catAvatarValue(cat.id) === choice)?.src : photoUrl);

  useEffect(() => {
    if (menu === "closed") return;
    function closeFromOutside(event: PointerEvent) {
      if (!pickerRef.current?.contains(event.target as Node)) setMenu("closed");
    }
    function closeFromKeyboard(event: KeyboardEvent) {
      if (event.key === "Escape") setMenu("closed");
    }
    document.addEventListener("pointerdown", closeFromOutside);
    document.addEventListener("keydown", closeFromKeyboard);
    return () => {
      document.removeEventListener("pointerdown", closeFromOutside);
      document.removeEventListener("keydown", closeFromKeyboard);
    };
  }, [menu]);

  function chooseFile(next: File | null) {
    if (!next) return;
    if (localPreview) URL.revokeObjectURL(localPreview);
    setFile(next);
    setLocalPreview(URL.createObjectURL(next));
    setChoice(ownAvatarPath(userId));
    setMenu("closed");
  }

  function chooseCat(id: string) {
    if (localPreview) URL.revokeObjectURL(localPreview);
    setFile(null);
    setLocalPreview(null);
    setChoice(catAvatarValue(id));
    setMenu("closed");
  }

  async function onSubmit(values: ProfileInput) {
    setMessage(null);
    setBusy(true);
    try {
      let nextAvatar = choice;
      if (file) {
        const prepared = await compressImageInBrowser(file);
        const squared = await squareAvatar(prepared.file);
        const path = ownAvatarPath(userId);
        const supabase = createClient();
        const uploaded = await supabase.storage.from("media").upload(path, squared, {
          contentType: "image/webp",
          upsert: true,
        });
        if (uploaded.error) throw new Error("No pudimos guardar la fotografía. Inténtalo de nuevo.");
        nextAvatar = path;
      }
      const result = await updateProfile({ ...values, avatar: nextAvatar });
      setTone(result.ok ? "success" : "error");
      setMessage(result.message ?? null);
      if (!result.ok && "fieldErrors" in result && result.fieldErrors) {
        for (const [key, value] of Object.entries(result.fieldErrors)) {
          form.setError(key as keyof ProfileInput, { message: value });
        }
      }
    } catch (error) {
      setTone("error");
      setMessage(error instanceof Error ? error.message : "No pudimos guardar tu perfil.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="grid gap-6" noValidate onSubmit={form.handleSubmit(onSubmit)}>
      {message ? <Notice tone={tone} drawn>{message}</Notice> : null}
      <div ref={pickerRef} className="relative w-fit">
          <span className="relative grid size-28 place-items-center">
            <svg className="absolute inset-0 size-full -rotate-6 text-wine" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <path
                d="M10 33c.4-13 9-23 22-23 14 0 24 9 24 22 0 14-9 24-23 24C18 56 9 46 10 33Z"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path d="M16 16c2-7 9-8 13-3" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <PersonAvatar name={`${fullName} ${lastName}`} image={preview} className="size-24 text-2xl" />
          </span>
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menu !== "closed"}
            aria-label="Cambiar foto"
            className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full border-2 border-wine bg-deep text-lg leading-none text-ivory shadow-[2px_2px_0_0_#f4c9d4]"
            onClick={() => setMenu((current) => (current === "closed" ? "options" : "closed"))}
          >
            <span aria-hidden="true">+</span>
          </button>
          <input
            ref={fileRef}
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
            onChange={(event) => {
              chooseFile(event.target.files?.[0] ?? null);
              event.target.value = "";
            }}
          />
          {menu !== "closed" ? (
            <div className={`absolute top-full left-0 z-20 mt-3 w-64 p-2 ${sketchCard}`}>
              {menu === "options" ? (
                <div role="menu" aria-label="Cambiar foto" className="grid">
                  <button
                    type="button"
                    role="menuitem"
                    className="min-h-11 rounded-xl px-3 text-left text-sm hover:bg-wine/5"
                    onClick={() => {
                      setMenu("closed");
                      fileRef.current?.click();
                    }}
                  >
                    Subir foto
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="min-h-11 rounded-xl px-3 text-left text-sm hover:bg-wine/5"
                    onClick={() => setMenu("cats")}
                  >
                    Elegir gatito
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                    {catAvatars.map((cat) => {
                      const selected = !file && choice === catAvatarValue(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          aria-pressed={selected}
                          aria-label={cat.label}
                          className={`overflow-hidden rounded-[0.8rem] border-2 ${selected ? "border-wine shadow-[2px_2px_0_0_#f4c9d4]" : "border-wine/20"}`}
                          onClick={() => chooseCat(cat.id)}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={cat.src} alt="" className="aspect-square w-full object-cover" />
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
          ) : null}
      </div>
      <Field label="Nombre" htmlFor="fullName" error={form.formState.errors.fullName?.message}>
        <input id="fullName" autoComplete="given-name" className={sketchControl} {...form.register("fullName")} />
      </Field>
      <Field label="Apellido" htmlFor="lastName" error={form.formState.errors.lastName?.message}>
        <input id="lastName" autoComplete="family-name" className={sketchControl} {...form.register("lastName")} />
      </Field>
      <Button type="submit" variant="stamp" disabled={form.formState.isSubmitting || busy}>
        {busy ? "Guardando…" : "Guardar perfil"}
      </Button>
    </form>
  );
}

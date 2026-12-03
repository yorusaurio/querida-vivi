"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { requestPasswordReset, updatePassword, updateProfile } from "@/lib/actions/auth";
import { profileSchema, recoverySchema, resetPasswordSchema } from "@/lib/validation/schemas";
import { Button } from "@/components/ui/button";
import { Field, controlClass } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";

export function RecoveryForm() {
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<"error" | "success">("success");
  const form = useForm<{ email: string }>({
    resolver: zodResolver(recoverySchema),
    defaultValues: { email: "" },
  });

  return (
    <form
      className="grid gap-5"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        const result = await requestPasswordReset(values);
        setTone(result.ok ? "success" : "error");
        setMessage(result.message ?? null);
      })}
    >
      {message ? <Notice tone={tone}>{message}</Notice> : null}
      <Field label="Correo" htmlFor="email" error={form.formState.errors.email?.message}>
        <input id="email" type="email" autoComplete="email" className={controlClass} {...form.register("email")} />
      </Field>
      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Enviando…" : "Enviar enlace"}
      </Button>
    </form>
  );
}

export function ResetPasswordForm() {
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<{ password: string; confirmPassword: string }>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  return (
    <form
      className="grid gap-5"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        const result = await updatePassword(values);
        if (result && !result.ok) setMessage(result.message ?? "No pudimos guardar la contraseña.");
      })}
    >
      {message ? <Notice tone="error">{message}</Notice> : null}
      <Field label="Nueva contraseña" htmlFor="password" error={form.formState.errors.password?.message}>
        <input id="password" type="password" autoComplete="new-password" className={controlClass} {...form.register("password")} />
      </Field>
      <Field label="Confirmar contraseña" htmlFor="confirmPassword" error={form.formState.errors.confirmPassword?.message}>
        <input id="confirmPassword" type="password" autoComplete="new-password" className={controlClass} {...form.register("confirmPassword")} />
      </Field>
      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Guardando…" : "Guardar contraseña"}
      </Button>
    </form>
  );
}

export function ProfileForm({ fullName }: { fullName: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<"error" | "success">("success");
  const form = useForm<{ fullName: string }>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName },
  });

  return (
    <form
      className="grid gap-5"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        const result = await updateProfile(values);
        setTone(result.ok ? "success" : "error");
        setMessage(result.message ?? null);
      })}
    >
      {message ? <Notice tone={tone}>{message}</Notice> : null}
      <Field label="Nombre" htmlFor="fullName" error={form.formState.errors.fullName?.message}>
        <input id="fullName" autoComplete="name" className={controlClass} {...form.register("fullName")} />
      </Field>
      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Guardando…" : "Guardar nombre"}
      </Button>
    </form>
  );
}

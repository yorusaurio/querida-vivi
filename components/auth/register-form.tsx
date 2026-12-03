"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signUp } from "@/lib/actions/auth";
import { registerSchema, type RegisterInput } from "@/lib/validation/schemas";
import { Button } from "@/components/ui/button";
import { Field, controlClass } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";

export function RegisterForm() {
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<"error" | "success">("error");
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", password: "", confirmPassword: "" },
  });

  async function onSubmit(values: RegisterInput) {
    setMessage(null);
    const result = await signUp(values);
    if (result && "ok" in result) {
      setTone(result.ok ? "success" : "error");
      setMessage(result.message ?? null);
      if (!result.ok && "fieldErrors" in result && result.fieldErrors) {
        for (const [key, value] of Object.entries(result.fieldErrors)) {
          form.setError(key as keyof RegisterInput, { message: value });
        }
      }
    }
  }

  return (
    <form className="grid gap-5" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      {message ? <Notice tone={tone}>{message}</Notice> : null}
      <Field label="Nombre" htmlFor="fullName" error={form.formState.errors.fullName?.message}>
        <input id="fullName" autoComplete="name" className={controlClass} {...form.register("fullName")} />
      </Field>
      <Field label="Correo" htmlFor="email" error={form.formState.errors.email?.message}>
        <input id="email" type="email" autoComplete="email" className={controlClass} {...form.register("email")} />
      </Field>
      <Field label="Contraseña" htmlFor="password" hint="Al menos 8 caracteres, con una letra y un número." error={form.formState.errors.password?.message}>
        <input id="password" type="password" autoComplete="new-password" className={controlClass} {...form.register("password")} />
      </Field>
      <Field label="Confirmar contraseña" htmlFor="confirmPassword" error={form.formState.errors.confirmPassword?.message}>
        <input id="confirmPassword" type="password" autoComplete="new-password" className={controlClass} {...form.register("confirmPassword")} />
      </Field>
      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Creando cuenta…" : "Crear cuenta"}
      </Button>
      <Link href="/login" className="text-sm text-wine/70">
        Ya tengo cuenta
      </Link>
    </form>
  );
}

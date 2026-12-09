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
    defaultValues: { fullName: "", lastName: "", email: "", password: "", confirmPassword: "" },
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

  const pending = form.formState.isSubmitting;

  return (
    <form className="grid gap-5" onSubmit={form.handleSubmit(onSubmit)} noValidate aria-busy={pending}>
      {pending ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ivory/85 px-6 backdrop-blur-[2px]" role="status" aria-live="polite">
          <div className="grid w-full max-w-sm justify-items-center gap-4 rounded-2xl border border-wine/10 bg-ivory px-8 py-10 text-center">
            <span
              className="size-8 animate-spin rounded-full border-2 border-wine/15 border-t-deep motion-reduce:animate-none"
              aria-hidden="true"
            />
            <p className="font-serif text-2xl text-wine">Creando tu cuenta</p>
            <p className="text-sm leading-6 text-wine/70">Estamos guardando tus datos. No cierres esta página.</p>
          </div>
        </div>
      ) : null}
      {message ? <Notice tone={tone}>{message}</Notice> : null}
      <fieldset className="grid gap-5 border-0 p-0" disabled={pending}>
        <Field label="Nombre" htmlFor="fullName" error={form.formState.errors.fullName?.message}>
          <input id="fullName" autoComplete="given-name" className={controlClass} {...form.register("fullName")} />
        </Field>
        <Field label="Apellido" htmlFor="lastName" error={form.formState.errors.lastName?.message}>
          <input id="lastName" autoComplete="family-name" className={controlClass} {...form.register("lastName")} />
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
        <Button type="submit" disabled={pending}>
          {pending ? "Creando cuenta…" : "Crear cuenta"}
        </Button>
        <Link href="/login" className="text-sm text-wine/70">
          Ya tengo cuenta
        </Link>
      </fieldset>
    </form>
  );
}

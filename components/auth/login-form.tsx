"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "@/lib/actions/auth";
import { loginSchema } from "@/lib/validation/schemas";
import { sketchControl, sketchInk } from "@/components/layout/sketch";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";

const quietLink = `${sketchInk} inline-flex min-h-11 items-center justify-center px-4 text-sm font-medium hover:bg-[#fff3ea]`;

type LoginValues = {
  email: string;
  password: string;
  next?: string;
};

export function LoginForm({ next, linkError }: { next?: string; linkError?: boolean }) {
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", next: next ?? "" },
  });

  async function onSubmit(values: LoginValues) {
    setMessage(null);
    const result = await signIn(values);
    if (result && !result.ok) {
      setMessage(result.message ?? "No pudimos entrar.");
    if (!result.ok && "fieldErrors" in result && result.fieldErrors) {
      for (const [key, value] of Object.entries(result.fieldErrors)) {
        form.setError(key as keyof LoginValues, { message: value });
      }
    }
    }
  }

  return (
    <form className="grid gap-5" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      {linkError ? (
        <Notice tone="error" drawn>
          El enlace ya no es válido. Solicita uno nuevo.
        </Notice>
      ) : null}
      {message ? (
        <Notice tone="error" drawn>
          {message}
        </Notice>
      ) : null}
      <input type="hidden" {...form.register("next")} />
      <Field label="Correo" htmlFor="email" error={form.formState.errors.email?.message}>
        <input id="email" type="email" autoComplete="email" className={sketchControl} {...form.register("email")} />
      </Field>
      <Field label="Contraseña" htmlFor="password" error={form.formState.errors.password?.message}>
        <input id="password" type="password" autoComplete="current-password" className={sketchControl} {...form.register("password")} />
      </Field>
      <Button type="submit" variant="stamp" className="w-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Entrando…" : "Entrar"}
      </Button>
      <div className="grid gap-2">
        <Link href="/recuperar-contrasena" className={quietLink}>
          Olvidé mi contraseña
        </Link>
        <Link href="/registro" className={quietLink}>
          Crear una cuenta
        </Link>
      </div>
    </form>
  );
}

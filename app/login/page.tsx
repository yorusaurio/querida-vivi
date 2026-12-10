import { Suspense } from "react";
import { AuthSheet } from "@/components/auth/auth-sheet";
import { LoginForm } from "@/components/auth/login-form";
import { SketchPage } from "@/components/layout/sketch";

export const metadata = { title: "Entrar" };

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <SketchPage width="narrow">
          <div className="h-80 animate-pulse rounded-[1.5rem_1.9rem_1.45rem_1.7rem] border-2 border-wine/30 bg-white" />
        </SketchPage>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  return (
    <AuthSheet title="Entrar" lede="Usa el correo y la contraseña de tu cuenta." cat="/gatos/gato-06.jpg">
      <LoginForm next={params.next} linkError={params.error === "enlace"} />
    </AuthSheet>
  );
}

import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { PageShell } from "@/components/layout/page-shell";
import { PageSkeleton } from "@/components/ui/skeleton";

export const metadata = { title: "Entrar" };

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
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
    <PageShell width="narrow">
      <div className="grid gap-6">
        <div className="grid gap-2">
          <h1 className="font-serif text-4xl">Entrar</h1>
          <p className="text-wine/70">Usa el correo y la contraseña de tu cuenta.</p>
        </div>
        <LoginForm next={params.next} linkError={params.error === "enlace"} />
      </div>
    </PageShell>
  );
}

import Link from "next/link";
import { RecoveryForm } from "@/components/auth/account-forms";
import { PageShell } from "@/components/layout/page-shell";

export const metadata = { title: "Recuperar contraseña" };

export default function RecoveryPage() {
  return (
    <PageShell width="narrow">
      <div className="grid gap-6">
        <div className="grid gap-2">
          <h1 className="font-serif text-4xl">Recuperar contraseña</h1>
          <p className="text-wine/70">Te enviaremos un enlace si el correo tiene una cuenta.</p>
        </div>
        <RecoveryForm />
        <Link href="/login" className="text-sm text-wine/70">
          Volver a entrar
        </Link>
      </div>
    </PageShell>
  );
}

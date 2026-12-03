import { ResetPasswordForm } from "@/components/auth/account-forms";
import { PageShell } from "@/components/layout/page-shell";

export const metadata = { title: "Nueva contraseña" };

export default function ResetPasswordPage() {
  return (
    <PageShell width="narrow">
      <div className="grid gap-6">
        <div className="grid gap-2">
          <h1 className="font-serif text-4xl">Nueva contraseña</h1>
          <p className="text-wine/70">Elige una contraseña que no hayas usado en otro sitio.</p>
        </div>
        <ResetPasswordForm />
      </div>
    </PageShell>
  );
}

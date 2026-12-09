import { RegisterForm } from "@/components/auth/register-form";
import { PageShell } from "@/components/layout/page-shell";

export const metadata = { title: "Crear cuenta" };

export default function RegisterPage() {
  return (
    <PageShell width="narrow">
      <div className="grid gap-6">
        <div className="grid gap-2">
          <h1 className="font-serif text-4xl">Crear cuenta</h1>
          <p className="text-wine/70">Tu nombre y tu apellido se pueden cambiar después desde el perfil.</p>
        </div>
        <RegisterForm />
      </div>
    </PageShell>
  );
}

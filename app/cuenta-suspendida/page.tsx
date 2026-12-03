import { PageShell } from "@/components/layout/page-shell";

export const metadata = { title: "Cuenta suspendida" };

export default function SuspendedPage() {
  return (
    <PageShell width="narrow">
      <div className="grid gap-3">
        <h1 className="font-serif text-4xl">Cuenta en pausa</h1>
        <p className="leading-7 text-wine/75">
          Tu cuenta está suspendida, así que no puedes ver ni editar mensajes por ahora. Si crees que se trata de un error, escribe a quien administra este espacio.
        </p>
      </div>
    </PageShell>
  );
}

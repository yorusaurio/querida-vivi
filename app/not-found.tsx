import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";

export default function NotFound() {
  return (
    <PageShell width="narrow">
      <div className="grid gap-3">
        <h1 className="font-serif text-4xl">No encontramos esta página</h1>
        <Link href="/" className="text-sm text-raspberry">
          Volver al inicio
        </Link>
      </div>
    </PageShell>
  );
}

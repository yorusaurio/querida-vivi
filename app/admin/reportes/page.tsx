import { Suspense } from "react";
import { ReportControls } from "@/components/admin/controls";
import { PageShell } from "@/components/layout/page-shell";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth/session";
import { formatDay } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Reportes" };

type ReportRow = {
  id: string;
  reason: string;
  description: string;
  status: string;
  created_at: string;
  message_id: string;
  messages: { title: string | null; status: string } | { title: string | null; status: string }[] | null;
};

export default function ReportsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ReportsContent />
    </Suspense>
  );
}

async function ReportsContent() {
  await requireRole(["admin"]);
  const supabase = await createClient();
  const { data } = await supabase
    .from("reports")
    .select("id, reason, description, status, created_at, message_id, messages(title, status)")
    .order("created_at", { ascending: false })
    .limit(50);
  const reports = (data ?? []) as ReportRow[];

  return (
    <PageShell>
      <div className="mb-8 grid gap-2">
        <h1 className="font-serif text-4xl">Reportes</h1>
        <p className="text-wine/70">Vivi puede avisar si un mensaje no debería seguir visible.</p>
      </div>
      {reports.length === 0 ? <p className="text-wine/60">No hay reportes.</p> : null}
      <ul className="grid gap-4">
        {reports.map((report) => {
          const message = Array.isArray(report.messages) ? report.messages[0] : report.messages;
          return (
            <li key={report.id} className="grid gap-3 rounded-2xl border border-wine/10 bg-white p-4">
              <p className="text-sm text-wine/55">
                {report.status} · {formatDay(report.created_at)}
              </p>
              <h2 className="font-serif text-2xl">{report.reason}</h2>
              <p className="text-wine/75">{report.description || "Sin detalle."}</p>
              <p className="text-sm">Mensaje: {message?.title || "Sin título"} · {message?.status}</p>
              {report.status === "open" ? <ReportControls reportId={report.id} /> : null}
            </li>
          );
        })}
      </ul>
    </PageShell>
  );
}

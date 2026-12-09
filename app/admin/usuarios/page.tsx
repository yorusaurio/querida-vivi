import { Suspense } from "react";
import { AccountControls } from "@/components/admin/controls";
import { PageShell } from "@/components/layout/page-shell";
import { Pagination } from "@/components/ui/pagination";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth/session";
import { pageSize, parsePage } from "@/lib/data/messages";
import { hasServiceRole } from "@/lib/env";
import { accountStatusLabel, formatDay, roleLabel } from "@/lib/format";
import { catAvatarSrc, displayName } from "@/lib/profile";
import { PersonAvatar } from "@/components/profile/person-avatar";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AccountStatus, Role } from "@/lib/auth/access";

export const metadata = { title: "Personas" };

export default function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UsersContent searchParams={searchParams} />
    </Suspense>
  );
}

async function UsersContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const admin = await requireRole(["admin"]);
  const params = await searchParams;
  const page = parsePage(params.page);
  const query = (params.q ?? "").trim().slice(0, 80);
  if (!hasServiceRole()) {
    return (
      <PageShell>
        <p>Falta la clave de servicio para consultar los correos.</p>
      </PageShell>
    );
  }

  const service = createAdminClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const safeQuery = query.replace(/[%_,]/g, "");
  let request = service
    .from("profiles")
    .select("id, full_name, last_name, avatar, email, role, status, created_at", { count: "exact" })
    .neq("status", "deleted")
    .order("created_at", { ascending: false });
  if (safeQuery) request = request.or(`full_name.ilike.%${safeQuery}%,last_name.ilike.%${safeQuery}%`);
  const { data, count, error } = await request.range(from, to);
  if (error && /last_name|avatar/i.test(error.message)) {
    return (
      <PageShell>
        <p>Falta aplicar el apellido y la foto en la base. Ejecuta supabase/migrations/20261202221000_profile_details.sql en Supabase.</p>
      </PageShell>
    );
  }
  const photos = new Map<string, string>();
  await Promise.all(
    (data ?? []).map(async (person) => {
      const preset = catAvatarSrc(person.avatar ?? "");
      if (preset) {
        photos.set(person.id, preset);
        return;
      }
      if (!person.avatar) return;
      const signed = await service.storage.from("media").createSignedUrl(person.avatar, 60 * 30);
      if (signed.data?.signedUrl) photos.set(person.id, signed.data.signedUrl);
    }),
  );

  return (
    <PageShell>
      <div className="mb-6 grid gap-2">
        <h1 className="font-serif text-4xl">Personas</h1>
        <p className="text-wine/70">Suspender una cuenta impide seguir usando los mensajes. Eliminarla pide una decisión explícita sobre sus cartas.</p>
      </div>
      <form className="mb-6 flex gap-2">
        <label className="sr-only" htmlFor="q">Buscar por nombre</label>
        <input id="q" name="q" defaultValue={query} placeholder="Buscar por nombre" className="min-h-11 flex-1 rounded-xl border border-wine/15 px-3" />
        <button className="min-h-11 rounded-xl bg-deep px-4 text-sm text-ivory" type="submit">Buscar</button>
      </form>
      <ul className="grid gap-4">
        {(data ?? []).map((person) => (
          <li key={person.id} className="grid gap-3 rounded-2xl border border-wine/10 bg-white p-4">
            <div className="flex items-center gap-3">
              <PersonAvatar
                name={displayName(person.full_name, person.last_name)}
                image={photos.get(person.id)}
                className="size-10 text-sm"
              />
              <p className="font-medium">{displayName(person.full_name, person.last_name)}</p>
            </div>
            <div>
              <p className="text-sm text-wine/60">
                {person.email} · {roleLabel(person.role as Role)} · {accountStatusLabel(person.status as AccountStatus)} · {formatDay(person.created_at)}
              </p>
            </div>
            <AccountControls userId={person.id} self={person.id === admin.id} />
          </li>
        ))}
      </ul>
      {(data ?? []).length === 0 ? <p className="text-wine/60">No hay personas con ese nombre.</p> : null}
      <Pagination
        page={page}
        count={count ?? 0}
        pageSize={pageSize}
        hrefFor={(next) => `/admin/usuarios?page=${next}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
      />
    </PageShell>
  );
}

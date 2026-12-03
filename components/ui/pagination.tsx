import Link from "next/link";

export function Pagination({
  page,
  count,
  pageSize,
  hrefFor,
}: {
  page: number;
  count: number;
  pageSize: number;
  hrefFor: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages <= 1) return null;
  return (
    <nav className="flex items-center justify-between gap-3 pt-4 text-sm" aria-label="Páginas">
      {page > 1 ? (
        <Link className="min-h-11 rounded-xl border border-wine/15 px-4 py-2" href={hrefFor(page - 1)}>
          Anterior
        </Link>
      ) : (
        <span />
      )}
      <p className="text-wine/60">
        Página {page} de {pages}
      </p>
      {page < pages ? (
        <Link className="min-h-11 rounded-xl border border-wine/15 px-4 py-2" href={hrefFor(page + 1)}>
          Siguiente
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

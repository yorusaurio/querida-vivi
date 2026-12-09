import Link from "next/link";
import { sketchInk } from "@/components/layout/sketch";

export function Pagination({
  page,
  count,
  pageSize,
  hrefFor,
  drawn = false,
}: {
  page: number;
  count: number;
  pageSize: number;
  hrefFor: (page: number) => string;
  drawn?: boolean;
}) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages <= 1) return null;
  const linkClass = drawn
    ? `inline-flex min-h-11 items-center px-4 ${sketchInk}`
    : "min-h-11 rounded-xl border border-wine/15 px-4 py-2";
  return (
    <nav className="flex items-center justify-between gap-3 pt-4 text-sm" aria-label="Páginas">
      {page > 1 ? (
        <Link className={linkClass} href={hrefFor(page - 1)}>
          Anterior
        </Link>
      ) : (
        <span />
      )}
      <p className="text-wine/60">
        Página {page} de {pages}
      </p>
      {page < pages ? (
        <Link className={linkClass} href={hrefFor(page + 1)}>
          Siguiente
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

import Link from "next/link";
import { cookies } from "next/headers";
import { signOut } from "@/lib/actions/auth";
import { hasSupabaseSessionCookie } from "@/lib/auth/access";
import { getCurrentProfile } from "@/lib/auth/session";
import { NavbarCat } from "@/components/layout/navbar-cat";
import { isSupabaseConfigured } from "@/lib/env";

const paper = "bg-[#fff3ea]";
const chipShapes = [
  "rounded-[1.15rem_1.55rem_1.2rem_1.65rem]",
  "rounded-[1.55rem_1.15rem_1.6rem_1.2rem]",
  "rounded-[1.25rem_1.7rem_1.15rem_1.45rem]",
  "rounded-[1.6rem_1.2rem_1.45rem_1.15rem]",
  "rounded-[1.2rem_1.4rem_1.65rem_1.3rem]",
];
const inkChip =
  "inline-flex min-h-11 items-center border-2 border-wine bg-white px-3.5 text-sm text-wine shadow-[3px_3px_0_0_#f4c9d4]";

export async function SiteHeader() {
  const cookieStore = await cookies();
  const signedIn = hasSupabaseSessionCookie(cookieStore.getAll().map((cookie) => cookie.name));
  const profile = signedIn && isSupabaseConfigured() ? await getCurrentProfile() : null;
  const links = profile
    ? profile.role === "admin"
      ? [
          ["/admin", "Panel"],
          ["/admin/usuarios", "Personas"],
          ["/admin/mensajes", "Mensajes"],
          ["/admin/tickets", "Buzón"],
          ["/mis-mensajes", "Mis mensajes"],
          ["/mis-mensajes/nuevo", "Escribir"],
          ["/perfil", "Perfil"],
        ]
      : profile.role === "vivi"
        ? [
            ["/vivi", "Para Vivi"],
            ["/perfil", "Perfil"],
          ]
        : [
            ["/mis-mensajes", "Mis mensajes"],
            ["/mis-mensajes/nuevo", "Escribir"],
            ["/perfil", "Perfil"],
          ]
    : [
        ["/login", "Entrar"],
        ["/registro", "Crear cuenta"],
      ];

  return (
    <header className="sticky top-0 z-20">
      <div className={paper}>
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <Link href={profile ? links[0]?.[0] ?? "/" : "/"} className="flex items-center gap-3">
            <span className="relative grid size-14 shrink-0 place-items-center">
              <svg className="absolute inset-0 size-14 -rotate-6 text-wine" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <path
                  d="M10 33c.4-13 9-23 22-23 14 0 24 9 24 22 0 14-9 24-23 24C18 56 9 46 10 33Z"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path d="M16 16c2-7 9-8 13-3" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
              <NavbarCat />
              <svg className="absolute -right-0.5 -bottom-0.5 size-4 text-raspberry" viewBox="0 0 16 14" aria-hidden="true">
                <path
                  d="M8 13S1 8.5 1 4.8C1 2.6 2.7 1.2 4.6 1.6 5.8 1.8 6.8 2.8 8 4c1.2-1.2 2.2-2.2 3.4-2.4C13.3 1.2 15 2.6 15 4.8 15 8.5 8 13 8 13Z"
                  fill="currentColor"
                  stroke="#500115"
                  strokeWidth="1.2"
                />
              </svg>
            </span>
            <span className="grid gap-1">
              <span className="font-serif text-[1.35rem] leading-none tracking-tight text-wine">Querida Vivi</span>
              <svg className="h-2 w-28 text-raspberry" viewBox="0 0 120 10" fill="none" aria-hidden="true">
                <path
                  d="M2 6c12-4 18 4 30 1s16-6 28-2 18 5 30 0 16-4 26-1"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-2" aria-label="Principal">
            {links.map(([href, label], index) => (
              <Link key={href} href={href} className={`${inkChip} ${chipShapes[index % chipShapes.length]}`}>
                {label}
              </Link>
            ))}
            {profile ? (
              <form action={signOut}>
                <button className={`${inkChip} ${chipShapes[links.length % chipShapes.length]}`} type="submit">
                  Salir
                </button>
              </form>
            ) : null}
          </nav>
        </div>
      </div>
      <PaperEdge />
    </header>
  );
}

export function HeaderFallback() {
  return (
    <div>
      <div className={`h-[4.75rem] ${paper}`} />
      <PaperEdge />
    </div>
  );
}

function PaperEdge() {
  return (
    <svg className="-mt-px block h-8 w-full" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true">
      <path
        fill="#fff3ea"
        d="M0 0h1200v12c-50 18-100 0-150 12s-100 16-150 2-100-18-150-4-110 20-160 4-90-16-140-2-100 18-150 4-110-14-160-2-90 12-140 2V0Z"
      />
      <path
        d="M0 16c50 16 100-8 150 6s100 16 150 2 100-18 150-2 110 18 160 4 90-16 140 0 100 16 150 2 100-12 150-2 100 10 150 2"
        fill="none"
        stroke="#f4c9d4"
        strokeWidth="7"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M0 14c50 18 100-6 150 8s100 14 150 0 100-16 150-2 110 16 160 2 90-14 140-2 100 14 150 0 100-10 150 0 100 8 150 2"
        fill="none"
        stroke="#500115"
        strokeWidth="2.4"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

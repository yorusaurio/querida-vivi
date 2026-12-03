import Link from "next/link";
import { cookies } from "next/headers";
import { signOut } from "@/lib/actions/auth";
import { hasSupabaseSessionCookie } from "@/lib/auth/access";
import { getCurrentProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";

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
    <header className="sticky top-0 z-20 border-b border-wine/10 bg-ivory/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
        <Link href={profile ? links[0]?.[0] ?? "/" : "/"} className="font-serif text-xl text-wine">
          Querida Vivi
        </Link>
        <nav className="flex flex-wrap items-center gap-1" aria-label="Principal">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="min-h-11 rounded-xl px-3 py-2 text-sm text-wine/80 hover:text-wine">
              {label}
            </Link>
          ))}
          {profile ? (
            <form action={signOut}>
              <button className="min-h-11 rounded-xl px-3 py-2 text-sm text-wine/80 hover:text-wine" type="submit">
                Salir
              </button>
            </form>
          ) : null}
        </nav>
      </div>
    </header>
  );
}

export function HeaderFallback() {
  return <div className="h-16 border-b border-wine/10 bg-ivory" />;
}

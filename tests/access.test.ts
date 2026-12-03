import { describe, expect, it } from "vitest";
import {
  canAccessPath,
  canAuthorSetStatus,
  canModifyOwnMessage,
  canReadMessage,
  homeForRole,
  hasSupabaseSessionCookie,
  isSafeRedirect,
  resolvePostLoginPath,
} from "@/lib/auth/access";

const participant = { id: "p1", role: "participant" as const, status: "active" as const };
const other = { id: "p2", role: "participant" as const, status: "active" as const };
const vivi = { id: "v1", role: "vivi" as const, status: "active" as const };
const admin = { id: "a1", role: "admin" as const, status: "active" as const };
const suspended = { id: "p1", role: "participant" as const, status: "suspended" as const };

describe("acceso a mensajes", () => {
  const ownDraft = { authorId: "p1", status: "draft" as const };
  const ownPublished = { authorId: "p1", status: "published" as const };
  const foreignPublished = { authorId: "p2", status: "published" as const };

  it("deja que cada persona lea y edite solo lo suyo", () => {
    expect(canReadMessage(participant, ownDraft)).toBe(true);
    expect(canReadMessage(participant, foreignPublished)).toBe(false);
    expect(canModifyOwnMessage(participant, ownPublished)).toBe(true);
    expect(canModifyOwnMessage(other, ownPublished)).toBe(false);
  });

  it("deja que Vivi lea publicados y no borradores ni edite ajenos", () => {
    expect(canReadMessage(vivi, ownPublished)).toBe(true);
    expect(canReadMessage(vivi, ownDraft)).toBe(false);
    expect(canReadMessage(vivi, { authorId: "p1", status: "hidden" })).toBe(false);
    expect(canModifyOwnMessage(vivi, foreignPublished)).toBe(false);
    expect(canAccessPath("vivi", "/admin")).toBe(false);
  });

  it("deja que administración lea todo y un suspendido no entre", () => {
    expect(canReadMessage(admin, ownDraft)).toBe(true);
    expect(canReadMessage(suspended, ownPublished)).toBe(false);
    expect(canAccessPath("admin", "/admin/usuarios")).toBe(true);
    expect(canAccessPath("participant", "/admin")).toBe(false);
    expect(canAccessPath("participant", "/vivi/mensajes/1")).toBe(false);
  });

  it("impide que el autor se oculte o se restaure un mensaje", () => {
    expect(canAuthorSetStatus("draft", "published", false)).toBe(true);
    expect(canAuthorSetStatus("published", "draft", false)).toBe(true);
    expect(canAuthorSetStatus("draft", "hidden", false)).toBe(false);
    expect(canAuthorSetStatus("hidden", "published", false)).toBe(false);
    expect(canAuthorSetStatus("hidden", "published", true)).toBe(true);
  });

  it("reconoce la cookie de sesión sin consultar a Supabase", () => {
    expect(hasSupabaseSessionCookie(["sb-proyecto-auth-token"])).toBe(true);
    expect(hasSupabaseSessionCookie(["sb-proyecto-auth-token.0"])).toBe(true);
    expect(hasSupabaseSessionCookie(["otra"])).toBe(false);
  });

  it("solo acepta redirecciones internas", () => {
    expect(isSafeRedirect("/mis-mensajes")).toBe(true);
    expect(isSafeRedirect("//evil.test")).toBe(false);
    expect(isSafeRedirect("https://evil.test")).toBe(false);
    expect(resolvePostLoginPath("participant", "/admin")).toBe("/mis-mensajes");
    expect(resolvePostLoginPath("vivi", "/vivi/mensajes/1")).toBe("/vivi/mensajes/1");
    expect(homeForRole("admin")).toBe("/admin");
  });
});

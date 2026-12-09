import type { TicketStatus } from "@/lib/support";

export const roles = ["participant", "admin", "vivi"] as const;
export const accountStatuses = ["active", "suspended", "deleted"] as const;
export const messageStatuses = ["draft", "published", "hidden"] as const;

export type Role = (typeof roles)[number];
export type AccountStatus = (typeof accountStatuses)[number];
export type MessageStatus = (typeof messageStatuses)[number];

export type Viewer = {
  id: string;
  role: Role;
  status: AccountStatus;
};

export type MessageAccess = {
  authorId: string | null;
  status: MessageStatus;
};

const protectedPrefixes = ["/mis-mensajes", "/vivi", "/admin", "/perfil"];

export function isProtectedPath(pathname: string) {
  return protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function hasSupabaseSessionCookie(names: Iterable<string>) {
  for (const name of names) {
    if (name.includes("-auth-token")) return true;
  }
  return false;
}

export function isSafeRedirect(value: string) {
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return false;
  }
  if (value.includes("://") || value.includes("\\")) return false;
  return true;
}

export function canAccessPath(role: Role, pathname: string) {
  const path = pathname.split("?")[0] ?? pathname;
  if (path === "/admin" || path.startsWith("/admin/")) return role === "admin";
  if (path === "/vivi" || path.startsWith("/vivi/")) return role === "vivi";
  if (
    path === "/mis-mensajes" ||
    path.startsWith("/mis-mensajes/") ||
    path === "/perfil"
  ) {
    return true;
  }
  return false;
}

export function homeForRole(role: Role) {
  if (role === "admin") return "/admin";
  if (role === "vivi") return "/vivi";
  return "/mis-mensajes";
}

export function resolvePostLoginPath(role: Role, next: string | null | undefined) {
  if (next && isSafeRedirect(next) && canAccessPath(role, next)) return next;
  return homeForRole(role);
}

export function canReadMessage(viewer: Viewer, message: MessageAccess) {
  if (viewer.status !== "active") return false;
  if (viewer.role === "admin") return true;
  if (message.authorId && viewer.id === message.authorId) return true;
  return viewer.role === "vivi" && message.status === "published";
}

export function canModifyOwnMessage(viewer: Viewer, message: MessageAccess) {
  return (
    viewer.status === "active" &&
    message.authorId !== null &&
    viewer.id === message.authorId
  );
}

export function canModerate(viewer: Viewer) {
  return viewer.status === "active" && viewer.role === "admin";
}

export function canUseSupportDesk(role: Role) {
  return role === "participant";
}

export function canReadSupportTicket(viewer: Viewer, ownerId: string) {
  if (viewer.status !== "active") return false;
  if (viewer.role === "admin") return true;
  if (viewer.role !== "participant") return false;
  return viewer.id === ownerId;
}

export function canReplyToSupportTicket(
  viewer: Viewer,
  ticket: { ownerId: string; status: TicketStatus },
) {
  if (viewer.status !== "active") return false;
  if (viewer.role === "admin") return ticket.status !== "closed";
  if (viewer.role !== "participant" || viewer.id !== ticket.ownerId) return false;
  return ticket.status === "open" || ticket.status === "in_progress";
}

export function canModerateSupportTicket(viewer: Viewer) {
  return viewer.status === "active" && viewer.role === "admin";
}

export function canAuthorSetStatus(
  current: MessageStatus,
  next: MessageStatus,
  isAdmin: boolean,
) {
  if (isAdmin) return next === "draft" || next === "published" || next === "hidden";
  if (current === "hidden" || next === "hidden") return false;
  return (
    (current === "draft" || current === "published") &&
    (next === "draft" || next === "published")
  );
}

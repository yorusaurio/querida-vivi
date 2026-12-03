import type { AccountStatus, MessageStatus, Role } from "@/lib/auth/access";

const lima = "America/Lima";

export function formatDate(value: string | null | undefined) {
  if (!value) return "";
  return new Intl.DateTimeFormat("es-PE", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: lima,
  }).format(new Date(value));
}

export function formatDay(value: string | null | undefined) {
  if (!value) return "";
  return new Intl.DateTimeFormat("es-PE", {
    dateStyle: "medium",
    timeZone: lima,
  }).format(new Date(value));
}

export function roleLabel(role: Role) {
  if (role === "admin") return "Administración";
  if (role === "vivi") return "Vivi";
  return "Participante";
}

export function accountStatusLabel(status: AccountStatus) {
  if (status === "active") return "Activa";
  if (status === "suspended") return "Suspendida";
  return "Eliminada";
}

export function messageStatusLabel(status: MessageStatus) {
  if (status === "published") return "Publicado";
  if (status === "hidden") return "Oculto";
  return "Borrador";
}

export function previewText(content: string, length = 180) {
  const clean = content.replace(/\s+/g, " ").trim();
  if (clean.length <= length) return clean;
  return `${clean.slice(0, length).trimEnd()}…`;
}

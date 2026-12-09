export const ticketCategories = ["suggestion", "complaint", "question", "technical"] as const;
export const ticketStatuses = ["open", "in_progress", "resolved", "closed"] as const;

export type TicketCategory = (typeof ticketCategories)[number];
export type TicketStatus = (typeof ticketStatuses)[number];

export function ticketCategoryLabel(category: string) {
  if (category === "suggestion") return "Sugerencia";
  if (category === "complaint") return "Queja";
  if (category === "question") return "Consulta";
  if (category === "technical") return "Problema técnico";
  return "Mensaje";
}

export function ticketStatusLabel(status: string) {
  if (status === "open") return "Sin respuesta";
  if (status === "in_progress") return "En revisión";
  if (status === "resolved") return "Resuelto";
  if (status === "closed") return "Cerrado";
  return "Mensaje";
}

export function ticketStatusNote(status: string) {
  if (status === "open") return "Cuando te contesten, la respuesta aparecerá aquí.";
  if (status === "in_progress") return "Estamos revisando tu mensaje.";
  if (status === "resolved") return "Esta conversación ya quedó resuelta.";
  if (status === "closed") return "Esta conversación está cerrada.";
  return "";
}

export function ticketStatusAdminLabel(status: string) {
  if (status === "open") return "Nuevo";
  if (status === "in_progress") return "En revisión";
  if (status === "resolved") return "Resuelto";
  if (status === "closed") return "Cerrado";
  return "Mensaje";
}

export function ticketAcceptsReply(status: string, asAdmin: boolean) {
  if (status === "closed") return false;
  if (asAdmin) return true;
  return status === "open" || status === "in_progress";
}

"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile } from "@/lib/auth/session";
import {
  canModerateSupportTicket,
  canReplyToSupportTicket,
  canUseSupportDesk,
} from "@/lib/auth/access";
import { getOwnTicket, isMissingDesk, listOwnTickets } from "@/lib/data/tickets";
import { enforceRateLimit, rateBucket } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import type { TicketStatus } from "@/lib/support";
import { fieldErrors, supportReplySchema, supportStatusSchema, supportTicketSchema } from "@/lib/validation/schemas";

const missingMessage =
  "Falta aplicar el buzón en la base. Ejecuta supabase/migrations/20261209170000_support_tickets.sql en Supabase.";

export async function loadOwnSupport() {
  const profile = await requireParticipant();
  if (!profile.ok) return { ok: false as const, message: profile.message, tickets: [] };
  const result = await listOwnTickets(profile.profile.id);
  if (result.missing) return { ok: false as const, message: missingMessage, tickets: [] };
  return { ok: true as const, tickets: result.tickets };
}

export async function loadOwnSupportThread(ticketId: string) {
  const profile = await requireParticipant();
  if (!profile.ok) return { ok: false as const, message: profile.message, ticket: null };
  const result = await getOwnTicket(profile.profile.id, ticketId);
  if (result.missing) return { ok: false as const, message: missingMessage, ticket: null };
  if (!result.ticket) return { ok: false as const, message: "No encontramos ese mensaje.", ticket: null };
  return { ok: true as const, ticket: result.ticket };
}

export async function createSupportTicket(input: unknown) {
  const parsed = supportTicketSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: "Revisa el mensaje.", fieldErrors: fieldErrors(parsed.error) };
  }
  const profile = await requireParticipant();
  if (!profile.ok) return profile;
  const limited = await enforceRateLimit("support", rateBucket(["support", profile.profile.id]));
  if (!limited.ok) return limited;

  const supabase = await createClient();
  const created = await supabase.rpc("create_support_ticket", {
    p_subject: parsed.data.subject,
    p_category: parsed.data.category,
    p_content: parsed.data.content,
  });
  if (created.error) {
    return { ok: false as const, message: deskError(created.error.message) };
  }
  revalidatePath("/admin/tickets");
  return {
    ok: true as const,
    message: "Muchas gracias por enviar el mensaje.",
    ticketId: created.data as string,
  };
}

export async function replyToSupportTicket(input: unknown) {
  const parsed = supportReplySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: "Revisa el mensaje.", fieldErrors: fieldErrors(parsed.error) };
  }
  const profile = await getCurrentProfile();
  if (!profile || profile.status !== "active") {
    return { ok: false as const, message: "Tu sesión expiró. Vuelve a entrar." };
  }
  const limited = await enforceRateLimit("support", rateBucket(["support", profile.id]));
  if (!limited.ok) return limited;

  const supabase = await createClient();
  const ticket = await supabase
    .from("support_tickets")
    .select("id, owner_id, status")
    .eq("id", parsed.data.ticketId)
    .maybeSingle();
  if (ticket.error) return { ok: false as const, message: deskError(ticket.error.message) };
  if (!ticket.data || !canReplyToSupportTicket(profile, { ownerId: ticket.data.owner_id, status: ticket.data.status })) {
    return { ok: false as const, message: "Este mensaje ya no admite respuestas." };
  }

  const inserted = await supabase.from("support_ticket_messages").insert({
    ticket_id: ticket.data.id,
    author_id: profile.id,
    author_role: profile.role === "admin" ? "admin" : "participant",
    content: parsed.data.content,
  });
  if (inserted.error) return { ok: false as const, message: deskError(inserted.error.message) };
  revalidatePath("/admin/tickets");
  revalidatePath(`/admin/tickets/${ticket.data.id}`);
  return { ok: true as const, message: "Mensaje enviado." };
}

export async function setSupportTicketStatus(input: unknown) {
  const parsed = supportStatusSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, message: "No pudimos cambiar el estado." };
  const profile = await getCurrentProfile();
  if (!profile || !canModerateSupportTicket(profile)) {
    return { ok: false as const, message: "No puedes cambiar este estado." };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("support_tickets")
    .update({ status: parsed.data.status as TicketStatus, updated_at: new Date().toISOString() })
    .eq("id", parsed.data.ticketId);
  if (error) return { ok: false as const, message: deskError(error.message) };
  revalidatePath("/admin/tickets");
  revalidatePath(`/admin/tickets/${parsed.data.ticketId}`);
  return { ok: true as const, message: "Estado actualizado." };
}

async function requireParticipant() {
  const profile = await getCurrentProfile();
  if (!profile) return { ok: false as const, message: "Tu sesión expiró. Vuelve a entrar." };
  if (profile.status !== "active" || !canUseSupportDesk(profile.role)) {
    return { ok: false as const, message: "No puedes enviar este mensaje." };
  }
  return { ok: true as const, profile };
}

function deskError(message: string) {
  if (isMissingDesk(message)) return missingMessage;
  return "No pudimos guardar el mensaje.";
}

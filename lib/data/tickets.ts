import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { hasServiceRole } from "@/lib/env";
import { displayName } from "@/lib/profile";
import type { TicketCategory, TicketStatus } from "@/lib/support";

export type TicketSummary = {
  id: string;
  subject: string | null;
  category: TicketCategory;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
};

function missingDesk(message: string) {
  return /support_ticket|create_support_ticket/i.test(message) && /does not exist|schema cache|could not find/i.test(message);
}

export function isMissingDesk(message: string) {
  return missingDesk(message);
}

export async function listOwnTickets(ownerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("support_tickets")
    .select("id, subject, category, status, created_at, updated_at")
    .eq("owner_id", ownerId)
    .order("updated_at", { ascending: false })
    .limit(30);
  if (error && missingDesk(error.message)) return { missing: true as const, tickets: [] as TicketSummary[] };
  if (error) throw new Error("No pudimos cargar tus mensajes.");
  return {
    missing: false as const,
    tickets: (data ?? []).map(toSummary),
  };
}

export async function getOwnTicket(ownerId: string, ticketId: string) {
  const supabase = await createClient();
  const ticket = await supabase
    .from("support_tickets")
    .select("id, owner_id, subject, category, status, created_at, updated_at")
    .eq("id", ticketId)
    .eq("owner_id", ownerId)
    .maybeSingle();
  if (ticket.error && missingDesk(ticket.error.message)) return { missing: true as const, ticket: null };
  if (ticket.error) throw new Error("No pudimos abrir el mensaje.");
  if (!ticket.data) return { missing: false as const, ticket: null };
  const messages = await supabase
    .from("support_ticket_messages")
    .select("id, author_role, content, created_at")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true });
  if (messages.error) throw new Error("No pudimos abrir la conversación.");
  return {
    missing: false as const,
    ticket: {
      ...toSummary(ticket.data),
      messages: (messages.data ?? []).map((item) => ({
        id: item.id,
        authorRole: item.author_role as "participant" | "admin",
        content: item.content,
        createdAt: item.created_at,
      })),
    },
  };
}

export async function listAdminTickets(filters: {
  page: number;
  pageSize: number;
  query: string;
  category: "" | TicketCategory;
  status: "" | TicketStatus;
  from: string;
  to: string;
}) {
  const supabase = await createClient();
  const from = (filters.page - 1) * filters.pageSize;
  const to = from + filters.pageSize - 1;
  const ownerIds = filters.query ? await matchingOwners(filters.query) : [];
  let request = supabase
    .from("support_tickets")
    .select("id, owner_id, subject, category, status, created_at, updated_at", { count: "exact" })
    .order("updated_at", { ascending: false });
  if (filters.category) request = request.eq("category", filters.category);
  if (filters.status) request = request.eq("status", filters.status);
  if (filters.from) request = request.gte("created_at", limaStart(filters.from));
  if (filters.to) request = request.lt("created_at", limaNext(filters.to));
  if (filters.query) {
    const safe = filters.query.replace(/[%_,.()]/g, "");
    const subject = `subject.ilike.%${safe}%`;
    request = ownerIds.length ? request.or(`${subject},owner_id.in.(${ownerIds.join(",")})`) : request.ilike("subject", `%${safe}%`);
  }
  const selected = await request.range(from, to);
  if (selected.error && missingDesk(selected.error.message)) {
    return { missing: true as const, tickets: [], count: 0, pending: 0 };
  }
  if (selected.error) throw new Error("No pudimos cargar los mensajes.");
  const rows = selected.data ?? [];
  const people = await loadPeople(rows.map((row) => row.owner_id));
  const pending = await supabase
    .from("support_tickets")
    .select("id", { count: "exact", head: true })
    .in("status", ["open", "in_progress"]);
  return {
    missing: false as const,
    count: selected.count ?? 0,
    pending: pending.count ?? 0,
    tickets: rows.map((row) => ({
      ...toSummary(row),
      ownerId: row.owner_id,
      ownerName: people.get(row.owner_id)?.name ?? "Participante",
      ownerEmail: people.get(row.owner_id)?.email ?? "",
    })),
  };
}

export async function getAdminTicket(ticketId: string) {
  const supabase = await createClient();
  const ticket = await supabase
    .from("support_tickets")
    .select("id, owner_id, subject, category, status, created_at, updated_at")
    .eq("id", ticketId)
    .maybeSingle();
  if (ticket.error && missingDesk(ticket.error.message)) return { missing: true as const, ticket: null };
  if (ticket.error) throw new Error("No pudimos abrir el mensaje.");
  if (!ticket.data) return { missing: false as const, ticket: null };
  const messages = await supabase
    .from("support_ticket_messages")
    .select("id, author_id, author_role, content, created_at")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true });
  if (messages.error) throw new Error("No pudimos abrir la conversación.");
  const person = (await loadPeople([ticket.data.owner_id])).get(ticket.data.owner_id);
  return {
    missing: false as const,
    ticket: {
      ...toSummary(ticket.data),
      ownerId: ticket.data.owner_id,
      ownerName: person?.name ?? "Participante",
      ownerEmail: person?.email ?? "",
      messages: (messages.data ?? []).map((item) => ({
        id: item.id,
        authorRole: item.author_role as "participant" | "admin",
        content: item.content,
        createdAt: item.created_at,
      })),
    },
  };
}

function toSummary(row: {
  id: string;
  subject: string | null;
  category: string;
  status: string;
  created_at: string;
  updated_at: string;
}): TicketSummary {
  return {
    id: row.id,
    subject: row.subject,
    category: row.category as TicketCategory,
    status: row.status as TicketStatus,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function matchingOwners(query: string) {
  const safe = query.replace(/[%_,.()]/g, "").slice(0, 80);
  if (!safe) return [];
  const supabase = await createClient();
  const extended = await supabase
    .from("profiles")
    .select("id")
    .or(`full_name.ilike.%${safe}%,last_name.ilike.%${safe}%`)
    .limit(40);
  const plain =
    extended.error && /last_name/i.test(extended.error.message)
      ? await supabase.from("profiles").select("id").ilike("full_name", `%${safe}%`).limit(40)
      : extended;
  return (plain.data ?? []).map((person) => person.id);
}

async function loadPeople(ids: string[]) {
  const unique = [...new Set(ids)];
  const people = new Map<string, { name: string; email: string }>();
  if (unique.length === 0) return people;
  const supabase = await createClient();
  const extended = await supabase.from("profiles").select("id, full_name, last_name").in("id", unique);
  const rows =
    extended.error && /last_name/i.test(extended.error.message)
      ? ((await supabase.from("profiles").select("id, full_name").in("id", unique)).data ?? []).map((person) => ({
          ...person,
          last_name: "",
        }))
      : (extended.data ?? []);
  const emails = new Map<string, string>();
  if (hasServiceRole()) {
    const service = createAdminClient();
    const found = await service.from("profiles").select("id, email").in("id", unique);
    for (const person of found.data ?? []) emails.set(person.id, person.email);
  }
  for (const person of rows) {
    people.set(person.id, {
      name: displayName(person.full_name, person.last_name ?? ""),
      email: emails.get(person.id) ?? "",
    });
  }
  return people;
}

function limaStart(day: string) {
  return new Date(`${day}T00:00:00-05:00`).toISOString();
}

function limaNext(day: string) {
  const date = new Date(`${day}T00:00:00-05:00`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString();
}

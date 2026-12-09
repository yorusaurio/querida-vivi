-- Buzón privado de sugerencias, quejas y consultas.
-- Ejecuta este archivo en el SQL Editor si el proyecto ya tenía la migración inicial.
-- No usa la tabla de mensajes de cumpleaños.

do $$
begin
  if not exists (select 1 from pg_type where typname = 'ticket_category' and typnamespace = 'public'::regnamespace) then
    create type public.ticket_category as enum ('suggestion', 'complaint', 'question', 'technical');
  end if;
  if not exists (select 1 from pg_type where typname = 'ticket_status' and typnamespace = 'public'::regnamespace) then
    create type public.ticket_status as enum ('open', 'in_progress', 'resolved', 'closed');
  end if;
  if not exists (select 1 from pg_type where typname = 'ticket_author_role' and typnamespace = 'public'::regnamespace) then
    create type public.ticket_author_role as enum ('participant', 'admin');
  end if;
end $$;

create table if not exists public.support_tickets (
  id uuid primary key default extensions.gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  subject text,
  category public.ticket_category not null,
  status public.ticket_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint support_tickets_subject_length check (subject is null or char_length(subject) between 1 and 120)
);

create table if not exists public.support_ticket_messages (
  id uuid primary key default extensions.gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  author_role public.ticket_author_role not null,
  content text not null,
  created_at timestamptz not null default now(),
  constraint support_ticket_messages_content_length check (char_length(content) between 1 and 4000)
);

create index if not exists support_tickets_owner_updated_idx
  on public.support_tickets (owner_id, updated_at desc);
create index if not exists support_tickets_status_updated_idx
  on public.support_tickets (status, updated_at desc);
create index if not exists support_tickets_category_created_idx
  on public.support_tickets (category, created_at desc);
create index if not exists support_tickets_created_idx
  on public.support_tickets (created_at desc);
create index if not exists support_tickets_pending_idx
  on public.support_tickets (updated_at desc)
  where status in ('open', 'in_progress');
create index if not exists support_ticket_messages_ticket_created_idx
  on public.support_ticket_messages (ticket_id, created_at);
create index if not exists support_ticket_messages_author_idx
  on public.support_ticket_messages (author_id);

create or replace function private.touch_support_ticket()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.support_tickets
  set updated_at = pg_catalog.now()
  where id = new.ticket_id;
  return new;
end;
$$;

revoke all on function private.touch_support_ticket() from public, anon, authenticated;

drop trigger if exists support_tickets_touch on public.support_tickets;
create trigger support_tickets_touch
  before update on public.support_tickets
  for each row execute function private.set_updated_at();

drop trigger if exists support_ticket_messages_touch_parent on public.support_ticket_messages;
create trigger support_ticket_messages_touch_parent
  after insert on public.support_ticket_messages
  for each row execute function private.touch_support_ticket();

create or replace function public.create_support_ticket(
  p_subject text,
  p_category public.ticket_category,
  p_content text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_id uuid;
  clean_subject text;
  clean_content text;
begin
  if (select auth.uid()) is null then
    raise exception 'Tu sesión expiró.' using errcode = '42501';
  end if;
  clean_subject := nullif(btrim(coalesce(p_subject, '')), '');
  clean_content := btrim(coalesce(p_content, ''));
  if clean_subject is not null and char_length(clean_subject) > 120 then
    raise exception 'El asunto es demasiado largo.';
  end if;
  if char_length(clean_content) < 1 or char_length(clean_content) > 4000 then
    raise exception 'Revisa el mensaje.';
  end if;
  insert into public.support_tickets (owner_id, subject, category)
  values ((select auth.uid()), clean_subject, p_category)
  returning id into new_id;
  insert into public.support_ticket_messages (ticket_id, author_id, author_role, content)
  values (new_id, (select auth.uid()), 'participant', clean_content);
  return new_id;
end;
$$;

revoke all on function public.create_support_ticket(text, public.ticket_category, text) from public, anon;
grant execute on function public.create_support_ticket(text, public.ticket_category, text) to authenticated;

revoke all on table public.support_tickets from public, anon, authenticated;
revoke all on table public.support_ticket_messages from public, anon, authenticated;

grant select, insert on public.support_tickets to authenticated;
grant update (status, updated_at) on public.support_tickets to authenticated;
grant select, insert on public.support_ticket_messages to authenticated;

grant select, insert, update, delete on public.support_tickets to service_role;
grant select, insert, update, delete on public.support_ticket_messages to service_role;

alter table public.support_tickets enable row level security;
alter table public.support_tickets force row level security;
alter table public.support_ticket_messages enable row level security;
alter table public.support_ticket_messages force row level security;

drop policy if exists support_tickets_select on public.support_tickets;
create policy support_tickets_select
  on public.support_tickets
  for select
  to authenticated
  using (
    (select private.is_admin())
    or (
      owner_id = (select auth.uid())
      and (select private.is_active_user())
      and not (select private.is_vivi())
      and not (select private.is_admin())
    )
  );

drop policy if exists support_tickets_insert on public.support_tickets;
create policy support_tickets_insert
  on public.support_tickets
  for insert
  to authenticated
  with check (
    owner_id = (select auth.uid())
    and status = 'open'
    and (select private.is_active_user())
    and not (select private.is_admin())
    and not (select private.is_vivi())
  );

drop policy if exists support_tickets_update on public.support_tickets;
create policy support_tickets_update
  on public.support_tickets
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists support_ticket_messages_select on public.support_ticket_messages;
create policy support_ticket_messages_select
  on public.support_ticket_messages
  for select
  to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1
      from public.support_tickets as ticket
      where ticket.id = support_ticket_messages.ticket_id
        and ticket.owner_id = (select auth.uid())
        and (select private.is_active_user())
        and not (select private.is_vivi())
    )
  );

drop policy if exists support_ticket_messages_insert on public.support_ticket_messages;
create policy support_ticket_messages_insert
  on public.support_ticket_messages
  for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and (
      (
        author_role = 'participant'
        and (select private.is_active_user())
        and not (select private.is_admin())
        and not (select private.is_vivi())
        and exists (
          select 1
          from public.support_tickets as ticket
          where ticket.id = ticket_id
            and ticket.owner_id = (select auth.uid())
            and ticket.status in ('open', 'in_progress')
        )
      )
      or (
        author_role = 'admin'
        and (select private.is_admin())
        and exists (
          select 1
          from public.support_tickets as ticket
          where ticket.id = ticket_id
            and ticket.status <> 'closed'
        )
      )
    )
  );

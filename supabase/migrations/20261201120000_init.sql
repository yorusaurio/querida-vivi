-- Querida Vivi
-- Esquema, privilegios y RLS.
-- Los mensajes publicados quedan visibles para Vivi sin aprobación previa.
-- El rol nunca se toma de raw_user_meta_data: el usuario puede editar esos datos.

create extension if not exists pg_trgm with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;

revoke all on schema private from public;
grant usage on schema private to postgres, service_role, authenticated;

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------

create type public.user_role as enum ('participant', 'admin', 'vivi');
create type public.account_status as enum ('active', 'suspended', 'deleted');
create type public.message_status as enum ('draft', 'published', 'hidden');
create type public.media_kind as enum ('image', 'video');
create type public.processing_status as enum ('uploading', 'processing', 'ready', 'failed');
create type public.report_status as enum ('open', 'resolved', 'dismissed');
create type public.ticket_category as enum ('suggestion', 'complaint', 'question', 'technical');
create type public.ticket_status as enum ('open', 'in_progress', 'resolved', 'closed');
create type public.ticket_author_role as enum ('participant', 'admin');
create type public.job_status as enum ('pending', 'processing', 'ready', 'failed');

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 80),
  last_name text not null default '' check (char_length(last_name) <= 80),
  avatar text not null default '' check (
    avatar = ''
    or avatar ~ '^cat:[1-9]$'
    or avatar ~* '^[0-9a-f-]{36}/perfil/avatar\.webp$'
  ),
  email text not null check (char_length(email) between 3 and 254),
  role public.user_role not null default 'participant',
  status public.account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Solo puede haber una Vivi activa. El administrador se asigna por SQL o por otro administrador.
create unique index profiles_one_active_vivi
  on public.profiles ((1))
  where role = 'vivi' and status = 'active';

create index profiles_role_idx on public.profiles (role);
create index profiles_status_idx on public.profiles (status);
create index profiles_full_name_trgm_idx
  on public.profiles using gin (full_name extensions.gin_trgm_ops);
create index profiles_created_at_idx on public.profiles (created_at desc);

create table public.messages (
  id uuid primary key default extensions.gen_random_uuid(),
  author_id uuid references public.profiles (id) on delete set null,
  title text check (title is null or char_length(title) <= 160),
  content text not null default '' check (char_length(content) <= 20000),
  status public.message_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  paper text not null default 'ivory' check (
    paper in ('ivory', 'blush', 'peach', 'butter', 'mint', 'sky', 'lilac')
  )
);

create index messages_author_updated_idx
  on public.messages (author_id, updated_at desc);
create index messages_published_idx
  on public.messages (published_at desc)
  where status = 'published';
create index messages_status_updated_idx
  on public.messages (status, updated_at desc);

create table public.message_attachments (
  id uuid primary key default extensions.gen_random_uuid(),
  message_id uuid not null references public.messages (id) on delete cascade,
  owner_id uuid references public.profiles (id) on delete set null,
  storage_path text not null check (char_length(storage_path) between 3 and 500),
  storage_bucket text not null default 'media' check (storage_bucket in ('media', 'incoming')),
  file_name text not null check (char_length(file_name) between 1 and 180),
  mime_type text not null check (char_length(mime_type) between 3 and 120),
  file_size bigint not null check (file_size >= 0),
  media_type public.media_kind not null,
  processing_status public.processing_status not null default 'uploading',
  original_size bigint check (original_size is null or original_size >= 0),
  original_mime_type text,
  error_message text check (error_message is null or char_length(error_message) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index message_attachments_message_idx
  on public.message_attachments (message_id);
create index message_attachments_owner_idx
  on public.message_attachments (owner_id);
create index message_attachments_processing_idx
  on public.message_attachments (processing_status, updated_at desc);

-- Cola del worker de video. El navegador transcodifica cuando puede;
-- si no puede, deja el original en el bucket incoming y un trabajo pendiente.
create table public.media_jobs (
  id uuid primary key default extensions.gen_random_uuid(),
  attachment_id uuid not null references public.message_attachments (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  source_bucket text not null default 'incoming' check (source_bucket in ('incoming')),
  source_path text not null check (char_length(source_path) between 3 and 500),
  trim_start numeric(8, 2) not null default 0 check (trim_start >= 0),
  trim_end numeric(8, 2) check (trim_end is null or trim_end > trim_start),
  status public.job_status not null default 'pending',
  attempts integer not null default 0 check (attempts >= 0 and attempts <= 10),
  error_message text check (error_message is null or char_length(error_message) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index media_jobs_status_idx
  on public.media_jobs (status, created_at)
  where status in ('pending', 'processing');
create index media_jobs_owner_idx on public.media_jobs (owner_id);

create table public.reports (
  id uuid primary key default extensions.gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  message_id uuid not null references public.messages (id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 80),
  description text not null default '' check (char_length(description) <= 2000),
  status public.report_status not null default 'open',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index reports_status_idx on public.reports (status, created_at desc);
create index reports_message_idx on public.reports (message_id);

create table public.support_tickets (
  id uuid primary key default extensions.gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  subject text check (subject is null or char_length(subject) between 1 and 120),
  category public.ticket_category not null,
  status public.ticket_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index support_tickets_owner_updated_idx
  on public.support_tickets (owner_id, updated_at desc);
create index support_tickets_status_updated_idx
  on public.support_tickets (status, updated_at desc);
create index support_tickets_category_created_idx
  on public.support_tickets (category, created_at desc);
create index support_tickets_created_idx
  on public.support_tickets (created_at desc);
create index support_tickets_pending_idx
  on public.support_tickets (updated_at desc)
  where status in ('open', 'in_progress');

create table public.support_ticket_messages (
  id uuid primary key default extensions.gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  author_role public.ticket_author_role not null,
  content text not null check (char_length(content) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index support_ticket_messages_ticket_created_idx
  on public.support_ticket_messages (ticket_id, created_at);
create index support_ticket_messages_author_idx
  on public.support_ticket_messages (author_id);

create table public.admin_audit_logs (
  id uuid primary key default extensions.gen_random_uuid(),
  admin_id uuid references public.profiles (id) on delete set null,
  action text not null check (char_length(action) between 2 and 80),
  target_type text not null check (target_type in ('profile', 'message', 'report', 'attachment')),
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index admin_audit_logs_created_idx
  on public.admin_audit_logs (created_at desc);

-- Contadores de límite de uso. Sin políticas: solo el service role, que omite RLS.
create table public.rate_limit_events (
  id bigint generated always as identity primary key,
  bucket text not null,
  action text not null,
  created_at timestamptz not null default now()
);

create index rate_limit_events_lookup_idx
  on public.rate_limit_events (action, bucket, created_at desc);

-- ---------------------------------------------------------------------------
-- Funciones privadas
-- ---------------------------------------------------------------------------

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
      and status = 'active'
  );
$$;

create or replace function private.is_vivi()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'vivi'
      and status = 'active'
  );
$$;

create or replace function private.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and status = 'active'
  );
$$;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

create or replace function private.protect_profile()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  jwt_role text := coalesce(auth.jwt() ->> 'role', '');
begin
  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id then
      raise exception 'No puedes cambiar el identificador';
    end if;

    if new.role is distinct from old.role
      or new.status is distinct from old.status
      or new.email is distinct from old.email
    then
      if jwt_role = 'service_role'
        or current_user in ('postgres', 'supabase_admin')
      then
        return new;
      end if;

      if not (select private.is_admin()) then
        raise exception 'No puedes modificar el rol ni el estado de la cuenta';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create or replace function private.protect_message()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  ready_files integer;
begin
  if tg_op = 'UPDATE' and new.author_id is distinct from old.author_id then
    raise exception 'No puedes cambiar el autor del mensaje';
  end if;

  if tg_op = 'INSERT' and new.author_id is distinct from (select auth.uid()) then
    if coalesce(auth.jwt() ->> 'role', '') is distinct from 'service_role'
      and current_user not in ('postgres', 'supabase_admin')
    then
      raise exception 'El mensaje debe pertenecer a tu cuenta';
    end if;
  end if;

  if not (select private.is_admin())
    and coalesce(auth.jwt() ->> 'role', '') is distinct from 'service_role'
    and current_user not in ('postgres', 'supabase_admin')
  then
    if tg_op = 'UPDATE' and new.status = 'hidden' and old.status is distinct from 'hidden' then
      raise exception 'No puedes ocultar este mensaje';
    end if;
    if tg_op = 'UPDATE' and old.status = 'hidden' and new.status is distinct from 'hidden' then
      raise exception 'Este mensaje fue ocultado y solo el administrador puede restaurarlo';
    end if;
    if new.status = 'hidden' and tg_op = 'INSERT' then
      raise exception 'No puedes ocultar este mensaje';
    end if;
  end if;

  if new.status = 'published'
    and (tg_op = 'INSERT' or old.status is distinct from 'published')
  then
    if tg_op = 'UPDATE' and old.published_at is not null then
      new.published_at = old.published_at;
    elsif new.published_at is null then
      new.published_at = pg_catalog.now();
    end if;

    if char_length(btrim(coalesce(new.content, ''))) = 0 then
      if tg_op = 'INSERT' then
        raise exception 'Escribe un mensaje antes de publicarlo';
      end if;
      select count(*) into ready_files
      from public.message_attachments
      where message_id = new.id
        and processing_status = 'ready';
      if ready_files = 0 then
        raise exception 'Añade texto o un archivo listo antes de publicar';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_name text;
  clean_last text;
begin
  clean_name := btrim(regexp_replace(
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    '[<>]',
    '',
    'g'
  ));
  clean_last := btrim(regexp_replace(
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    '[<>]',
    '',
    'g'
  ));
  if char_length(clean_name) < 2 then
    clean_name := 'Sin nombre';
  end if;
  if char_length(clean_name) > 80 then
    clean_name := left(clean_name, 80);
  end if;
  if char_length(clean_last) > 80 then
    clean_last := left(clean_last, 80);
  end if;

  insert into public.profiles (id, full_name, last_name, email, role, status)
  values (new.id, clean_name, clean_last, coalesce(new.email, ''), 'participant', 'active');

  return new;
end;
$$;

create or replace function private.sync_user_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set email = coalesce(new.email, old.email)
  where id = new.id;
  return new;
end;
$$;

revoke all on function private.is_admin() from public;
revoke all on function private.is_vivi() from public;
revoke all on function private.is_active_user() from public;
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

revoke all on function private.set_updated_at() from public;
revoke all on function private.touch_support_ticket() from public;
revoke all on function private.protect_profile() from public;
revoke all on function private.protect_message() from public;
revoke all on function private.handle_new_user() from public;
revoke all on function private.sync_user_email() from public;

grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_vivi() to authenticated;
grant execute on function private.is_active_user() to authenticated;

-- ---------------------------------------------------------------------------
-- Funciones públicas (RPC). Cada una comprueba la identidad.
-- ---------------------------------------------------------------------------

create or replace function public.register_ready_attachment(
  p_message_id uuid,
  p_storage_path text,
  p_file_name text,
  p_mime_type text,
  p_media_type text,
  p_original_size bigint,
  p_original_mime_type text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_size bigint;
  v_limit bigint;
  v_id uuid;
  v_images integer;
  v_videos integer;
  v_name text;
begin
  if v_uid is null or not (select private.is_active_user()) then
    raise exception 'Tu sesión no permite añadir archivos';
  end if;

  if p_media_type not in ('image', 'video') then
    raise exception 'Tipo de archivo no permitido';
  end if;

  if p_media_type = 'image' and p_mime_type not in ('image/jpeg', 'image/png', 'image/webp') then
    raise exception 'Formato de imagen no permitido';
  end if;

  if p_media_type = 'video' and p_mime_type <> 'video/mp4' then
    raise exception 'El video debe quedar en MP4';
  end if;

  if p_storage_path !~ ('^' || v_uid::text || '/' || p_message_id::text || '/[A-Za-z0-9._-]+$') then
    raise exception 'Ruta de archivo no válida';
  end if;

  if not exists (
    select 1 from public.messages
    where id = p_message_id and author_id = v_uid
  ) then
    raise exception 'No encontramos ese mensaje en tu cuenta';
  end if;

  select coalesce((metadata ->> 'size')::bigint, 0)
    into v_size
  from storage.objects
  where bucket_id = 'media'
    and name = p_storage_path
    and (
      owner = v_uid
      or owner_id = v_uid::text
    );

  if v_size is null or v_size <= 0 then
    raise exception 'No encontramos el archivo subido';
  end if;

  v_limit := case when p_media_type = 'image' then 10485760 else 104857600 end;
  if v_size > v_limit then
    raise exception 'El archivo preparado supera el tamaño permitido';
  end if;

  select
    count(*) filter (where media_type = 'image'),
    count(*) filter (where media_type = 'video')
    into v_images, v_videos
  from public.message_attachments
  where message_id = p_message_id;

  if p_media_type = 'image' and v_images >= 10 then
    raise exception 'Este mensaje ya tiene el máximo de 10 fotografías';
  end if;
  if p_media_type = 'video' and v_videos >= 1 then
    raise exception 'Este mensaje ya tiene un video';
  end if;

  v_name := left(regexp_replace(coalesce(p_file_name, 'archivo'), '[^A-Za-z0-9._ -]', '', 'g'), 180);
  if char_length(v_name) = 0 then
    v_name := 'archivo';
  end if;

  insert into public.message_attachments (
    message_id,
    owner_id,
    storage_path,
    storage_bucket,
    file_name,
    mime_type,
    file_size,
    media_type,
    processing_status,
    original_size,
    original_mime_type
  )
  values (
    p_message_id,
    v_uid,
    p_storage_path,
    'media',
    v_name,
    p_mime_type,
    v_size,
    p_media_type::public.media_kind,
    'ready',
    least(greatest(coalesce(p_original_size, v_size), 0), 2147483648),
    left(coalesce(p_original_mime_type, p_mime_type), 120)
  )
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.create_video_job(
  p_message_id uuid,
  p_source_path text,
  p_file_name text,
  p_mime_type text,
  p_original_size bigint,
  p_trim_start numeric,
  p_trim_end numeric
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_size bigint;
  v_attachment uuid;
  v_videos integer;
  v_name text;
begin
  if v_uid is null or not (select private.is_active_user()) then
    raise exception 'Tu sesión no permite añadir archivos';
  end if;

  if p_source_path !~ ('^' || v_uid::text || '/' || p_message_id::text || '/[A-Za-z0-9._-]+$') then
    raise exception 'Ruta de archivo no válida';
  end if;

  if p_mime_type not in ('video/mp4', 'video/quicktime', 'video/webm', 'application/octet-stream') then
    raise exception 'Formato de video no permitido';
  end if;

  if p_trim_start < 0 or (p_trim_end is not null and p_trim_end <= p_trim_start) then
    raise exception 'El recorte del video no es válido';
  end if;

  if p_trim_end is not null and (p_trim_end - p_trim_start) > 180 then
    raise exception 'Tu video es demasiado largo. Puedes recortarlo o seleccionar una versión más corta.';
  end if;

  if not exists (
    select 1 from public.messages
    where id = p_message_id and author_id = v_uid
  ) then
    raise exception 'No encontramos ese mensaje en tu cuenta';
  end if;

  select count(*) into v_videos
  from public.message_attachments
  where message_id = p_message_id and media_type = 'video';

  if v_videos >= 1 then
    raise exception 'Este mensaje ya tiene un video';
  end if;

  select coalesce((metadata ->> 'size')::bigint, 0)
    into v_size
  from storage.objects
  where bucket_id = 'incoming'
    and name = p_source_path
    and (owner = v_uid or owner_id = v_uid::text);

  if v_size is null or v_size <= 0 or v_size > 524288000 then
    raise exception 'No encontramos el video o supera el tamaño de entrada';
  end if;

  v_name := left(regexp_replace(coalesce(p_file_name, 'video'), '[^A-Za-z0-9._ -]', '', 'g'), 180);
  if char_length(v_name) = 0 then
    v_name := 'video';
  end if;

  insert into public.message_attachments (
    message_id,
    owner_id,
    storage_path,
    storage_bucket,
    file_name,
    mime_type,
    file_size,
    media_type,
    processing_status,
    original_size,
    original_mime_type
  )
  values (
    p_message_id,
    v_uid,
    p_source_path,
    'incoming',
    v_name,
    'video/mp4',
    0,
    'video',
    'processing',
    least(greatest(coalesce(p_original_size, v_size), 0), 2147483648),
    left(p_mime_type, 120)
  )
  returning id into v_attachment;

  insert into public.media_jobs (
    attachment_id,
    owner_id,
    source_path,
    trim_start,
    trim_end,
    status
  )
  values (
    v_attachment,
    v_uid,
    p_source_path,
    coalesce(p_trim_start, 0),
    p_trim_end,
    'pending'
  );

  return v_attachment;
end;
$$;

create or replace function public.retry_media_job(p_attachment_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null or not (select private.is_active_user()) then
    raise exception 'Tu sesión no permite reintentar el archivo';
  end if;

  update public.media_jobs
  set status = 'pending',
      error_message = null,
      updated_at = pg_catalog.now()
  where attachment_id = p_attachment_id
    and owner_id = v_uid
    and status = 'failed';

  if not found then
    raise exception 'No hay un procesamiento fallido para reintentar';
  end if;

  update public.message_attachments
  set processing_status = 'processing',
      error_message = null,
      updated_at = pg_catalog.now()
  where id = p_attachment_id
    and owner_id = v_uid;
end;
$$;

create or replace function public.admin_set_status(
  p_user_id uuid,
  p_status public.account_status
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'No autorizado';
  end if;

  if p_user_id = (select auth.uid()) and p_status <> 'active' then
    raise exception 'No puedes suspender tu propia cuenta';
  end if;

  if p_status = 'suspended' then
    if (
      select role = 'admin' and status = 'active'
      from public.profiles
      where id = p_user_id
    ) and (
      select count(*)
      from public.profiles
      where role = 'admin' and status = 'active' and id <> p_user_id
    ) = 0 then
      raise exception 'Debe quedar al menos un administrador activo';
    end if;
  end if;

  update public.profiles
  set status = p_status
  where id = p_user_id;

  if not found then
    raise exception 'No encontramos a esa persona';
  end if;
end;
$$;

create or replace function public.admin_set_role(
  p_user_id uuid,
  p_role public.user_role
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current public.user_role;
begin
  if not (select private.is_admin()) then
    raise exception 'No autorizado';
  end if;

  select role into v_current from public.profiles where id = p_user_id;
  if v_current is null then
    raise exception 'No encontramos a esa persona';
  end if;

  if v_current = 'admin' and p_role <> 'admin' and p_user_id = (select auth.uid()) then
    raise exception 'No puedes quitarte el rol de administrador';
  end if;

  if v_current = 'admin' and p_role <> 'admin' then
    if (
      select count(*)
      from public.profiles
      where role = 'admin' and status = 'active' and id <> p_user_id
    ) = 0 then
      raise exception 'Debe quedar al menos un administrador activo';
    end if;
  end if;

  update public.profiles
  set role = p_role
  where id = p_user_id;
end;
$$;

create or replace function public.log_admin_action(
  p_action text,
  p_target_type text,
  p_target_id uuid,
  p_metadata jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'No autorizado';
  end if;

  if p_metadata is not null and (
    p_metadata ?| array['password', 'token', 'access_token', 'refresh_token', 'secret', 'service_role']
    or octet_length(p_metadata::text) > 4000
  ) then
    raise exception 'Metadatos no permitidos';
  end if;

  if p_target_type not in ('profile', 'message', 'report', 'attachment') then
    raise exception 'Objetivo no válido';
  end if;

  insert into public.admin_audit_logs (admin_id, action, target_type, target_id, metadata)
  values (
    (select auth.uid()),
    left(p_action, 80),
    p_target_type,
    p_target_id,
    coalesce(p_metadata, '{}'::jsonb)
  );
end;
$$;

create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if not (select private.is_admin()) then
    raise exception 'No autorizado';
  end if;

  select jsonb_build_object(
    'participants', (
      select count(*) from public.profiles
      where role = 'participant' and status <> 'deleted'
    ),
    'accounts', (select count(*) from public.profiles where status <> 'deleted'),
    'messages', (select count(*) from public.messages),
    'published', (select count(*) from public.messages where status = 'published'),
    'drafts', (select count(*) from public.messages where status = 'draft'),
    'hidden', (select count(*) from public.messages where status = 'hidden'),
    'open_reports', (select count(*) from public.reports where status = 'open'),
    'storage_bytes', (select coalesce(sum(file_size), 0) from public.message_attachments),
    'media_ready', (select count(*) from public.message_attachments where processing_status = 'ready'),
    'media_pending', (
      select count(*) from public.message_attachments
      where processing_status in ('uploading', 'processing')
    ),
    'media_failed', (select count(*) from public.message_attachments where processing_status = 'failed')
  ) into result;

  return result;
end;
$$;

revoke all on function public.register_ready_attachment(uuid, text, text, text, text, bigint, text) from public;
revoke all on function public.create_video_job(uuid, text, text, text, bigint, numeric, numeric) from public;
revoke all on function public.retry_media_job(uuid) from public;
revoke all on function public.admin_set_status(uuid, public.account_status) from public;
revoke all on function public.admin_set_role(uuid, public.user_role) from public;
revoke all on function public.log_admin_action(text, text, uuid, jsonb) from public;
revoke all on function public.admin_dashboard_stats() from public;

grant execute on function public.register_ready_attachment(uuid, text, text, text, text, bigint, text) to authenticated;
grant execute on function public.create_video_job(uuid, text, text, text, bigint, numeric, numeric) to authenticated;
grant execute on function public.retry_media_job(uuid) to authenticated;
grant execute on function public.admin_set_status(uuid, public.account_status) to authenticated;
grant execute on function public.admin_set_role(uuid, public.user_role) to authenticated;
grant execute on function public.log_admin_action(text, text, uuid, jsonb) to authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create trigger profiles_protect
  before update on public.profiles
  for each row execute function private.protect_profile();

create trigger profiles_touch
  before update on public.profiles
  for each row execute function private.set_updated_at();

create trigger messages_protect
  before insert or update on public.messages
  for each row execute function private.protect_message();

create trigger messages_touch
  before update on public.messages
  for each row execute function private.set_updated_at();

create trigger attachments_touch
  before update on public.message_attachments
  for each row execute function private.set_updated_at();

create trigger media_jobs_touch
  before update on public.media_jobs
  for each row execute function private.set_updated_at();

create trigger support_tickets_touch
  before update on public.support_tickets
  for each row execute function private.set_updated_at();

create trigger support_ticket_messages_touch_parent
  after insert on public.support_ticket_messages
  for each row execute function private.touch_support_ticket();

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function private.sync_user_email();

-- ---------------------------------------------------------------------------
-- Privilegios de tabla
-- ---------------------------------------------------------------------------

revoke all on table public.profiles from public, anon, authenticated;
revoke all on table public.messages from public, anon, authenticated;
revoke all on table public.message_attachments from public, anon, authenticated;
revoke all on table public.media_jobs from public, anon, authenticated;
revoke all on table public.reports from public, anon, authenticated;
revoke all on table public.admin_audit_logs from public, anon, authenticated;
revoke all on table public.rate_limit_events from public, anon, authenticated;

grant select (id, full_name, last_name, avatar, role, status, created_at, updated_at)
  on public.profiles to authenticated;
grant update (full_name, last_name, avatar, updated_at) on public.profiles to authenticated;

grant select, delete on public.messages to authenticated;
grant select, insert on public.support_tickets to authenticated;
grant update (status, updated_at) on public.support_tickets to authenticated;
grant select, insert on public.support_ticket_messages to authenticated;
grant insert (author_id, title, content, status, paper) on public.messages to authenticated;
grant update (title, content, status, updated_at, paper) on public.messages to authenticated;

grant select, delete on public.message_attachments to authenticated;
grant select on public.media_jobs to authenticated;
grant select, insert, update, delete on public.reports to authenticated;
grant select on public.admin_audit_logs to authenticated;

grant select, insert, update, delete on public.profiles to service_role;
grant select, insert, update, delete on public.messages to service_role;
grant select, insert, update, delete on public.message_attachments to service_role;
grant select, insert, update, delete on public.media_jobs to service_role;
grant select, insert, update, delete on public.reports to service_role;
grant select, insert, update, delete on public.support_tickets to service_role;
grant select, insert, update, delete on public.support_ticket_messages to service_role;
grant select, insert, update, delete on public.admin_audit_logs to service_role;
grant select, insert, delete on public.rate_limit_events to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.profiles force row level security;
alter table public.messages enable row level security;
alter table public.messages force row level security;
alter table public.message_attachments enable row level security;
alter table public.message_attachments force row level security;
alter table public.media_jobs enable row level security;
alter table public.media_jobs force row level security;
alter table public.reports enable row level security;
alter table public.reports force row level security;
alter table public.support_tickets enable row level security;
alter table public.support_tickets force row level security;
alter table public.support_ticket_messages enable row level security;
alter table public.support_ticket_messages force row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.admin_audit_logs force row level security;
alter table public.rate_limit_events enable row level security;
alter table public.rate_limit_events force row level security;

create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()));

create policy profiles_select_admin
  on public.profiles
  for select
  to authenticated
  using ((select private.is_admin()));

create policy profiles_select_vivi_authors
  on public.profiles
  for select
  to authenticated
  using (
    (select private.is_vivi())
    and exists (
      select 1
      from public.messages as message
      where message.author_id = profiles.id
        and message.status = 'published'
    )
  );

create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using (id = (select auth.uid()) and status = 'active')
  with check (id = (select auth.uid()));

create policy messages_select
  on public.messages
  for select
  to authenticated
  using (
    (select private.is_admin())
    or (
      author_id = (select auth.uid())
      and (select private.is_active_user())
    )
    or (
      status = 'published'
      and (select private.is_vivi())
    )
  );

create policy messages_insert
  on public.messages
  for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and (select private.is_active_user())
    and status in ('draft', 'published')
  );

create policy messages_update
  on public.messages
  for update
  to authenticated
  using (
    (select private.is_admin())
    or (
      author_id = (select auth.uid())
      and (select private.is_active_user())
    )
  )
  with check (
    (select private.is_admin())
    or (
      author_id = (select auth.uid())
      and (select private.is_active_user())
      and status in ('draft', 'published', 'hidden')
    )
  );

create policy messages_delete
  on public.messages
  for delete
  to authenticated
  using (
    (select private.is_admin())
    or (
      author_id = (select auth.uid())
      and (select private.is_active_user())
    )
  );

create policy attachments_select
  on public.message_attachments
  for select
  to authenticated
  using (
    (select private.is_admin())
    or (
      owner_id = (select auth.uid())
      and (select private.is_active_user())
    )
    or (
      processing_status = 'ready'
      and (select private.is_vivi())
      and exists (
        select 1
        from public.messages as message
        where message.id = message_attachments.message_id
          and message.status = 'published'
      )
    )
  );

create policy attachments_delete
  on public.message_attachments
  for delete
  to authenticated
  using (
    (select private.is_admin())
    or (
      owner_id = (select auth.uid())
      and (select private.is_active_user())
    )
  );

create policy media_jobs_select
  on public.media_jobs
  for select
  to authenticated
  using (
    (select private.is_admin())
    or owner_id = (select auth.uid())
  );

create policy reports_select
  on public.reports
  for select
  to authenticated
  using (
    (select private.is_admin())
    or reporter_id = (select auth.uid())
  );

create policy reports_insert
  on public.reports
  for insert
  to authenticated
  with check (
    reporter_id = (select auth.uid())
    and (
      (select private.is_admin())
      or (
        (select private.is_vivi())
        and exists (
          select 1
          from public.messages as message
          where message.id = message_id
            and message.status = 'published'
        )
      )
    )
  );

create policy reports_update
  on public.reports
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy reports_delete
  on public.reports
  for delete
  to authenticated
  using ((select private.is_admin()));

create policy audit_select_admin
  on public.admin_audit_logs
  for select
  to authenticated
  using ((select private.is_admin()));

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

revoke all on function public.create_support_ticket(text, public.ticket_category, text) from public;
grant execute on function public.create_support_ticket(text, public.ticket_category, text) to authenticated;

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

create policy support_tickets_update
  on public.support_tickets
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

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

-- ---------------------------------------------------------------------------
-- Storage privado
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'media',
    'media',
    false,
    104857600,
    array['image/jpeg', 'image/png', 'image/webp', 'video/mp4']
  ),
  (
    'incoming',
    'incoming',
    false,
    524288000,
    array['video/mp4', 'video/quicktime', 'video/webm', 'application/octet-stream']
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy media_owner_select
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy media_owner_insert
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy media_owner_update
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy media_owner_delete
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy incoming_owner_select
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'incoming'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy incoming_owner_insert
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'incoming'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy incoming_owner_delete
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'incoming'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

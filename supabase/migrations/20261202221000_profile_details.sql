-- Nombre, apellido y foto de perfil.
-- Ejecuta este archivo en el SQL Editor si el proyecto ya tenía la migración inicial.

alter table public.profiles
  add column if not exists last_name text not null default '',
  add column if not exists avatar text not null default '';

alter table public.profiles drop constraint if exists profiles_last_name_length;
alter table public.profiles
  add constraint profiles_last_name_length check (char_length(last_name) <= 80);

alter table public.profiles drop constraint if exists profiles_avatar_format;
alter table public.profiles
  add constraint profiles_avatar_format check (
    avatar = ''
    or avatar ~ '^cat:[1-9]$'
    or avatar ~* '^[0-9a-f-]{36}/perfil/avatar\.webp$'
  );

grant select (last_name, avatar) on public.profiles to authenticated;
grant update (last_name, avatar) on public.profiles to authenticated;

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

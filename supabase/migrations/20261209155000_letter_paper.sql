-- Color de la carta.
-- Ejecuta este archivo en el SQL Editor si el proyecto ya tenía la migración inicial.

alter table public.messages
  add column if not exists paper text not null default 'ivory';

alter table public.messages drop constraint if exists messages_paper_choice;
alter table public.messages
  add constraint messages_paper_choice check (
    paper in ('ivory', 'blush', 'peach', 'butter', 'mint', 'sky', 'lilac')
  );

grant insert (paper) on public.messages to authenticated;
grant update (paper) on public.messages to authenticated;

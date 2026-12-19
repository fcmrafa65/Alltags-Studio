-- Alltags-Studio: Tabelle für den Abgleich zwischen Laptop, iPad und iPhone
-- Einmal im Supabase SQL Editor ausführen (New query, einfügen, Run).

create table if not exists public.sync (
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pfad         text not null,               -- z. B. "termine/abc123" oder "einstellungen.figur"
  wert         jsonb,
  geloescht    boolean not null default false,
  geaendert_am timestamptz not null default now(),
  geraet       text,
  primary key (user_id, pfad)
);

create index if not exists sync_user_zeit on public.sync (user_id, geaendert_am);

-- Zeit immer vom Server, damit alle Geräte dieselbe Uhr haben
create or replace function public.sync_zeit() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.geaendert_am := now();
  return new;
end $$;

drop trigger if exists sync_zeit on public.sync;
create trigger sync_zeit before insert or update on public.sync
for each row execute function public.sync_zeit();

-- Jeder sieht und ändert nur seine eigenen Zeilen
alter table public.sync enable row level security;

drop policy if exists "nur eigene Zeilen" on public.sync;
create policy "nur eigene Zeilen" on public.sync
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Live-Abgleich zwischen offenen Geräten
alter table public.sync replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.sync;
exception when duplicate_object then null;
end $$;

-- v0.20: KI-Schlüssel auf dem Server (AES-GCM verschlüsselt, nur die Edge Function "ki" liest sie)
create table if not exists public.ki_schluessel (
  user_id uuid not null references auth.users(id) on delete cascade,
  anbieter text not null check (anbieter in ('claude','openai','elevenlabs')),
  wert text not null,
  ende text,
  geaendert_am timestamptz not null default now(),
  primary key (user_id, anbieter)
);
alter table public.ki_schluessel enable row level security;
revoke all on public.ki_schluessel from anon, authenticated;

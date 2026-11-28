-- Table du « Live Photo » affiché sur la page d'accueil.
-- À exécuter dans le SQL Editor Supabase.
-- Plusieurs directs : 4 photos maximum par publication. Le plus récent reste
-- en une pendant la durée choisie (15 min par défaut), puis l'accueil revient
-- aux directs précédents. Les Server Actions vérifient le rôle admin ; RLS
-- n'est que la couche de base.

-- 1. Table
create table if not exists public.live_bilderfassung (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title text not null default 'Live Photo',
  images jsonb not null default '[]'::jsonb,
  alt text not null default '',
  display_minutes integer not null default 15,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Migration d'abord : une table déjà créée avec l'ancien schéma n'a pas ces
-- colonnes, les index ci-dessous ne peuvent donc venir qu'ensuite.
alter table public.live_bilderfassung
  add column if not exists display_minutes integer not null default 15,
  add column if not exists expires_at timestamptz;

create index if not exists live_bilderfassung_created_at_idx
  on public.live_bilderfassung (created_at desc);
create index if not exists live_bilderfassung_updated_at_idx
  on public.live_bilderfassung (updated_at desc);
create index if not exists live_bilderfassung_expires_at_idx
  on public.live_bilderfassung (expires_at desc);

-- 2. Sécurité
alter table public.live_bilderfassung enable row level security;

drop policy if exists "Lecture publique du direct photo" on public.live_bilderfassung;
create policy "Lecture publique du direct photo"
  on public.live_bilderfassung for select
  to anon, authenticated
  using (true);

drop policy if exists "Création du direct photo" on public.live_bilderfassung;
create policy "Création du direct photo"
  on public.live_bilderfassung for insert
  to authenticated
  with check (true);

drop policy if exists "Modification du direct photo" on public.live_bilderfassung;
create policy "Modification du direct photo"
  on public.live_bilderfassung for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Suppression du direct photo" on public.live_bilderfassung;
create policy "Suppression du direct photo"
  on public.live_bilderfassung for delete
  to authenticated
  using (true);

-- 3. Temps réel : le navigateur reçoit les changements et rafraîchit l'accueil.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'live_bilderfassung'
  ) then
    alter publication supabase_realtime add table public.live_bilderfassung;
  end if;
end $$;

-- PostgREST met sa définition en cache : après une migration, sans ce signal,
-- les écritures échouent avec « Could not find the 'display_minutes' column
-- ... in the schema cache » jusqu'au rechargement du schéma.
notify pgrst, 'reload schema';

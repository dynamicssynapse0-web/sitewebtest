-- Boîte de réception des formulaires /contact et /annonceurs.
-- À exécuter dans le SQL Editor Supabase avant la mise en ligne.
-- Les messages sont visibles dans /admin/messages (aucun service tiers).

create table if not exists public.contacts_bilderfassung (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- contact | annonceur
  source text not null default 'contact' check (source in ('contact', 'annonceur')),
  nom text not null check (btrim(nom) <> ''),
  societe text not null default '',
  email text not null check (btrim(email) <> ''),
  telephone text not null default '',
  type_de_campagne text not null default '',
  budget_indicatif text not null default '',
  message text not null check (btrim(message) <> ''),
  lu boolean not null default false
);

create index if not exists contacts_bilderfassung_created_at_idx
  on public.contacts_bilderfassung (created_at desc);

alter table public.contacts_bilderfassung enable row level security;

-- Envoi public : la clé publishable suffit, sans compte ni session.
drop policy if exists "Contacts - insertion publique" on public.contacts_bilderfassung;
create policy "Contacts - insertion publique"
  on public.contacts_bilderfassung for insert
  to anon, authenticated
  with check (
    source in ('contact', 'annonceur')
    and btrim(nom) <> ''
    and btrim(email) <> ''
    and btrim(message) <> ''
  );

-- Lecture et gestion réservées à l'espace admin (contrôle supplémentaire
-- dans les server actions via requireAdmin()).
drop policy if exists "Contacts - lecture admin" on public.contacts_bilderfassung;
create policy "Contacts - lecture admin"
  on public.contacts_bilderfassung for select
  to authenticated
  using (true);

drop policy if exists "Contacts - modification admin" on public.contacts_bilderfassung;
create policy "Contacts - modification admin"
  on public.contacts_bilderfassung for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Contacts - suppression admin" on public.contacts_bilderfassung;
create policy "Contacts - suppression admin"
  on public.contacts_bilderfassung for delete
  to authenticated
  using (true);

-- ============================================================
-- Visionneuse de Photos — schéma Supabase
-- Même projet que wishlist-copaing
-- À exécuter dans : Dashboard Supabase → SQL Editor → New query
-- (idempotent : tu peux relancer le script sans risque)
-- ============================================================

-- 1. Table des photos (images stockées en base64)
create table if not exists public.photos (
  id          uuid primary key default gen_random_uuid(),
  title       text,
  description text,
  image_data  text        not null,  -- image encodée en base64 (data URL)
  created_at  timestamptz not null default now()
);

-- 2. Index pour améliorer les performances
create index if not exists photos_created_at_idx on public.photos (created_at desc);

-- 3. Permissions : autoriser le rôle "anon" (visiteurs sans compte)
grant usage on schema public to anon;
grant select, insert, update, delete on public.photos to anon;

-- 4. Row Level Security
alter table public.photos enable row level security;

-- photos : lecture / ajout / modification / suppression publics
drop policy if exists "lecture publique photos" on public.photos;
create policy "lecture publique photos"
  on public.photos for select to anon using (true);

drop policy if exists "ajout public photos" on public.photos;
create policy "ajout public photos"
  on public.photos for insert to anon with check (true);

drop policy if exists "modification publique photos" on public.photos;
create policy "modification publique photos"
  on public.photos for update to anon using (true) with check (true);

drop policy if exists "suppression publique photos" on public.photos;
create policy "suppression publique photos"
  on public.photos for delete to anon using (true);

-- 5. Temps réel (optionnel, pour synchronisation en temps réel)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'photos'
  ) then
    alter publication supabase_realtime add table public.photos;
  end if;
end $$;

-- 6. Insérer des photos de test (optionnel)
-- Décommentez et remplacez par vos données base64
-- insert into public.photos (title, description, image_data) values
--   ('Photo 1', 'Description de la photo 1', 'data:image/jpeg;base64,/9j/4AAQSkZJRg...'),
--   ('Photo 2', 'Description de la photo 2', 'data:image/jpeg;base64,/9j/4AAQSkZJRg...');

-- Vérification
select 'Table photos créée avec succès' as status;

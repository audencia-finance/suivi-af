-- ---------------------------------------------------------------------
-- 11. COURS : supports de cours en PDF, filières Corporate et Market
--    - tout membre actif consulte
--    - les responsables et les admins ajoutent, remplacent, retirent (comme la Data Room)
--    - fichiers dans l'espace de stockage « data-room », sous cours/<filière>/
-- ---------------------------------------------------------------------

create table if not exists public.cours (
  id          uuid primary key default gen_random_uuid(),
  filiere     text not null check (filiere in ('corporate', 'market')),
  numero      int  not null check (numero between 0 and 99),
  titre       text not null check (length(trim(titre)) > 0),
  description text,
  chemin      text not null,                      -- PDF dans le stockage
  nom_fichier text not null check (lower(nom_fichier) like '%.pdf'),
  taille      bigint,
  vignette    text,                               -- aperçu de la première page (JPEG)
  ajoute_par  uuid references public.profils (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (filiere, numero)
);

create or replace function public.cours_avant() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  if tg_op = 'INSERT' then
    new.ajoute_par := coalesce(auth.uid(), new.ajoute_par);
    new.created_at := now();
  else
    new.ajoute_par := old.ajoute_par;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end
$$;
drop trigger if exists cours_avant on public.cours;
create trigger cours_avant before insert or update on public.cours
  for each row execute function public.cours_avant();
revoke execute on function public.cours_avant() from public, anon, authenticated;

alter table public.cours enable row level security;
drop policy if exists cours_lecture on public.cours;
create policy cours_lecture on public.cours for select to authenticated using (est_actif());
drop policy if exists cours_ajout on public.cours;
create policy cours_ajout on public.cours for insert to authenticated with check (peut_deposer());
drop policy if exists cours_maj on public.cours;
create policy cours_maj on public.cours for update to authenticated using (peut_deposer()) with check (peut_deposer());
drop policy if exists cours_retrait on public.cours;
create policy cours_retrait on public.cours for delete to authenticated using (peut_deposer());
grant select, insert, update, delete on public.cours to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.cours;
exception when duplicate_object or undefined_object then null;
end $$;

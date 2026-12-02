-- ---------------------------------------------------------------------
-- 10. TEMPS DE TRAVAIL
--    - chaque mise à jour d'avancement s'accompagne du temps passé (saisie obligatoire dans l'application)
--    - un temps estimé facultatif sur chaque mission, fixé par le responsable
--    - visibilité : chacun voit son propre temps ; le responsable du périmètre et les admins
--      voient le détail par personne ; tout le monde voit le total de chaque mission
-- ---------------------------------------------------------------------

alter table public.missions add column if not exists temps_estime_minutes int
  check (temps_estime_minutes is null or temps_estime_minutes between 0 and 100000);

create table if not exists public.temps (
  id         bigint generated always as identity primary key,
  mission_id uuid not null references public.missions (id) on delete cascade,
  profil_id  uuid not null default auth.uid() references public.profils (id) on delete cascade,
  minutes    int  not null check (minutes between 1 and 1440),
  created_at timestamptz not null default now()
);
create index if not exists temps_mission_idx on public.temps (mission_id);
create index if not exists temps_profil_idx on public.temps (profil_id, created_at desc);

alter table public.temps enable row level security;

drop policy if exists temps_lecture on public.temps;
create policy temps_lecture on public.temps for select to authenticated
  using (est_actif() and (
           profil_id = auth.uid()
           or exists (select 1 from public.missions m
                      where m.id = mission_id and peut_controler(m.pole, m.sous_pole))));

drop policy if exists temps_saisie on public.temps;
create policy temps_saisie on public.temps for insert to authenticated
  with check (est_actif() and profil_id = auth.uid()
              and exists (select 1 from public.missions m
                          where m.id = mission_id and m.statut <> 'validee'
                            and (peut_controler(m.pole, m.sous_pole)
                                 or m.cree_par = auth.uid()
                                 or exists (select 1 from public.mission_membres mm
                                            where mm.mission_id = m.id and mm.profil_id = auth.uid()))));

drop policy if exists temps_correction on public.temps;
create policy temps_correction on public.temps for delete to authenticated
  using (est_admin());

grant select, insert, delete on public.temps to authenticated;

-- Total par mission, visible par tous les membres actifs (sans le détail par personne)
create or replace function public.temps_missions()
returns table (mission_id uuid, minutes bigint, personnes int)
language sql stable security definer set search_path = public as
$$
  select t.mission_id, sum(t.minutes)::bigint, count(distinct t.profil_id)::int
  from temps t
  where est_actif()
  group by t.mission_id
$$;
revoke execute on function public.temps_missions() from public, anon;
grant execute on function public.temps_missions() to authenticated;

-- Le temps estimé ne se modifie que par un responsable du périmètre
create or replace function public.missions_avant_maj() returns trigger
language plpgsql security definer set search_path = public as
$$
declare
  v_uid      uuid := auth.uid();
  v_controle boolean;
  v_assigne  boolean;
begin
  new.updated_at := now();
  if v_uid is null then
    return new;   -- SQL Editor / maintenance : pas de restriction
  end if;

  new.id         := old.id;
  new.cree_par   := old.cree_par;
  new.created_at := old.created_at;

  v_controle := peut_controler(old.pole, old.sous_pole);
  v_assigne  := exists (select 1 from mission_membres
                        where mission_id = old.id and profil_id = v_uid);

  if not v_controle then
    -- Membre : seulement ses missions, seulement l'avancement
    if not (v_assigne or old.cree_par = v_uid) then
      raise exception 'Vous ne participez pas à cette mission.' using errcode = '42501';
    end if;
    if old.statut = 'validee' then
      raise exception 'Mission validée : seul un responsable peut la rouvrir.' using errcode = '42501';
    end if;
    if (new.titre, new.type, new.pole, new.sous_pole, new.debut, new.fin, new.temps_estime_minutes)
       is distinct from (old.titre, old.type, old.pole, old.sous_pole, old.debut, old.fin, old.temps_estime_minutes) then
      raise exception 'Seul un responsable peut modifier le titre, le pôle, les dates ou le temps estimé.' using errcode = '42501';
    end if;
    new.valide_par := null;
    new.valide_le  := null;
    new.statut     := case when new.progression >= 100 then 'a_valider' else 'en_cours' end;
  else
    -- Responsable du périmètre ou admin
    if (new.pole, new.sous_pole) is distinct from (old.pole, old.sous_pole)
       and not peut_controler(new.pole, new.sous_pole) then
      raise exception 'Vous ne pouvez pas déplacer la mission hors de votre périmètre.' using errcode = '42501';
    end if;
    if new.statut = 'validee' and (old.statut <> 'validee' or new.progression >= 100) then
      if old.statut <> 'validee' then
        if v_assigne and not est_admin() then
          raise exception 'Vous ne pouvez pas valider une mission qui vous est assignée.' using errcode = '42501';
        end if;
        new.valide_par := v_uid;
        new.valide_le  := now();
      else
        new.valide_par := old.valide_par;
        new.valide_le  := old.valide_le;
      end if;
      new.progression := 100;
    else
      new.valide_par := null;
      new.valide_le  := null;
      new.statut     := case when new.progression >= 100 then 'a_valider' else 'en_cours' end;
    end if;
  end if;

  -- Date de soumission : posée quand la mission atteint 100 %, effacée si elle est rouverte
  if new.progression >= 100 then
    new.soumise_le := coalesce(old.soumise_le, now());
  else
    new.soumise_le := null;
  end if;
  return new;
end
$$;

-- Actualisation en direct
do $$ begin
  alter publication supabase_realtime add table public.temps;
exception when duplicate_object or undefined_object then null;
end $$;

-- Temps total par jour et par mission (sans le détail par personne), pour le tableau de bord
create or replace function public.temps_par_jour(p_jours int default 56)
returns table (jour date, mission_id uuid, minutes bigint)
language sql stable security definer set search_path = public as
$$
  select (t.created_at at time zone 'Europe/Paris')::date, t.mission_id, sum(t.minutes)::bigint
  from temps t
  where est_actif() and t.created_at >= now() - make_interval(days => least(greatest(p_jours, 1), 400))
  group by 1, 2
$$;
revoke execute on function public.temps_par_jour(int) from public, anon;
grant execute on function public.temps_par_jour(int) to authenticated;

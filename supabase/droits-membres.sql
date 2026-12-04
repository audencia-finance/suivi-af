-- ---------------------------------------------------------------------
-- 17. PLUS D'AUTONOMIE POUR LES MEMBRES
--    - Missions : une personne assignée (ou l'auteur) modifie toute sa mission tant qu'elle n'est
--      pas validée : titre, description, type, pôle, dates, temps estimé et équipe.
--      La validation, la réouverture et la suppression restent aux responsables et aux admins.
--    - Profil : chaque membre renseigne lui-même son poste, son pôle et son sous-pôle.
--      Pour un responsable, le pôle et le sous-pôle fixent ce qu'il valide : ils restent réglés
--      par un administrateur (il peut changer son poste). Le rôle reste réservé aux administrateurs.
-- ---------------------------------------------------------------------

-- Participe à la mission (assigné ou auteur), sans passer par les règles d'accès
create or replace function public.participe(p_mission uuid)
returns boolean language sql stable security definer set search_path = public as
$$
  select exists (select 1 from missions m
                 where m.id = p_mission and est_actif()
                   and (m.cree_par = auth.uid()
                        or exists (select 1 from mission_membres mm where mm.mission_id = m.id and mm.profil_id = auth.uid())))
$$;
revoke execute on function public.participe(uuid) from public, anon;
grant execute on function public.participe(uuid) to authenticated;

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
    -- Membre : ses missions uniquement, tant qu'elles ne sont pas validées ; pas de validation
    if not (v_assigne or old.cree_par = v_uid) then
      raise exception 'Vous ne participez pas à cette mission.' using errcode = '42501';
    end if;
    if old.statut = 'validee' then
      raise exception 'Mission validée : seul un responsable peut la rouvrir.' using errcode = '42501';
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

-- Équipe d'une mission : modifiable aussi par les personnes assignées (mission non validée)
drop policy if exists mission_membres_ajout on public.mission_membres;
create policy mission_membres_ajout on public.mission_membres for insert to authenticated
  with check (exists (select 1 from public.missions m
                      where m.id = mission_id
                        and (peut_controler(m.pole, m.sous_pole)
                             or (m.statut <> 'validee' and public.participe(m.id)))));
drop policy if exists mission_membres_retrait on public.mission_membres;
create policy mission_membres_retrait on public.mission_membres for delete to authenticated
  using (exists (select 1 from public.missions m
                 where m.id = mission_id
                   and (peut_controler(m.pole, m.sous_pole)
                        or (m.statut <> 'validee' and public.participe(m.id)))));

-- Chaque membre renseigne son poste, son pôle et son sous-pôle
create or replace function public.modifier_mes_infos(p_poste text, p_pole text, p_sous_pole text)
returns void language plpgsql security definer set search_path = public as
$$
declare
  v_moi   profils%rowtype;
  v_poste text := nullif(trim(coalesce(p_poste, '')), '');
  v_pole  text := nullif(trim(coalesce(p_pole, '')), '');
  v_sous  text := nullif(trim(coalesce(p_sous_pole, '')), '');
  v_par   parametres%rowtype;
begin
  select * into v_moi from profils where id = auth.uid() and actif;
  if not found then
    raise exception 'Connexion requise.' using errcode = '42501';
  end if;
  if v_poste is not null and length(v_poste) > 80 then
    raise exception 'Poste trop long (80 caractères maximum).';
  end if;
  if v_moi.role = 'membre' then
    select * into v_par from parametres where id = 1;
    if v_pole is not null and not exists (select 1 from jsonb_array_elements_text(to_jsonb(v_par.poles)) x where x = v_pole) then
      raise exception 'Pôle inconnu : choisissez-le dans la liste.';
    end if;
    if v_sous is not null and not exists (select 1 from jsonb_array_elements_text(to_jsonb(v_par.sous_poles)) x where x = v_sous) then
      raise exception 'Sous-pôle inconnu : choisissez-le dans la liste.';
    end if;
    update profils set poste = v_poste, pole = v_pole, sous_pole = v_sous where id = v_moi.id;
  else
    -- Responsable ou admin : le périmètre (pôle, sous-pôle) n'est pas modifié ici
    update profils set poste = v_poste where id = v_moi.id;
  end if;
end
$$;
revoke execute on function public.modifier_mes_infos(text, text, text) from public, anon;
grant execute on function public.modifier_mes_infos(text, text, text) to authenticated;

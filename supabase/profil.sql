-- ---------------------------------------------------------------------
-- 12. MON PROFIL : chaque membre modifie ses propres informations
--    - prénom, nom, téléphone, photo : par le membre lui-même
--    - e-mail de connexion : par le membre, via la fonction Edge « modifier-email »
--    - poste, pôle, sous-pôle, rôle : par un administrateur (ils fixent les droits)
-- ---------------------------------------------------------------------

alter table public.profils add column if not exists telephone text
  check (telephone is null or length(telephone) between 6 and 30);
alter table public.profils add column if not exists photo text;   -- chemin dans le stockage « photos »

create or replace function public.modifier_mon_profil(p_prenom text, p_nom text, p_telephone text, p_photo text)
returns void language plpgsql security definer set search_path = public as
$$
declare
  v_uid uuid := auth.uid();
  v_tel text := nullif(trim(coalesce(p_telephone, '')), '');
  v_photo text := nullif(trim(coalesce(p_photo, '')), '');
begin
  if v_uid is null or not est_actif() then
    raise exception 'Connexion requise.' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_prenom, ''))) = 0 then
    raise exception 'Le prénom est obligatoire.';
  end if;
  if v_tel is not null and v_tel !~ '^[0-9 +().-]{6,30}$' then
    raise exception 'Numéro de téléphone invalide.';
  end if;
  -- La photo doit être rangée dans le dossier du membre
  if v_photo is not null and v_photo not like v_uid::text || '/%' then
    raise exception 'Photo invalide.' using errcode = '42501';
  end if;
  update profils
     set prenom = trim(p_prenom), nom = trim(coalesce(p_nom, '')), telephone = v_tel, photo = v_photo
   where id = v_uid;
end
$$;
revoke execute on function public.modifier_mon_profil(text, text, text, text) from public, anon;
grant execute on function public.modifier_mon_profil(text, text, text, text) to authenticated;

-- L'e-mail ne change que côté serveur (fonction Edge), jamais depuis le navigateur
create or replace function public.profils_garde() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  if tg_op = 'UPDATE' then
    if new.id <> old.id or (new.email <> old.email and auth.uid() is not null) then
      raise exception 'L''identifiant et l''e-mail d''un compte ne se modifient pas ici.';
    end if;
  end if;
  if exists (select 1 from profils)
     and not exists (select 1 from profils where role = 'admin' and actif) then
    raise exception 'Il doit rester au moins un administrateur actif.';
  end if;
  return null;
end
$$;

-- Photos de profil : espace privé, lisible par les membres actifs, chacun écrit dans son dossier
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('photos', 'photos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

    execute 'drop policy if exists photos_lecture on storage.objects';
    execute 'create policy photos_lecture on storage.objects for select to authenticated
             using (bucket_id = ''photos'' and public.est_actif())';
    execute 'drop policy if exists photos_depot on storage.objects';
    execute 'create policy photos_depot on storage.objects for insert to authenticated
             with check (bucket_id = ''photos'' and public.est_actif() and (storage.foldername(name))[1] = auth.uid()::text)';
    execute 'drop policy if exists photos_retrait on storage.objects';
    execute 'create policy photos_retrait on storage.objects for delete to authenticated
             using (bucket_id = ''photos'' and ((storage.foldername(name))[1] = auth.uid()::text or public.est_admin()))';
  end if;
end $$;

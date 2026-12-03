-- ---------------------------------------------------------------------
-- 16. DERNIÈRE ACTIVITÉ : pour que les administrateurs voient qui n'utilise pas le Desk
--    - l'application signale la présence du membre (au plus une écriture toutes les 5 minutes)
--    - « appli » indique si la dernière visite venait de l'application installée sur téléphone
--    - lecture : les administrateurs, et chacun pour sa propre ligne
-- ---------------------------------------------------------------------

create table if not exists public.activite (
  profil_id uuid primary key references public.profils (id) on delete cascade,
  vu_le     timestamptz not null default now(),
  appli     boolean not null default false
);
alter table public.activite enable row level security;
drop policy if exists activite_lecture on public.activite;
create policy activite_lecture on public.activite for select to authenticated
  using (profil_id = auth.uid() or est_admin());
revoke all on public.activite from anon, authenticated;
grant select on public.activite to authenticated;

create or replace function public.signaler_activite(p_appli boolean default false)
returns void language plpgsql security definer set search_path = public as
$$
begin
  if auth.uid() is null or not est_actif() then
    return;
  end if;
  insert into activite (profil_id, vu_le, appli) values (auth.uid(), now(), coalesce(p_appli, false))
  on conflict (profil_id) do update set vu_le = now(), appli = excluded.appli
   where activite.vu_le < now() - interval '5 minutes' or activite.appli is distinct from excluded.appli;
end
$$;
revoke execute on function public.signaler_activite(boolean) from public, anon;
grant execute on function public.signaler_activite(boolean) to authenticated;

-- Point de départ : dernière connexion connue
insert into public.activite (profil_id, vu_le)
select p.id, u.last_sign_in_at
from public.profils p join auth.users u on u.id = p.id
where u.last_sign_in_at is not null
on conflict (profil_id) do nothing;

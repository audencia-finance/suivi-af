-- ---------------------------------------------------------------------
-- 14. ALERTES PAR E-MAIL : récapitulatif quotidien envoyé par Gmail
--    - fonction Edge « alertes-email » (secrets GMAIL_USER et GMAIL_APP_PASSWORD)
--    - tâche programmée du lundi au vendredi ; l'envoi part à 8 h, heure de Paris
--    - interrupteur général dans les réglages (désactivé par défaut)
--    - chaque membre peut se désabonner dans Mon profil
-- ---------------------------------------------------------------------

create extension if not exists pg_cron;
create extension if not exists pg_net;

alter table public.profils add column if not exists alertes_email boolean not null default true;
alter table public.parametres add column if not exists alertes_email_actif boolean not null default false;

-- Clé partagée entre la tâche programmée et la fonction Edge (aucun accès depuis le navigateur)
create table if not exists public.alertes_config (
  id  int primary key default 1 check (id = 1),
  cle text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
insert into public.alertes_config (id) values (1) on conflict (id) do nothing;
alter table public.alertes_config enable row level security;
revoke all on public.alertes_config from anon, authenticated;

-- Journal des envois (lecture par les administrateurs)
create table if not exists public.alertes_envois (
  id         bigint generated always as identity primary key,
  profil_id  uuid references public.profils (id) on delete cascade,
  jour       date not null,
  mode       text not null check (mode in ('quotidien', 'essai', 'manuel')),
  nb         int  not null default 0,
  statut     text not null check (statut in ('envoye', 'erreur')),
  erreur     text,
  created_at timestamptz not null default now()
);
create index if not exists alertes_envois_jour_idx on public.alertes_envois (jour desc, profil_id);
alter table public.alertes_envois enable row level security;
drop policy if exists alertes_envois_lecture on public.alertes_envois;
create policy alertes_envois_lecture on public.alertes_envois for select to authenticated using (est_admin());
grant select on public.alertes_envois to authenticated;

-- Chaque membre règle ses propres alertes
create or replace function public.regler_mes_alertes(p_email boolean)
returns void language plpgsql security definer set search_path = public as
$$
begin
  if auth.uid() is null or not est_actif() then
    raise exception 'Connexion requise.' using errcode = '42501';
  end if;
  update profils set alertes_email = coalesce(p_email, true) where id = auth.uid();
end
$$;
revoke execute on function public.regler_mes_alertes(boolean) from public, anon;
grant execute on function public.regler_mes_alertes(boolean) to authenticated;

-- Tâche programmée : 6 h et 7 h UTC du lundi au vendredi ; la fonction n'envoie qu'à 8 h, heure de Paris
-- (couvre l'heure d'hiver et l'heure d'été). L'adresse est celle du projet AFC.
do $$
begin
  perform cron.unschedule('alertes-email-quotidien') where exists (select 1 from cron.job where jobname = 'alertes-email-quotidien');
  perform cron.schedule('alertes-email-quotidien', '0 6,7 * * 1-5', $job$
    select net.http_post(
      url := 'https://wtypymfojudqlfjrbzgi.supabase.co/functions/v1/alertes-email',
      headers := jsonb_build_object('Content-Type', 'application/json',
                                    'x-cle-cron', (select cle from public.alertes_config where id = 1)),
      body := '{"mode": "quotidien"}'::jsonb,
      timeout_milliseconds := 60000)
  $job$);
end $$;

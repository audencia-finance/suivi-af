-- ---------------------------------------------------------------------
-- 15. RÉCAPITULATIF HEBDOMADAIRE : la tâche programmée passe au vendredi
--    15 h et 16 h UTC ; la fonction « alertes-email » n'envoie qu'à 17 h, heure de Paris
--    (couvre l'heure d'hiver et l'heure d'été). Remplace la tâche quotidienne.
-- ---------------------------------------------------------------------

do $$
begin
  perform cron.unschedule('alertes-email-quotidien') where exists (select 1 from cron.job where jobname = 'alertes-email-quotidien');
  perform cron.unschedule('recap-email-hebdo') where exists (select 1 from cron.job where jobname = 'recap-email-hebdo');
  perform cron.schedule('recap-email-hebdo', '0 15,16 * * 5', $job$
    select net.http_post(
      url := 'https://wtypymfojudqlfjrbzgi.supabase.co/functions/v1/alertes-email',
      headers := jsonb_build_object('Content-Type', 'application/json',
                                    'x-cle-cron', (select cle from public.alertes_config where id = 1)),
      body := '{"mode": "quotidien"}'::jsonb,
      timeout_milliseconds := 60000)
  $job$);
end $$;

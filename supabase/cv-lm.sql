-- ---------------------------------------------------------------------
-- 18. CV & LETTRE DE MOTIVATION : deux modèles (Word ou PDF) déposés par un administrateur
--    (stockage « data-room », sous cv-lm/), téléchargeables par tous les membres
-- ---------------------------------------------------------------------

alter table public.parametres add column if not exists cv_chemin text;
alter table public.parametres add column if not exists cv_nom text
  check (cv_nom is null or lower(cv_nom) ~ '\.(pdf|docx?)$');
alter table public.parametres add column if not exists cv_taille bigint;
alter table public.parametres add column if not exists cv_maj timestamptz;
alter table public.parametres add column if not exists lm_chemin text;
alter table public.parametres add column if not exists lm_nom text
  check (lm_nom is null or lower(lm_nom) ~ '\.(pdf|docx?)$');
alter table public.parametres add column if not exists lm_taille bigint;
alter table public.parametres add column if not exists lm_maj timestamptz;

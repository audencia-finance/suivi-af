-- ---------------------------------------------------------------------
-- 13. GUIDE D'UTILISATION : un fichier Word ou PDF, déposé par un administrateur
--    (stockage « data-room », sous guide/), consultable par tous les membres
-- ---------------------------------------------------------------------

alter table public.parametres add column if not exists guide_chemin text;
alter table public.parametres add column if not exists guide_nom text
  check (guide_nom is null or lower(guide_nom) ~ '\.(pdf|docx?)$');
alter table public.parametres add column if not exists guide_taille bigint;
alter table public.parametres add column if not exists guide_maj timestamptz;

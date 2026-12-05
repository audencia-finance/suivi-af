# Le Desk

Le Desk est l'application web d'Audencia Finance pour le suivi des missions et projets de l'association : chaque membre met à jour son avancement, les responsables valident, tout le monde voit l'état d'ensemble.

- **Comptes individuels** : un compte par membre, créé sur invitation, avec un rôle (membre, responsable, administrateur).
- **Missions** : titre, type, pôle et sous-pôle, dates, une ou plusieurs personnes assignées.
- **Validation** : à 100 %, la mission part « à valider ». Seul un responsable du périmètre la valide ou la renvoie.
- **Rythme attendu** : linéaire entre le début et l'échéance (50 % à mi-parcours, 100 % à la fin). Chaque mission, membre et pôle est « au-dessus », « dans » ou « en dessous » du rythme.
- **Alertes** : échéance proche, retard sur le rythme, mission sans mise à jour, mission à valider.
- **Agenda** : calendrier des échéances, lien d'abonnement pour Google Agenda, export .ics.
- **Data Room** : fichiers (Excel, PDF…) et liens de documents en ligne, accessibles à tous les membres. Les responsables et les administrateurs déposent, remplacent et retirent.
- **Temps réel** : les changements apparaissent chez les autres sans recharger la page.

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html`, `styles.css`, `app.js` | L'application |
| `logo-af.png`, `favicon.png` | Emblème de l'association (logo AF et lauriers), en haute définition |
| `logo-af-complet.png` | Logo complet avec « Audencia Finance », pour les supports (guide, présentations) |
| `config.js` | Adresse et clé publique du projet Supabase (à remplir) |
| `vendor/supabase.js` | Bibliothèque Supabase (version figée) |
| `supabase/schema.sql` | Base de données : tables, règles de sécurité, agenda |
| `supabase/temps.sql` | Ajout du temps de travail à une base déjà installée (inclus dans `schema.sql`) |
| `supabase/profil.sql` | Ajout du profil (photo, téléphone, modification par le membre) à une base déjà installée (inclus dans `schema.sql`) |
| `supabase/cours.sql` | Ajout des cours Corporate et Market à une base déjà installée (inclus dans `schema.sql`) |
| `supabase/data-room.sql` | Ajout de la Data Room à une base déjà installée (inclus dans `schema.sql`) |
| `modele-membres.csv` | Modèle pour importer la liste des membres |
| `illustrations/` | Photos d'illustration de l'association (copiées du Google Drive), utilisées sur les couvertures des cours |
| `studio/` | Identité visuelle des réseaux sociaux : modèles de visuels (article, interview, événement, vidéo, story…) et générateur d'images. Mode d'emploi dans `studio/README.md` |

## Mise en ligne

### 1. Base de données (Supabase)

La base est déjà installée dans le projet Supabase **AFC** (région Europe) et `config.js` contient son adresse et sa clé publique. Il reste un réglage à faire à la main :

- Dans le tableau de bord Supabase du projet AFC, **Authentication > Sign In / Providers** : désactivez **Confirm email**.
  Le service d'e-mail intégré de Supabase est limité à 2 e-mails par heure, ce qui bloquerait l'inscription de 30 personnes. La sécurité de l'inscription repose sur le code d'invitation personnel.

Pour réinstaller la base ailleurs : créez un projet, collez `supabase/schema.sql` dans **SQL Editor**, cliquez sur **Run**, puis reportez l'adresse du projet et sa **Publishable key** dans `config.js` (jamais la clé « secret »).

### 2. Hébergement (GitHub Pages)

1. Créez un dépôt GitHub **public** (GitHub Pages est gratuit sur les dépôts publics) et déposez-y le contenu de ce dossier.
2. Dans **Settings > Pages** : source « Deploy from a branch », branche `main`, dossier `/ (root)`.
3. L'adresse du site s'affiche après une minute, sous la forme `https://<compte>.github.io/<depot>/`.
4. Dans Supabase, **Authentication > URL Configuration** : indiquez cette adresse comme **Site URL** (actuellement `https://audencia-finance.github.io/suivi-af/`) et ajoutez-la aussi dans **Redirect URLs** : c'est vers elle que mènent les liens de réinitialisation du mot de passe.

### 2 bis. Mot de passe oublié (sans envoi d'e-mail)

L'application n'envoie pas d'e-mail : c'est un administrateur qui crée le lien de réinitialisation et le transmet.

1. **Équipe**, ligne du membre, **Modifier**, puis **Créer un lien de réinitialisation**.
2. **Copier le message** et l'envoyer au membre (WhatsApp, e-mail…). Ne pas ouvrir le lien soi-même : il ne sert qu'une fois.
3. Le membre ouvre le lien (valable 1 heure), choisit son nouveau mot de passe et se retrouve connecté. Lien expiré ou déjà utilisé : en créer un nouveau.

Côté Supabase, cela repose sur :
- l'Edge Function `lien-mot-de-passe` (code dans `supabase/functions/lien-mot-de-passe/`), qui vérifie que l'appelant est un administrateur actif avant de créer le lien. Pour la redéployer : `supabase functions deploy lien-mot-de-passe --no-verify-jwt` (le jeton est vérifié dans la fonction) ;
- **Authentication > URL Configuration** : Site URL et Redirect URLs sur `https://audencia-finance.github.io/suivi-af/`.

### 3. Premier compte et invitations

1. Ouvrez le site, onglet **Première connexion**. **Le tout premier compte créé devient administrateur** : créez-le tout de suite après la mise en ligne.
2. Onglet **Équipe > Importer une liste** : collez la liste des membres (modèle : `modele-membres.csv`).
3. **Copier tous les messages en attente** : chaque message contient l'adresse du site, l'e-mail et le code personnel du membre. Envoyez à chacun le sien.
4. Chaque membre crée son compte avec son e-mail et son code. Son pôle, son poste et son rôle viennent de la liste.

### 4. Google Agenda

Onglet **Agenda** : copiez le lien d'abonnement, puis dans Google Agenda : « Autres agendas » > + > « À partir de l'URL ». Les échéances se mettent à jour seules, au rythme de Google (souvent quelques heures). Pour un rappel précis, chaque mission propose « Ajouter à Google Agenda ».

## Rôles

| Rôle | Peut |
|---|---|
| Membre | Voir tout. Mettre à jour l'avancement de ses missions, commenter, proposer une mission. |
| Responsable | En plus, dans son pôle (ou son seul sous-pôle s'il en a un) : créer, modifier, assigner, valider, renvoyer, supprimer. Il ne valide pas une mission qui lui est assignée. |
| Administrateur | Tout valider, gérer les comptes, les invitations et les réglages. |

Ces règles sont appliquées par la base de données elle-même : elles ne peuvent pas être contournées depuis le navigateur.

Après les élections, un administrateur change le poste et le rôle de chacun dans **Équipe > Modifier**, sans recréer de compte.

En haut de l'onglet **Équipe**, l'organigramme prend la forme d'une pyramide 3D qui tourne lentement (on la fait pivoter à la souris ou au doigt). Ses quatre niveaux viennent des profils : **Présidence** (poste « Président·e »), **Bureau** (« VP », « Vice-président·e », « Secrétaire », « Trésorier·e »), **Responsables de pôle** (rôle responsable ou poste « Responsable … ») et **Membres** (les autres). Un clic sur un niveau affiche ses personnes ; les membres sont regroupés par sous-pôle, avec le nombre de Market et de Corpo.

## Temps de travail

À chaque mise à jour d'avancement, le membre indique obligatoirement le temps passé depuis sa dernière mise à jour (heures et minutes). Le responsable peut fixer un temps estimé sur chaque mission (facultatif).

- **Tout le monde** voit le temps total de chaque mission, comparé au temps estimé, et le temps déclaré par pôle.
- **Chaque membre** voit le détail de son propre temps.
- **Le responsable du périmètre et les administrateurs** voient le détail par personne. Les administrateurs voient aussi le temps par membre sur le tableau de bord.

Ces règles sont appliquées par la base (`supabase/temps.sql`, inclus dans `schema.sql`).

## Réglages (administrateur)

Onglet **Équipe > Réglages** : nom de l'association, liste des pôles, sous-pôles et types de mission, tolérance autour du rythme (10 points par défaut), délais d'alerte.

## Data Room

- **Fichier** : une copie est conservée dans le stockage privé du projet Supabase (50 Mo par fichier, 1 Go au total sur l'offre gratuite). Pour le mettre à jour : télécharger, modifier, puis **Remplacer**.
- **Lien** : pour un classeur modifiable à plusieurs en temps réel, ajoutez le lien d'un document en ligne (Excel Online, Google Sheets). L'application garde le lien ; le document reste chez Microsoft ou Google, avec ses propres droits de partage.

## Mon profil

Accessible en cliquant sur son nom en bas du menu. Chaque membre y modifie :

- sa **photo** (recadrée en carré de 400 px, rangée dans l'espace privé « photos ») ;
- son **prénom**, son **nom** et son **téléphone** ;
- son **e-mail de connexion** (fonction Edge `modifier-email` : le changement est immédiat, sans e-mail de confirmation) ;
- son **mot de passe**.

Chaque membre renseigne lui-même son **poste**, son **pôle** et son **sous-pôle** dans **Mon profil** (un rappel s'affiche sur le tableau de bord tant qu'ils manquent). Le **rôle** reste réservé aux administrateurs ; pour un responsable, le pôle et le sous-pôle fixent les missions qu'il valide, ils sont donc réglés par un administrateur (dans Équipe, ou sur son propre profil). Photo, e-mail et téléphone sont visibles par les membres dans l'onglet Équipe.

Base : `supabase/profil.sql` (inclus dans `schema.sql`).

## Guide d'utilisation

Menu **Guide d'utilisation** (sous Cours) : un seul fichier, en **Word ou PDF**, que tous les membres ouvrent ou téléchargent. Un administrateur le dépose, le remplace ou le retire depuis la même page. Tant qu'aucun guide n'est déposé, la page indique qu'il sera bientôt disponible.

Base : `supabase/guide.sql` (colonnes ajoutées aux réglages, inclus dans `schema.sql`). Le fichier est rangé dans le stockage de la Data Room, sous `guide/`.

## Récapitulatif hebdomadaire par e-mail

Chaque vendredi à 17 h (heure de Paris), chaque membre qui a des missions en cours reçoit un e-mail « Récap' de la semaine » : ses missions en cours, avec leur statut (En retard / Dans les temps), le pôle, l'échéance, et l'avancement réalisé face à l'avancement attendu. Le ton est au tutoiement, avec la signature « La bise AF ».

- Envoi depuis le compte Gmail de l'association (mot de passe d'application), par la fonction Edge `alertes-email`. Identifiants : deux secrets Supabase, **Edge Functions > Secrets** : `GMAIL_USER` et `GMAIL_APP_PASSWORD`. Gmail limite l'envoi à 500 destinataires par jour.
- Mise en page : pré-header, bandeau photo (`email-fond.jpg`) avec l'emblème AF en blanc (`logo-af-blanc.png`), le titre « Bonjour {Prénom} ! » et le bouton « Ouvrir le Desk », corps blanc avec les missions, pied de page avec le lien de désinscription. Images chargées depuis le site en ligne ; sans photo, le bandeau reste bleu marine.
- Onglet **Alertes** (administrateurs) : aperçu des destinataires, e-mail de test, activation de l'envoi automatique, envoi immédiat. Personne ne reçoit deux récapitulatifs le même jour.
- **Mon profil** : chaque membre peut se désabonner.
- Tâche programmée `recap-email-hebdo` (pg_cron, le vendredi à 15 h et 16 h UTC ; la fonction n'envoie qu'à 17 h, heure de Paris).
- Passation : en cas de changement de compte Gmail, remplacer les deux secrets.

Base : `supabase/alertes.sql` puis `supabase/recap-hebdo.sql` (inclus dans `schema.sql`).

## Cours

Menu **Cours** (sous Data Room) : deux filières distinctes, **Cours Corporate** et **Cours Market**. Chaque cours a un numéro (Cours 1, 2, 3…), un titre, une description courte et un support en **PDF uniquement** (50 Mo maximum).

- Tous les membres consultent et ouvrent les cours.
- Les responsables et les administrateurs ajoutent, modifient, remplacent le PDF et retirent les cours.
- Chaque cours s'affiche comme une publication : une couverture portrait avec le titre exact du cours, la filière et le numéro, dans l'un des trois styles de la charte (bande, encart, photo). La photo vient des illustrations de l'association, dossier `illustrations/`, copiées depuis le Google Drive (« Photos illustrations ») : chaque cours prend la suivante dans l'ordre de dépôt et la garde. Pour ajouter une photo, déposez-la dans `illustrations/` et ajoutez-la à la liste `ILLUSTRATIONS` de `app.js`.

Base : `supabase/cours.sql` (inclus dans `schema.sql`). Les fichiers sont rangés dans le stockage de la Data Room, sous `cours/`.

## Limites connues

- **Alertes** : elles s'affichent dans l'application (onglet Alertes et pastille rouge) ; chaque vendredi, un récapitulatif de leurs missions en cours part par e-mail si l'envoi automatique est activé (voir « Récapitulatif hebdomadaire par e-mail »). Pas de SMS.
- **Mot de passe oublié** : pas d'e-mail automatique (pas de SMTP configuré). Le membre demande un lien à un administrateur (voir 2 bis).
- **Projet gratuit Supabase** : il peut être mis en pause après une période sans activité. Il se réactive depuis le tableau de bord Supabase.

## Application sur téléphone et ordinateur

Le Desk s'installe sur ordinateur (Chrome et Edge sous Windows ou Mac, Safari sous macOS 14 et plus) et sur l'écran d'accueil d'un téléphone, et s'ouvre alors dans sa propre fenêtre. Le lien **Installer l'application** du menu de gauche donne la consigne pour chaque navigateur ; Firefox ne permet pas l'installation sur ordinateur. Sur téléphone, il s'ouvre en plein écran, comme une application (manifeste `manifest.webmanifest`, icônes `icone-*.png`, service worker `sw.js`). Sur téléphone, un bandeau du tableau de bord explique comment faire (Android : bouton Installer ; iPhone : Safari, Partager, Sur l'écran d'accueil) ; on le retrouve dans **Mon profil**. Le service worker garde une copie de l'interface mais jamais les données.

## Activité des membres

Pour les administrateurs, l'onglet **Équipe** affiche le nombre de membres actifs sur 7 jours, ceux sans activité depuis 14 jours ou plus (avec un bouton pour les relancer par e-mail) et ceux qui ont installé l'application. Les tableaux par pôle ont une colonne **Dernière activité**. L'application signale la présence de chaque membre au plus toutes les 5 minutes (`supabase/activite.sql`) ; seuls les administrateurs voient l'activité des autres.

## Droits sur les missions

Une personne assignée à une mission (ou qui l'a créée) peut la **modifier entièrement** tant qu'elle n'est pas validée : titre, description, type, pôle, dates, temps estimé et équipe, en plus de l'avancement. La **validation**, la **réouverture** et la **suppression** restent aux responsables du pôle et aux administrateurs (`supabase/droits-membres.sql`).

## CV & lettre de motivation

Onglet **CV & LM** (sous Cours) : un modèle de CV et un modèle de lettre de motivation, en Word ou en PDF, déposés par un administrateur depuis cette page et téléchargeables par tous les membres (stockage `data-room`, sous `cv-lm/` ; `supabase/cv-lm.sql`).

# Studio : identité visuelle d'Audencia Finance sur les réseaux

Ce dossier produit les visuels de l'association pour LinkedIn, Instagram, Facebook et X : articles, interviews, événements, vidéos, stories, carrousels. Chaque visuel part d'un modèle unique, aux couleurs, polices et marges de la charte : deux personnes qui préparent un post obtiennent le même rendu.

![Aperçu des modèles](exemples/apercu-modeles.jpg)

La charte complète, avec couleurs, typographie, logos et exemples, est en ligne : [Charte graphique Audencia Finance](https://claude.ai/artifact/PGMQpZQ3VQAzUCKbxAGLuU).

## La charte en bref

| Élément | Règle |
|---|---|
| Couleur principale | Marine `#152F5A` (le bleu du logo) |
| Fond profond | Nuit `#0B1830` : voiles sur les photos, fonds sombres |
| Accent | Menthe `#7FE3B4`, **une seule couleur d'accent** : étiquettes, filets, chiffres clés, guillemets |
| Fond clair | Ivoire `#F6F3EC` : nominations, pages de carrousel |
| Texte secondaire | Brume `#C5D0E6` sur fond sombre, `#4A5878` sur fond clair |
| Titres | **Playfair Display** Bold, 80 à 100 px sur un post, interligne serré (1,06) |
| Surtitres, pied de page, nom de l'association | **Cinzel** SemiBold, capitales espacées (+0,2 em) |
| Texte courant, étiquettes, noms | **Outfit** Regular et SemiBold |
| Logo | Emblème AF en haut à gauche, suivi de « AUDENCIA FINANCE » en Cinzel, séparés par un filet vertical. Blanc sur photo ou fond sombre, marine sur fond clair. Jamais déformé, jamais recoloré autrement. |
| Photos | Plein cadre, légèrement teintées de marine, avec un voile nuit en bas pour lire le texte. Jamais de photo floue, pixelisée ou trouvée sans droits. |
| Marges | 76 px sur un post 1080 px. En story, rien d'important dans les 210 px du haut et les 290 px du bas (zones couvertes par Instagram). |
| Typographie française | Espace fine avant `: ; ! ? %`, guillemets « », pas de majuscules accentuées oubliées (É, À). Le générateur pose les espaces fines tout seul. |

Les trois polices sont gratuites (Google Fonts, licence libre) et disponibles telles quelles dans Canva.

## Modèles et formats

| Modèle | Usage | Formats |
|---|---|---|
| `article` | Actualité, analyse, article : photo plein cadre, étiquette, titre, chapô | post, carre, story, paysage, x |
| `interview` | Citation d'un intervenant avec son portrait | post, carre, story, paysage, x |
| `evenement` | Conférence, afterwork, atelier : date, lieu, inscription | post, carre, story, paysage, x |
| `video` | Miniature ou couverture de vidéo, bouton lecture | paysage, post, carre, story, x |
| `chiffre` | Un chiffre clé, sans photo | post, carre, story, paysage, x |
| `citation` | Citation sans photo | post, carre, story, paysage, x |
| `annonce` | Nomination, bienvenue, recrutement : portrait en arche, fond ivoire | post, carre, story, paysage, x |
| `liste` | Page intérieure de carrousel, points numérotés | post, carre |
| `fin` | Dernière page de carrousel, écran de fin de vidéo | post, carre, story, paysage, x |
| `bandeau` | Nom et fonction sur fond transparent, à poser sur une vidéo | paysage, story |
| `banniere` | Bannière LinkedIn | banniere |

| Format | Taille (px) | Où |
|---|---|---|
| `post` | 1080 × 1350 | LinkedIn, Instagram, Facebook (4:5, format par défaut : il prend le plus de place dans le fil) |
| `carre` | 1080 × 1080 | Instagram, Facebook, LinkedIn |
| `story` | 1080 × 1920 | Stories, Reels, TikTok |
| `paysage` | 1920 × 1080 | Miniature YouTube ou LinkedIn, vidéo, écran |
| `x` | 1600 × 900 | X / Twitter, aperçu de lien |
| `banniere` | 1584 × 396 | Bannière LinkedIn |

Un carrousel LinkedIn ou Instagram s'enchaîne ainsi : page 1 en `article` (avec « Faites défiler » en chapô), pages intérieures en `liste`, dernière page en `fin`. Pour LinkedIn, assembler les images en un PDF avant de publier.

### Champs

Communs : `fichier` (nom du fichier produit), `modele`, `format` ou `formats` (liste, pour décliner le même visuel), `photo` (chemin relatif au JSON), `photo_position` (cadrage, par ex. `"50% 20%"` pour remonter un visage), `photos_format` (cadrage différent par format, par ex. `{"story": "30% 50%"}`), `teinte` (0 à 0,4, teinte marine de la photo, 0,14 par défaut), `pied_gauche`, `pied_droite`, `rubrique_haut` (mot en haut à droite), `theme` (`clair` ou `sombre`), `lignes_titre`.

| Modèle | Champs propres |
|---|---|
| `article` | `etiquette` (ou `surtitre`), `titre`, `chapo` |
| `interview` | `citation` (sans guillemets), `nom`, `fonction`, `etiquette` (« Interview » par défaut) |
| `evenement` | `date` (`AAAA-MM-JJ`), `heure`, `surtitre`, `titre`, `lieu`, `intervenants`, `appel` |
| `video` | `titre`, `duree`, `chapo`, `etiquette` (« Vidéo » par défaut) |
| `chiffre` | `surtitre`, `chiffre`, `libelle`, `chapo` |
| `citation` | `citation`, `nom`, `fonction` |
| `annonce` | `surtitre` (« Nomination » par défaut), `nom`, `fonction`, `pole` |
| `liste` | `page` (« 2 / 5 »), `surtitre`, `titre`, `points` (liste ; `*texte*` met en gras) |
| `fin` | `titre`, `chapo` |
| `bandeau` | `nom`, `fonction` |
| `banniere` | `surtitre`, `titre`, `photo` |

Longueurs conseillées : titre de 40 à 70 caractères, chapô de 80 à 130, citation de 60 à 110. Au-delà, le générateur réduit la taille du texte, puis signale le visuel s'il ne tient toujours pas.

## Produire des visuels

### Avec Claude

Déposer les photos dans le Google Drive de l'association (voir plus bas), puis demander par exemple : « Fais le visuel LinkedIn et la story de la conférence du 14 janvier, photo *amphi-janvier.jpg* du dossier Événements. » Claude récupère la photo dans le Drive, écrit la commande JSON, génère les fichiers, vérifie le rendu et dépose les images dans `Communication / 04 Productions`.

### À la main

Il faut Node.js et Playwright (`npm install playwright` puis `npx playwright install chromium`).

```bash
node studio/generer.js studio/exemples/demo.json --planche
```

Les images arrivent dans le dossier `sortie` indiqué dans le JSON, avec une planche contact (`planche.png`) pour tout relire d'un coup. Une ligne `⚠` signale un texte trop long ou qui touche le logo. Ajouter `"type": "jpg"` dans le JSON pour des fichiers plus légers.

`exemples/demo.json` contient un exemple de chaque modèle : le copier et le modifier est le plus simple. Les textes, noms et portraits de la démonstration sont fictifs (photos libres de droits Pexels).

## Organisation du Google Drive

Dans le dossier partagé **AF (Audencia Finance)**, un dossier **Communication** :

```
Communication/
  01 Photos/
     Événements/        un sous-dossier par événement : AAAA-MM-JJ nom-court
     Membres/           portraits des membres, nommés prenom-nom.jpg
     Intervenants/      portraits fournis par les intervenants (avec leur accord)
     Banque d'images/   photos libres de droits téléchargées (marchés, villes, bureaux)
  02 Vidéos/
     Rushs/             fichiers bruts
     Montées/           vidéos finies
  03 Identité/          logos, polices, charte (ne pas modifier)
  04 Productions/       visuels publiés, rangés par mois : AAAA-MM
```

Règles de dépôt : photos en pleine résolution (au moins 1600 px sur le petit côté, jamais une capture d'écran de WhatsApp), noms de fichiers en minuscules sans accents, et pour chaque photo d'une personne, son accord pour la publication.

## Outils externes gratuits

| Besoin | Outil | Pourquoi celui-là |
|---|---|---|
| Retouche rapide par un membre, sans Claude | **Canva** (gratuit) | Les trois polices et les couleurs de la charte y sont disponibles. Reprendre les visuels de ce dossier comme référence et garder les mêmes positions. |
| Photos libres de droits | **Pexels**, **Unsplash** | Utilisation commerciale autorisée sans attribution, haute résolution. |
| Détourer un portrait | **remove.bg** ou l'outil de Canva | Pour un fond uni derrière un intervenant. |
| Retouche photo avancée | **Photopea** | Équivalent gratuit de Photoshop dans le navigateur. |
| Montage vidéo, sous-titres | **CapCut** (ordinateur) | Sous-titres automatiques en français, export 1080p. Poser le `bandeau` PNG au début de chaque prise de parole et l'écran `fin` en clôture. |
| Alléger une image | **Squoosh** | Compression sans perte visible si un fichier dépasse 5 Mo. |
| Assembler un carrousel LinkedIn | **ilovepdf** (JPG en PDF) | LinkedIn publie les carrousels sous forme de document PDF. |
| Programmer les publications | **Meta Business Suite** (Instagram, Facebook), programmation native de LinkedIn | Gratuits, publication à heure fixe. |

## Avant de publier

1. Le texte est relu (orthographe, noms propres, fonctions, dates, lieu).
2. La personne photographiée a donné son accord, et la photo est à l'association ou libre de droits.
3. Le visage n'est pas coupé par le texte (sinon ajuster `photo_position`).
4. Un seul visuel par idée, décliné dans les formats nécessaires (post et story pour un événement).
5. Le fichier est rangé dans `04 Productions/AAAA-MM`.

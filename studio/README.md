# Studio : identité visuelle d'Audencia Finance sur les réseaux

Ce dossier produit les visuels de l'association pour LinkedIn, Instagram, Facebook et X : articles, interviews, événements, vidéos, stories, carrousels. Chaque visuel part d'un modèle unique, aux couleurs, polices et marges de la charte : deux personnes qui préparent un post obtiennent le même rendu.

![Aperçu des modèles](exemples/apercu-modeles.jpg)

La charte complète, avec couleurs, typographie, logos et exemples, est en ligne : [Charte graphique Audencia Finance](https://claude.ai/artifact/PGMQpZQ3VQAzUCKbxAGLuU).

## La charte en bref

Le style s'inspire de la sobriété des fonds d'investissement : une seule famille de caractères géométrique en graisse fine, beaucoup d'air, un trait d'accent court sous le titre, des métadonnées en petites capitales. Les couleurs restent celles de l'association.

| Élément | Règle |
|---|---|
| Couleur principale | Marine `#152F5A` (le bleu du logo) |
| Fond profond | Nuit `#0B1830` : voiles sur les photos, fonds sombres |
| Accent | Glacier `#D6EBFE`, un bleu très pâle, **une seule couleur d'accent** : trait sous le titre, catégorie, liens et flèches, bouton lecture, chiffre clé. Sur fond clair, il est remplacé par le marine vif `#1F4488` |
| Fond clair | Ivoire `#F6F3EC` : nominations, pages de carrousel |
| Texte secondaire | Brume `#C5D0E6` sur fond sombre, `#4A5878` sur fond clair |
| Police | **Jost**, et elle seule. Gratuite (Google Fonts), dessinée d'après Futura |
| Titres | Jost Light (300), 76 à 96 px sur un post, interligne 1,1. Phrases courtes d'affiche (bannière, page de fin) en capitales espacées de 0,07 em |
| Trait d'accent | 150 × 7 px en glacier, 34 px sous le titre : la signature de chaque visuel |
| Métadonnées | Au-dessus du titre, en capitales Jost Medium espacées de 0,14 em : `CATÉGORIE │ PRÉCISION`, la catégorie en glacier, la précision en gris-bleu (ardoise `#9BA9C7`) |
| Liens et boutons | « LIRE L'ANALYSE → » en capitales glacier ; bouton blanc rectangulaire à liseré marine vif à gauche, avec flèche |
| Étiquettes | Mots-clés encadrés d'un filet blanc fin (`#Corporate`, `#Market`) |
| Filigrane | Un grand mot en capitales, presque transparent, derrière un chiffre clé |
| Logo | Emblème AF en haut à gauche, suivi de « AUDENCIA FINANCE » en capitales très espacées (0,32 em). Blanc sur photo ou fond sombre, marine sur fond clair. Jamais déformé, jamais recoloré autrement |
| Photos | Plein cadre, légèrement teintées de marine, avec un voile nuit en bas pour lire le texte. Portraits de nomination en rectangle, liseré marine vif en haut |
| Marges | 80 px sur un post 1080 px. En story, rien d'important dans les 210 px du haut et les 290 px du bas (zones couvertes par Instagram) |
| Typographie française | Espace fine avant `: ; ! ? %`, guillemets « », majuscules accentuées (É, À). Le générateur pose les espaces fines tout seul |

## Modèles et formats

| Modèle | Usage | Formats |
|---|---|---|
| `article` | Actualité, analyse, article : photo plein cadre, étiquette, titre, chapô | post, carre, story, paysage, x |
| `interview` | Citation d'un intervenant avec son portrait | post, carre, story, paysage, x |
| `evenement` | Conférence, afterwork, atelier : date, lieu, inscription | post, carre, story, paysage, x |
| `video` | Miniature ou couverture de vidéo, bouton lecture | paysage, post, carre, story, x |
| `chiffre` | Un chiffre clé, sans photo | post, carre, story, paysage, x |
| `citation` | Citation sans photo | post, carre, story, paysage, x |
| `annonce` | Nomination, bienvenue, recrutement : portrait à liseré marine vif, fond ivoire | post, carre, story, paysage, x |
| `liste` | Page intérieure de carrousel, points numérotés | post, carre |
| `fin` | Dernière page de carrousel, écran de fin de vidéo | post, carre, story, paysage, x |
| `bandeau` | Nom et fonction sur fond transparent, à poser sur une vidéo | paysage, story |
| `banniere` | Bannière LinkedIn | banniere |
| `couverture` | Couverture de publication : rapport, brochure, guide, support de cours. Quatre styles : `bande` (fond marine, filet glacier en haut, photo sur la moitié basse), `uni` (fond marine, marque en bas), `encart` (fond ivoire, photo en encart, liseré marine vif à droite), `photo` (plein cadre, titre en capitales) | a4, post |
| `rubrique` | Illustration (encre et lavis par défaut, ou au trait) et cartouche marine en bas à gauche (emblème AF, catégorie, titre, trait glacier) : en-tête de rubrique, thème, page du site, bannière | paysage, x, banniere, post, carre, story, a4 |

| Format | Taille (px) | Où |
|---|---|---|
| `post` | 1080 × 1350 | LinkedIn, Instagram, Facebook (4:5, format par défaut : il prend le plus de place dans le fil) |
| `carre` | 1080 × 1080 | Instagram, Facebook, LinkedIn |
| `story` | 1080 × 1920 | Stories, Reels, TikTok |
| `paysage` | 1920 × 1080 | Miniature YouTube ou LinkedIn, vidéo, écran |
| `x` | 1600 × 900 | X / Twitter, aperçu de lien |
| `banniere` | 1584 × 396 | Bannière LinkedIn |
| `a4` | 1240 × 1754 | Couverture de document A4 (PDF, 150 dpi) : à placer en première page du PDF |

Un carrousel LinkedIn ou Instagram s'enchaîne ainsi : page 1 en `article` (avec « Faites défiler » en `appel`), pages intérieures en `liste`, dernière page en `fin`. Pour LinkedIn, assembler les images en un PDF avant de publier.

### Champs

Communs : `fichier` (nom du fichier produit), `modele`, `format` ou `formats` (liste, pour décliner le même visuel), `photo` (chemin relatif au JSON), `photo_position` (cadrage, par ex. `"50% 20%"` pour remonter un visage), `photos_format` (cadrage différent par format, par ex. `{"story": "30% 50%"}`), `teinte` (0 à 0,4, teinte marine de la photo, 0,16 par défaut), `etiquette` (catégorie, en glacier) et `info` (précision après le « | »), `capitales` (`true` : titre en capitales espacées), `pied_gauche`, `pied_droite`, `rubrique_haut` (mot en haut à droite), `theme` (`clair` ou `sombre`), `lignes_titre`.

| Modèle | Champs propres |
|---|---|
| `article` | `titre`, `chapo`, `appel` (lien fléché, par ex. « Lire l'analyse »), `etiquettes` (liste de mots-clés encadrés) |
| `interview` | `citation` (sans guillemets), `nom`, `fonction` ; catégorie « Interview » par défaut |
| `evenement` | `date` (`AAAA-MM-JJ`), `heure`, `titre`, `lieu`, `intervenants`, `appel` (bouton) |
| `video` | `titre`, `duree`, `chapo`, `appel` ; catégorie « Vidéo » par défaut |
| `chiffre` | `chiffre`, `libelle`, `chapo`, `filigrane` (grand mot en fond) |
| `citation` | `citation`, `nom`, `fonction` |
| `annonce` | `nom`, `fonction`, `pole` ; catégorie « Nomination » par défaut (ou « Bienvenue », « Recrutement ») |
| `liste` | `page` (« 2 / 5 »), `titre`, `points` (liste ; `*texte*` met en gras) |
| `fin` | `titre`, `chapo`, `etiquettes` |
| `bandeau` | `nom`, `fonction` |
| `banniere` | `titre`, `photo` |
| `rubrique` | `titre` (court : quelques mots), `etiquette` et `info` (facultatifs, au-dessus du titre), `illustration` : `{ "scene": "entretien" }` à l'encre (par défaut) ou `{ "style": "trait", "scene": "nantes", "graine": 2 }` au trait (voir les deux sections « Illustrations ») |
| `couverture` | `style` (`bande`, `uni`, `encart`, `photo`), `titre`, `sous_titre` (en italique), `collection` (en haut à droite, par ex. « Rapport annuel 2026 », « Cours Corporate · 03 »), `date` (texte libre, par ex. « Juin 2026 »), `photo` |

Longueurs conseillées : titre de 40 à 70 caractères, chapô de 80 à 130, citation de 60 à 110. Au-delà, le générateur réduit la taille du texte, puis signale le visuel s'il ne tient toujours pas.

## Produire des visuels

### Avec Claude

Déposer les photos dans le Google Drive de l'association (voir plus bas), puis demander par exemple : « Fais le visuel LinkedIn et la story de la conférence du 14 janvier, photo *amphi-janvier.jpg*. » Claude récupère la photo dans le Drive, écrit la commande JSON, génère les fichiers, vérifie le rendu et dépose les images dans le dossier « Visuels terminés » du Drive.

### À la main

Il faut Node.js et Playwright (`npm install playwright` puis `npx playwright install chromium`).

```bash
node studio/generer.js studio/exemples/demo.json --planche
```

Les images arrivent dans le dossier `sortie` indiqué dans le JSON, avec une planche contact (`planche.png`) pour tout relire d'un coup. Une ligne `⚠` signale un texte trop long ou qui touche le logo. Ajouter `"type": "jpg"` dans le JSON pour des fichiers plus légers.

`exemples/demo.json` contient un exemple de chaque modèle : le copier et le modifier est le plus simple. Les textes, noms et portraits de la démonstration sont fictifs (photos libres de droits Pexels).

## Illustrations à l'encre et au lavis (style par défaut)

Pour les rubriques, les pages du site et les visuels sans photo, le style par défaut est un dessin à l'encre et au lavis : des personnages corporate élancés, hommes et femmes, cernés d'un trait d'encre nuit, colorés en aplats de lavis bleus de la charte sur papier ivoire, posés sur une ombre au sol, dans des décors dessinés de la même main. Le dessin est fait par le code (`encre.js`) : aucune image n'est générée par une IA, et les personnages sont propres à l'AF.

| Élément | Règle |
|---|---|
| Encre | Nuit `#0B1830`, trait légèrement irrégulier, comme à la plume |
| Lavis | Marine vif `#1F4488`, marine vif éclairci `#6D8FCA`, glacier soutenu `#C3D8F3` (vestes, pantalons, jupes, écrans, décors). L'aplat déborde un peu du trait, avec un grain de papier |
| Fond | Ivoire `#F6F3EC`, comme du papier |
| Personnages | Costumes et tailleurs d'aujourd'hui, silhouettes élancées, visages de profil, sobres |
| Gestes | Jamais de bras levé ni tendu vers le haut, qui pourrait évoquer un salut politique : pour montrer, le coude est plié, la main à hauteur de poitrine, l'index vers l'objet |

Chaque personnage se compose : homme (cravate ou col ouvert, barbe), femme en jupe ou en pantalon ; coiffure (hommes : court, raie, gris, boucles, dégarni ; femmes : carré, queue de cheval, chignon, cheveux longs, gris) ; couleur de veste et de bas ; geste (main tendue, poignée de main, tablette, téléphone, café, ordinateur, dossier, montrer, main dans la poche) ; porte-documents ou non.

| Plan | Cadre | Personnages |
|---|---|---|
| `entretien` | Bureau, fenêtre sur la ville | Une analyste à la tablette, un banquier au porte-documents |
| `accord` | Bureau, fenêtre, plante | Poignée de main : un banquier grisonnant, une associée en pantalon |
| `marches` | Salle de marchés, bureau et écrans de cours | Une trader au téléphone, un collègue qui montre la courbe |
| `conference` | Chevalet à graphique, suspension | Un intervenant barbu qui présente |
| `afterwork` | Table haute, suspensions | Une femme et un homme, café à la main |
| `quais` | Quais de Loire, cathédrale et grue au loin | Un banquier au café, une femme au téléphone |
| `etudiants` | Façade de l'école, arbre | Une étudiante à l'ordinateur, un étudiant au dossier |
| `quartier` | Quartier d'affaires, tours, arbre | Une banquière en chignon, café et porte-documents |
| `lecture` | Bureau, fenêtre, plante | Un lecteur du journal financier, un banquier qui passe |
| `equipe` | Sans décor | Quatre membres, hommes et femmes : bureau, équipe, recrutement |
| `banquier`, `analyste`, `lecteur` | Sans décor | Un personnage seul |

Dans la commande : `"illustration": { "scene": "accord", "graine": 3 }`. La `graine` fait varier les détails (ville dans la fenêtre, tours, feuillage, petites inclinaisons). `position` place le groupe (`droite` par défaut en largeur, pour laisser la place au cartouche ; `centre` en hauteur ; `gauche`). Les noms des plans à l'encre ne reprennent pas ceux des scènes au trait (`campus`, `ville`… restent au trait).

## Illustrations au trait

Second style, à demander avec `"style": "trait"` (ou en nommant une scène au trait) : des illustrations au trait : tours de bureaux faites de tirets, arbres en festons, personnages dessinés d'un trait continu, petits points d'accent. Le dessin est vectoriel et fait par le code (`illustrations.js`) : aucune image n'est générée par une IA, et les couleurs sont toujours celles de la charte.

| Élément | Règle |
|---|---|
| Traits | Marine vif `#1F4488` (trait principal) et ardoise `#9BA9C7` (trait secondaire), bouts arrondis, légèrement tremblés comme à la main |
| Points d'accent | Marine `#152F5A`, dans les rangées de fenêtres, les feuillages et les vêtements |
| Fond | Blanc, ivoire (`variante: "ivoire"`) ou nuit (`variante: "sombre"` : traits glacier, points blancs, cartouche ivoire) |
| Cartouche | Bloc marine détaché des bords (marge blanche autour), emblème et « AUDENCIA FINANCE » en tête, catégorie, titre en Jost Light, trait glacier : les codes des autres visuels de l'AF. Sa largeur suit le titre |

| Scène | Contenu |
|---|---|
| `ville` | Quartier d'affaires : tours, arbres, passants |
| `campus` | École : grand bâtiment à baies et entrée en arc, arbres, étudiants |
| `bourse` | Tours et courbe de cours qui monte (souvent sans personnages : `"personnes": "aucune"`) |
| `reunion` | Groupe de personnages au premier plan devant les tours |
| `nantes` | Quais de Loire : cathédrale à deux tours, grue de quai, tour, immeubles à mansardes, vaguelettes |
| `amphi` | Conférence : intervenant au pupitre, écran avec graphique, public vu de dos |

Un style de dessin (trait, encre et lavis) est libre, mais une œuvre ou une identité ne se copient pas : ne pas reprendre la mise en page, le cartouche ni les illustrations d'un autre acteur (fonds, banque, école). Les scènes `nantes` et `amphi` et le cartouche aux codes de l'AF sont là pour que les visuels restent propres à l'association.

Options : `graine` (un nombre : la même graine redonne exactement le même dessin, une autre graine donne une autre ville), `personnes` (`droite` par défaut, `gauche`, `centre`, `aucune`), `nombre` (de personnages), `variante`.

Pour choisir, générer une série de graines et garder celle qui convient au sujet :

```bash
node studio/illustrer.js --scene ville --serie 8 --format paysage
node studio/illustrer.js --style encre --scene equipe --format post
```

La commande écrit chaque illustration seule (sans texte) en PNG et en SVG, et une planche de choix. Les SVG se redimensionnent sans perte (site, impression). Pour une taille libre : `--taille 2400x900`.

## Charte en PDF et kit pour Claude

La charte existe en document A4 paysage, à présenter au bureau ou à joindre à un projet Claude : principes, couleurs, typographie, logo et cartouche, illustrations, modèles, formats, et la façon de travailler avec Claude. Elle se reconstruit à partir du Studio, donc elle suit chaque évolution :

```bash
node studio/charte/charte.js                 # studio/charte/sortie/charte-identite-af.pdf
```

Pour que chaque membre de l'AF qui utilise Claude produise des visuels conformes, le Studio s'exporte en kit (une skill Claude) :

```bash
node studio/kit/exporter.js --pdf            # studio/kit/sortie/identite-af.zip, charte PDF incluse
```

Le kit contient `SKILL.md` (le mode d'emploi pour Claude : quand l'utiliser, comment écrire une commande, les règles à ne jamais enfreindre), `charte.md` (les règles de ce README) et une copie du Studio. Installation :

- **Claude (web, application)** : Paramètres → Fonctionnalités → Skills, importer `identite-af.zip` ; l'exécution de code doit être activée. Pour toute l'organisation, un administrateur peut le partager s'il dispose de cette option.
- **Claude Code** : décompresser le dossier `identite-af` dans `~/.claude/skills/` (pour soi) ou dans `.claude/skills/` d'un projet (pour l'équipe).

Le texte du mode d'emploi est dans `studio/kit/SKILL.md` : le modifier là, puis reconstruire le kit et le redistribuer.

## Organisation du Google Drive

Les ressources sont dans le dossier partagé **AF (Audencia Finance) / Documentation autres** :

```
Documentation autres/
  Charte graphique/                 aperçu des modèles, documents de la charte
  Logo AF/                          logo d'origine et ses variantes (emblème et complet, blanc et marine)
  Logo entreprises/                 logos des entreprises citées dans les publications
     Fonds d'investissement/        Blackstone, KKR, Apollo, EQT, TPG…
     Banques/                       BNP Paribas, J.P. Morgan, Goldman Sachs…
     Conseil M&A et restructuration/  Rothschild & Co, Lazard, Evercore…
     Audit et Transaction Services/ Big Four, Eight Advisory, Mazars…
     Entreprises/                   LVMH, Airbus, TotalEnergies…
  Photos illustration (Humain)/     portraits de dirigeants pour illustrer les publications
  Photos illustrations batiment, extérieur, intérieur, autres.../  bâtiments, bureaux, salles, scènes d'affaires
  Visuels terminés/                 visuels prêts à publier, un sous-dossier par publication
                                    (par ex. « 2027-01-14 Conférence banques centrales »)
```

Les dossiers de photos d'illustration s'enrichissent au fil du temps. Ils servent de réserve : la photo d'un visuel, d'une couverture ou d'une page du Desk est choisie par une personne, qui vérifie qu'elle correspond au sujet. Rien n'est attribué automatiquement.

Règles de dépôt : photos en pleine résolution (au moins 1600 px sur le petit côté, jamais une capture d'écran ni une photo passée par WhatsApp), et pour chaque photo d'une personne, l'accord de la personne ou une photo libre de droits. Une citation attribuée à une personne réelle doit être exacte et sourcée.

## Outils externes gratuits

| Besoin | Outil | Pourquoi celui-là |
|---|---|---|
| Retouche rapide par un membre, sans Claude | **Canva** (gratuit) | Saisir les couleurs de la charte, choisir Jost si Canva la propose, et reprendre les visuels de ce dossier comme référence. Jost est aussi à installer gratuitement sur son ordinateur depuis Google Fonts (Word, PowerPoint). |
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
5. Le fichier final est rangé dans le Drive, dossier « Visuels terminés ».

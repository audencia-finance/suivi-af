---
name: identite-af
description: Identité visuelle d'Audencia Finance (AF), association étudiante de finance d'Audencia, Nantes. À utiliser pour tout visuel, document ou support de l'AF : posts LinkedIn ou Instagram, stories, carrousels, bannières, couvertures de rapport ou de cours, en-têtes de rubrique et pages du site, illustrations, présentations ou documents à mettre aux couleurs de l'AF. Contient la charte (couleurs, police Jost, logo, cartouche), le Studio qui génère les visuels à partir d'une commande JSON, et les illustrations à l'encre et au lavis propres à l'AF.
---

# Identité visuelle d'Audencia Finance

Ce kit permet à n'importe quel membre de l'AF de produire, avec Claude, des visuels conformes à la charte. Tout est dans ce dossier : la charte (`charte.md`), le Studio (`studio/`) et son mode d'emploi détaillé (`studio/README.md`).

## Avant tout

1. Lire `charte.md` (règles courtes) ; ouvrir `studio/README.md` pour les champs de chaque modèle.
2. Identifier le support : visuel de réseau social, couverture, rubrique du site, ou document / présentation.
3. Si une information manque pour un visuel (date, lieu, titre exact, nom et fonction d'une personne), la demander plutôt que l'inventer. Ne jamais inventer une citation attribuée à une personne réelle.

## Produire des visuels avec le Studio

Le Studio génère des PNG à partir d'une commande JSON. Il faut Node.js et Playwright (navigateur Chromium).

```bash
cd <dossier de ce kit>
node -e "require('playwright')" || (npm install playwright && npx playwright install chromium)
node studio/generer.js commande.json --planche
```

La commande JSON (chemins de photos relatifs au fichier JSON) :

```json
{ "sortie": "sorties/2027-01-conference",
  "visuels": [
    { "fichier": "conf-bce", "modele": "evenement", "formats": ["post", "story"],
      "photo": "photos/amphi.jpg", "date": "2027-01-14", "heure": "18 h 30",
      "titre": "Banques centrales : quel cap pour 2027 ?", "lieu": "Audencia, amphi B" },
    { "fichier": "rubrique-carrieres", "modele": "rubrique", "formats": ["paysage", "post"],
      "etiquette": "Carrières", "titre": "Banque d'affaires",
      "illustration": { "scene": "accord", "graine": 3 } }
  ] }
```

- Modèles : `article`, `interview`, `evenement`, `video`, `chiffre`, `citation`, `annonce`, `liste`, `fin`, `bandeau`, `banniere`, `couverture`, `rubrique`. Formats : `post` (1080 × 1350, par défaut), `carre`, `story`, `paysage`, `x`, `banniere`, `a4`. `node studio/generer.js` sans argument les liste.
- `studio/exemples/demo.json` contient un exemple de chaque modèle : partir de là.
- Après la génération, **ouvrir `planche.png` et la regarder** : texte coupé, visage caché, ligne `⚠` dans la sortie (texte trop long, contact avec le logo). Corriger la commande et régénérer.
- Livrer les fichiers PNG à la personne ; le rangement dans le Drive de l'AF (dossier « Visuels terminés ») est fait par elle ou par Claude s'il a accès au Drive.

### Illustrations (sans photo)

Le style par défaut est l'encre et le lavis : personnages corporate, hommes et femmes, dessinés par le code (`studio/encre.js`). Plans : `entretien`, `accord`, `marches`, `conference`, `afterwork`, `quais` (Nantes), `etudiants`, `quartier`, `lecture`, `equipe`, et `banquier`, `analyste`, `lecteur` seuls. Style au trait pour les panoramas : `"style": "trait"`, scènes `ville`, `campus`, `bourse`, `reunion`, `nantes`, `amphi`.

```bash
node studio/illustrer.js --style encre --scene afterwork --format post      # PNG + SVG, sans texte
```

Sans navigateur, une illustration s'obtient en SVG avec Node seul :

```bash
node -e "process.stdout.write(require('./studio/encre.js').dessiner({scene:'accord',largeur:1600,hauteur:900,graine:3}))" > accord.svg
```

## Sans Studio (présentation, document, page web)

Quand le support n'est pas un visuel du Studio (présentation PowerPoint, document Word, page HTML, PDF), ou que Node et le navigateur ne sont pas disponibles, appliquer la charte à la main :

- Police **Jost** seule (fichiers dans `studio/polices/`, ou Google Fonts) ; titres en Light 300, texte en Regular 400, métadonnées en Medium 500 capitales espacées.
- Couleurs : marine `#152F5A`, nuit `#0B1830`, marine vif `#1F4488`, glacier `#D6EBFE` (seul accent, sur fond sombre), ivoire `#F6F3EC`, ardoise `#9BA9C7`, texte `#14264A`.
- Un trait d'accent court sous chaque titre ; le cartouche marine (emblème, catégorie | précision, titre Light, trait glacier) pour les pages de titre et les intercalaires.
- Logos dans `studio/logos/` : blanc sur fond sombre, marine sur fond clair.
- Pour un rapport ou une présentation en A4 paysage : en-tête avec le titre du document et les sections, titre de page en marine, colonne d'énoncé (grande phrase, mots forts en marine vif) et colonne de points séparés de filets pointillés, pages de section illustrées avec le cartouche. `charte/charte.js` en est un exemple complet.

## Règles à ne jamais enfreindre

- **Aucune image générée par une IA**, et aucune photo trouvée sur Internet sans droits. Photos de l'association (avec l'accord des personnes) ou libres de droits.
- **Les photos sont choisies par une personne**, qui vérifie qu'elles correspondent au sujet : proposer, ne jamais attribuer d'office.
- **Pas de bras levé** ni tendu vers le haut sur un personnage : il peut évoquer un salut politique. Pour montrer : coude plié, main à hauteur de poitrine.
- **Ne pas copier l'identité d'un autre acteur** (fonds, banque, école) : sa mise en page, son cartouche, ses illustrations. On reprend une technique, jamais une œuvre.
- Le logo AF n'est jamais déformé ni recoloré autrement qu'en blanc ou en marine.
- Typographie française : espace fine avant `: ; ! ? %`, guillemets « », majuscules accentuées.
- Le Desk (outil interne de l'AF) garde sa propre interface : cette charte vaut pour la communication publique (site, réseaux, publications, présentations).

## Avant de rendre un visuel

Rappeler à la personne de relire : orthographe, noms propres, fonctions, dates, lieu ; accord de la personne photographiée ; visage non coupé par le texte.

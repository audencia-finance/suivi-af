#!/usr/bin/env node
/* Studio Audencia Finance : charte de l'identité visuelle en PDF (A4 paysage).

   Utilisation :
     node studio/charte/charte.js                 → studio/charte/sortie/charte-identite-af.pdf
     node studio/charte/charte.js --sortie dossier

   Le document est construit à partir des fichiers du Studio : couleurs, modèles, formats, illustrations
   à l'encre (dessinées par encre.js) et visuels d'exemple (rendus de exemples/demo.json, régénérés
   s'ils manquent). Mise en page d'un rapport d'activité : en-tête avec le titre du document et les
   sections, titre de page, colonne d'énoncé et colonne de points, pages de section illustrées. */
"use strict";
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");

const STUDIO = path.resolve(__dirname, "..");
const encre = require(path.join(STUDIO, "encre.js"));
const { FORMATS, MODELES } = require(path.join(STUDIO, "modeles.js"));

const args = process.argv.slice(2);
const iSortie = args.indexOf("--sortie");
const SORTIE = path.resolve(iSortie >= 0 ? args[iSortie + 1] : path.join(__dirname, "sortie"));
const RENDUS = path.join(STUDIO, "exemples", "rendus");
const EDITION = "Décembre 2026";
const url = (p) => pathToFileURL(p).href;

// Typographie française : espace fine insécable avant : ; ! ? % » et après «
const fr = (s) => s.replace(/ ([:;!?%»])/g, " $1").replace(/« /g, "« ");

// Images : notées pendant la construction, puis converties en JPEG (un SVG à filtres ou un gros PNG
// alourdiraient le PDF de dizaines de mégaoctets). illu() : illustration à l'encre ; image() : fichier.
const images = [];
function illu(scene, l, h, o = {}) {
  const svg = encre.dessiner(Object.assign({ scene, largeur: l, hauteur: h, graine: 3 }, o));
  const aff = o.aff || l;   // largeur d'affichage, pour la conversion
  images.push({ src: "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64"), l: aff, h: Math.round(h * aff / l) });
  return `@@IMAGE${images.length - 1}@@`;
}
function image(fichier, l) {
  images.push({ src: "data:image/png;base64," + fs.readFileSync(fichier).toString("base64"), l });
  return `@@IMAGE${images.length - 1}@@`;
}
async function convertir(navigateur) {
  const p = await navigateur.newPage({ deviceScaleFactor: 2 });
  const sorties = [];
  for (const im of images) {
    await p.setContent(`<html><body style="margin:0"><img id="i" src="${im.src}" style="display:block;width:${im.l}px${im.h ? `;height:${im.h}px` : ""}"></body></html>`);
    await p.waitForFunction(() => document.getElementById("i").complete);
    const jpg = await p.locator("#i").screenshot({ type: "jpeg", quality: 80 });
    sorties.push("data:image/jpeg;base64," + jpg.toString("base64"));
  }
  await p.close();
  return sorties;
}

// ---------- sections et sommaire ----------
const SECTIONS = [
  { id: "identite", nom: "L'identité", couleur: "#1f4488" },
  { id: "illustrations", nom: "Illustrations", couleur: "#152f5a" },
  { id: "modeles", nom: "Modèles", couleur: "#6d8fca" },
  { id: "claude", nom: "Travailler avec Claude", couleur: "#0b1830" },
];

let numero = 0;
const pages = [];
const sommaire = {};   // titre → numéro de page

function entete(section) {
  const nav = SECTIONS.map((s) => `<span class="${s.id === section ? "actif" : ""}">${s.nom}</span>`).join("");
  return `<header class="entete">
    <div class="doc">Audencia Finance<br>Charte de l'identité visuelle</div>
    <nav>${nav}</nav>
    <div class="marque"><img src="${url(path.join(STUDIO, "logos/af-marine.png"))}"><span>Audencia<br>Finance</span></div>
  </header>`;
}
const pied = (n, clair) => `<footer class="pied${clair ? " clair" : ""}"><span>Audencia Finance · Identité visuelle · ${EDITION}</span><b>${n}</b></footer>`;

function page(section, titre, sousTitre, corps, opt = {}) {
  numero++;
  if (opt.sommaire !== false && titre) sommaire[opt.cle || titre] = numero;
  pages.push(`<section class="page">${entete(section)}
    ${titre ? `<h1>${titre}</h1>${sousTitre ? `<div class="sous">${sousTitre}</div>` : ""}` : ""}
    <div class="corps">${corps}</div>${pied(numero)}</section>`);
}

// Page de section : illustration pleine page et cartouche de l'AF
function intercalaire(section, scene, accroche) {
  numero++;
  const s = SECTIONS.find((x) => x.id === section);
  sommaire["§" + section] = numero;
  pages.push(`<section class="page intercalaire">
    <img class="fond" src="${illu(scene, 1123, 794, { zone: 0.92, position: "droite" })}">
    <div class="cartouche">
      <div class="marque-c"><img src="${url(path.join(STUDIO, "logos/af-blanc.png"))}"><span>Audencia Finance</span></div>
      <div class="meta">Identité visuelle <i>|</i> ${String(SECTIONS.indexOf(s) + 1).padStart(2, "0")}</div>
      <div class="titre">${s.nom}</div>
      <div class="trait"></div>
      <p>${accroche}</p>
    </div>${pied(numero, true)}</section>`);
}

// Colonne d'énoncé (grande phrase, mots forts en marine vif) et colonne de points
const enonce = (html) => `<div class="enonce">${html}</div>`;
const points = (liste) => `<ul class="points">${liste.map((p) => `<li>${p}</li>`).join("")}</ul>`;
const deux = (gauche, droite, cls = "") => `<div class="deux ${cls}"><div class="g">${gauche}</div><div class="d">${droite}</div></div>`;

// ---------- les visuels d'exemple ----------
function rendus() {
  const attendus = ["article-post.png", "evenement-post.png", "chiffre-post.png", "rubrique-encre-paysage.png"];
  if (!attendus.every((f) => fs.existsSync(path.join(RENDUS, f)))) {
    console.log("… rendu des exemples (exemples/demo.json)");
    const r = spawnSync(process.execPath, [path.join(STUDIO, "generer.js"), path.join(STUDIO, "exemples/demo.json")], { stdio: "inherit" });
    if (r.status !== 0) throw new Error("Échec du rendu des exemples");
  }
  return (f, l = 520) => image(path.join(RENDUS, f), l);
}

function construire() {
  const R = rendus();

  // 1. Couverture
  numero++;
  pages.push(`<section class="page couverture">
    <img class="fond" src="${illu("equipe", 1123, 794, { zone: 0.94, position: "droite", graine: 8 })}">
    <div class="cartouche grand">
      <div class="marque-c"><img src="${url(path.join(STUDIO, "logos/af-blanc.png"))}"><span>Audencia Finance</span></div>
      <div class="meta">Charte graphique <i>|</i> ${EDITION}</div>
      <div class="titre">L'identité visuelle<br>d'Audencia Finance</div>
      <div class="trait"></div>
      <p>Couleurs, typographie, illustrations, modèles de visuels, et comment travailler avec Claude</p>
    </div></section>`);

  // 2. À propos du document
  page(null, "", "", `<div class="apropos">
    <h3>À qui s'adresse ce document</h3>
    <p>Aux membres du bureau et des pôles d'Audencia Finance qui préparent un visuel, une publication, une page du site ou une présentation. Il fixe les règles communes pour que deux personnes obtiennent le même rendu, et explique comment les produire, à la main ou avec Claude.</p>
    <h3>Ce qu'il couvre, et ce qu'il ne couvre pas</h3>
    <p>L'identité de la communication publique : site, réseaux sociaux, publications, supports de présentation. Le Desk, l'outil interne de l'association, garde sa propre interface.</p>
    <h3>Droits</h3>
    <p>Les illustrations sont dessinées par le code du Studio : aucune n'est générée par une intelligence artificielle, et aucune ne reprend l'œuvre ou l'identité d'un autre acteur. La police Jost est sous licence libre (SIL Open Font License). Les photos sont celles de l'association, avec l'accord des personnes, ou libres de droits. Le logo AF ne se modifie pas.</p>
    <h3>Version</h3>
    <p>Édition de ${EDITION.toLowerCase()}. Document généré par <code>studio/charte/charte.js</code> : il se met à jour avec le Studio.</p>
  </div>`, { sommaire: false });

  // 3. Sommaire (rempli à la fin, quand les numéros sont connus)
  numero++;
  const iSommaire = pages.length;
  pages.push(null);

  // ---------- L'identité ----------
  page("identite", "Les principes", "Ce que l'AF montre d'elle-même",
    deux(enonce(`L'AF s'exprime comme <b>un fonds d'investissement</b> : sobre, précise, et proche de ses membres`),
      points([
        "<b>Une seule police</b>, Jost, en graisse fine pour les titres : de l'air, peu de mots, des phrases d'affiche.",
        "<b>Les bleus de l'association</b> : marine du logo, nuit pour les fonds, glacier comme unique accent.",
        "<b>Un trait d'accent court</b> sous chaque titre : la signature de tous les visuels.",
        "<b>Des illustrations à l'encre et au lavis</b> dessinées pour l'AF, des photos choisies par une personne : jamais d'image générée par une IA.",
        "<b>Des modèles plutôt que des maquettes</b> : chaque visuel part d'un modèle du Studio, décliné dans tous les formats.",
        "<b>Une identité qui nous appartient</b> : on s'inspire d'une technique, jamais de la mise en page ou des illustrations d'un autre acteur.",
      ])));

  intercalaire("identite", "accord", "Couleurs, police, logo et cartouche : les quatre éléments à respecter sur tout support.");

  const nuancier = [
    ["Marine", "#152F5A", "Couleur principale, le bleu du logo. Cartouches, titres sur fond clair.", "#fff"],
    ["Nuit", "#0B1830", "Fonds profonds, voiles sur les photos, trait d'encre des illustrations.", "#fff"],
    ["Marine vif", "#1F4488", "Accent sur fond clair, liens, chiffres, lavis des vestes.", "#fff"],
    ["Glacier", "#D6EBFE", "L'accent unique sur fond sombre : trait sous le titre, catégorie, flèches.", "#152f5a"],
    ["Ivoire", "#F6F3EC", "Fond clair, papier des illustrations à l'encre.", "#152f5a"],
    ["Ardoise", "#9BA9C7", "Précision des métadonnées, après la barre « | ».", "#152f5a"],
    ["Brume", "#C5D0E6", "Texte secondaire sur fond sombre.", "#152f5a"],
    ["Encre", "#14264A", "Texte courant sur fond clair (#4A5878 pour le secondaire).", "#fff"],
  ];
  page("identite", "Les couleurs", "Les bleus de l'association | Une seule couleur d'accent",
    `<div class="nuancier">${nuancier.map(([n, h, r, t]) => `<div class="teinte"><div class="pastille" style="background:${h};color:${t}"><b>${n}</b><span>${h}</span></div><p>${r}</p></div>`).join("")}</div>
    <p class="note">Règle : une seule couleur d'accent par visuel. Glacier sur fond sombre, marine vif sur fond clair. Pas de rouge, de vert ni d'orange, sauf dans un graphique de données où une hausse et une baisse doivent se distinguer.</p>`);

  page("identite", "La typographie", "Jost, et elle seule",
    deux(`<div class="specimen">
        <div class="s1">Aa</div>
        <div class="s2">Jost Light 300 · Regular 400 · Medium 500</div>
        <div class="s3">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz<br>0123456789 € % « » É À Ç</div>
        <p class="petit">Police géométrique dessinée d'après Futura, gratuite (Google Fonts), fournie avec le Studio.</p>
      </div>`,
      `<table class="hierarchie">
        <tr><td class="ex meta-ex">CORPORATE <i>|</i> DÉCEMBRE 2026</td><td>Métadonnées : Medium, capitales espacées de 0,14 em, catégorie puis précision</td></tr>
        <tr><td class="ex titre-ex">Fusions & acquisitions</td><td>Titre : Light, interligne 1,1, 76 à 96 px sur un post</td></tr>
        <tr><td class="ex trait-ex"><span></span></td><td>Trait d'accent : 150 × 7 px, 34 px sous le titre</td></tr>
        <tr><td class="ex chapo-ex">Ce que l'année a changé pour les banques d'affaires.</td><td>Chapô : Regular, 80 à 130 caractères</td></tr>
        <tr><td class="ex lien-ex">LIRE L'ANALYSE →</td><td>Lien : capitales, flèche, en couleur d'accent</td></tr>
        <tr><td class="ex affiche-ex">À BIENTÔT</td><td>Phrase d'affiche : capitales espacées de 0,07 em</td></tr>
      </table>
      <p class="note">Typographie française : espace fine avant : ; ! ? %, guillemets « », majuscules accentuées. Le Studio pose les espaces fines tout seul.</p>`));

  page("identite", "Le logo et le cartouche", "La marque | Le bloc titre des rubriques",
    deux(`<div class="logos">
        <div class="l sombre"><img src="${url(path.join(STUDIO, "logos/af-complet-blanc.png"))}"></div>
        <div class="l clair"><img src="${url(path.join(STUDIO, "logos/af-complet-marine.png"))}"></div>
      </div>
      ${points([
        "Blanc sur photo ou fond sombre, marine sur fond clair. Jamais déformé, jamais recoloré autrement, jamais sur un fond chargé sans voile.",
        "Sur les visuels : l'emblème en haut à gauche, suivi de « AUDENCIA FINANCE » en capitales espacées de 0,32 em.",
      ])}`,
      `<div class="anatomie">
        <div class="cartouche demo">
          <div class="marque-c"><img src="${url(path.join(STUDIO, "logos/af-blanc.png"))}"><span>Audencia Finance</span></div>
          <div class="meta">Corporate <i>|</i> Analyse</div>
          <div class="titre">Fusions & acquisitions</div>
          <div class="trait"></div>
        </div>
        <ol class="legende">
          <li>Emblème et nom de l'association</li>
          <li>Catégorie en glacier, précision en ardoise</li>
          <li>Titre en Jost Light, quelques mots</li>
          <li>Trait glacier : la signature</li>
        </ol>
      </div>
      <p class="note">Le cartouche marine se pose en bas à gauche des rubriques, des pages du site et des intercalaires, comme dans ce document. Sa largeur suit le texte.</p>`));

  // ---------- Illustrations ----------
  intercalaire("illustrations", "quais", "Des personnages dessinés pour l'AF, à l'encre et au lavis, dans les décors de la finance et de Nantes.");

  page("illustrations", "L'encre et le lavis", "Le style par défaut des illustrations",
    deux(enonce(`Des personnages <b>corporate et élancés</b>, cernés d'un trait d'encre, colorés de <b>lavis bleus</b> sur papier ivoire`)
      + points([
        "Encre nuit #0B1830, trait légèrement irrégulier, comme à la plume.",
        "Lavis marine vif, marine éclairci et glacier soutenu ; l'aplat déborde un peu du trait, avec un grain de papier.",
        "Hommes et femmes, tenues d'aujourd'hui, visages de profil, sobres. Une ombre au sol pose le groupe.",
        "Dessin vectoriel fait par le code : il se redimensionne sans perte, du post au panneau imprimé.",
      ]),
      `<img class="grande-illu" src="${illu("marches", 1000, 760, { zone: 1, position: "centre", graine: 4, aff: 620 })}">`, "illu-droite"));

  const plans = ["entretien", "accord", "marches", "conference", "afterwork", "quais", "etudiants", "quartier", "lecture", "equipe"];
  page("illustrations", "Les plans", "Dix scènes, hommes et femmes, dans les cadres de l'association",
    `<div class="grille-plans">${plans.map((p) => `<figure><img src="${illu(p, 600, 600, { zone: 1, position: "centre", aff: 300 })}"><figcaption><b>${p}</b>${encre.SCENES[p].split(" : ")[0].replace(/^./, (c) => c)}</figcaption></figure>`).join("")}</div>
    <p class="note">Dans une commande : <code>"illustration": { "scene": "afterwork", "graine": 3 }</code>. La graine fait varier les détails ; la même graine redonne exactement le même dessin.</p>`);

  page("illustrations", "Les règles", "Ce qu'on fait, ce qu'on évite",
    `<div class="regles">
      <div><h3 class="oui">À faire</h3>${points([
        "Choisir un plan qui correspond au sujet : marchés pour une analyse, accord pour une opération, quais pour Nantes.",
        "Pour montrer quelque chose : coude plié, main à hauteur de poitrine, index vers l'objet.",
        "Laisser la gauche libre au cartouche dans les formats en largeur (c'est le réglage par défaut).",
        "Faire choisir chaque photo par une personne, qui vérifie qu'elle correspond au sujet.",
        "Garder un équilibre entre hommes et femmes sur l'ensemble des visuels.",
      ])}</div>
      <div><h3 class="non">À éviter</h3>${points([
        "Un bras levé ou tendu vers le haut : il peut évoquer un salut politique.",
        "Reprendre la mise en page, le cartouche ou les illustrations d'un autre acteur (fonds, banque, école) : un style est libre, une identité ne l'est pas.",
        "Une image générée par une IA, ou une photo trouvée sur Internet sans droits.",
        "Des accessoires d'époque ou décalés (chapeaux, animaux) : l'AF reste contemporaine et professionnelle.",
        "Une photo attribuée automatiquement à un sujet sans relecture humaine.",
      ])}</div>
    </div>`);

  page("illustrations", "Le trait", "Second style, pour les panoramas",
    deux(enonce(`Pour les <b>panoramas</b> (ville, Nantes, amphithéâtre), un dessin au trait de tirets et de festons`)
      + points([
        "Traits marine vif et ardoise, bouts arrondis, légèrement tremblés comme à la main.",
        "Scènes : ville, campus, bourse, réunion, nantes, amphi. Variantes claire, ivoire et sombre.",
        "À demander avec <code>\"style\": \"trait\"</code> ; l'encre reste le style par défaut.",
      ]),
      `<div class="paire"><img src="${R("rubrique-nantes-paysage.png")}"><img src="${R("rubrique-conferences-banniere.png")}"></div>`, "illu-droite"));

  // ---------- Modèles ----------
  intercalaire("modeles", "conference", "Treize modèles déclinés dans sept formats : un visuel part toujours d'un modèle.");

  page("modeles", "Les modèles en chiffres", "Le Studio de visuels",
    deux(`<div class="chiffres">
        <div><b>${Object.keys(MODELES).length}</b><span>modèles de visuels : article, événement, interview, chiffre clé, couverture, rubrique…</span></div>
        <div><b>${Object.keys(FORMATS).length}</b><span>formats, du post Instagram à la couverture A4</span></div>
        <div><b>${plans.length}</b><span>plans illustrés à l'encre, et six panoramas au trait</span></div>
      </div>`,
      `<table class="tableau">${Object.entries(MODELES).map(([k, m]) => `<tr><td><code>${k}</code></td><td>${m.role}</td></tr>`).join("")}</table>`));

  page("modeles", "Les formats", "Une taille par usage",
    deux(`<table class="tableau grand formats">${Object.entries(FORMATS).map(([k, f]) => `<tr><td><code>${k}</code></td><td class="num">${f.l} × ${f.h}</td><td>${f.usage}</td></tr>`).join("")}</table>`,
      points([
        "<b>Post (4:5)</b> par défaut sur LinkedIn et Instagram : il prend le plus de place dans le fil.",
        "<b>Story</b> : rien d'important dans les 210 px du haut et les 290 px du bas, couverts par Instagram.",
        "<b>Carrousel</b> : page 1 en <code>article</code>, pages intérieures en <code>liste</code>, dernière page en <code>fin</code> ; assembler en PDF pour LinkedIn.",
        "<b>Un seul visuel par idée</b>, décliné dans les formats nécessaires (post et story pour un événement).",
      ]), "large"));

  page("modeles", "Exemples", "Rendus du Studio, textes et portraits fictifs",
    `<div class="exemples"><img src="${R("article-post.png", 300)}"><img src="${R("evenement-post.png", 300)}"><img src="${R("chiffre-post.png", 300)}"><div class="col"><img src="${R("rubrique-encre-paysage.png")}"><img src="${R("rubrique-quais-paysage.png")}"></div></div>`);

  // ---------- Claude ----------
  intercalaire("claude", "etudiants", "Le kit « Identité AF » donne à Claude la charte, les modèles et les illustrations : chacun produit des visuels conformes.");

  page("claude", "Le kit Identité AF", "Une compétence (skill) à installer dans Claude",
    deux(enonce(`Avec le kit, <b>chaque membre</b> demande un visuel à Claude et obtient <b>le même rendu</b> que le bureau`),
      points([
        "<b>Ce qu'il contient</b> : les règles de cette charte, le Studio (modèles, illustrations, police, logos) et un mode d'emploi pour Claude.",
        "<b>Claude sur le web ou l'application</b> : Paramètres, Fonctionnalités, Skills, puis importer le fichier <code>identite-af.zip</code>. L'exécution de code doit être activée.",
        "<b>Claude Code</b> : décompresser le dossier <code>identite-af</code> dans <code>~/.claude/skills/</code> (pour soi) ou dans <code>.claude/skills/</code> d'un projet (pour l'équipe).",
        "<b>Un projet Claude partagé</b> : y joindre ce PDF comme connaissance, pour les présentations et les documents rédigés.",
        "<b>Mise à jour</b> : le kit se reconstruit depuis le Studio (<code>node studio/kit/exporter.js</code>) ; redistribuer le zip après chaque évolution de la charte.",
      ])));

  page("claude", "Demander un visuel", "Exemples de demandes, et la relecture avant publication",
    deux(`<div class="demandes">
        <p>« Fais le post LinkedIn et la story de la conférence du 14 janvier sur les banques centrales, amphi B, 18 h 30. »</p>
        <p>« Prépare l'en-tête de la rubrique Carrières du site, avec le plan accord. »</p>
        <p>« Un carrousel de 5 pages qui résume la revue des marchés de décembre. »</p>
        <p>« Mets cette présentation aux couleurs de l'AF : Jost, marine, trait glacier. »</p>
      </div>`,
      `<h3 class="h-col">Ce que fait Claude</h3>${points([
        "Il écrit la commande du Studio, génère les fichiers, vérifie la planche contact et signale un texte trop long.",
        "Sans navigateur pour produire les images, il applique la charte à la main : HTML, présentation, document.",
      ])}
      <h3 class="h-col">Avant de publier</h3>${points([
        "Le texte est relu : orthographe, noms propres, fonctions, dates, lieu.",
        "La photo est choisie par une personne ; la personne photographiée a donné son accord.",
        "Le visuel est rangé dans le Drive, dossier « Visuels terminés ».",
      ])}`));

  // Quatrième de couverture
  numero++;
  pages.push(`<section class="page dos">
    <img src="${url(path.join(STUDIO, "logos/af-complet-blanc.png"))}">
    <div class="trait"></div>
    <p>Charte de l'identité visuelle · ${EDITION}</p>
  </section>`);

  // Sommaire
  const lien = (cle, nom, fort) => `<div class="ligne${fort ? " fort" : ""}"><span>${nom}</span><b>${sommaire[cle] || ""}</b></div>`;
  const contenu = {
    identite: ["Les principes", "Les couleurs", "La typographie", "Le logo et le cartouche"],
    illustrations: ["L'encre et le lavis", "Les plans", "Les règles", "Le trait"],
    modeles: ["Les modèles en chiffres", "Les formats", "Exemples"],
    claude: ["Le kit Identité AF", "Demander un visuel"],
  };
  pages[iSommaire] = `<section class="page">${entete(null)}<h1>Au sommaire</h1>
    <div class="corps"><div class="sommaire">${SECTIONS.map((s) => `<div class="colonne">
      <div class="tete" style="color:${s.couleur};border-color:${s.couleur}"><span>${s.nom}</span><b>${sommaire["§" + s.id]}</b></div>
      ${contenu[s.id].map((t) => lien(t, t)).join("")}</div>`).join("")}</div></div>${pied(3)}</section>`;
}

const CSS = `
@import url("${url(path.join(STUDIO, "polices.css"))}");
@page { size: 297mm 210mm; margin: 0; }
:root { --nuit:#0b1830; --marine:#152f5a; --vif:#1f4488; --glacier:#d6ebfe; --ivoire:#f6f3ec; --ardoise:#9ba9c7; --brume:#c5d0e6; --encre:#14264a; --encre2:#4a5878; }
* { box-sizing:border-box; margin:0; padding:0; }
body { font-family:"Jost", sans-serif; color:var(--encre); -webkit-print-color-adjust:exact; print-color-adjust:exact; font-variant-numeric:lining-nums; }
.page { width:297mm; height:210mm; position:relative; overflow:hidden; page-break-after:always; background:#fff; padding:0 14mm; }
code { font-family:"Jost"; font-weight:500; color:var(--vif); background:#eef3fb; padding:0 1.2mm; border-radius:0.6mm; }

.entete { display:grid; grid-template-columns:62mm 1fr auto; align-items:start; gap:8mm; padding-top:10mm; padding-bottom:5mm; border-top:0.3mm solid var(--marine); margin-top:0; border-bottom:0.3mm dotted var(--ardoise); }
.entete .doc { font-size:8.5pt; line-height:1.3; color:var(--encre2); padding-top:2mm; }
.entete nav { display:flex; gap:9mm; padding-top:2mm; font-size:8.5pt; }
.entete nav span { color:var(--encre2); text-decoration:underline; text-underline-offset:1mm; text-decoration-color:var(--ardoise); }
.entete nav span.actif { color:var(--vif); font-weight:600; text-decoration-color:var(--vif); }
.entete .marque { display:flex; align-items:center; gap:2.5mm; padding-top:1mm; }
.entete .marque img { height:10mm; }
.entete .marque span { font-size:7pt; letter-spacing:0.28em; text-transform:uppercase; color:var(--marine); line-height:1.35; font-weight:500; }
h1 { font-size:25pt; font-weight:500; color:var(--marine); margin-top:6mm; letter-spacing:-0.005em; }
.sous { font-size:15pt; font-weight:300; color:var(--encre2); margin-top:1mm; }
.corps { position:absolute; left:14mm; right:14mm; top:58mm; bottom:19mm; }
.pied { position:absolute; left:14mm; right:14mm; bottom:8mm; border-top:0.3mm solid var(--marine); padding-top:1.6mm; display:flex; justify-content:space-between; font-size:7.5pt; color:var(--vif); }
.pied b { font-size:12pt; font-weight:600; }
.pied.clair { color:var(--marine); border-color:var(--marine); }

.deux { display:grid; grid-template-columns:82mm 1fr; gap:9mm; height:100%; }
.deux.illu-droite { grid-template-columns:110mm 1fr; }
.deux.large { grid-template-columns:150mm 1fr; }
.formats td:last-child { width:auto; }
.enonce { font-size:22pt; font-weight:300; line-height:1.22; color:var(--encre2); border-top:0.3mm dotted var(--ardoise); padding-top:3mm; margin-bottom:4mm; }
.enonce b { color:var(--vif); font-weight:500; }
.points { list-style:none; border-top:0.3mm dotted var(--ardoise); }
.points li { position:relative; padding:1.9mm 0 1.9mm 4.5mm; border-bottom:0.3mm dotted var(--ardoise); font-size:10.5pt; line-height:1.38; }
.points li::before { content:"›"; position:absolute; left:0.5mm; top:1.6mm; color:var(--vif); font-weight:600; }
.points b { color:var(--marine); font-weight:600; }
.note { margin-top:4mm; font-size:9pt; color:var(--encre2); line-height:1.4; }
.petit { font-size:9pt; color:var(--encre2); margin-top:3mm; line-height:1.4; }
.h-col { font-size:11pt; font-weight:600; color:var(--vif); text-transform:uppercase; letter-spacing:0.08em; margin:0 0 2mm; }
.h-col + .points { margin-bottom:5mm; }

/* intercalaires et couverture */
.intercalaire, .couverture { padding:0; background:var(--ivoire); }
.fond { position:absolute; inset:0; width:100%; height:100%; }
.cartouche { position:absolute; left:14mm; bottom:26mm; background:var(--marine); color:#fff; padding:9mm 12mm 10mm 10mm; max-width:132mm; box-shadow:0 0 0 3mm #fff; }
.cartouche.grand { max-width:150mm; bottom:24mm; }
.cartouche .marque-c { display:flex; align-items:center; gap:3mm; margin-bottom:6mm; }
.cartouche .marque-c img { height:8mm; }
.cartouche .marque-c span { font-size:7pt; letter-spacing:0.32em; text-transform:uppercase; }
.cartouche .meta { font-size:8pt; font-weight:500; letter-spacing:0.14em; text-transform:uppercase; color:var(--glacier); }
.cartouche .meta i { font-style:normal; color:var(--ardoise); padding:0 1.5mm; }
.cartouche .titre { font-size:30pt; font-weight:300; line-height:1.1; margin-top:2.5mm; }
.cartouche.grand .titre { font-size:34pt; }
.cartouche .trait { width:22mm; height:1.1mm; background:var(--glacier); margin-top:5mm; }
.cartouche p { font-size:10.5pt; font-weight:300; color:var(--brume); margin-top:5mm; line-height:1.4; max-width:110mm; }

/* à propos */
.apropos { position:absolute; bottom:0; width:190mm; font-size:8.8pt; line-height:1.45; color:var(--encre2); }
.apropos h3 { font-size:9pt; color:var(--marine); font-weight:600; margin:3.5mm 0 0.8mm; }

/* sommaire */
.sommaire { display:grid; grid-template-columns:repeat(4, 1fr); gap:7mm; }
.colonne .tete { min-height:13mm; align-items:flex-end; display:flex; justify-content:space-between; font-size:12pt; font-weight:600; text-transform:uppercase; letter-spacing:0.04em; border-bottom:0.4mm dotted; padding-bottom:2mm; margin-bottom:1mm; }
.colonne .ligne { display:flex; justify-content:space-between; font-size:10pt; text-transform:uppercase; letter-spacing:0.03em; color:var(--encre2); padding:2.2mm 0; border-bottom:0.3mm dotted var(--ardoise); }
.colonne .ligne b { color:var(--encre); font-weight:500; }
.colonne + .colonne { border-left:0.3mm dotted var(--ardoise); padding-left:7mm; }

/* couleurs */
.nuancier { display:grid; grid-template-columns:repeat(4, 1fr); gap:5mm 6mm; }
.teinte .pastille { height:30mm; padding:3mm; display:flex; flex-direction:column; justify-content:flex-end; border:0.2mm solid rgba(20,38,74,0.12); }
.teinte .pastille b { font-size:12pt; font-weight:500; }
.teinte .pastille span { font-size:9pt; letter-spacing:0.06em; }
.teinte p { font-size:8.6pt; line-height:1.35; color:var(--encre2); margin-top:1.8mm; }

/* typographie */
.specimen .s1 { font-size:96pt; font-weight:300; color:var(--marine); line-height:1; }
.specimen .s2 { font-size:11pt; color:var(--vif); font-weight:500; margin-top:2mm; }
.specimen .s3 { font-size:12pt; font-weight:400; line-height:1.5; margin-top:4mm; letter-spacing:0.02em; }
.hierarchie { width:100%; border-collapse:collapse; }
.hierarchie td { border-bottom:0.3mm dotted var(--ardoise); padding:2.4mm 2mm; font-size:9.5pt; color:var(--encre2); vertical-align:middle; }
.hierarchie td.ex { width:92mm; color:var(--marine); }
.meta-ex { font-size:9pt !important; font-weight:500; letter-spacing:0.14em; color:var(--vif) !important; } .meta-ex i { font-style:normal; color:var(--ardoise); padding:0 1mm; }
.titre-ex { font-size:22pt !important; font-weight:300; }
.trait-ex span { display:block; width:22mm; height:1.1mm; background:var(--vif); }
.chapo-ex { font-size:11pt !important; }
.lien-ex { font-size:9.5pt !important; font-weight:500; letter-spacing:0.12em; color:var(--vif) !important; }
.affiche-ex { font-size:16pt !important; font-weight:400; letter-spacing:0.07em; }

/* logo */
.logos { display:grid; grid-template-columns:1fr 1fr; gap:4mm; margin-bottom:5mm; }
.logos .l { height:46mm; display:flex; align-items:center; justify-content:center; }
.logos .l img { height:36mm; }
.logos .sombre { background:var(--marine); } .logos .clair { background:var(--ivoire); }
.anatomie { display:flex; gap:8mm; align-items:center; background:var(--ivoire); padding:8mm; }
.cartouche.demo { position:relative; left:auto; bottom:auto; max-width:none; box-shadow:none; padding:7mm 10mm 8mm 8mm; }
.cartouche.demo .titre { font-size:22pt; }
.legende { font-size:9.5pt; line-height:1.4; color:var(--encre2); padding-left:5mm; }
.legende li { margin:1.6mm 0; }

/* illustrations */
.grande-illu { width:100%; height:100%; object-fit:contain; background:var(--ivoire); }
.grille-plans { display:grid; grid-template-columns:repeat(5, 1fr); gap:3mm 4mm; }
.grille-plans figure img { width:100%; aspect-ratio:1; display:block; }
.grille-plans figcaption { font-size:7.6pt; line-height:1.3; color:var(--encre2); margin-top:1mm; height:7mm; overflow:hidden; }
.grille-plans figcaption b { color:var(--vif); font-weight:600; margin-right:1.5mm; }
.grille-plans + .note { margin-top:1mm; }
.regles { display:grid; grid-template-columns:1fr 1fr; gap:10mm; }
.regles h3 { font-size:12pt; font-weight:600; text-transform:uppercase; letter-spacing:0.08em; margin-bottom:2mm; }
.regles .oui { color:var(--vif); } .regles .non { color:var(--marine); }
.regles div:last-child .points li::before { content:"×"; }
.paire { display:flex; flex-direction:column; gap:5mm; }
.paire img { width:100%; display:block; border:0.2mm solid rgba(20,38,74,0.12); }

/* modèles */
.chiffres div { border-top:0.3mm dotted var(--ardoise); padding:3mm 0 4mm; }
.chiffres b { display:block; font-size:44pt; font-weight:500; color:var(--vif); line-height:1; }
.chiffres span { font-size:11pt; color:var(--encre2); line-height:1.35; display:block; margin-top:1.5mm; }
.tableau { width:100%; border-collapse:collapse; }
.tableau td { border-bottom:0.3mm dotted var(--ardoise); padding:1.45mm 2mm; font-size:8.8pt; line-height:1.3; vertical-align:top; color:var(--encre2); }
.tableau td:first-child { white-space:nowrap; width:24mm; }
.tableau.grand td { font-size:10pt; padding:2.6mm 2mm; }
.tableau td.num { white-space:nowrap; color:var(--marine); font-weight:500; width:26mm; }
.exemples { display:grid; grid-template-columns:repeat(3, 54mm) 1fr; gap:5mm; height:100%; align-items:start; }
.exemples > img { width:100%; display:block; box-shadow:0 0.6mm 2.5mm rgba(11,24,48,0.18); }
.exemples .col { display:flex; flex-direction:column; gap:5mm; }
.exemples .col img { width:100%; display:block; box-shadow:0 0.6mm 2.5mm rgba(11,24,48,0.18); }

/* claude */
.demandes p { font-size:13pt; font-weight:300; line-height:1.35; color:var(--marine); border-left:1mm solid var(--glacier); background:#f4f8fd; padding:3mm 4mm; margin-bottom:3.5mm; }

/* dos */
.dos { background:var(--marine); display:flex; flex-direction:column; align-items:center; justify-content:center; color:var(--brume); }
.dos img { height:62mm; }
.dos .trait { width:22mm; height:1.1mm; background:var(--glacier); margin:9mm 0 5mm; }
.dos p { font-size:10pt; letter-spacing:0.14em; text-transform:uppercase; }
`;

async function main() {
  construire();
  fs.mkdirSync(SORTIE, { recursive: true });
  const navigateur = await chromium.launch();
  const jpegs = await convertir(navigateur);
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Charte de l'identité visuelle · Audencia Finance</title><style>${CSS}</style></head><body>${fr(pages.join("\n")).replace(/@@IMAGE(\d+)@@/g, (_, i) => jpegs[+i])}</body></html>`;
  const fichierHtml = path.join(SORTIE, "charte-identite-af.html");
  fs.writeFileSync(fichierHtml, html);
  const p = await navigateur.newPage();
  await p.goto(url(fichierHtml), { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  const pdf = path.join(SORTIE, "charte-identite-af.pdf");
  await p.pdf({ path: pdf, width: "297mm", height: "210mm", printBackground: true, preferCSSPageSize: true });
  if (args.includes("--apercu")) {
    await p.setViewportSize({ width: 1123, height: 794 });
    const n = await p.locator(".page").count();
    for (let i = 0; i < n; i++) await p.locator(".page").nth(i).screenshot({ path: path.join(SORTIE, `page-${String(i + 1).padStart(2, "0")}.png`) });
  }
  await navigateur.close();
  console.log(`✓ ${path.relative(process.cwd(), pdf)}  (${numero} pages)`);
}

main().catch((e) => { console.error(e); process.exit(1); });

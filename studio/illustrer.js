#!/usr/bin/env node
/* Studio Audencia Finance : exporte une illustration (à l'encre ou au trait) seule (sans texte), en PNG et en SVG.

   Utilisation :
     node studio/illustrer.js --scene ville --graine 3 --format paysage
     node studio/illustrer.js --scene bourse --taille 2400x900 --personnes aucune
     node studio/illustrer.js --scene campus --serie 8          (8 graines côte à côte, pour choisir)

     node studio/illustrer.js --style encre --scene entretien --format post

   Options : --style (trait ou encre), --scene (trait : ville, campus, bourse, reunion, nantes, amphi ;
   encre : entretien, accord, marches, conference, afterwork, quais, etudiants, quartier, lecture, equipe,
   banquier, analyste, lecteur), --position (gauche, centre, droite), --graine (nombre), --format (post, story, paysage…)
   ou --taille LxH, --variante (clair, ivoire, sombre), --personnes (droite, gauche, centre, aucune),
   --nombre (personnages), --sortie (dossier, par défaut sorties/illustrations). */
"use strict";
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { VARIANTES, STYLES, scenes, dessiner } = require("./illustrations.js");
const { FORMATS } = require("./modeles.js");

function options() {
  const o = {}, a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) if (a[i].startsWith("--")) o[a[i].slice(2)] = a[i + 1] && !a[i + 1].startsWith("--") ? a[++i] : true;
  return o;
}

async function main() {
  const o = options();
  if (o.aide || o.help) {
    for (const [st, desc] of Object.entries(STYLES)) {
      console.log(`Style ${st} (${desc}) :`);
      for (const [k, v] of Object.entries(scenes(st))) console.log(`  ${k.padEnd(10)} ${v}`);
    }
    console.log(`Variantes : ${Object.keys(VARIANTES).join(", ")}`);
    return;
  }
  let L = 1920, H = 1080;
  if (o.taille) [L, H] = String(o.taille).split("x").map(Number);
  else if (o.format) { const f = FORMATS[o.format]; if (!f) throw new Error(`Format inconnu : ${o.format}`); L = f.l; H = f.h; }
  const style = o.style || (o.scene && scenes("trait")[o.scene] ? "trait" : "encre");
  const scene = o.scene || (style === "encre" ? "entretien" : "ville");
  const base = { style, position: o.position, scene, variante: o.variante || "clair", personnes: o.personnes, nombre: o.nombre ? +o.nombre : undefined, largeur: L, hauteur: H };
  const sortie = path.resolve(o.sortie || "sorties/illustrations");
  fs.mkdirSync(sortie, { recursive: true });

  const graines = o.serie ? Array.from({ length: +o.serie }, (_, i) => (+o.graine || 1) + i) : [+o.graine || 1];
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage();
  const fichiers = [];
  for (const graine of graines) {
    const svg = dessiner({ ...base, graine });
    const nom = `${scene}-${base.variante}-${L}x${H}-g${graine}`;
    fs.writeFileSync(path.join(sortie, nom + ".svg"), svg);
    await page.setViewportSize({ width: L, height: H });
    await page.setContent(`<body style="margin:0">${svg}</body>`);
    await page.screenshot({ path: path.join(sortie, nom + ".png") });
    fichiers.push(nom);
    console.log(`✓ ${path.relative(process.cwd(), path.join(sortie, nom))}.png / .svg`);
  }
  if (graines.length > 1) {
    // planche de choix : vignettes numérotées par graine
    const vignettes = fichiers.map((n) => `<figure style="margin:0;width:560px"><img src="data:image/png;base64,${fs.readFileSync(path.join(sortie, n + ".png")).toString("base64")}" style="width:100%;display:block;box-shadow:0 1px 6px #0002">
      <figcaption style="font:15px sans-serif;color:#14264a;margin-top:6px">graine ${n.split("-g").pop()}</figcaption></figure>`).join("");
    await page.setViewportSize({ width: 1800, height: 800 });
    await page.setContent(`<body style="margin:0;padding:30px;background:#eef1f6;display:flex;flex-wrap:wrap;gap:28px">${vignettes}</body>`);
    await page.waitForFunction(() => [...document.images].every((im) => im.complete));
    const dest = path.join(sortie, `${scene}-${base.variante}-planche.png`);
    await page.screenshot({ path: dest, fullPage: true });
    console.log(`▣ planche : ${path.relative(process.cwd(), dest)}`);
  }
  await navigateur.close();
}
main().catch((e) => { console.error(e.message); process.exit(1); });

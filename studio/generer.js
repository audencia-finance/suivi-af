#!/usr/bin/env node
/* Studio Audencia Finance : génère les visuels décrits dans un fichier JSON.

   Utilisation :
     node studio/generer.js studio/exemples/demo.json
     node studio/generer.js ma-commande.json --planche     (ajoute une planche contact de tous les visuels)

   Le fichier JSON :
     {
       "sortie": "sorties/2026-12-conference",      // dossier des fichiers, relatif au JSON
       "visuels": [
         { "fichier": "conf-bce", "modele": "evenement", "formats": ["post", "story"],
           "photo": "photos/amphi.jpg", "date": "2027-01-14", "titre": "…", … }
       ]
     }
   Les chemins de photos sont relatifs au fichier JSON (ou des adresses https).
   Modèles, formats et champs : voir studio/README.md. */
"use strict";
const fs = require("fs");
const path = require("path");
const os = require("os");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const { FORMATS, MODELES, rendre } = require("./modeles.js");

const STUDIO = __dirname;
const urlFichier = (p) => pathToFileURL(p).href;

async function main() {
  const args = process.argv.slice(2);
  const fichier = args.find((a) => !a.startsWith("--"));
  if (!fichier) {
    console.log("Usage : node studio/generer.js commande.json [--planche]\n\nModèles :");
    for (const [m, d] of Object.entries(MODELES)) console.log(`  ${m.padEnd(10)} ${d.formats.join(", ").padEnd(36)} ${d.role}`);
    console.log("\nFormats :");
    for (const [k, f] of Object.entries(FORMATS)) console.log(`  ${k.padEnd(10)} ${String(f.l + " × " + f.h).padEnd(12)} ${f.usage}`);
    process.exit(1);
  }
  const cheminJson = path.resolve(fichier);
  const dossierJson = path.dirname(cheminJson);
  const commande = JSON.parse(fs.readFileSync(cheminJson, "utf8"));
  const sortie = path.resolve(dossierJson, commande.sortie || "sorties");
  fs.mkdirSync(sortie, { recursive: true });

  const navigateur = await chromium.launch();
  const page = await navigateur.newPage({ deviceScaleFactor: 1 });
  const temp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "studio-af-")), "visuel.html");
  const produits = [];
  let problemes = 0;

  for (const [i, v] of (commande.visuels || []).entries()) {
    const def = MODELES[v.modele || "article"];
    if (!def) { console.error(`✗ visuel ${i + 1} : modèle inconnu « ${v.modele} »`); problemes++; continue; }
    const formats = v.formats || [v.format || def.formats[0]];
    for (const format of formats) {
      const champs = { ...v, format };
      if (v.photo && !/^https?:/.test(v.photo)) {
        const p = path.resolve(dossierJson, v.photo);
        if (!fs.existsSync(p)) { console.error(`✗ ${v.fichier || i + 1} : photo introuvable ${p}`); problemes++; continue; }
        champs.photo = urlFichier(p);
      }
      if (v.photos_format && v.photos_format[format]) champs.photo_position = v.photos_format[format];
      let r;
      try { r = rendre(champs, urlFichier(STUDIO) + "/"); }
      catch (e) { console.error(`✗ ${v.fichier || i + 1} : ${e.message}`); problemes++; continue; }

      fs.writeFileSync(temp, `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
        <link rel="stylesheet" href="${urlFichier(path.join(STUDIO, "studio.css"))}">
        <script src="${urlFichier(path.join(STUDIO, "modeles.js"))}"></script></head>
        <body>${r.html}</body></html>`);
      await page.setViewportSize({ width: r.largeur, height: r.hauteur });
      await page.goto(urlFichier(temp));
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => [...document.images].every((im) => im.complete));
      const alertes = await page.evaluate(() => AFStudio.ajuster(document.querySelector(".visuel")));

      const transparent = r.modele === "bandeau";
      const ext = transparent || commande.type !== "jpg" ? "png" : "jpg";
      const nom = `${v.fichier || `visuel-${i + 1}`}-${format}.${ext}`;
      const dest = path.join(sortie, nom);
      await page.locator(".visuel").screenshot({ path: dest, omitBackground: transparent, ...(ext === "jpg" ? { type: "jpeg", quality: 92 } : {}) });
      produits.push({ nom, format, modele: r.modele, l: r.largeur, h: r.hauteur });
      const kb = Math.round(fs.statSync(dest).size / 1024);
      console.log(`${alertes.length ? "⚠" : "✓"} ${path.relative(process.cwd(), dest)}  ${r.largeur}×${r.hauteur}  ${kb} Ko`);
      for (const a of alertes) { console.log(`    ⚠ ${a}`); problemes++; }
    }
  }

  if (args.includes("--planche") && produits.length) {
    const vignettes = produits.map((p) => `<figure><img src="${encodeURI(p.nom)}" style="height:${p.h >= p.l ? 520 : 300}px"><figcaption>${p.nom}<br>${p.l} × ${p.h}</figcaption></figure>`).join("");
    const planche = path.join(sortie, "planche.html");
    fs.writeFileSync(planche, `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Planche</title><style>
      body{margin:0;padding:40px;background:#e9ecf2;font:14px system-ui;color:#14264a;display:flex;flex-wrap:wrap;gap:28px;align-items:flex-end}
      figure{margin:0}img{display:block;box-shadow:0 6px 24px rgba(16,24,40,.18);background:repeating-conic-gradient(#ccc 0 25%,#fff 0 50%) 0 0/24px 24px}
      figcaption{margin-top:8px;color:#4a5878}</style></head><body>${vignettes}</body></html>`);
    await page.setViewportSize({ width: 2400, height: 1000 });
    await page.goto(urlFichier(planche));
    await page.waitForFunction(() => [...document.images].every((im) => im.complete));
    await page.screenshot({ path: path.join(sortie, "planche.png"), fullPage: true });
    console.log(`▣ planche : ${path.relative(process.cwd(), path.join(sortie, "planche.png"))}`);
  }

  await navigateur.close();
  if (problemes) { console.log(`\n${problemes} point(s) à revoir.`); process.exitCode = 2; }
}

main().catch((e) => { console.error(e); process.exit(1); });

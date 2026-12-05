#!/usr/bin/env node
/* Studio Audencia Finance : construit le kit « Identité AF » pour Claude (une skill).

   Utilisation :
     node studio/kit/exporter.js            → studio/kit/sortie/identite-af/ et identite-af.zip
     node studio/kit/exporter.js --pdf      (joint aussi la charte en PDF, générée par charte/charte.js)

   Le kit rassemble : SKILL.md (mode d'emploi pour Claude), charte.md (les règles, tirées du README
   du Studio), et une copie du Studio (code, police, logos, exemples). Installation :
     - Claude (web, application) : Paramètres → Fonctionnalités → Skills → importer identite-af.zip
       (l'exécution de code doit être activée) ;
     - Claude Code : copier le dossier identite-af dans ~/.claude/skills/ ou dans .claude/skills/ d'un projet. */
"use strict";
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const STUDIO = path.resolve(__dirname, "..");
const SORTIE = path.join(__dirname, "sortie");
const KIT = path.join(SORTIE, "identite-af");

// Fichiers du Studio repris dans le kit (pas les rendus ni les sorties)
const COPIES = [
  "README.md", "generer.js", "illustrer.js", "modeles.js", "illustrations.js", "encre.js",
  "studio.css", "polices.css", "polices", "logos", "exemples/demo.json", "exemples/photos",
  "exemples/apercu-modeles.jpg", "charte/charte.js",
];

function copier(src, dest) {
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const f of fs.readdirSync(src)) copier(path.join(src, f), path.join(dest, f));
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

// charte.md : les sections du README qui fixent les règles (pas le mode d'emploi détaillé)
function charte() {
  const readme = fs.readFileSync(path.join(STUDIO, "README.md"), "utf8");
  const sections = readme.split(/^(?=## )/m);
  const garder = ["## La charte en bref", "## Modèles et formats", "## Illustrations à l'encre", "## Illustrations au trait", "## Avant de publier"];
  const corps = sections.filter((s) => garder.some((g) => s.startsWith(g))).join("\n");
  return `# Charte de l'identité visuelle d'Audencia Finance\n\nRègles tirées de studio/README.md (le mode d'emploi complet du Studio).\n\n${corps}`;
}

function main() {
  fs.rmSync(KIT, { recursive: true, force: true });
  fs.mkdirSync(KIT, { recursive: true });
  fs.copyFileSync(path.join(__dirname, "SKILL.md"), path.join(KIT, "SKILL.md"));
  fs.writeFileSync(path.join(KIT, "charte.md"), charte());
  for (const f of COPIES) copier(path.join(STUDIO, f), path.join(KIT, "studio", f));
  // Dans le kit, la charte PDF se construit depuis studio/charte/charte.js comme dans le dépôt.

  if (process.argv.includes("--pdf")) {
    const r = spawnSync(process.execPath, [path.join(STUDIO, "charte/charte.js"), "--sortie", KIT], { stdio: "inherit" });
    if (r.status !== 0) throw new Error("Échec de la charte PDF");
    fs.rmSync(path.join(KIT, "charte-identite-af.html"), { force: true });
  }

  const zip = path.join(SORTIE, "identite-af.zip");
  fs.rmSync(zip, { force: true });
  const py = `import os,sys,zipfile
racine,cible=sys.argv[1],sys.argv[2]
with zipfile.ZipFile(cible,'w',zipfile.ZIP_DEFLATED) as z:
    for d,_,fs in os.walk(racine):
        for f in sorted(fs):
            p=os.path.join(d,f); z.write(p,os.path.relpath(p,os.path.dirname(racine)))`;
  const r = spawnSync("python3", ["-c", py, KIT, zip], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("Échec de la compression (python3 requis)");
  const taille = (fs.statSync(zip).size / 1024 / 1024).toFixed(1);
  console.log(`✓ ${path.relative(process.cwd(), zip)}  (${taille} Mo)`);
}

main();

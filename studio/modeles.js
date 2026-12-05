/* Studio Audencia Finance : modèles de visuels.
   Un visuel = un modèle (article, interview…) + un format (post, story…) + des champs texte et une photo.
   Fonctionne dans Node (generer.js) et dans un navigateur (apercu.html). */
(function (racine) {
  "use strict";

  // Dimensions exactes des fichiers exportés, en pixels.
  const FORMATS = {
    post:     { l: 1080, h: 1350, usage: "LinkedIn, Instagram, Facebook (4:5, format par défaut)" },
    carre:    { l: 1080, h: 1080, usage: "Instagram, Facebook, LinkedIn (1:1)" },
    story:    { l: 1080, h: 1920, usage: "Stories Instagram et Facebook, Reels, TikTok (9:16)" },
    paysage:  { l: 1920, h: 1080, usage: "Miniature vidéo YouTube et LinkedIn, écran, présentation (16:9)" },
    x:        { l: 1600, h: 900,  usage: "X / Twitter, aperçu de lien (16:9)" },
    banniere: { l: 1584, h: 396,  usage: "Bannière de profil ou de page LinkedIn" },
    a4:       { l: 1240, h: 1754, usage: "Couverture de document A4 : rapport, brochure, support de cours (PDF, 150 dpi)" },
  };

  // Formats acceptés par chaque modèle (le premier est celui par défaut).
  const MODELES = {
    article:   { formats: ["post", "carre", "story", "paysage", "x"], photo: true,  role: "Actualité, analyse, article de blog : photo plein cadre, titre fort" },
    interview: { formats: ["post", "carre", "story", "paysage", "x"], photo: true,  role: "Citation d'un intervenant avec son portrait" },
    evenement: { formats: ["post", "carre", "story", "paysage", "x"], photo: true,  role: "Conférence, afterwork, atelier : date, lieu, inscription" },
    video:     { formats: ["paysage", "post", "carre", "story", "x"], photo: true,  role: "Miniature ou couverture d'une vidéo" },
    chiffre:   { formats: ["post", "carre", "story", "paysage", "x"], photo: false, role: "Un chiffre clé de marché ou de l'association" },
    citation:  { formats: ["post", "carre", "story", "paysage", "x"], photo: false, role: "Citation sans photo" },
    annonce:   { formats: ["post", "carre", "story", "paysage", "x"], photo: true,  role: "Nomination, bienvenue, recrutement : portrait à liseré marine vif, fond clair" },
    liste:     { formats: ["post", "carre"],                         photo: false, role: "Page intérieure de carrousel : points numérotés" },
    fin:       { formats: ["post", "carre", "story", "paysage", "x"], photo: false, role: "Dernière page de carrousel ou écran de fin de vidéo" },
    bandeau:   { formats: ["paysage", "story"],                      photo: false, role: "Bandeau nom et fonction, fond transparent, à poser sur une vidéo" },
    banniere:  { formats: ["banniere"],                              photo: true,  role: "Bannière LinkedIn" },
    couverture:{ formats: ["a4", "post"],                             photo: true,  role: "Couverture de publication (rapport, brochure, cours) : styles bande, uni, encart, photo" },
    rubrique:  { formats: ["paysage", "x", "banniere", "post", "carre", "story", "a4"], photo: false, role: "Illustration au trait et cartouche de titre : rubrique, thème, en-tête de page" },
  };
  const STYLES_COUV = ["bande", "uni", "encart", "photo"];
  // Illustrations au trait (illustrations.js), chargées seulement quand un visuel en demande une.
  const illustrations = () => (typeof module !== "undefined" && module.exports) ? require("./illustrations.js") : racine.AFIllustrations;

  const MOIS_LONGS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  // Texte avec mise en valeur : *mot* devient gras (listes) ; les retours à la ligne sont gardés.
  function riche(v) { return esc(v).replace(/\*([^*]+)\*/g, "<b>$1</b>").replace(/\n/g, "<br>"); }
  // Espaces insécables du français avant : ; ! ? % et à l'intérieur des guillemets.
  function typo(v) {
    return String(v == null ? "" : v)
      .replace(/ ([:;!?%»€])/g, " $1")
      .replace(/« /g, "« ")
      .replace(/(\d) (\d{3})/g, "$1 $2");
  }

  function rendre(v, base) {
    base = base || "";
    const modele = v.modele || "article";
    const def = MODELES[modele];
    if (!def) throw new Error(`Modèle inconnu : ${modele}. Modèles : ${Object.keys(MODELES).join(", ")}`);
    const format = v.format || def.formats[0];
    if (!def.formats.includes(format)) throw new Error(`Le modèle ${modele} n'existe pas en format ${format}. Formats : ${def.formats.join(", ")}`);
    const f = FORMATS[format];
    const styleCouv = modele === "couverture" ? (v.style || "bande") : "";
    if (styleCouv && !STYLES_COUV.includes(styleCouv)) throw new Error(`Style de couverture inconnu : ${styleCouv}. Styles : ${STYLES_COUV.join(", ")}`);
    const clair = v.theme ? v.theme === "clair" : ["annonce", "liste"].includes(modele) || styleCouv === "encart";
    const t = (k) => esc(typo(v[k]));
    const logoBlanc = `${base}logos/af-blanc.png`, logoMarine = `${base}logos/af-marine.png`;

    const photo = (src, position) => src
      ? `<div class="photo" style="--teinte:${v.teinte != null ? v.teinte : 0.16}"><img src="${esc(src)}" style="object-position:${esc(position || "50% 35%")}"></div>`
      : "";
    const cartouche = (sombre = !clair) =>
      `<div class="cartouche"><img src="${sombre ? logoBlanc : logoMarine}" alt=""><span class="mot">Audencia Finance</span></div>` +
      (v.rubrique_haut ? `<div class="cartouche-droite">${t("rubrique_haut")}</div>` : "");
    const pied = (gauche, droite) => (gauche || droite)
      ? `<div class="pied"><span>${esc(typo(gauche || ""))}</span><span>${esc(typo(droite || ""))}</span></div>` : "";
    // Métadonnées : CATÉGORIE | précision
    const meta = (cat, info) => {
      const parts = [];
      if (cat) parts.push(`<span class="cat">${esc(typo(cat))}</span>`);
      if (info) parts.push(`<span>${esc(typo(info))}</span>`);
      return parts.length ? `<div class="meta">${parts.join('<span class="sep"></span>')}</div>` : "";
    };
    const fleche = `<svg class="fleche" viewBox="0 0 34 14" aria-hidden="true"><path d="M0 7H32M26 1l6 6-6 6"/></svg>`;
    const lien = (txt) => txt ? `<div class="lien">${esc(typo(txt))}${fleche}</div>` : "";
    const bouton = (txt) => txt ? `<div class="bouton">${esc(typo(txt))}${fleche}</div>` : "";
    const etiquettes = (liste) => (liste && liste.length) ? `<div class="etiquettes">${liste.map((x) => `<span>${esc(typo(x))}</span>`).join("")}</div>` : "";
    const filigrane = (mot) => mot ? `<div class="filigrane-mot">${esc(mot)}</div>` : "";
    const trait = `<div class="trait"></div>`;
    const lignes = (n) => v.lignes_titre || n;
    const piedDefaut = () => pied(v.pied_gauche != null ? v.pied_gauche : "Audencia Finance", v.pied_droite || "");
    const cat = v.etiquette || v.surtitre;
    const titreCls = v.capitales ? "titre capitales" : "titre";

    let corps = "";
    switch (modele) {
      case "article":
        corps = photo(v.photo, v.photo_position) + `<div class="voile"></div>` + cartouche() + `
          <div class="bloc">
            ${meta(cat, v.info)}
            <h1 class="${titreCls}" data-fit data-lignes="${lignes(format === "carre" ? 3 : 4)}">${t("titre")}</h1>
            ${trait}
            ${v.chapo ? `<p class="chapo" data-fit data-lignes="${format === "carre" ? 2 : 3}">${t("chapo")}</p>` : ""}
            ${lien(v.appel)}${etiquettes(v.etiquettes)}
            ${v.pied_gauche || v.pied_droite ? piedDefaut() : ""}
          </div>`;
        break;

      case "interview":
        corps = photo(v.photo, v.photo_position) + `<div class="voile"></div>` + cartouche() + `
          <div class="bloc">
            ${meta(cat || "Interview", v.info)}
            <h1 class="titre" data-fit data-lignes="${lignes(format === "carre" ? 3 : 4)}"><span class="guillemet">«&#8239;</span>${t("citation")}<span class="guillemet">&#8239;»</span></h1>
            ${trait}
            <div class="signature"><span class="nom">${t("nom")}</span><span class="fonction" data-fit data-lignes="2">${t("fonction")}</span></div>
            ${v.pied_droite || v.pied_gauche ? piedDefaut() : ""}
          </div>`;
        break;

      case "video":
        corps = photo(v.photo, v.photo_position) + `<div class="voile"></div>` + cartouche() + `<div class="lecture"></div>
          <div class="bloc">
            ${meta(cat || "Vidéo", v.duree || v.info)}
            <h1 class="${titreCls}" data-fit data-lignes="${lignes(3)}">${t("titre")}</h1>
            ${trait}
            ${v.chapo ? `<p class="chapo" data-fit data-lignes="2">${t("chapo")}</p>` : ""}
            ${lien(v.appel)}
          </div>`;
        break;

      case "evenement": {
        const d = v.date ? new Date(v.date + "T12:00:00") : null;
        const jour = d ? String(d.getDate()) : esc(v.jour || "");
        const mois = d ? `${MOIS_LONGS[d.getMonth()]} ${d.getFullYear()}` : esc(v.mois || "");
        const sous = [d ? JOURS[d.getDay()] : "", v.heure || ""].filter(Boolean).join(" · ");
        const infos = [v.lieu, v.intervenants].filter(Boolean).map((x) => `<div>${esc(typo(x))}</div>`).join("");
        corps = photo(v.photo, v.photo_position) + `<div class="photo-fondu"></div><div class="voile"></div>` + cartouche(true) + `
          <div class="bloc">
            <div class="date-bloc"><div class="jour">${jour}</div><div class="barre"></div><div class="mois"><b>${esc(mois)}</b><span>${esc(typo(sous))}</span></div></div>
            ${meta(cat, v.info)}
            <h1 class="${titreCls}" data-fit data-lignes="${lignes(format === "carre" ? 2 : 3)}">${t("titre")}</h1>
            ${infos ? `<div class="infos">${infos}</div>` : ""}
            ${bouton(v.appel)}
          </div>`;
        break;
      }

      case "chiffre":
        corps = filigrane(v.filigrane) + cartouche(true) + `
          <div class="bloc">
            ${meta(cat, v.info)}
            <div class="chiffre" data-fit-largeur>${t("chiffre")}</div>
            ${trait}
            <p class="libelle" data-fit data-lignes="3">${t("libelle")}</p>
            ${v.chapo ? `<p class="chapo" data-fit data-lignes="3">${t("chapo")}</p>` : ""}
          </div>${piedDefaut()}`;
        break;

      case "citation":
        corps = cartouche(true) + `
          <div class="bloc">
            ${trait}
            <h1 class="titre" data-fit data-lignes="${lignes(format === "carre" ? 5 : 6)}"><span class="guillemet">«&#8239;</span>${t("citation")}<span class="guillemet">&#8239;»</span></h1>
            <div class="signature"><span class="nom">${t("nom")}</span><span class="fonction">${t("fonction")}</span></div>
          </div>${piedDefaut()}`;
        break;

      case "annonce":
        corps = cartouche(false) + `
          <div class="portrait">${v.photo ? `<img src="${esc(v.photo)}" style="object-position:${esc(v.photo_position || "50% 25%")}">` : ""}</div>
          <div class="bloc">
            ${meta(cat || "Nomination", v.info)}
            <h1 class="titre" data-fit data-lignes="2">${t("nom")}</h1>
            ${trait}
            ${v.fonction ? `<p class="chapo" data-fit data-lignes="2">${t("fonction")}</p>` : ""}
            ${v.pole ? `<div class="pole">${t("pole")}</div>` : ""}
          </div>`;
        break;

      case "liste": {
        const points = (v.points || []).map((p) => `<li><span>${riche(typo(p))}</span></li>`).join("");
        corps = cartouche(false) + (v.page ? `<div class="cartouche-droite pagination">${esc(v.page)}</div>` : "") + `
          <div class="bloc">
            ${meta(cat, v.info)}
            <h1 class="titre" data-fit data-lignes="2">${t("titre")}</h1>
            ${trait}
            <ol class="points">${points}</ol>
            ${piedDefaut()}
          </div>`;
        break;
      }

      case "fin":
        corps = `<img class="logo-central" src="${base}logos/af-complet-blanc.png" alt="Audencia Finance">
          <div class="bloc">
            <h1 class="titre capitales" data-fit data-lignes="2">${t("titre") || "Suivez Audencia Finance"}</h1>
            ${v.chapo ? `<p class="chapo">${t("chapo")}</p>` : ""}
            ${etiquettes(v.etiquettes)}
          </div>`;
        break;

      case "bandeau":
        corps = `<div class="tiers"><div class="barre"></div><div class="contenu">
            <span class="nom">${t("nom")}</span><span class="fonction">${t("fonction")}</span>
            <span class="marque">Audencia Finance</span></div></div>`;
        break;

      case "banniere":
        corps = photo(v.photo, v.photo_position) + `<div class="voile"></div>
          <div class="bloc">${meta(cat || "Audencia Finance", v.info)}<h1 class="titre capitales" data-fit data-lignes="2">${t("titre")}</h1>${trait}</div>`;
        break;

      // Rubrique : illustration (encre et lavis ou trait) et cartouche aux codes de l'AF en bas à gauche
      case "rubrique": {
        const o = Object.assign({ graine: 1, variante: "clair" }, v.illustration || {});
        if (!o.style) o.style = o.scene && illustrations().SCENES[o.scene] ? "trait" : "encre";
        if (!o.scene) o.scene = o.style === "encre" ? "entretien" : "ville";
        // En hauteur, l'illustration s'arrête au-dessus du cartouche ; en largeur, elle descend jusqu'en bas.
        const zone = (o.style === "encre" ? { post: 0.74, carre: 0.66, story: 0.7, a4: 0.74 } : { post: 0.8, carre: 0.76, story: 0.8, a4: 0.78 })[format] || 1;
        const hi = Math.round(f.h * zone);
        // À l'encre, le papier couvre tout le visuel et les personnages se posent dans la zone haute.
        const pleine = o.style === "encre";
        const svg = illustrations().dessiner(Object.assign({ ciel: 0.1 }, o, pleine ? { largeur: f.l, hauteur: f.h, zone } : { largeur: f.l, hauteur: hi }));
        // Cartouche aux codes de l'AF : emblème et nom, catégorie, titre en Jost Light, trait glacier.
        const sombre = o.variante === "sombre";
        corps = `<div class="illustration" style="height:${pleine ? f.h : hi}px">${svg}</div>
          <div class="cartouche-titre"><div class="marque-rubrique"><img src="${sombre ? logoMarine : logoBlanc}" alt=""><span>Audencia Finance</span></div>
          ${meta(cat, v.info)}<h1 class="titre" data-fit data-lignes="${lignes(2)}">${t("titre")}</h1>${trait}</div>`;
        break;
      }

      // Couverture de publication, à la manière des rapports des fonds d'investissement
      case "couverture": {
        const collection = v.collection ? `<div class="collection">${t("collection")}</div>` : "";
        const sous = v.sous_titre ? `<p class="sous-titre" data-fit data-lignes="2">${t("sous_titre")}</p>` : "";
        const date = v.date ? `<div class="date-couv">${t("date")}</div>` : "";
        const marqueBas = (sombre) => `<div class="marque-bas"><img src="${sombre ? logoBlanc : logoMarine}" alt=""><span>Audencia Finance</span></div>`;
        const titre = (n) => `<h1 class="${titreCls}" data-fit data-lignes="${lignes(n)}">${t("titre")}</h1>`;
        if (styleCouv === "uni") {
          corps = `<div class="bloc">${titre(3)}${sous}${date}${trait}</div>${marqueBas(true)}`;
        } else if (styleCouv === "photo") {
          corps = photo(v.photo, v.photo_position) + `<div class="voile-plein"></div>
            <div class="bloc">${v.capitales === false ? titre(3) : `<h1 class="titre capitales" data-fit data-lignes="${lignes(3)}">${t("titre")}</h1>`}${collection}${sous}</div>${marqueBas(true)}`;
        } else {
          // bande (fond marine, photo en bas) et encart (fond clair, photo en encart, liseré à droite)
          corps = cartouche() + (v.collection ? `<div class="cartouche-droite">${t("collection")}</div>` : "") + `
            <div class="bloc">${titre(styleCouv === "encart" ? 3 : 3)}${sous}${date}${trait}</div>
            ${v.photo ? `<div class="encart-photo">${photo(v.photo, v.photo_position)}</div>` : ""}`;
        }
        break;
      }
    }

    const sombreIllu = modele === "rubrique" && v.illustration && v.illustration.variante === "sombre";
    const encreIllu = modele === "rubrique" && !(v.illustration && (v.illustration.style === "trait" || (!v.illustration.style && v.illustration.scene && illustrations().SCENES[v.illustration.scene])));
    const classes = `visuel m-${modele} f-${format}${styleCouv ? " couv-" + styleCouv : ""}${clair ? " theme-clair" : ""}${sombreIllu ? " illu-sombre" : ""}${encreIllu ? " illu-encre" : ""}`;
    return { html: `<div class="${classes}" style="width:${f.l}px;height:${f.h}px">${corps}</div>`, largeur: f.l, hauteur: f.h, format, modele };
  }

  /* Ajuste les textes trop longs (réduit la taille jusqu'au nombre de lignes voulu)
     et renvoie la liste des problèmes de mise en page restants. */
  function ajuster(racineEl) {
    const alertes = [];
    racineEl.querySelectorAll("[data-fit]").forEach((el) => {
      const max = +el.dataset.lignes || 3;
      let taille = parseFloat(getComputedStyle(el).fontSize);
      const mini = taille * 0.62;
      const hauteurLigne = () => parseFloat(getComputedStyle(el).lineHeight);
      while (el.getBoundingClientRect().height > hauteurLigne() * max + 2 && taille > mini) {
        taille -= 2; el.style.fontSize = taille + "px";
      }
      if (el.getBoundingClientRect().height > hauteurLigne() * max + 2) alertes.push(`Texte trop long (${el.className}) : raccourcir à ${max} lignes.`);
    });
    racineEl.querySelectorAll("[data-fit-largeur]").forEach((el) => {
      let taille = parseFloat(getComputedStyle(el).fontSize);
      const dispo = el.parentElement.clientWidth;
      while (el.scrollWidth > dispo && taille > 80) { taille -= 4; el.style.fontSize = taille + "px"; }
    });
    // Cartouche de titre : sa largeur suit la plus longue ligne du titre (pas de vide à droite).
    racineEl.querySelectorAll(".cartouche-titre").forEach((boite) => {
      const style = getComputedStyle(boite);
      let droite = 0;
      boite.querySelectorAll(".titre, .meta, .marque-rubrique").forEach((el) => {
        const plage = document.createRange(); plage.selectNodeContents(el);
        for (const rect of plage.getClientRects()) droite = Math.max(droite, rect.right);
      });
      const gauche = boite.getBoundingClientRect().left + parseFloat(style.paddingLeft);
      if (droite > gauche) boite.style.width = Math.ceil(droite - gauche + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + 2) + "px";
    });
    // Collisions : le bloc de texte ne doit ni sortir du cadre ni passer sous le logo.
    const cadre = racineEl.getBoundingClientRect();
    const logo = racineEl.querySelector(".cartouche");
    const bloc = racineEl.querySelector(".bloc");
    if (bloc) {
      const b = bloc.getBoundingClientRect();
      if (b.top < cadre.top || b.bottom > cadre.bottom + 1) alertes.push("Le texte dépasse du visuel : raccourcir le titre ou le chapô.");
      if (logo) {
        const l = logo.getBoundingClientRect();
        const chevauche = b.top < l.bottom + 24 && b.left < l.right && b.right > l.left;
        if (chevauche) alertes.push("Le texte touche le logo : raccourcir le titre ou le chapô.");
      }
    }
    return alertes;
  }

  const api = { FORMATS, MODELES, STYLES_COUV, rendre, ajuster };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else racine.AFStudio = api;
})(typeof window !== "undefined" ? window : globalThis);

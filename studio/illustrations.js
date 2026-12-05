/* Studio Audencia Finance : illustrations au trait.
   Dessin vectoriel (SVG) d'une scène : tours de bureaux faites de tirets, arbres en boucles,
   personnages au trait, points d'accent. Deux tons de bleu de l'association, toujours les mêmes,
   pour que toutes les illustrations forment une série.
   Une scène est tirée d'une graine : la même graine redonne exactement le même dessin.
   Fonctionne dans Node (illustrer.js, generer.js) et dans un navigateur. */
(function (racine) {
  "use strict";

  const SCENES = {
    ville:   "Quartier d'affaires : tours, arbres, passants",
    campus:  "École : bâtiment à grandes baies, arbres, étudiants",
    bourse:  "Marchés : tours et courbe de cours qui monte",
    reunion: "Réunion : personnages en premier plan devant les tours",
  };

  // Couleurs : trait principal, trait secondaire, points d'accent, lavis (aplats pâles), fond.
  const VARIANTES = {
    clair:  { fond: "#ffffff", t1: "#1f4488", t2: "#9ba9c7", point: "#152f5a", lavis: "#d6ebfe", remplissage: "#ffffff" },
    ivoire: { fond: "#f6f3ec", t1: "#1f4488", t2: "#9ba9c7", point: "#152f5a", lavis: "#d6ebfe", remplissage: "#f6f3ec" },
    sombre: { fond: "#0b1830", t1: "#d6ebfe", t2: "#5f77a8", point: "#ffffff", lavis: "#152f5a", remplissage: "#0b1830" },
  };

  // Générateur pseudo-aléatoire à graine (mulberry32).
  function hasard(graine) {
    let a = (graine >>> 0) || 1;
    const r = () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.entre = (a, b) => a + (b - a) * r();
    r.ent = (a, b) => Math.floor(a + (b - a + 1) * r());
    r.choix = (l) => l[Math.floor(r() * l.length)];
    r.si = (p) => r() < p;
    return r;
  }

  const f1 = (n) => Math.round(n * 10) / 10;

  // Courbe lissée (Catmull-Rom → Bézier) passant par tous les points.
  function courbe(pts, fermee) {
    if (pts.length < 2) return "";
    const P = fermee ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
    let d = `M${f1(P[1][0])} ${f1(P[1][1])}`;
    for (let i = 1; i < P.length - 2; i++) {
      const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
    }
    return fermee ? d + "Z" : d;
  }

  function dessiner(o) {
    const L = o.largeur || 1920, H = o.hauteur || 1080;
    const scene = o.scene || "ville";
    if (!SCENES[scene]) throw new Error(`Scène inconnue : ${scene}. Scènes : ${Object.keys(SCENES).join(", ")}`);
    const V = VARIANTES[o.variante || "clair"];
    if (!V) throw new Error(`Variante inconnue : ${o.variante}. Variantes : ${Object.keys(VARIANTES).join(", ")}`);
    const r = hasard(o.graine != null ? o.graine : 1);
    // L'échelle suit le plus petit côté : un post et une bannière ont le même grain de trait.
    const u = Math.min(Math.sqrt(L * H) / 1100, H / 560);
    const ep = (o.epaisseur || 1) * 5.2 * u;          // épaisseur du trait
    const calques = { lavis: [], fond: [], milieu: [], devant: [], personnes: [] };

    const trait = (calque, d, couleur, e = ep) =>
      calques[calque].push(`<path d="${d}" stroke="${couleur}" stroke-width="${f1(e)}"/>`);
    const point = (calque, x, y, rr = ep * 0.8) =>
      calques[calque].push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="${V.point}"/>`);
    // Segment tremblé à la main : légère courbure, extrémités imprécises.
    const ligne = (calque, x1, y1, x2, y2, couleur, e) => {
      const lg = Math.hypot(x2 - x1, y2 - y1) || 1;
      const nx = -(y2 - y1) / lg, ny = (x2 - x1) / lg;
      const b = r.entre(-1, 1) * Math.min(lg * 0.025, ep * 0.9);
      trait(calque, courbe([[x1, y1], [(x1 + x2) / 2 + nx * b, (y1 + y2) / 2 + ny * b], [x2, y2]]), couleur, e);
    };
    // Ligne faite de tirets de longueurs inégales, avec parfois un point dans l'intervalle.
    const tirets = (calque, x1, y1, x2, y2, opt = {}) => {
      const lg = Math.hypot(x2 - x1, y2 - y1);
      if (lg < 1) return;
      const dx = (x2 - x1) / lg, dy = (y2 - y1) / lg;
      const [dmin, dmax] = opt.tiret || [lg * 0.15, lg * 0.6];
      const [gmin, gmax] = opt.vide || [ep * 1.6, ep * 3.4];
      let s = opt.depart != null ? opt.depart : r.entre(0, gmax);
      while (s < lg) {
        const d = Math.min(r.entre(dmin, dmax), lg - s);
        if (d > ep * 0.8) {
          const c = typeof opt.couleur === "function" ? opt.couleur() : (opt.couleur || V.t1);
          ligne(calque, x1 + dx * s, y1 + dy * s, x1 + dx * (s + d), y1 + dy * (s + d), c, opt.e);
        }
        s += d;
        const g = r.entre(gmin, gmax);
        if (opt.points && r.si(opt.points) && s + g / 2 < lg) point(calque, x1 + dx * (s + g / 2), y1 + dy * (s + g / 2), ep * 0.72);
        s += g;
      }
    };
    const t1ou2 = (p1) => () => (r.si(p1) ? V.t1 : V.t2);

    // ---------- tours ----------
    function tour(calque, x, w, haut, bas, opt = {}) {
      const type = opt.type || r.choix(["bandes", "bandes", "bandes", "grille", "colonnes", "biais"]);
      const pas = opt.pas || r.entre(16, 24) * u;
      const pT1 = opt.fonce != null ? opt.fonce : 0.4;
      const bords = r.si(0.5) ? [V.t1, V.t2] : [V.t2, V.t1];
      let hautG = haut, hautD = haut;
      if (type === "biais") { if (r.si(0.5)) hautG += w * r.entre(0.35, 0.9); else hautD += w * r.entre(0.35, 0.9); }
      // lavis : un aplat pâle derrière certaines tours
      // remplissage (masque ce qui est derrière), puis parfois un lavis pâle
      calques[calque].push(`<path d="M${f1(x)} ${f1(hautG)}L${f1(x + w)} ${f1(hautD)}V${f1(bas)}H${f1(x)}Z" fill="${V.remplissage}"/>`);
      if (opt.lavis) {
        const lx = x + w * r.entre(0.05, 0.4), lw = w * r.entre(0.35, 0.6), lt = Math.max(hautG, hautD) + pas * r.ent(1, 6);
        calques[calque].push(`<path d="M${f1(lx)} ${f1(lt)}H${f1(lx + lw)}V${f1(lt + (bas - lt) * r.entre(0.3, 0.8))}H${f1(lx)}Z" fill="${V.lavis}"/>`);
      }
      // arêtes verticales, en morceaux
      tirets(calque, x, hautG, x, bas, { couleur: bords[0], tiret: [pas * 2, pas * 9], vide: [ep * 1.5, ep * 4] });
      tirets(calque, x + w, hautD, x + w, bas, { couleur: bords[1], tiret: [pas * 2, pas * 9], vide: [ep * 1.5, ep * 4] });
      // toit
      ligne(calque, x, hautG, x + w, hautD, V.t1);
      if (opt.couronne || r.si(0.22)) {
        const cw = w * r.entre(0.3, 0.55), cx = x + (w - cw) / 2, ch = pas * r.ent(2, 4);
        const yt = Math.min(hautG, hautD);
        ligne(calque, cx, yt, cx, yt - ch, V.t2); ligne(calque, cx + cw, yt, cx + cw, yt - ch, V.t1);
        ligne(calque, cx, yt - ch, cx + cw, yt - ch, V.t1);
        if (r.si(0.6)) ligne(calque, cx + cw / 2, yt - ch, cx + cw / 2, yt - ch - pas * r.ent(2, 5), V.t2);
      }
      const yToit = (xx) => hautG + (hautD - hautG) * ((xx - x) / w);
      const marge = Math.max(ep * 1.8, w * 0.08);
      if (type === "bandes" || type === "biais") {
        // étages : rangées de tirets horizontaux
        for (let y = Math.max(hautG, hautD) + pas * 0.9; y < bas - pas * 0.3; y += pas) {
          if (r.si(0.22)) continue;
          const large = r.si(0.35);
          tirets(calque, x + marge, y, x + w - marge, y, { couleur: t1ou2(pT1), tiret: [w * 0.1, w * 0.42], vide: large ? [w * 0.08, w * 0.3] : [ep * 1.4, ep * 3.2], points: opt.points != null ? opt.points : 0.28, depart: r.entre(0, ep * 2) });
        }
        if (type === "biais") {
          for (let xx = x + marge; xx < x + w - marge; xx += pas * 0.9) {
            const y0 = yToit(xx) + pas * 0.6; const y1 = Math.max(hautG, hautD) + pas * 0.2;
            if (y1 - y0 > ep * 2) ligne(calque, xx, y0, xx, y1, V.t2);
          }
        }
      } else if (type === "grille") {
        const nc = Math.max(2, Math.round(w / (pas * 2.2)));
        for (let y = haut + pas; y < bas - pas * 0.5; y += pas * 1.25) {
          for (let c = 0; c < nc; c++) {
            const cx = x + marge + (w - 2 * marge) * (c + 0.5) / nc, demi = (w - 2 * marge) / nc * 0.32;
            if (r.si(0.12)) continue;
            ligne(calque, cx - demi, y, cx + demi, y, r.si(pT1) ? V.t1 : V.t2);
            if (r.si(opt.points != null ? opt.points : 0.2)) point(calque, cx + demi + ep * 2.2, y, ep * 0.72);
          }
        }
      } else {
        // colonnes : tirets verticaux
        const nc = Math.max(2, Math.round(w / (pas * 1.15)));
        for (let c = 0; c < nc; c++) {
          const cx = x + marge + (w - 2 * marge) * (c + 0.5) / nc;
          tirets(calque, cx, haut + pas, cx, bas, { couleur: t1ou2(pT1), tiret: [pas * 0.8, pas * 3.5], vide: [ep * 1.4, ep * 3], points: opt.points != null ? opt.points : 0.22 });
        }
      }
    }

    // ---------- arbres : couronne de boucles, tronc ----------
    function boucle(calque, x, y, rr, couleur) {
      const a0 = r.entre(0, Math.PI * 2), sens = r.si(0.5) ? 1 : -1, tour = r.entre(1.15, 1.55) * Math.PI * 2;
      const pts = [];
      for (let i = 0; i <= 9; i++) {
        const t = i / 9, a = a0 + sens * tour * t, rx = rr * (0.55 + 0.45 * Math.sin(Math.PI * t));
        pts.push([x + Math.cos(a) * rx + t * rr * 0.9 * Math.cos(a0), y + Math.sin(a) * rx * 0.9 + t * rr * 0.5]);
      }
      trait(calque, courbe(pts), couleur);
    }
    // Feston : petite vague qui part du contour, sort en arrondi et revient en boucle.
    function feston(calque, cx, cy, rx, ry, th, q, couleur) {
      const pts = [], sens = r.si(0.5) ? 1 : -1;
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const a = th + sens * (t - 0.5) * (q / Math.max(rx, ry)) * 2.4;
        const bosse = Math.sin(Math.PI * t) * q * 0.9 + (t > 0.7 ? -(t - 0.7) * q * 1.6 : 0);
        pts.push([cx + Math.cos(a) * (rx + bosse), cy + Math.sin(a) * (ry + bosse)]);
      }
      trait(calque, courbe(pts), couleur);
    }
    function arbre(calque, cx, cy, R, bas) {
      const rx = R * r.entre(0.7, 0.9), ry = R;
      const q = R * r.entre(0.2, 0.28);
      const n = Math.max(6, Math.round((Math.PI * (rx + ry)) / (q * 1.7)));
      const c0 = r.si(0.5) ? V.t1 : V.t2, c1 = c0 === V.t1 ? V.t2 : V.t1;
      // feuillage : contour festonné, ouvert par endroits
      for (let i = 0; i < n; i++) {
        if (r.si(0.22)) continue;
        const th = (i / n) * Math.PI * 2 + r.entre(-0.08, 0.08) - Math.PI / 2;
        if (Math.sin(th) > 0.75 && r.si(0.6)) continue; // le bas du feuillage reste souvent ouvert
        feston(calque, cx, cy, rx, ry, th, q * r.entre(0.8, 1.15), r.si(0.7) ? c0 : c1);
      }
      // quelques boucles à l'intérieur
      for (let i = 0, k = r.ent(2, 4); i < k; i++) {
        const a = r.entre(0, Math.PI * 2), d = r.entre(0.2, 0.6);
        boucle(calque, cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, q * r.entre(0.45, 0.7), c1);
      }
      for (let i = 0, k = r.ent(1, 3); i < k; i++) {
        const a = r.entre(0, Math.PI * 2);
        point(calque, cx + Math.cos(a) * rx * 1.05, cy + Math.sin(a) * ry * 1.05, ep * 0.72);
      }
      // tronc et branches en Y
      const xt = cx + r.entre(-0.08, 0.08) * R;
      tirets(calque, xt, cy + ry * 0.1, xt + r.entre(-1, 1) * ep, bas, { couleur: V.t1, tiret: [R * 0.5, R * 1.4], vide: [ep * 1.5, ep * 3] });
      ligne(calque, xt, cy + ry * 0.35, xt - rx * r.entre(0.3, 0.5), cy - ry * r.entre(0.1, 0.35), V.t1);
      if (r.si(0.7)) ligne(calque, xt, cy + ry * 0.2, xt + rx * r.entre(0.25, 0.45), cy - ry * r.entre(0.2, 0.45), V.t1);
    }

    // ---------- personnages au trait (repère : tête en 0,0 ; hauteur 1 ; coupés en bas) ----------
    const GABARITS = {
      // homme en costume, de profil vers la droite
      costume: {
        sil: [[-0.07, 0.03], [0, -0.02], [0.07, 0.03], [0.085, 0.1], [0.065, 0.17], [0.05, 0.22], [0.16, 0.26], [0.2, 0.36], [0.21, 1.05], [-0.22, 1.05], [-0.21, 0.36], [-0.17, 0.27], [-0.04, 0.22], [-0.075, 0.14]],
        traits: [
          ["1", [[-0.04, 0.19], [-0.075, 0.12], [-0.07, 0.03], [-0.01, -0.015], [0.055, 0.01]]],
          ["1", [[0.055, 0.01], [0.07, 0.05], [0.068, 0.075], [0.085, 0.11], [0.068, 0.12], [0.07, 0.15], [0.055, 0.17], [0.025, 0.18]]],
          ["2", [[-0.07, 0.06], [-0.045, 0.02], [0.0, 0.0], [0.04, 0.03]]],
          ["1", [[-0.015, 0.08], [-0.03, 0.09], [-0.025, 0.115], [-0.012, 0.12]]],
          ["1", [[-0.035, 0.17], [-0.035, 0.225]]],
          ["1", [[0.03, 0.18], [0.035, 0.22]]],
          ["1", [[-0.04, 0.22], [-0.16, 0.265], [-0.205, 0.36], [-0.21, 1.05]]],
          ["1", [[0.035, 0.22], [0.15, 0.26], [0.195, 0.36], [0.2, 1.05]]],
          ["2", [[-0.03, 0.225], [-0.005, 0.27], [0.03, 0.225]]],
          ["1", [[-0.035, 0.235], [-0.02, 0.4], [0.0, 0.62]]],
          ["1", [[0.035, 0.235], [0.03, 0.4], [0.005, 0.62]]],
          ["2", [[-0.005, 0.275], [-0.01, 0.45], [0.0, 0.58]]],
          ["2", [[-0.14, 0.42], [-0.15, 1.05]]],
          ["2", [[0.14, 0.44], [0.14, 1.05]]],
        ],
        points: [[0.05, 0.11], [-0.09, 0.5], [0.09, 0.7], [-0.03, 0.75]],
      },
      // femme aux cheveux longs, de face, tablette à la main
      tablette: {
        sil: [[-0.085, 0.24], [-0.09, 0.05], [-0.04, -0.015], [0.04, -0.015], [0.09, 0.05], [0.085, 0.24], [0.17, 0.28], [0.2, 0.38], [0.21, 1.05], [-0.21, 1.05], [-0.2, 0.38], [-0.17, 0.28]],
        traits: [
          ["1", [[-0.08, 0.27], [-0.09, 0.12], [-0.08, 0.03], [-0.03, -0.012], [0.035, -0.01], [0.08, 0.03], [0.09, 0.13], [0.08, 0.27]]],
          ["1", [[-0.055, 0.05], [-0.06, 0.12], [-0.04, 0.17], [0.0, 0.19], [0.04, 0.17], [0.058, 0.12], [0.055, 0.05]]],
          ["2", [[-0.06, 0.06], [-0.02, 0.025], [0.03, 0.02], [0.06, 0.05]]],
          ["1", [[-0.03, 0.085], [-0.012, 0.085]]],
          ["1", [[0.012, 0.085], [0.03, 0.085]]],
          ["1", [[0.002, 0.095], [-0.006, 0.125], [0.006, 0.128]]],
          ["1", [[-0.015, 0.15], [0.002, 0.155], [0.016, 0.15]]],
          ["1", [[-0.025, 0.185], [-0.025, 0.235]]],
          ["1", [[0.025, 0.185], [0.025, 0.235]]],
          ["1", [[-0.075, 0.27], [-0.17, 0.29], [-0.2, 0.39], [-0.205, 1.05]]],
          ["1", [[0.075, 0.27], [0.17, 0.29], [0.2, 0.39], [0.205, 1.05]]],
          ["2", [[-0.03, 0.25], [0.0, 0.285], [0.03, 0.25]]],
          ["2", [[-0.15, 0.45], [-0.14, 0.62], [-0.06, 0.7], [0.03, 0.66]]],
          ["1", [[-0.06, 0.55], [-0.06, 0.55], [0.08, 0.51], [0.08, 0.51], [0.105, 0.71], [0.105, 0.71], [-0.035, 0.75], [-0.035, 0.75], [-0.06, 0.55], [-0.06, 0.55]]],
          ["2", [[0.15, 0.45], [0.15, 0.62], [0.1, 0.66]]],
        ],
        points: [[-0.045, 0.13], [0.045, 0.13], [0.02, 0.62], [-0.12, 0.9]],
      },
      // jeune homme en pull, bras tendu vers la gauche (il montre quelque chose)
      geste: {
        sil: [[-0.07, 0.03], [0, -0.02], [0.07, 0.03], [0.075, 0.13], [0.04, 0.2], [0.15, 0.25], [0.19, 0.36], [0.2, 1.05], [-0.18, 1.05], [-0.19, 0.5], [-0.3, 0.52], [-0.43, 0.5], [-0.42, 0.44], [-0.3, 0.43], [-0.17, 0.27], [-0.04, 0.2], [-0.075, 0.12]],
        traits: [
          ["1", [[-0.06, 0.15], [-0.075, 0.08], [-0.06, 0.02], [0.0, -0.015], [0.06, 0.02], [0.075, 0.09], [0.06, 0.155], [0.02, 0.185], [-0.02, 0.185], [-0.06, 0.15]]],
          ["2", [[-0.07, 0.07], [-0.05, 0.015], [0.01, -0.005], [0.07, 0.04]]],
          ["1", [[-0.02, 0.08], [-0.008, 0.08]]],
          ["1", [[0.02, 0.08], [0.032, 0.08]]],
          ["1", [[0.008, 0.09], [0.002, 0.12], [0.014, 0.122]]],
          ["1", [[-0.012, 0.145], [0.008, 0.15], [0.026, 0.142]]],
          ["1", [[-0.025, 0.18], [-0.03, 0.22]]], ["1", [[0.03, 0.18], [0.03, 0.22]]],
          ["1", [[-0.035, 0.22], [0.0, 0.25], [0.035, 0.22]]],
          ["1", [[0.035, 0.215], [0.15, 0.255], [0.185, 0.36], [0.195, 1.05]]],
          ["1", [[-0.035, 0.215], [-0.16, 0.27], [-0.29, 0.43], [-0.36, 0.44], [-0.42, 0.43]]],
          ["1", [[-0.42, 0.43], [-0.44, 0.465], [-0.41, 0.49], [-0.36, 0.5], [-0.3, 0.515], [-0.19, 0.49], [-0.18, 1.05]]],
          ["2", [[-0.36, 0.44], [-0.355, 0.5]]],
          ["2", [[-0.12, 0.33], [-0.1, 0.6], [-0.11, 1.05]]],
          ["2", [[0.13, 0.4], [0.13, 1.05]]],
        ],
        points: [[-0.24, 0.44], [0.08, 0.5], [-0.05, 0.8], [0.0, 0.33]],
      },
      // femme au chignon, de profil vers la gauche
      chignon: {
        sil: [[0.09, -0.01], [0.13, 0.03], [0.07, 0.08], [0.06, 0.17], [0.04, 0.21], [0.16, 0.26], [0.19, 0.36], [0.2, 1.05], [-0.2, 1.05], [-0.19, 0.36], [-0.15, 0.26], [-0.03, 0.21], [-0.06, 0.16], [-0.08, 0.11], [-0.065, 0.03], [0.0, -0.01]],
        traits: [
          ["1", [[0.06, 0.15], [0.07, 0.06], [0.04, 0.005], [-0.02, -0.01], [-0.06, 0.03], [-0.065, 0.07], [-0.08, 0.11], [-0.064, 0.12], [-0.065, 0.15], [-0.05, 0.17], [-0.02, 0.18]]],
          ["1", [[0.06, 0.02], [0.1, -0.01], [0.13, 0.02], [0.11, 0.055], [0.07, 0.05]]],
          ["2", [[-0.055, 0.04], [-0.01, 0.025], [0.04, 0.04], [0.065, 0.09]]],
          ["1", [[0.02, 0.09], [0.035, 0.1], [0.028, 0.125]]],
          ["1", [[-0.03, 0.17], [-0.035, 0.215]]], ["1", [[0.045, 0.16], [0.04, 0.21]]],
          ["1", [[-0.035, 0.215], [-0.15, 0.26], [-0.185, 0.36], [-0.195, 1.05]]],
          ["1", [[0.04, 0.21], [0.155, 0.255], [0.185, 0.36], [0.195, 1.05]]],
          ["1", [[-0.035, 0.225], [0.0, 0.33], [0.04, 0.22]]],
          ["2", [[0.0, 0.33], [0.0, 1.05]]],
          ["2", [[-0.13, 0.42], [-0.12, 0.75], [-0.02, 0.8]]],
          ["2", [[0.13, 0.42], [0.135, 1.05]]],
        ],
        points: [[-0.05, 0.115], [0.09, 0.5], [-0.08, 0.6], [0.0, 0.95]],
      },
      // homme de face, col ouvert, carnet sous le bras
      carnet: {
        sil: [[-0.075, 0.04], [0, -0.02], [0.075, 0.04], [0.07, 0.15], [0.035, 0.205], [0.16, 0.25], [0.2, 0.36], [0.21, 1.05], [-0.21, 1.05], [-0.2, 0.36], [-0.16, 0.25], [-0.035, 0.205], [-0.07, 0.15]],
        traits: [
          ["1", [[-0.06, 0.04], [-0.065, 0.12], [-0.045, 0.17], [0.0, 0.195], [0.045, 0.17], [0.065, 0.12], [0.06, 0.04]]],
          ["1", [[-0.07, 0.07], [-0.07, 0.02], [-0.03, -0.015], [0.03, -0.015], [0.07, 0.02], [0.07, 0.07]]],
          ["2", [[-0.06, 0.04], [-0.02, 0.05], [0.03, 0.03], [0.06, 0.045]]],
          ["1", [[-0.03, 0.09], [-0.014, 0.09]]], ["1", [[0.014, 0.09], [0.03, 0.09]]],
          ["1", [[0.0, 0.1], [-0.006, 0.13], [0.008, 0.132]]],
          ["1", [[-0.016, 0.158], [0.016, 0.158]]],
          ["1", [[-0.025, 0.19], [-0.028, 0.23]]], ["1", [[0.025, 0.19], [0.028, 0.23]]],
          ["1", [[-0.03, 0.22], [-0.16, 0.255], [-0.2, 0.37], [-0.205, 1.05]]],
          ["1", [[0.03, 0.22], [0.16, 0.255], [0.2, 0.37], [0.205, 1.05]]],
          ["1", [[-0.045, 0.225], [0.0, 0.3], [0.045, 0.225]]],
          ["2", [[0.0, 0.3], [0.005, 0.5], [0.0, 0.75]]],
          ["1", [[0.08, 0.5], [0.08, 0.5], [0.2, 0.475], [0.2, 0.475], [0.215, 0.74], [0.215, 0.74], [0.1, 0.765], [0.1, 0.765], [0.08, 0.5], [0.08, 0.5]]],
          ["2", [[-0.14, 0.42], [-0.15, 1.05]]],
        ],
        points: [[0.0, 0.4], [0.0, 0.6], [-0.1, 0.75], [0.15, 0.62]],
      },
    };
    const NOMS_GABARITS = Object.keys(GABARITS);

    function personne(nom, x, y, h, miroir) {
      const g = GABARITS[nom], s = miroir ? -1 : 1;
      const P = (p) => [x + s * p[0] * h, y + p[1] * h];
      const e = Math.max(ep * 0.9, Math.min(ep * 1.15, h * 0.0105));
      const pc = calques.personnes;
      pc.push(`<path d="${courbe(g.sil.map(P), true)}" fill="${V.remplissage}"/>`);
      for (const [c, pts] of g.traits) {
        const jit = pts.map((p) => P([p[0] + r.entre(-0.003, 0.003), p[1] + r.entre(-0.003, 0.003)]));
        pc.push(`<path d="${courbe(jit)}" stroke="${c === "1" ? V.t1 : V.t2}" stroke-width="${f1(e)}"/>`);
      }
      for (const p of g.points) { const q = P(p); pc.push(`<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(e * 0.75)}" fill="${V.point}"/>`); }
    }

    // ---------- composition ----------
    const ciel = H * (o.ciel != null ? o.ciel : 0.07);    // blanc au-dessus des tours
    const zone = o.personnes || (scene === "reunion" ? "centre" : "droite");
    const sansPersonnes = zone === "aucune";

    function rangee(calque, haut, bas, pFonce, wMin, wMax) {
      let x = -r.entre(0.01, 0.05) * L;
      while (x < L) {
        const w = r.entre(wMin, wMax) * (H > L ? H * 0.8 : Math.min(L, H * 1.8));
        const top = r.entre(haut[0], haut[1]);
        tour(calque, x, w, top, bas, { fonce: pFonce, lavis: o.lavis ? r.si(0.12) : false });
        x += w + r.entre(0.012, 0.05) * Math.min(L, H * 1.8);
      }
    }

    if (scene === "campus") {
      rangee("fond", [ciel, H * 0.4], H * 1.02, 0.2, 0.05, 0.09);
      // bâtiment de l'école : large, bas, grandes baies et entrée en arc
      const bx = L * r.entre(0.06, 0.18), bw = L * r.entre(0.5, 0.62), bt = H * r.entre(0.36, 0.44);
      tour("milieu", bx, bw, bt, H * 1.02, { type: "grille", fonce: 0.55, pas: 22 * u, points: 0.15 });
      const ax = bx + bw * 0.42, aw = bw * 0.16, ay = H * 0.72;
      calques.milieu.push(`<path d="M${f1(ax)} ${f1(H * 1.02)}V${f1(ay)}A${f1(aw / 2)} ${f1(aw / 2)} 0 0 1 ${f1(ax + aw)} ${f1(ay)}V${f1(H * 1.02)}" fill="${V.remplissage}" stroke="${V.t1}" stroke-width="${f1(ep)}"/>`);
      for (let i = 1; i < 4; i++) ligne("milieu", ax + aw * i / 4, ay - aw * 0.3, ax + aw * i / 4, H * 1.02, V.t2);
      ligne("milieu", bx - bw * 0.02, bt - 6 * u, bx + bw * 1.02, bt - 6 * u, V.t1);
    } else {
      rangee("fond", [ciel, H * 0.3], H * 1.02, 0.25, 0.045, 0.08);
      rangee("milieu", [H * 0.38, H * 0.62], H * 1.02, 0.5, 0.05, 0.09);
    }

    let courbeCours = null;
    if (scene === "bourse") {
      // courbe de cours : monte avec des à-coups, tirets et points
      const pts = []; let y = H * r.entre(0.72, 0.8);
      for (let i = 0; i <= 14; i++) {
        pts.push([L * (0.02 + 0.96 * i / 14), y]);
        y -= H * r.entre(-0.04, 0.085);
        y = Math.max(H * 0.12, Math.min(H * 0.85, y));
      }
      courbeCours = pts;
    }

    // arbres au premier plan
    const nA = Math.max(3, Math.round(L / (H * (scene === "reunion" ? 0.35 : 0.24))));
    for (let i = 0; i < nA; i++) {
      const cx = L * (i + r.entre(0.15, 0.85)) / nA;
      const R = H * r.entre(0.11, 0.17);
      arbre("devant", cx, H * r.entre(0.62, 0.8), R, H * 1.02);
    }

    // la courbe de cours passe devant les arbres
    if (courbeCours) {
      const pts = courbeCours;
      calques.devant.push(`<path d="${courbe(pts)}" stroke="${V.remplissage}" stroke-width="${f1(ep * 5)}"/>`);
      for (let i = 0; i < pts.length - 1; i++) {
        tirets("devant", pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], { couleur: V.t1, e: ep * 1.5, tiret: [L * 0.014, L * 0.035], vide: [ep * 1.3, ep * 2.2] });
        calques.devant.push(`<circle cx="${f1(pts[i + 1][0])}" cy="${f1(pts[i + 1][1])}" r="${f1(ep * 2.2)}" fill="${V.remplissage}" stroke="${V.t1}" stroke-width="${f1(ep)}"/>`);
      }
    }

    // personnages
    if (!sansPersonnes) {
      const n = o.nombre || (scene === "reunion" ? 5 : r.ent(3, 4));
      const hp = H * (o.taille_personnes || (scene === "reunion" ? 0.66 : 0.5));
      const largeurGroupe = Math.min(L * (scene === "reunion" ? 0.8 : 0.5), n * hp * 0.4);
      const debut = zone === "gauche" ? L * 0.06 : zone === "centre" ? (L - largeurGroupe) / 2 : L * 0.96 - largeurGroupe;
      const ordre = [...NOMS_GABARITS].sort(() => r() - 0.5);
      if (!ordre.slice(0, n).includes("costume")) ordre[n - 1] = "costume";
      const places = [];
      for (let i = 0; i < n; i++) {
        const h = hp * r.entre(0.86, 1.06);
        const x = debut + largeurGroupe * (n === 1 ? 0.5 : i / (n - 1)) + r.entre(-0.02, 0.02) * hp;
        places.push({ nom: ordre[i % ordre.length], x, y: H - h * r.entre(0.82, 0.9), h, miroir: r.si(0.5) });
      }
      // du fond vers l'avant : les plus petits d'abord
      places.sort((a, b) => a.h - b.h).forEach((p) => personne(p.nom, p.x, p.y, p.h, p.miroir));
    }

    const fond = o.fond === false || V.fond === "transparent" ? "" : `<rect width="${L}" height="${H}" fill="${V.fond}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" preserveAspectRatio="xMidYMid slice">${fond}` +
      `<g fill="none" stroke-linecap="round" stroke-linejoin="round">` +
      ["lavis", "fond", "milieu", "devant", "personnes"].map((k) => `<g>${calques[k].join("")}</g>`).join("") +
      `</g></svg>`;
  }

  const api = { SCENES, VARIANTES, dessiner };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else racine.AFIllustrations = api;
})(typeof window !== "undefined" ? window : globalThis);

/* Studio Audencia Finance : illustrations à l'encre et au lavis.
   Personnages corporate élancés (costume, tailleur, porte-documents, tablette, journal financier),
   cernés d'un trait d'encre nuit et colorés en aplats de lavis bleus de l'association sur papier ivoire,
   posés sur une ombre au sol. Dessin vectoriel fait par le code : aucune image générée par une IA.
   Fonctionne dans Node et dans un navigateur ; appelé par illustrations.js quand style = "encre". */
(function (racine) {
  "use strict";

  const SCENES = {
    entretien: "Deux professionnels en discussion : une analyste à la tablette, un banquier au porte-documents",
    lecture:   "Un lecteur plongé dans le journal financier, un banquier qui passe",
    equipe:    "Trois personnages : analyste, banquier, lecteur",
    banquier:  "Un banquier seul, porte-documents à la main",
    analyste:  "Une analyste seule, tablette en main",
    lecteur:   "Un lecteur seul derrière son journal",
  };

  // Couleurs : encre nuit, lavis marine vif, lavis moyen (marine vif éclairci), lavis clair (glacier), papier ivoire.
  const C = { encre: "#0b1830", fonce: "#1f4488", moyen: "#6d8fca", clair: "#c3d8f3", papier: "#f6f3ec" };

  // Personnages : repère haut de la tête = 0, semelles = 1, axe du corps en x = 0, tournés vers la droite.
  // Chaque partie : f = lavis (ou papier), p = contour ; l = trait seul ; d = point.
  const FIGURES = {
    banquier: [
      { f: "clair", p: [[-0.05, 0.5], [-0.005, 0.5], [-0.015, 0.75], [-0.025, 0.948], [-0.068, 0.95], [-0.064, 0.75]] },
      { f: "clair", p: [[0.0, 0.5], [0.045, 0.5], [0.056, 0.73], [0.075, 0.944], [0.032, 0.948], [0.013, 0.74]] },
      { f: "encre", p: [[-0.075, 0.946], [-0.022, 0.946], [-0.004, 0.97], [-0.02, 0.986], [-0.08, 0.986]] },
      { f: "encre", p: [[0.026, 0.943], [0.08, 0.939], [0.106, 0.962], [0.095, 0.979], [0.026, 0.979]] },
      // bras arrière et porte-documents
      { f: "fonce", p: [[-0.058, 0.19], [-0.032, 0.2], [-0.04, 0.33], [-0.048, 0.455], [-0.078, 0.455], [-0.079, 0.32]] },
      { f: "papier", p: [[-0.076, 0.455], [-0.05, 0.455], [-0.052, 0.49], [-0.07, 0.495]] },
      { droit: true, f: "moyen", p: [[-0.125, 0.5], [-0.005, 0.497], [-0.004, 0.625], [-0.122, 0.628]] },
      { l: [[-0.085, 0.5], [-0.082, 0.478], [-0.045, 0.476], [-0.043, 0.498]] },
      { l: [[-0.124, 0.535], [-0.005, 0.532]], w: 0.7 },
      { d: [-0.064, 0.545], r: 1.4 },
      // veste
      { f: "fonce", p: [[-0.025, 0.165], [-0.064, 0.185], [-0.079, 0.26], [-0.078, 0.4], [-0.074, 0.565], [0.0, 0.58], [0.05, 0.56], [0.056, 0.42], [0.061, 0.3], [0.055, 0.2], [0.025, 0.165]] },
      { f: "papier", p: [[-0.003, 0.167], [0.033, 0.167], [0.019, 0.29]] },
      { f: "encre", p: [[0.011, 0.176], [0.023, 0.176], [0.026, 0.268], [0.017, 0.286], [0.009, 0.268]] },
      { l: [[-0.003, 0.168], [0.017, 0.31]] }, { l: [[0.033, 0.168], [0.02, 0.31]] },
      { l: [[0.03, 0.4], [0.048, 0.398]], w: 0.7 },
      { d: [0.022, 0.37], r: 1.3 }, { d: [0.02, 0.44], r: 1.3 },
      // cou, tête de profil, cheveux
      { f: "papier", p: [[-0.013, 0.143], [0.013, 0.146], [0.013, 0.172], [-0.015, 0.172]] },
      { f: "papier", p: [[-0.03, 0.06], [-0.037, 0.09], [-0.031, 0.12], [-0.015, 0.143], [0.005, 0.151], [0.021, 0.147], [0.027, 0.135], [0.032, 0.128], [0.029, 0.12], [0.045, 0.107], [0.033, 0.095], [0.032, 0.074], [0.02, 0.046], [-0.01, 0.04]] },
      { f: "encre", p: [[-0.036, 0.086], [-0.039, 0.055], [-0.02, 0.03], [0.012, 0.027], [0.031, 0.04], [0.034, 0.06], [0.016, 0.052], [-0.008, 0.056], [-0.02, 0.078]] },
      { d: [0.021, 0.087], r: 1.3 }, { l: [[0.012, 0.081], [0.026, 0.079]], w: 0.7 },
      { l: [[-0.012, 0.096], [-0.018, 0.103], [-0.013, 0.113]], w: 0.8 },
      { l: [[0.013, 0.134], [0.025, 0.133]], w: 0.7 },
      // bras avant, la main tendue
      { f: "fonce", p: [[0.034, 0.2], [0.058, 0.208], [0.072, 0.29], [0.108, 0.352], [0.098, 0.374], [0.058, 0.33], [0.043, 0.28]] },
      { f: "papier", p: [[0.1, 0.348], [0.118, 0.343], [0.138, 0.35], [0.142, 0.36], [0.12, 0.372], [0.1, 0.373]] },
    ],
    analyste: [
      { f: "clair", p: [[-0.029, 0.78], [-0.012, 0.78], [-0.014, 0.948], [-0.03, 0.948]] },
      { f: "clair", p: [[0.008, 0.78], [0.025, 0.78], [0.032, 0.946], [0.014, 0.946]] },
      { f: "encre", p: [[-0.036, 0.944], [-0.008, 0.944], [0.004, 0.968], [-0.004, 0.982], [-0.03, 0.982], [-0.035, 0.97]] },
      { f: "encre", p: [[0.01, 0.942], [0.036, 0.942], [0.05, 0.965], [0.043, 0.979], [0.016, 0.979], [0.012, 0.966]] },
      { f: "moyen", p: [[-0.05, 0.45], [0.042, 0.45], [0.046, 0.6], [0.037, 0.79], [-0.045, 0.79], [-0.055, 0.6]] },
      { l: [[0.0, 0.6], [0.002, 0.79]], w: 0.7 },
      // bras arrière le long du corps
      { f: "fonce", p: [[-0.05, 0.19], [-0.03, 0.2], [-0.04, 0.34], [-0.045, 0.47], [-0.068, 0.47], [-0.068, 0.33]] },
      { f: "papier", p: [[-0.067, 0.468], [-0.046, 0.468], [-0.048, 0.5], [-0.062, 0.503]] },
      // veste de tailleur
      { f: "fonce", p: [[-0.02, 0.16], [-0.054, 0.18], [-0.064, 0.26], [-0.054, 0.36], [-0.064, 0.565], [0.046, 0.565], [0.04, 0.4], [0.05, 0.28], [0.045, 0.19], [0.018, 0.16]] },
      { f: "papier", p: [[-0.006, 0.163], [0.022, 0.163], [0.009, 0.255]] },
      { l: [[-0.006, 0.164], [0.008, 0.29]] }, { l: [[0.022, 0.164], [0.01, 0.29]] },
      { d: [0.011, 0.34], r: 1.3 }, { d: [0.011, 0.4], r: 1.3 },
      { f: "papier", p: [[-0.011, 0.138], [0.011, 0.14], [0.011, 0.167], [-0.013, 0.167]] },
      { f: "papier", p: [[-0.027, 0.06], [-0.033, 0.09], [-0.028, 0.118], [-0.012, 0.138], [0.004, 0.145], [0.018, 0.141], [0.024, 0.13], [0.027, 0.123], [0.025, 0.115], [0.039, 0.104], [0.028, 0.092], [0.028, 0.072], [0.017, 0.046], [-0.008, 0.04]] },
      // carré court
      { f: "encre", p: [[-0.04, 0.135], [-0.045, 0.085], [-0.032, 0.042], [-0.004, 0.026], [0.024, 0.034], [0.035, 0.06], [0.03, 0.068], [0.008, 0.06], [-0.006, 0.074], [-0.012, 0.105], [-0.016, 0.138]] },
      { d: [0.018, 0.085], r: 1.2 }, { l: [[0.01, 0.13], [0.021, 0.128]], w: 0.7 },
      { d: [-0.014, 0.12], r: 1.3, f: "moyen" },
      // bras avant replié, tablette
      { droit: true, f: "clair", p: [[0.062, 0.262], [0.118, 0.252], [0.124, 0.338], [0.068, 0.348]] },
      { l: [[0.072, 0.32], [0.085, 0.305], [0.097, 0.31], [0.112, 0.285]], w: 0.8 },
      { f: "fonce", p: [[0.03, 0.19], [0.053, 0.2], [0.058, 0.29], [0.085, 0.318], [0.08, 0.345], [0.045, 0.325]] },
      { f: "papier", p: [[0.08, 0.316], [0.1, 0.318], [0.104, 0.338], [0.082, 0.345]] },
    ],
    lecteur: [
      { f: "clair", p: [[-0.045, 0.5], [-0.004, 0.5], [-0.009, 0.948], [-0.048, 0.948]] },
      { f: "clair", p: [[0.004, 0.5], [0.045, 0.5], [0.05, 0.946], [0.011, 0.946]] },
      { f: "encre", p: [[-0.06, 0.944], [-0.006, 0.944], [0.0, 0.966], [-0.012, 0.982], [-0.064, 0.982]] },
      { f: "encre", p: [[0.008, 0.942], [0.062, 0.942], [0.07, 0.965], [0.06, 0.98], [0.008, 0.98]] },
      { f: "fonce", p: [[-0.072, 0.2], [0.072, 0.2], [0.078, 0.4], [0.072, 0.57], [-0.072, 0.57], [-0.078, 0.4]] },
      { l: [[0.0, 0.43], [0.0, 0.57]], w: 0.7 },
      // tête au-dessus du journal, sourcils levés
      { f: "papier", p: [[-0.038, 0.14], [-0.042, 0.075], [-0.03, 0.035], [0.0, 0.024], [0.03, 0.035], [0.042, 0.075], [0.038, 0.14]] },
      { f: "encre", p: [[-0.042, 0.075], [-0.04, 0.042], [-0.018, 0.022], [0.016, 0.02], [0.038, 0.036], [0.043, 0.07], [0.03, 0.05], [0.0, 0.044], [-0.026, 0.05]] },
      { d: [-0.014, 0.1], r: 1.4 }, { d: [0.016, 0.1], r: 1.4 },
      { l: [[-0.024, 0.083], [-0.006, 0.078]], w: 0.8 }, { l: [[0.006, 0.078], [0.024, 0.083]], w: 0.8 },
      // manches derrière le journal
      { f: "fonce", p: [[-0.07, 0.21], [-0.1, 0.25], [-0.125, 0.3], [-0.11, 0.33], [-0.06, 0.28]] },
      { f: "fonce", p: [[0.07, 0.21], [0.1, 0.25], [0.125, 0.3], [0.11, 0.33], [0.06, 0.28]] },
      // journal financier : titre, colonnes, petit graphique
      { droit: true, f: "papier", p: [[-0.13, 0.12], [0.128, 0.11], [0.138, 0.43], [-0.121, 0.44]] },
      { l: [[0.003, 0.118], [0.008, 0.435]], w: 0.7 },
      { l: [[-0.115, 0.142], [-0.02, 0.139]], w: 2.2 },
      { l: [[0.02, 0.137], [0.11, 0.134]], w: 2.2 },
      { l: [[-0.112, 0.175], [-0.02, 0.173]], w: 0.6 }, { l: [[-0.112, 0.195], [-0.02, 0.193]], w: 0.6 },
      { l: [[-0.111, 0.215], [-0.02, 0.213]], w: 0.6 }, { l: [[-0.11, 0.38], [-0.02, 0.378]], w: 0.6 },
      { l: [[-0.109, 0.4], [-0.02, 0.398]], w: 0.6 }, { l: [[-0.108, 0.42], [-0.03, 0.418]], w: 0.6 },
      { droit: true, f: "clair", p: [[-0.11, 0.235], [-0.022, 0.233], [-0.02, 0.36], [-0.108, 0.362]] },
      { l: [[-0.1, 0.34], [-0.08, 0.315], [-0.065, 0.325], [-0.045, 0.28], [-0.03, 0.26]], w: 1.1, c: "fonce" },
      { l: [[0.022, 0.17], [0.118, 0.167]], w: 0.6 }, { l: [[0.022, 0.19], [0.119, 0.187]], w: 0.6 },
      { l: [[0.023, 0.21], [0.12, 0.207]], w: 0.6 }, { l: [[0.023, 0.23], [0.12, 0.227]], w: 0.6 },
      { l: [[0.024, 0.25], [0.121, 0.247]], w: 0.6 }, { l: [[0.024, 0.27], [0.1, 0.268]], w: 0.6 },
      { l: [[0.025, 0.31], [0.122, 0.307]], w: 1.6 },
      { l: [[0.025, 0.34], [0.123, 0.337]], w: 0.6 }, { l: [[0.026, 0.36], [0.123, 0.357]], w: 0.6 },
      { l: [[0.026, 0.38], [0.124, 0.377]], w: 0.6 }, { l: [[0.026, 0.4], [0.124, 0.397]], w: 0.6 },
      { f: "papier", p: [[-0.142, 0.255], [-0.122, 0.25], [-0.116, 0.275], [-0.138, 0.282]] },
      { f: "papier", p: [[0.128, 0.25], [0.148, 0.255], [0.146, 0.28], [0.124, 0.276]] },
    ],
  };

  function hasard(graine) {
    let a = (graine >>> 0) || 1;
    return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const f1 = (n) => Math.round(n * 10) / 10;
  function courbe(pts, fermee) {
    const P = fermee ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
    let d = `M${f1(P[1][0])} ${f1(P[1][1])}`;
    for (let i = 1; i < P.length - 2; i++) {
      const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
      // tension forte : angles nets, comme un contour à la plume
      const k = 0.1;
      d += ` C${f1(p1[0] + (p2[0] - p0[0]) * k)} ${f1(p1[1] + (p2[1] - p0[1]) * k)} ${f1(p2[0] - (p3[0] - p1[0]) * k)} ${f1(p2[1] - (p3[1] - p1[1]) * k)} ${f1(p2[0])} ${f1(p2[1])}`;
    }
    return fermee ? d + "Z" : d;
  }

  function dessiner(o) {
    const L = o.largeur || 1920, H = o.hauteur || 1080;
    const scene = o.scene || "entretien";
    if (!SCENES[scene]) throw new Error(`Scène à l'encre inconnue : ${scene}. Scènes : ${Object.keys(SCENES).join(", ")}`);
    const r = hasard(o.graine != null ? o.graine : 1);
    const g = (o.graine || 1) % 97;
    const fond = o.fond || (o.variante === "blanc" ? "#ffffff" : C.papier);

    // Hauteur des personnages : la plus grande qui tient dans le cadre (marge en haut, ombre en bas).
    // zone : part de la hauteur où poser les personnages (le reste reste du papier, sous un cartouche par exemple)
    const Z = H * (o.zone || 1);
    const sol = Z * 0.9;
    const h = Math.min(Z * 0.82, L * 1.25);
    const ep = Math.max(1.6, h / 330);       // épaisseur du trait d'encre

    const distribution = {
      entretien: [["analyste", false], ["banquier", true]],
      lecture: [["lecteur", false], ["banquier", true]],
      equipe: [["analyste", false], ["lecteur", false], ["banquier", true]],
      banquier: [["banquier", false]], analyste: [["analyste", false]], lecteur: [["lecteur", false]],
    }[scene];
    const ecart = h * (scene === "equipe" ? 0.27 : 0.3);
    const largeurGroupe = ecart * (distribution.length - 1);
    const pos = o.position || (L / H > 1.2 ? "droite" : "centre");
    const cx = pos === "gauche" ? L * 0.3 : pos === "droite" ? L * 0.7 : L / 2;
    const debut = Math.min(L - h * 0.17 - largeurGroupe, Math.max(h * 0.17, cx - largeurGroupe / 2));

    const lavis = [], encre = [];
    const lavisDe = (cle) => cle === "papier" ? null : C[cle];
    distribution.forEach(([nom, miroir], i) => {
      const x0 = debut + ecart * i + (r() - 0.5) * h * 0.02;
      const s = miroir ? -1 : 1, hh = h * (1 + (r() - 0.5) * 0.05);
      const pente = (miroir ? -1 : 1) * hh * 0.025;  // léger penché vers l'interlocuteur
      // silhouettes élancées : les largeurs sont resserrées
      const P = (p) => [x0 + s * p[0] * hh * 0.84 + pente * (1 - p[1]), sol - hh + p[1] * hh];
      for (const part of FIGURES[nom]) {
        if (part.p) {
          const pts = part.p.map(P);
          const d = part.droit ? `M${pts.map((q) => f1(q[0]) + " " + f1(q[1])).join("L")}Z` : courbe(pts, true);
          const c = lavisDe(part.f);
          // l'aplat déborde un peu du trait, comme un lavis posé à la main
          // dans la couche de lavis, le papier et l'encre effacent ce qui est derrière (blanc : neutre en produit)
          lavis.push(`<path d="${d}" fill="${c && part.f !== "encre" ? c : "#ffffff"}"/>`);
          // chaque forme cache ce qui est derrière elle ; le lavis vient ensuite colorer le papier
          encre.push(`<path d="${d}" fill="${part.f === "encre" ? C.encre : fond}" stroke="${C.encre}" stroke-width="${f1(ep)}"/>`);
        } else if (part.l) {
          encre.push(`<path d="${courbe(part.l.map(P))}" fill="none" stroke="${part.c ? C[part.c] : C.encre}" stroke-width="${f1(ep * (part.w || 1))}"/>`);
        } else if (part.d) {
          const q = P(part.d);
          encre.push(`<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(ep * (part.r || 1.2) * 0.9)}" fill="${part.f ? C[part.f] : C.encre}"/>`);
        }
      }
    });

    // ombre au sol, sous tout le groupe
    const ox0 = debut - h * 0.2, ox1 = debut + largeurGroupe + h * 0.2;
    const ombre = `<path d="${courbe([[ox0, sol + h * 0.005], [ox0 + h * 0.06, sol - h * 0.022], [ox1 - h * 0.08, sol - h * 0.026], [ox1, sol - h * 0.002], [ox1 - h * 0.05, sol + h * 0.03], [ox0 + h * 0.07, sol + h * 0.034]], true)}" fill="${C.encre}"/>`;

    const filtres = `<defs>
      <filter id="lavis${g}" x="0" y="0" width="${L}" height="${H}" filterUnits="userSpaceOnUse">
        <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="${g}" result="bruit"/>
        <feDisplacementMap in="SourceGraphic" in2="bruit" scale="${f1(ep * 3.2)}" xChannelSelector="R" yChannelSelector="G" result="bord"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.009" numOctaves="3" seed="${g + 7}" result="nappe"/>
        <feColorMatrix in="nappe" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0.55 0 0 0.62" result="grain"/>
        <feComposite in="bord" in2="grain" operator="in"/>
      </filter>
      <filter id="plume${g}" x="0" y="0" width="${L}" height="${H}" filterUnits="userSpaceOnUse">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${g + 3}" result="b"/>
        <feDisplacementMap in="SourceGraphic" in2="b" scale="${f1(ep * 1.3)}" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <filter id="papier${g}" x="0" y="0" width="${L}" height="${H}" filterUnits="userSpaceOnUse">
        <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="${g + 11}" result="t"/>
        <feColorMatrix in="t" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0 0.3  0 0 0 0.06 0"/>
      </filter>
    </defs>`;
    const decal = f1(ep * 1.4);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" preserveAspectRatio="xMidYMid slice">${filtres}` +
      `<rect width="${L}" height="${H}" fill="${fond}"/><rect width="${L}" height="${H}" filter="url(#papier${g})"/>` +
      `<g filter="url(#plume${g})">${ombre}</g>` +
      `<g stroke-linecap="round" stroke-linejoin="round" filter="url(#plume${g})">${encre.join("")}</g>` +
      `<g filter="url(#lavis${g})" transform="translate(${decal} ${decal})" style="mix-blend-mode:multiply" opacity="0.92">${lavis.join("")}</g>` +
      `</svg>`;
  }

  const api = { SCENES, COULEURS: C, dessiner };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else racine.AFEncre = api;
})(typeof window !== "undefined" ? window : globalThis);

/* Studio Audencia Finance : illustrations à l'encre et au lavis.
   Personnages corporate élancés, hommes et femmes, cernés d'un trait d'encre nuit et colorés en aplats
   de lavis bleus de l'association sur papier ivoire, posés sur une ombre au sol, dans des décors dessinés
   de la même main (bureau, salle de marchés, conférence, afterwork, quais de Nantes, campus, ville).
   Un personnage se compose : silhouette (homme, femme en jupe ou en pantalon), coiffure, couleur de tenue,
   geste du bras avant (main tendue, poignée de main, tablette, téléphone, café, ordinateur, montrer…)
   et du bras arrière (le long du corps, porte-documents).
   Dessin vectoriel fait par le code : aucune image générée par une IA.
   Fonctionne dans Node et dans un navigateur ; appelé par illustrations.js quand style = "encre". */
(function (racine) {
  "use strict";

  // Couleurs : encre nuit, lavis marine vif, lavis moyen (marine vif éclairci), lavis clair (glacier soutenu), papier ivoire.
  const C = { encre: "#0b1830", fonce: "#1f4488", moyen: "#6d8fca", clair: "#c3d8f3", papier: "#f6f3ec" };

  // ---------- pièces des personnages (repère : haut de la tête 0, semelles 1, tournés vers la droite) ----------
  // Une pièce : f = lavis ("fonce", "moyen", "clair", "encre", "papier", ou une clé de tenue : "veste", "bas"),
  // p = contour fermé (droit: true pour des angles nets) ; l = trait seul (w = épaisseur relative) ; d = point.
  const VISAGE_H = [[-0.03, 0.06], [-0.037, 0.09], [-0.031, 0.12], [-0.015, 0.143], [0.005, 0.151], [0.021, 0.147], [0.027, 0.135], [0.032, 0.128], [0.029, 0.12], [0.045, 0.107], [0.033, 0.095], [0.032, 0.074], [0.02, 0.046], [-0.01, 0.04]];
  const VISAGE_F = [[-0.027, 0.06], [-0.033, 0.09], [-0.028, 0.118], [-0.012, 0.138], [0.004, 0.145], [0.018, 0.141], [0.024, 0.13], [0.027, 0.123], [0.025, 0.115], [0.039, 0.104], [0.028, 0.092], [0.028, 0.072], [0.017, 0.046], [-0.008, 0.04]];

  const CHEVEUX = {
    // hommes
    court: [{ f: "encre", p: [[-0.036, 0.086], [-0.039, 0.055], [-0.02, 0.03], [0.012, 0.027], [0.031, 0.04], [0.034, 0.06], [0.016, 0.052], [-0.008, 0.056], [-0.02, 0.078]] }],
    raie: [{ f: "encre", p: [[-0.036, 0.086], [-0.04, 0.05], [-0.022, 0.028], [0.008, 0.023], [0.03, 0.031], [0.037, 0.054], [0.022, 0.046], [0.002, 0.039], [-0.01, 0.05], [-0.02, 0.078]] }, { l: [[0.002, 0.039], [-0.012, 0.027]], w: 0.6, c: "papier" }],
    gris: [{ f: "moyen", p: [[-0.036, 0.086], [-0.039, 0.055], [-0.02, 0.03], [0.012, 0.027], [0.031, 0.04], [0.034, 0.06], [0.016, 0.052], [-0.008, 0.056], [-0.02, 0.078]] }],
    boucles: [{ f: "encre", p: [[-0.04, 0.092], [-0.047, 0.062], [-0.036, 0.03], [-0.012, 0.015], [0.016, 0.016], [0.036, 0.03], [0.042, 0.056], [0.028, 0.058], [0.012, 0.05], [-0.006, 0.06], [-0.02, 0.084]] }],
    degarni: [{ f: "moyen", p: [[-0.036, 0.095], [-0.039, 0.062], [-0.03, 0.05], [-0.022, 0.06], [-0.024, 0.09]] }, { l: [[-0.028, 0.045], [0.0, 0.034], [0.025, 0.042]], w: 0.6 }],
    // femmes
    carre: [{ f: "encre", p: [[-0.04, 0.135], [-0.045, 0.085], [-0.032, 0.042], [-0.004, 0.026], [0.024, 0.034], [0.035, 0.06], [0.03, 0.068], [0.008, 0.06], [-0.006, 0.074], [-0.012, 0.105], [-0.016, 0.138]] }],
    queue: [{ f: "encre", p: [[-0.033, 0.09], [-0.036, 0.055], [-0.02, 0.032], [0.006, 0.026], [0.026, 0.036], [0.034, 0.058], [0.02, 0.052], [0.0, 0.05], [-0.015, 0.06], [-0.022, 0.085]] },
      { f: "encre", p: [[-0.032, 0.048], [-0.052, 0.052], [-0.066, 0.09], [-0.064, 0.145], [-0.052, 0.13], [-0.048, 0.09], [-0.036, 0.068]] }],
    chignon: [{ f: "encre", p: [[-0.033, 0.09], [-0.036, 0.055], [-0.02, 0.032], [0.006, 0.026], [0.026, 0.036], [0.034, 0.058], [0.02, 0.052], [0.0, 0.05], [-0.015, 0.06], [-0.022, 0.085]] },
      { f: "encre", p: [[-0.05, 0.03], [-0.032, 0.022], [-0.022, 0.036], [-0.03, 0.054], [-0.048, 0.054], [-0.056, 0.042]] }],
    longs: [{ f: "encre", p: [[-0.034, 0.05], [-0.016, 0.028], [0.008, 0.024], [0.028, 0.034], [0.036, 0.058], [0.02, 0.054], [0.002, 0.05], [-0.01, 0.07], [-0.012, 0.12], [-0.006, 0.18], [-0.03, 0.21], [-0.052, 0.19], [-0.05, 0.12], [-0.046, 0.08]] }],
    grise: [{ f: "moyen", p: [[-0.04, 0.135], [-0.045, 0.085], [-0.032, 0.042], [-0.004, 0.026], [0.024, 0.034], [0.035, 0.06], [0.03, 0.068], [0.008, 0.06], [-0.006, 0.074], [-0.012, 0.105], [-0.016, 0.138]] }],
  };

  // Silhouettes : jambes, chaussures, veste (couleurs "veste" et "bas" choisies par personnage)
  const JAMBES = {
    homme: [
      { f: "bas", p: [[-0.05, 0.5], [-0.005, 0.5], [-0.015, 0.75], [-0.025, 0.948], [-0.068, 0.95], [-0.064, 0.75]] },
      { f: "bas", p: [[0.0, 0.5], [0.045, 0.5], [0.056, 0.73], [0.075, 0.944], [0.032, 0.948], [0.013, 0.74]] },
      { f: "encre", p: [[-0.075, 0.946], [-0.022, 0.946], [-0.004, 0.97], [-0.02, 0.986], [-0.08, 0.986]] },
      { f: "encre", p: [[0.026, 0.943], [0.08, 0.939], [0.106, 0.962], [0.095, 0.979], [0.026, 0.979]] },
    ],
    pantalon: [
      { f: "bas", p: [[-0.042, 0.5], [-0.004, 0.5], [-0.012, 0.75], [-0.018, 0.948], [-0.052, 0.95], [-0.05, 0.75]] },
      { f: "bas", p: [[0.002, 0.5], [0.04, 0.5], [0.046, 0.73], [0.058, 0.944], [0.024, 0.948], [0.012, 0.74]] },
      { f: "encre", p: [[-0.056, 0.946], [-0.016, 0.946], [-0.004, 0.968], [-0.012, 0.982], [-0.05, 0.982], [-0.056, 0.97]] },
      { f: "encre", p: [[0.02, 0.942], [0.06, 0.942], [0.074, 0.965], [0.066, 0.979], [0.026, 0.979], [0.022, 0.966]] },
    ],
    jupe: [
      { f: "clair", p: [[-0.029, 0.78], [-0.012, 0.78], [-0.014, 0.948], [-0.03, 0.948]] },
      { f: "clair", p: [[0.008, 0.78], [0.025, 0.78], [0.032, 0.946], [0.014, 0.946]] },
      { f: "encre", p: [[-0.036, 0.944], [-0.008, 0.944], [0.004, 0.968], [-0.004, 0.982], [-0.03, 0.982], [-0.035, 0.97]] },
      { f: "encre", p: [[0.01, 0.942], [0.036, 0.942], [0.05, 0.965], [0.043, 0.979], [0.016, 0.979], [0.012, 0.966]] },
      { f: "bas", p: [[-0.05, 0.45], [0.042, 0.45], [0.046, 0.6], [0.037, 0.79], [-0.045, 0.79], [-0.055, 0.6]] },
      { l: [[0.0, 0.6], [0.002, 0.79]], w: 0.7 },
    ],
  };
  const BUSTES = {
    homme: (cravate) => [
      { f: "veste", p: [[-0.025, 0.165], [-0.064, 0.185], [-0.079, 0.26], [-0.078, 0.4], [-0.074, 0.565], [0.0, 0.58], [0.05, 0.56], [0.056, 0.42], [0.061, 0.3], [0.055, 0.2], [0.025, 0.165]] },
      { f: "papier", p: [[-0.003, 0.167], [0.033, 0.167], [0.019, 0.29]] },
      ...(cravate ? [{ f: "encre", p: [[0.011, 0.176], [0.023, 0.176], [0.026, 0.268], [0.017, 0.286], [0.009, 0.268]] }] : [{ l: [[0.004, 0.17], [0.016, 0.2], [0.028, 0.17]], w: 0.7 }]),
      { l: [[-0.003, 0.168], [0.017, 0.31]] }, { l: [[0.033, 0.168], [0.02, 0.31]] },
      { l: [[0.03, 0.4], [0.048, 0.398]], w: 0.7 },
      { d: [0.022, 0.37], r: 1.3 }, { d: [0.02, 0.44], r: 1.3 },
      { f: "papier", p: [[-0.013, 0.143], [0.013, 0.146], [0.013, 0.172], [-0.015, 0.172]] },
    ],
    femme: () => [
      { f: "veste", p: [[-0.02, 0.16], [-0.054, 0.18], [-0.064, 0.26], [-0.054, 0.36], [-0.064, 0.565], [0.046, 0.565], [0.04, 0.4], [0.05, 0.28], [0.045, 0.19], [0.018, 0.16]] },
      { f: "papier", p: [[-0.006, 0.163], [0.022, 0.163], [0.009, 0.255]] },
      { l: [[-0.006, 0.164], [0.008, 0.29]] }, { l: [[0.022, 0.164], [0.01, 0.29]] },
      { d: [0.011, 0.34], r: 1.3 }, { d: [0.011, 0.4], r: 1.3 },
      { f: "papier", p: [[-0.011, 0.138], [0.011, 0.14], [0.011, 0.167], [-0.013, 0.167]] },
    ],
  };
  const TETES = {
    homme: (barbe) => [
      { f: "papier", p: VISAGE_H },
      { d: [0.021, 0.087], r: 1.3 }, { l: [[0.012, 0.081], [0.026, 0.079]], w: 0.7 },
      { l: [[-0.012, 0.096], [-0.018, 0.103], [-0.013, 0.113]], w: 0.8 },
      barbe ? { f: "encre", p: [[-0.014, 0.118], [-0.004, 0.146], [0.006, 0.153], [0.021, 0.149], [0.028, 0.136], [0.026, 0.128], [0.014, 0.126], [0.004, 0.13], [-0.006, 0.116]] } : { l: [[0.013, 0.134], [0.025, 0.133]], w: 0.7 },
    ],
    femme: () => [
      { f: "papier", p: VISAGE_F },
      { d: [0.018, 0.085], r: 1.2 }, { l: [[0.01, 0.13], [0.021, 0.128]], w: 0.7 },
    ],
  };

  // Bras arrière (derrière le corps)
  const BRAS_ARRIERE = {
    long: [
      { f: "veste", p: [[-0.058, 0.19], [-0.032, 0.2], [-0.04, 0.33], [-0.048, 0.455], [-0.078, 0.455], [-0.079, 0.32]] },
      { f: "papier", p: [[-0.076, 0.455], [-0.05, 0.455], [-0.052, 0.49], [-0.07, 0.495]] },
    ],
    porte_documents: [
      { f: "veste", p: [[-0.058, 0.19], [-0.032, 0.2], [-0.04, 0.33], [-0.048, 0.455], [-0.078, 0.455], [-0.079, 0.32]] },
      { f: "papier", p: [[-0.076, 0.455], [-0.05, 0.455], [-0.052, 0.49], [-0.07, 0.495]] },
      { droit: true, f: "moyen", p: [[-0.125, 0.5], [-0.005, 0.497], [-0.004, 0.625], [-0.122, 0.628]] },
      { l: [[-0.085, 0.5], [-0.082, 0.478], [-0.045, 0.476], [-0.043, 0.498]] },
      { l: [[-0.124, 0.535], [-0.005, 0.532]], w: 0.7 },
      { d: [-0.064, 0.545], r: 1.4 },
    ],
  };
  // Bras avant (devant le corps), avec leurs accessoires
  const MAIN = (x, y) => ({ f: "papier", p: [[x, y], [x + 0.02, y - 0.004], [x + 0.032, y + 0.006], [x + 0.03, y + 0.018], [x + 0.012, y + 0.024], [x - 0.002, y + 0.02]] });
  const BRAS_AVANT = {
    tendu: [
      { f: "veste", p: [[0.034, 0.2], [0.058, 0.208], [0.072, 0.29], [0.108, 0.352], [0.098, 0.374], [0.058, 0.33], [0.043, 0.28]] },
      { f: "papier", p: [[0.1, 0.348], [0.118, 0.343], [0.138, 0.35], [0.142, 0.36], [0.12, 0.372], [0.1, 0.373]] },
    ],
    long: [
      { f: "veste", p: [[0.03, 0.2], [0.055, 0.208], [0.06, 0.33], [0.052, 0.46], [0.026, 0.46], [0.034, 0.33]] },
      MAIN(0.026, 0.462),
    ],
    poche: [
      { f: "veste", p: [[0.03, 0.2], [0.055, 0.208], [0.064, 0.32], [0.05, 0.43], [0.024, 0.425], [0.036, 0.32]] },
    ],
    poignee: [
      { f: "veste", p: [[0.034, 0.2], [0.058, 0.208], [0.074, 0.3], [0.142, 0.326], [0.14, 0.352], [0.064, 0.33], [0.043, 0.28]] },
      { f: "papier", p: [[0.138, 0.322], [0.16, 0.324], [0.172, 0.334], [0.168, 0.348], [0.14, 0.356]] },
    ],
    tablette: [
      { droit: true, f: "clair", p: [[0.062, 0.262], [0.118, 0.252], [0.124, 0.338], [0.068, 0.348]] },
      { l: [[0.072, 0.32], [0.085, 0.305], [0.097, 0.31], [0.112, 0.285]], w: 0.8, c: "fonce" },
      { f: "veste", p: [[0.03, 0.19], [0.053, 0.2], [0.058, 0.29], [0.085, 0.318], [0.08, 0.345], [0.045, 0.325]] },
      { f: "papier", p: [[0.08, 0.316], [0.1, 0.318], [0.104, 0.338], [0.082, 0.345]] },
    ],
    // montrer : coude plié, main à hauteur de poitrine, index tendu vers l'objet (jamais le bras levé)
    montre: [
      { f: "veste", p: [[0.03, 0.2], [0.056, 0.205], [0.07, 0.32], [0.116, 0.296], [0.124, 0.318], [0.066, 0.352], [0.044, 0.3]] },
      { f: "papier", p: [[0.114, 0.293], [0.132, 0.288], [0.162, 0.284], [0.163, 0.292], [0.14, 0.298], [0.138, 0.312], [0.12, 0.318]] },
    ],
    telephone: [
      { f: "veste", p: [[0.026, 0.195], [0.054, 0.203], [0.09, 0.27], [0.078, 0.298], [0.044, 0.235]] },
      { f: "veste", p: [[0.078, 0.298], [0.094, 0.268], [0.018, 0.13], [-0.002, 0.142]] },
      { droit: true, f: "encre", p: [[-0.016, 0.07], [-0.004, 0.068], [0.002, 0.126], [-0.01, 0.128]] },
      { f: "papier", p: [[-0.012, 0.1], [0.008, 0.097], [0.02, 0.112], [0.014, 0.136], [-0.004, 0.142], [-0.014, 0.126]] },
    ],
    cafe: [
      { f: "veste", p: [[0.034, 0.2], [0.058, 0.208], [0.07, 0.3], [0.1, 0.292], [0.102, 0.318], [0.06, 0.332], [0.044, 0.28]] },
      { droit: true, f: "papier", p: [[0.098, 0.248], [0.124, 0.248], [0.121, 0.298], [0.101, 0.298]] },
      { droit: true, f: "moyen", p: [[0.096, 0.242], [0.126, 0.242], [0.126, 0.252], [0.096, 0.252]] },
      { f: "papier", p: [[0.094, 0.286], [0.112, 0.282], [0.12, 0.296], [0.112, 0.31], [0.096, 0.31]] },
    ],
    ordinateur: [
      { droit: true, f: "clair", p: [[0.062, 0.226], [0.15, 0.22], [0.152, 0.296], [0.066, 0.302]] },
      { l: [[0.074, 0.28], [0.09, 0.265], [0.104, 0.272], [0.12, 0.25], [0.14, 0.24]], w: 0.8, c: "fonce" },
      { droit: true, f: "moyen", p: [[0.066, 0.302], [0.152, 0.296], [0.176, 0.318], [0.078, 0.326]] },
      { f: "veste", p: [[0.03, 0.2], [0.055, 0.205], [0.066, 0.3], [0.12, 0.33], [0.116, 0.35], [0.05, 0.33]] },
      MAIN(0.11, 0.326),
    ],
    dossier: [
      { f: "veste", p: [[0.03, 0.2], [0.055, 0.205], [0.064, 0.31], [0.04, 0.345], [0.02, 0.33], [0.036, 0.3]] },
      { droit: true, f: "moyen", p: [[0.0, 0.25], [0.062, 0.242], [0.068, 0.37], [0.006, 0.378]] },
      { l: [[0.012, 0.28], [0.05, 0.276]], w: 0.6 }, { l: [[0.013, 0.3], [0.052, 0.296]], w: 0.6 },
      MAIN(0.03, 0.318),
    ],
  };

  // Le lecteur, de face derrière son journal financier
  const LECTEUR = [
    { f: "bas", p: [[-0.045, 0.5], [-0.004, 0.5], [-0.009, 0.948], [-0.048, 0.948]] },
    { f: "bas", p: [[0.004, 0.5], [0.045, 0.5], [0.05, 0.946], [0.011, 0.946]] },
    { f: "encre", p: [[-0.06, 0.944], [-0.006, 0.944], [0.0, 0.966], [-0.012, 0.982], [-0.064, 0.982]] },
    { f: "encre", p: [[0.008, 0.942], [0.062, 0.942], [0.07, 0.965], [0.06, 0.98], [0.008, 0.98]] },
    { f: "veste", p: [[-0.072, 0.2], [0.072, 0.2], [0.078, 0.4], [0.072, 0.57], [-0.072, 0.57], [-0.078, 0.4]] },
    { l: [[0.0, 0.43], [0.0, 0.57]], w: 0.7 },
    { f: "papier", p: [[-0.038, 0.14], [-0.042, 0.075], [-0.03, 0.035], [0.0, 0.024], [0.03, 0.035], [0.042, 0.075], [0.038, 0.14]] },
    { f: "encre", p: [[-0.042, 0.075], [-0.04, 0.042], [-0.018, 0.022], [0.016, 0.02], [0.038, 0.036], [0.043, 0.07], [0.03, 0.05], [0.0, 0.044], [-0.026, 0.05]] },
    { d: [-0.014, 0.1], r: 1.4 }, { d: [0.016, 0.1], r: 1.4 },
    { l: [[-0.024, 0.083], [-0.006, 0.078]], w: 0.8 }, { l: [[0.006, 0.078], [0.024, 0.083]], w: 0.8 },
    { f: "veste", p: [[-0.07, 0.21], [-0.1, 0.25], [-0.125, 0.3], [-0.11, 0.33], [-0.06, 0.28]] },
    { f: "veste", p: [[0.07, 0.21], [0.1, 0.25], [0.125, 0.3], [0.11, 0.33], [0.06, 0.28]] },
    { droit: true, f: "papier", p: [[-0.13, 0.12], [0.128, 0.11], [0.138, 0.43], [-0.121, 0.44]] },
    { l: [[0.003, 0.118], [0.008, 0.435]], w: 0.7 },
    { l: [[-0.115, 0.142], [-0.02, 0.139]], w: 2.2 }, { l: [[0.02, 0.137], [0.11, 0.134]], w: 2.2 },
    { l: [[-0.112, 0.175], [-0.02, 0.173]], w: 0.6 }, { l: [[-0.112, 0.195], [-0.02, 0.193]], w: 0.6 },
    { l: [[-0.111, 0.215], [-0.02, 0.213]], w: 0.6 }, { l: [[-0.11, 0.38], [-0.02, 0.378]], w: 0.6 },
    { l: [[-0.109, 0.4], [-0.02, 0.398]], w: 0.6 }, { l: [[-0.108, 0.42], [-0.03, 0.418]], w: 0.6 },
    { droit: true, f: "clair", p: [[-0.11, 0.235], [-0.022, 0.233], [-0.02, 0.36], [-0.108, 0.362]] },
    { l: [[-0.1, 0.34], [-0.08, 0.315], [-0.065, 0.325], [-0.045, 0.28], [-0.03, 0.26]], w: 1.1, c: "fonce" },
    ...[0.17, 0.19, 0.21, 0.23, 0.25, 0.34, 0.36, 0.38, 0.4].map((y) => ({ l: [[0.024, y], [0.12, y - 0.003]], w: 0.6 })),
    { l: [[0.025, 0.31], [0.122, 0.307]], w: 1.6 },
    { f: "papier", p: [[-0.142, 0.255], [-0.122, 0.25], [-0.116, 0.275], [-0.138, 0.282]] },
    { f: "papier", p: [[0.128, 0.25], [0.148, 0.255], [0.146, 0.28], [0.124, 0.276]] },
  ];

  // Un personnage : { g: "h" | "f", bas: "pantalon" | "jupe", cheveux, veste, couleur_bas, avant, arriere, cravate, barbe }
  function pieces(p) {
    if (p.lecteur) return LECTEUR;
    const h = p.g !== "f";
    const longs = p.cheveux === "longs" ? [CHEVEUX.longs[0]] : [];
    return [
      ...longs,
      ...BRAS_ARRIERE[p.arriere || "long"],
      ...(h ? JAMBES.homme : JAMBES[p.bas || "jupe"]),
      ...(h ? BUSTES.homme(p.cravate !== false) : BUSTES.femme()),
      ...(h ? TETES.homme(p.barbe) : TETES.femme()),
      ...(p.cheveux === "longs" ? [] : CHEVEUX[p.cheveux || (h ? "court" : "carre")]),
      ...(p.boucle_oreille ? [{ d: [-0.014, 0.12], r: 1.3, f: "moyen" }] : []),
      ...BRAS_AVANT[p.avant || "long"],
    ];
  }

  // ---------- les plans ----------
  // Personnages placés en x (en hauteurs de personnage, autour de 0), tournés à droite sauf miroir.
  // decor : éléments derrière ; devant : éléments devant ; largeur : emprise du plan, en hauteurs de personnage.
  const H1 = { g: "h", cheveux: "court", veste: "fonce", couleur_bas: "clair", avant: "tendu", arriere: "porte_documents" };
  const F1 = { g: "f", bas: "jupe", cheveux: "carre", veste: "fonce", couleur_bas: "moyen", avant: "tablette", boucle_oreille: true };
  const PLANS = {
    entretien: { titre: "Une analyste à la tablette et un banquier en discussion", largeur: 0.85,
      gens: [[F1, -0.15, false], [H1, 0.15, true]], decor: ["fenetre", -0.24, 0.34] },
    accord: { titre: "Poignée de main : une opération conclue, dans un bureau", largeur: 0.85,
      gens: [[{ g: "h", cheveux: "gris", veste: "fonce", couleur_bas: "clair", avant: "poignee", arriere: "porte_documents" }, -0.14, false],
        [{ g: "f", bas: "pantalon", cheveux: "chignon", veste: "moyen", couleur_bas: "fonce", avant: "poignee" }, 0.14, true]],
      decor: ["fenetre", 0.0, 0.62, "plante", 0.42] },
    marches: { titre: "Salle de marchés : écrans de cours, un appel, un doigt sur la courbe", largeur: 0.95,
      gens: [[{ g: "f", bas: "pantalon", cheveux: "queue", veste: "fonce", couleur_bas: "moyen", avant: "telephone" }, -0.2, false],
        [{ g: "h", cheveux: "raie", veste: "moyen", couleur_bas: "fonce", avant: "montre", cravate: false }, 0.2, true]],
      devant: ["bureau_ecrans", -0.46, 0.46] },
    conference: { titre: "Conférence : un intervenant présente au chevalet", largeur: 0.8,
      gens: [[{ g: "h", cheveux: "degarni", barbe: true, veste: "fonce", couleur_bas: "clair", avant: "montre" }, 0.12, true]],
      decor: ["chevalet", -0.2, "suspension", 0.3] },
    afterwork: { titre: "Afterwork : café autour d'une table haute", largeur: 1.0,
      gens: [[{ g: "f", bas: "jupe", cheveux: "longs", veste: "moyen", couleur_bas: "fonce", avant: "cafe" }, -0.24, false],
        [{ g: "h", cheveux: "boucles", veste: "fonce", couleur_bas: "clair", avant: "cafe", cravate: false }, 0.24, true]],
      decor: ["suspension", -0.12, "suspension", 0.14], devant: ["table_haute", 0.0] },
    quais: { titre: "Quais de Loire : marche au bord de l'eau, grue et cathédrale au loin", largeur: 1.1,
      gens: [[{ g: "h", cheveux: "court", veste: "fonce", couleur_bas: "clair", avant: "cafe", arriere: "porte_documents" }, -0.14, false],
        [{ g: "f", bas: "pantalon", cheveux: "carre", veste: "fonce", couleur_bas: "clair", avant: "telephone", boucle_oreille: true }, 0.14, true]],
      decor: ["nantes", 0.0] },
    etudiants: { titre: "Campus : deux étudiants devant l'école, ordinateur et dossier", largeur: 1.3,
      gens: [[{ g: "f", bas: "pantalon", cheveux: "queue", veste: "moyen", couleur_bas: "fonce", avant: "ordinateur" }, -0.15, false],
        [{ g: "h", cheveux: "boucles", veste: "fonce", couleur_bas: "clair", avant: "dossier", cravate: false }, 0.15, true]],
      decor: ["campus", 0.0, "arbre", -0.46] },
    quartier: { titre: "Quartier d'affaires : une banquière entre les tours, café à la main", largeur: 0.9,
      gens: [[{ g: "f", bas: "jupe", cheveux: "chignon", veste: "fonce", couleur_bas: "moyen", avant: "cafe", arriere: "porte_documents" }, 0.0, false]],
      decor: ["tours", "arbre", 0.34] },
    lecture: { titre: "Le lecteur du journal financier et un banquier qui passe", largeur: 0.8,
      gens: [[{ lecteur: true, veste: "fonce", couleur_bas: "clair" }, -0.14, false], [H1, 0.16, true]], decor: ["fenetre", 0.0, 0.66, "plante", -0.4] },
    equipe: { titre: "L'équipe : quatre membres, hommes et femmes", largeur: 1.05,
      gens: [[F1, -0.4, false], [{ lecteur: true, veste: "moyen", couleur_bas: "fonce" }, -0.13, false],
        [{ g: "f", bas: "pantalon", cheveux: "longs", veste: "fonce", couleur_bas: "clair", avant: "dossier" }, 0.14, true],
        [{ g: "h", cheveux: "gris", veste: "fonce", couleur_bas: "clair", avant: "poche", arriere: "porte_documents" }, 0.4, true]] },
    banquier: { titre: "Un banquier seul", largeur: 0.35, gens: [[H1, 0, false]] },
    analyste: { titre: "Une analyste seule", largeur: 0.35, gens: [[F1, 0, false]] },
    lecteur: { titre: "Un lecteur seul", largeur: 0.35, gens: [[{ lecteur: true, veste: "fonce", couleur_bas: "clair" }, 0, false]] },
  };
  const SCENES = Object.fromEntries(Object.entries(PLANS).map(([k, v]) => [k, v.titre]));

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
  const droite = (pts, fermee) => `M${pts.map((q) => f1(q[0]) + " " + f1(q[1])).join("L")}${fermee ? "Z" : ""}`;

  function dessiner(o) {
    const L = o.largeur || 1920, H = o.hauteur || 1080;
    const scene = o.scene || "entretien";
    const plan = PLANS[scene];
    if (!plan) throw new Error(`Scène à l'encre inconnue : ${scene}. Scènes : ${Object.keys(PLANS).join(", ")}`);
    const r = hasard(o.graine != null ? o.graine : 1);
    const g = (o.graine || 1) % 97;
    const fond = o.fond || (o.variante === "blanc" ? "#ffffff" : C.papier);

    // zone : part de la hauteur où poser les personnages (le reste reste du papier, sous un cartouche par exemple)
    const Z = H * (o.zone || 1);
    const sol = Z * 0.9;
    const pos = o.position || (L / H > 1.2 ? "droite" : "centre");
    // à droite (formats en largeur), le plan reste dans la moitié droite pour laisser la gauche au cartouche
    const h = Math.min(Z * 0.8, (L * (pos === "centre" ? 0.94 : 0.46)) / plan.largeur);
    const ep = Math.max(1.6, h / 330);       // épaisseur du trait d'encre
    const demi = plan.largeur * h / 2;
    let cx = pos === "gauche" ? L * 0.3 : pos === "droite" ? L * 0.7 : L / 2;
    cx = Math.min(L - demi - L * 0.03, Math.max(demi + L * 0.03, cx));

    const lavis = [], encre = [];
    // Une forme : tracée à l'encre (et remplie de papier pour cacher ce qui est derrière), puis colorée au lavis.
    function forme(pts, f, opt = {}) {
      const d = opt.droit ? droite(pts, true) : courbe(pts, true);
      const e = ep * (opt.w || 1);
      encre.push(`<path d="${d}" fill="${f === "encre" ? C.encre : fond}" stroke="${C.encre}" stroke-width="${f1(e)}"/>`);
      lavis.push(`<path d="${d}" fill="${f && f !== "encre" && f !== "papier" ? C[f] : "#ffffff"}"/>`);
    }
    function trait(pts, opt = {}) {
      encre.push(`<path d="${opt.droit ? droite(pts) : courbe(pts)}" fill="none" stroke="${opt.c ? (opt.c === "papier" ? fond : C[opt.c]) : C.encre}" stroke-width="${f1(ep * (opt.w || 1))}"/>`);
    }
    function point(x, y, rr, c) { encre.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="${c ? C[c] : C.encre}"/>`); }
    const X = (u) => cx + u * h, Y = (v) => sol - v * h;   // décor : x en hauteurs depuis le centre, y en hauteurs au-dessus du sol

    // ---------- décors ----------
    const DECORS = {
      fenetre(x, w) {
        const x0 = X(x - w / 2), x1 = X(x + w / 2), y0 = Y(1.02), y1 = Y(0.3);
        forme([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], "papier", { droit: true, w: 0.8 });
        // la ville dans la fenêtre
        const pts = [[x0, y1]]; let xx = x0;
        while (xx < x1) { const lw = (x1 - x0) * (0.08 + r() * 0.12), top = Y(0.45 + r() * 0.35); pts.push([xx, top], [Math.min(x1, xx + lw), top]); xx += lw; }
        pts.push([x1, y1]);
        forme(pts, "clair", { droit: true, w: 0.4 });
        for (let i = 0; i < 14; i++) { const wx = x0 + (x1 - x0 - h * 0.02) * r(), wy = Y(0.34 + r() * 0.1); trait([[wx, wy], [wx + h * 0.012, wy]], { w: 0.5, droit: true }); }
        const mx = (x0 + x1) / 2;
        trait([[mx, y0], [mx, y1]], { w: 0.8, droit: true });
        trait([[x0, Y(0.62)], [x1, Y(0.62)]], { w: 0.8, droit: true });
        forme([[x0 - h * 0.015, y1], [x1 + h * 0.015, y1], [x1 + h * 0.015, y1 + h * 0.014], [x0 - h * 0.015, y1 + h * 0.014]], "moyen", { droit: true, w: 0.8 });
      },
      plante(x) {
        const px = X(x);
        for (let i = 0; i < 7; i++) {
          const a = -Math.PI / 2 + (i - 3) * 0.32, lg = h * (0.16 + r() * 0.08);
          const bx = px + Math.cos(a) * lg, by = Y(0.2) + Math.sin(a) * lg;
          forme([[px, Y(0.2)], [px + Math.cos(a - 0.25) * lg * 0.6, Y(0.2) + Math.sin(a - 0.25) * lg * 0.6], [bx, by], [px + Math.cos(a + 0.25) * lg * 0.6, Y(0.2) + Math.sin(a + 0.25) * lg * 0.6]], i % 2 ? "fonce" : "moyen", { w: 0.7 });
        }
        forme([[px - h * 0.06, Y(0.21)], [px + h * 0.06, Y(0.21)], [px + h * 0.045, Y(0.0)], [px - h * 0.045, Y(0.0)]], "moyen", { droit: true });
      },
      chevalet(x) {
        const px = X(x);
        trait([[px - h * 0.12, Y(0)], [px, Y(1.0)], [px + h * 0.12, Y(0)]], { droit: true });
        trait([[px, Y(1.0)], [px + h * 0.02, Y(0)]], { droit: true, w: 0.8 });
        const b = [[px - h * 0.17, Y(0.98)], [px + h * 0.17, Y(0.98)], [px + h * 0.17, Y(0.56)], [px - h * 0.17, Y(0.56)]];
        forme(b, "papier", { droit: true });
        trait([[px - h * 0.14, Y(0.93)], [px - h * 0.02, Y(0.93)]], { w: 1.8, droit: true });
        for (let i = 0; i < 5; i++) { const bx = px - h * 0.12 + i * h * 0.055, bh = 0.06 + i * 0.045 + r() * 0.03; forme([[bx, Y(0.6)], [bx + h * 0.032, Y(0.6)], [bx + h * 0.032, Y(0.6 + bh)], [bx, Y(0.6 + bh)]], i === 4 ? "fonce" : "moyen", { droit: true, w: 0.7 }); }
        trait([[px - h * 0.12, Y(0.7)], [px - h * 0.06, Y(0.73)], [px, Y(0.75)], [px + h * 0.06, Y(0.82)], [px + h * 0.13, Y(0.88)]], { c: "fonce", w: 1.3 });
        forme([[px - h * 0.18, Y(0.56)], [px + h * 0.18, Y(0.56)], [px + h * 0.18, Y(0.545)], [px - h * 0.18, Y(0.545)]], "fonce", { droit: true, w: 0.8 });
      },
      suspension(x) {
        const px = X(x), y = Y(1.08);
        trait([[px, Math.max(0, sol - h * 1.3)], [px, y]], { w: 0.7, droit: true });
        forme([[px - h * 0.012, y], [px + h * 0.012, y], [px + h * 0.05, y + h * 0.05], [px - h * 0.05, y + h * 0.05]], "fonce", { droit: true });
        point(px, y + h * 0.058, ep * 1.6, "moyen");
      },
      lampadaire(x) {
        const px = X(x);
        trait([[px, Y(0)], [px, Y(1.05)]], { w: 1.3, droit: true });
        trait([[px, Y(1.02)], [px + h * 0.05, Y(1.06)], [px + h * 0.08, Y(1.03)]], { w: 1 });
        forme([[px + h * 0.06, Y(1.03)], [px + h * 0.1, Y(1.03)], [px + h * 0.095, Y(0.99)], [px + h * 0.065, Y(0.99)]], "fonce", { droit: true });
        forme([[px - h * 0.02, Y(0.0)], [px + h * 0.02, Y(0.0)], [px + h * 0.012, Y(0.06)], [px - h * 0.012, Y(0.06)]], "encre", { droit: true });
      },
      arbre(x) {
        const px = X(x);
        trait([[px, Y(0)], [px - h * 0.005, Y(0.45)], [px + h * 0.01, Y(0.6)]], { w: 1.4 });
        trait([[px, Y(0.42)], [px - h * 0.08, Y(0.58)]], { w: 1 }); trait([[px + h * 0.003, Y(0.5)], [px + h * 0.07, Y(0.64)]], { w: 1 });
        const pts = [];
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = h * (0.17 + r() * 0.04); pts.push([px + Math.cos(a) * rr, Y(0.74) + Math.sin(a) * rr * 0.85]); }
        forme(pts, "clair", { w: 0.8 });
        for (let i = 0; i < 6; i++) { const a = r() * Math.PI * 2, d = r() * h * 0.11; trait([[px + Math.cos(a) * d, Y(0.74) + Math.sin(a) * d], [px + Math.cos(a) * d + h * 0.03, Y(0.74) + Math.sin(a) * d - h * 0.012]], { w: 0.6 }); }
      },
      tours() {
        const x0 = X(-plan.largeur / 2 - 0.05), x1 = X(plan.largeur / 2 + 0.05);
        let xx = x0;
        while (xx < x1) {
          const w = Math.min(h * (0.12 + r() * 0.1), x1 - xx), top = Y(0.75 + r() * 0.5);
          forme([[xx, top], [xx + w, top], [xx + w, Y(0)], [xx, Y(0)]], r() < 0.35 ? "moyen" : "clair", { droit: true, w: 0.6 });
          for (let y = top + h * 0.05; y < Y(0.05); y += h * 0.045) trait([[xx + w * 0.2, y], [xx + w * (0.4 + r() * 0.4), y]], { w: 0.5, droit: true });
          xx += w + h * (0.01 + r() * 0.03);
        }
      },
      nantes(x) {
        // au loin : cathédrale à deux tours et grue de quai, au lavis clair
        const c0 = X(x - 0.5), tw = h * 0.1;
        for (const tx of [c0, c0 + tw * 1.6]) {
          forme([[tx, Y(0.95)], [tx + tw, Y(0.95)], [tx + tw, Y(0.08)], [tx, Y(0.08)]], "clair", { droit: true, w: 0.6 });
          trait([[tx + tw * 0.3, Y(0.85)], [tx + tw * 0.3, Y(0.7)]], { w: 0.6 }); trait([[tx + tw * 0.7, Y(0.85)], [tx + tw * 0.7, Y(0.7)]], { w: 0.6 });
        }
        forme([[c0 + tw, Y(0.7)], [c0 + tw * 1.6, Y(0.7)], [c0 + tw * 1.6, Y(0.08)], [c0 + tw, Y(0.08)]], "clair", { droit: true, w: 0.6 });
        for (const tx of [c0, c0 + tw * 1.6]) for (const v of [0.6, 0.35]) trait([[tx, Y(v)], [tx + tw, Y(v)]], { w: 0.5, droit: true });
        forme([[c0 + tw * 1.08, Y(0.08)], [c0 + tw * 1.08, Y(0.34)], [c0 + tw * 1.3, Y(0.46)], [c0 + tw * 1.52, Y(0.34)], [c0 + tw * 1.52, Y(0.08)]], "moyen", { droit: true, w: 0.6 });
        point(c0 + tw * 1.3, Y(0.58), h * 0.022, "moyen");
        const gx = X(x + 0.38);
        trait([[gx, Y(0.08)], [gx, Y(1.0)]], { w: 1.1, droit: true }); trait([[gx + h * 0.04, Y(0.08)], [gx + h * 0.04, Y(1.0)]], { w: 1.1, droit: true });
        for (let v = 0.12; v < 0.98; v += 0.08) trait([[gx, Y(v)], [gx + h * 0.04, Y(v + 0.08)]], { w: 0.5, droit: true });
        forme([[gx - h * 0.42, Y(1.04)], [gx + h * 0.16, Y(1.04)], [gx + h * 0.16, Y(1.0)], [gx - h * 0.42, Y(1.0)]], "moyen", { droit: true, w: 0.7 });
        forme([[gx - h * 0.02, Y(1.0)], [gx + h * 0.07, Y(1.0)], [gx + h * 0.07, Y(0.93)], [gx - h * 0.02, Y(0.93)]], "fonce", { droit: true, w: 0.7 });
        trait([[gx - h * 0.3, Y(1.0)], [gx - h * 0.3, Y(0.8)]], { w: 0.5, droit: true });
        // la Loire : quai et vaguelettes
        trait([[X(-plan.largeur / 2 - 0.1), Y(0.08)], [X(plan.largeur / 2 + 0.1), Y(0.08)]], { w: 1.1, droit: true });
        for (let i = 0; i < 9; i++) { const wx = X(-plan.largeur / 2 + r() * plan.largeur), wy = Y(0.02 + r() * 0.04); trait([[wx, wy], [wx + h * 0.02, wy - h * 0.006], [wx + h * 0.04, wy]], { w: 0.6, c: "moyen" }); }
      },
      campus(x) {
        const x0 = X(x - 0.5), x1 = X(x + 0.5), top = Y(0.82);
        forme([[x0, top], [x1, top], [x1, Y(0)], [x0, Y(0)]], "clair", { droit: true, w: 0.7 });
        forme([[x0 - h * 0.02, top - h * 0.03], [x1 + h * 0.02, top - h * 0.03], [x1 + h * 0.02, top], [x0 - h * 0.02, top]], "moyen", { droit: true, w: 0.7 });
        const n = 8;
        for (let i = 1; i < n; i++) trait([[x0 + (x1 - x0) * i / n, top + h * 0.02], [x0 + (x1 - x0) * i / n, Y(0)]], { w: 0.6, droit: true });
        for (const v of [0.6, 0.38]) trait([[x0, Y(v)], [x1, Y(v)]], { w: 0.6, droit: true });
        // porte d'entrée vitrée à deux battants, sous un auvent
        const ex = X(x), ew = h * 0.1;
        forme([[ex - ew * 1.3, Y(0.36)], [ex + ew * 1.3, Y(0.36)], [ex + ew * 1.3, Y(0.33)], [ex - ew * 1.3, Y(0.33)]], "fonce", { droit: true, w: 0.8 });
        forme([[ex - ew, Y(0)], [ex + ew, Y(0)], [ex + ew, Y(0.3)], [ex - ew, Y(0.3)]], "moyen", { droit: true, w: 0.8 });
        trait([[ex, Y(0)], [ex, Y(0.3)]], { w: 0.8, droit: true });
        trait([[ex - h * 0.012, Y(0.13)], [ex - h * 0.012, Y(0.17)]], { w: 1.2, droit: true });
        trait([[ex + h * 0.012, Y(0.13)], [ex + h * 0.012, Y(0.17)]], { w: 1.2, droit: true });
      },
      bureau_ecrans(x0r, x1r) {
        const x0 = X(x0r), x1 = X(x1r), yt = Y(0.4);
        // écrans posés sur le bureau
        const n = 3, ew = (x1 - x0) * 0.27;
        for (let i = 0; i < n; i++) {
          const ex = x0 + (x1 - x0) * (0.06 + i * 0.32);
          trait([[ex + ew / 2, yt], [ex + ew / 2, yt - h * 0.05]], { w: 1.2, droit: true });
          forme([[ex, yt - h * 0.05], [ex + ew, yt - h * 0.05], [ex + ew, yt - h * 0.2], [ex, yt - h * 0.2]], "encre", { droit: true });
          forme([[ex + h * 0.01, yt - h * 0.06], [ex + ew - h * 0.01, yt - h * 0.06], [ex + ew - h * 0.01, yt - h * 0.19], [ex + h * 0.01, yt - h * 0.19]], "clair", { droit: true, w: 0.4 });
          const pts = []; let yy = yt - h * (0.09 + r() * 0.03);
          for (let k = 0; k <= 6; k++) { pts.push([ex + h * 0.015 + (ew - h * 0.03) * k / 6, yy]); yy -= h * (r() * 0.03 - (i === 1 ? 0.005 : 0.01)); yy = Math.max(yt - h * 0.185, Math.min(yt - h * 0.065, yy)); }
          trait(pts, { c: i === 1 ? "fonce" : "moyen", w: 1.1, droit: true });
        }
        forme([[x0 - h * 0.03, yt], [x1 + h * 0.03, yt], [x1 + h * 0.03, yt + h * 0.025], [x0 - h * 0.03, yt + h * 0.025]], "fonce", { droit: true });
        forme([[x0, yt + h * 0.025], [x1, yt + h * 0.025], [x1, Y(0)], [x0, Y(0)]], "clair", { droit: true });
        trait([[x0 + (x1 - x0) * 0.5, yt + h * 0.06], [x0 + (x1 - x0) * 0.5, Y(0.02)]], { w: 0.6, droit: true });
        forme([[x1 - h * 0.09, yt], [x1 - h * 0.06, yt], [x1 - h * 0.062, yt - h * 0.035], [x1 - h * 0.088, yt - h * 0.035]], "papier", { droit: true, w: 0.8 });
      },
      table_haute(x) {
        const px = X(x), yt = Y(0.44);
        forme([[px - h * 0.025, yt], [px + h * 0.025, yt], [px + h * 0.015, Y(0.02)], [px - h * 0.015, Y(0.02)]], "fonce", { droit: true });
        forme([[px - h * 0.11, Y(0.0)], [px + h * 0.11, Y(0.0)], [px + h * 0.08, Y(0.025)], [px - h * 0.08, Y(0.025)]], "encre", { droit: true });
        forme([[px - h * 0.17, yt], [px + h * 0.17, yt], [px + h * 0.16, yt + h * 0.03], [px - h * 0.16, yt + h * 0.03]], "moyen", { droit: true });
        forme([[px - h * 0.07, yt], [px - h * 0.045, yt], [px - h * 0.047, yt - h * 0.035], [px - h * 0.068, yt - h * 0.035]], "papier", { droit: true, w: 0.8 });
        forme([[px + h * 0.04, yt], [px + h * 0.065, yt], [px + h * 0.063, yt - h * 0.035], [px + h * 0.042, yt - h * 0.035]], "papier", { droit: true, w: 0.8 });
      },
    };
    const poser = (liste) => {
      if (!liste) return;
      for (let i = 0; i < liste.length;) {
        const nom = liste[i++], fn = DECORS[nom], args = [];
        while (i < liste.length && typeof liste[i] === "number") args.push(liste[i++]);
        fn(...args);
      }
    };

    // ombre au sol, sous tout le plan
    const ox0 = X(-plan.largeur / 2 - 0.08), ox1 = X(plan.largeur / 2 + 0.08);
    encre.push(`<path d="${courbe([[ox0, sol + h * 0.005], [ox0 + h * 0.06, sol - h * 0.022], [ox1 - h * 0.08, sol - h * 0.026], [ox1, sol - h * 0.002], [ox1 - h * 0.05, sol + h * 0.03], [ox0 + h * 0.07, sol + h * 0.034]], true)}" fill="${C.encre}"/>`);
    lavis.push(`<path d="${courbe([[ox0, sol + h * 0.005], [ox1, sol - h * 0.002], [ox1, sol + h * 0.03], [ox0, sol + h * 0.034]], true)}" fill="#ffffff"/>`);

    poser(plan.decor);

    plan.gens.forEach(([perso, xr, miroir]) => {
      const x0 = X(xr) + (r() - 0.5) * h * 0.015;
      const s = miroir ? -1 : 1, hh = h * (1 + (r() - 0.5) * 0.05);
      const pente = s * hh * 0.022;   // léger penché vers l'interlocuteur
      // silhouettes élancées : les largeurs sont resserrées
      const P = (p) => [x0 + s * p[0] * hh * 0.84 + pente * (1 - p[1]), sol - hh + p[1] * hh];
      const couleur = (f) => f === "veste" ? (perso.veste || "fonce") : f === "bas" ? (perso.couleur_bas || "clair") : f;
      for (const part of pieces(perso)) {
        if (part.p) forme(part.p.map(P), couleur(part.f), { droit: part.droit });
        else if (part.l) trait(part.l.map(P), { w: part.w, c: part.c });
        else if (part.d) { const q = P(part.d); point(q[0], q[1], ep * (part.r || 1.2) * 0.9, part.f); }
      }
    });

    poser(plan.devant);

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
      `<g stroke-linecap="round" stroke-linejoin="round" filter="url(#plume${g})">${encre.join("")}</g>` +
      `<g filter="url(#lavis${g})" transform="translate(${decal} ${decal})" style="mix-blend-mode:multiply" opacity="0.92">${lavis.join("")}</g>` +
      `</svg>`;
  }

  const api = { SCENES, COULEURS: C, dessiner };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else racine.AFEncre = api;
})(typeof window !== "undefined" ? window : globalThis);

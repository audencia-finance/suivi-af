/* Le Desk — organigramme en pyramide 3D (canvas 2D, sans bibliothèque), dans le style du globe.
   Quatre niveaux empilés, en points lumineux sur fond bleu nuit ; la pyramide tourne lentement,
   se fait pivoter à la souris ou au doigt, et un clic sur un niveau le sélectionne. */
(function () {
  'use strict';
  const NIVEAUX = [[0, 0.3], [0.35, 0.55], [0.6, 0.78], [0.83, 1]];   // portions de hauteur, du sommet à la base
  const HAUT = 1.75;                    // hauteur de la pyramide (demi-base = 1)
  const INCLINAISON = 0.27;             // vue légèrement plongeante
  const TOUR_MS = 48000;                // un tour complet en 48 s
  const RECUL = 10;                     // distance de la caméra (perspective douce)
  const LUMIERE = norme([-0.55, 0.75, 0.65]);
  const BLEU = [165, 220, 255], OR = [240, 205, 130], MENTHE = [61, 217, 164];

  function norme(v) { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  const rgba = (c, a) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a.toFixed(3)})`;

  const reduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'pyramide-desk';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, boucle = 0, derniere = 0;
  let opts = { actif: 1, choisir: null };
  let decalage = 0, survol = 0, cibles = [];
  const levee = [0, 0, 0, 0];           // élévation animée de chaque niveau
  let appui = null;
  const obs = 'ResizeObserver' in window ? new ResizeObserver(taille) : null;

  function taille() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    canvas.width = W * dpr; canvas.height = H * dpr;
    dessiner(performance.now());
  }

  // Monde -> caméra (rotation verticale puis inclinaison), puis écran avec perspective
  function camera(p, rot) {
    const c = Math.cos(rot), s = Math.sin(rot);
    const x = p[0] * c + p[2] * s, z0 = -p[0] * s + p[2] * c;
    const ci = Math.cos(INCLINAISON), si = Math.sin(INCLINAISON);
    return [x, p[1] * ci - z0 * si, p[1] * si + z0 * ci];
  }
  function ecran(q, cx, cy, R) {
    const k = RECUL / (RECUL - q[2]);
    return [cx + q[0] * R * k, cy - q[1] * R * k];
  }

  // Le niveau choisi se soulève, et les niveaux au-dessus montent avec lui
  function hausse(i) { let h = 0; for (let j = i; j < 4; j++) h += levee[j]; return h * 0.14; }

  // Un niveau : tronc de pyramide (ou pointe) entre deux fractions de hauteur
  function niveau(i) {
    const [t0, t1] = NIVEAUX[i], dy = hausse(i);
    const anneau = (t) => { const y = HAUT * (0.5 - t) + dy - 0.06, s = t;
      return [[-s, y, s], [s, y, s], [s, y, -s], [-s, y, -s]]; };
    const haut = anneau(t0), bas = anneau(t1);
    const faces = [];
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4;
      faces.push([bas[k], bas[j], haut[j], haut[k]]);
    }
    if (t0 > 0) faces.push([haut[0], haut[1], haut[2], haut[3]]);   // plateau supérieur
    return faces;
  }

  function dedans(pt, poly) {
    let ok = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) ok = !ok;
    }
    return ok;
  }

  function dessiner(t) {
    if (!W) return;
    const rot = 0.62 + decalage + (reduit ? 0 : (t / TOUR_MS) * Math.PI * 2);
    const R = Math.min(W * 0.3, H * 0.34), cx = W / 2, cy = H * 0.5;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Lueur au sol
    const sol = ecran(camera([0, -HAUT / 2 - 0.08, 0], rot), cx, cy, R);
    ctx.save();
    ctx.translate(sol[0], sol[1]); ctx.scale(1, 0.3);
    let g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.7);
    g.addColorStop(0, 'rgba(90, 170, 255, 0.32)'); g.addColorStop(1, 'rgba(90, 170, 255, 0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    cibles = [];
    // De la base au sommet : les niveaux du haut passent devant
    for (let i = 3; i >= 0; i--) {
      const n = i + 1, actif = opts.actif === n, sur = survol === n;
      const coul = i === 0 ? OR : BLEU;
      const eclat = actif ? 1 : sur ? 0.85 : opts.actif ? 0.62 : 0.8;
      const faces = niveau(i).map((f) => {
        const cam = f.map((p) => camera(p, rot));
        const a = cam[0], b = cam[1], c = cam[cam.length - 1];
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const nrm = norme([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
        return { cam, nrm, pts: cam.map((q) => ecran(q, cx, cy, R)) };
      }).filter((f) => f.nrm[2] > 0.01);

      for (const f of faces) {
        const lum = Math.max(0, f.nrm[0] * LUMIERE[0] + f.nrm[1] * LUMIERE[1] + f.nrm[2] * LUMIERE[2]);
        // Corps de la face : bleu nuit translucide (or sombre au sommet)
        const fond = i === 0 ? [70, 52, 18] : [10, 22, 78];
        ctx.fillStyle = rgba(fond.map((x) => x + lum * 40), 0.55 + 0.3 * lum);
        ctx.beginPath(); f.pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill();

        // Trame de points, comme les continents du globe
        const [p0, p1, p2, p3] = f.pts;
        const larg = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), haut = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]);
        const pas = Math.max(4.5, R / 30);
        const nu = Math.max(2, Math.round(larg / pas)), nv = Math.max(2, Math.round(haut / pas));
        const taillePt = Math.max(1.1, R / 150) * (0.8 + 0.4 * lum);
        ctx.fillStyle = rgba(coul, (0.18 + 0.7 * lum) * eclat);
        for (let a = 0; a <= nv; a++) {
          const v = a / nv;
          // sur une face trapézoïdale, la rangée du haut est plus courte : moins de points
          const lb = [p0[0] + (p3[0] - p0[0]) * v, p0[1] + (p3[1] - p0[1]) * v];
          const lh = [p1[0] + (p2[0] - p1[0]) * v, p1[1] + (p2[1] - p1[1]) * v];
          const n2 = Math.max(1, Math.round(Math.hypot(lh[0] - lb[0], lh[1] - lb[1]) / pas));
          for (let b = 0; b <= n2; b++) {
            const w = b / n2, x = lb[0] + (lh[0] - lb[0]) * w, y = lb[1] + (lh[1] - lb[1]) * w;
            ctx.fillRect(x - taillePt / 2, y - taillePt / 2, taillePt, taillePt);
          }
        }
        cibles.push({ n, poly: f.pts });
      }

      // Arêtes lumineuses
      ctx.save();
      const arete = actif ? MENTHE : coul;
      ctx.shadowColor = rgba(arete, 0.9); ctx.shadowBlur = actif ? R * 0.09 : R * 0.05;
      ctx.strokeStyle = rgba(arete, actif ? 0.95 : 0.4 + 0.35 * eclat);
      ctx.lineWidth = Math.max(1, R / (actif ? 110 : 170));
      ctx.lineJoin = 'round';
      for (const f of faces) {
        ctx.beginPath(); f.pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.stroke();
      }
      ctx.restore();
    }

    // Étoile au sommet
    const s = ecran(camera([0, HAUT / 2 + hausse(0) - 0.06, 0], rot), cx, cy, R);
    const ph = reduit ? 0.5 : (t % 2600) / 2600, r0 = Math.max(1.8, R / 90);
    ctx.fillStyle = rgba(OR, 0.95);
    ctx.beginPath(); ctx.arc(s[0], s[1], r0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rgba(OR, (1 - ph) * 0.7); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(s[0], s[1], r0 + ph * R / 10, 0, Math.PI * 2); ctx.stroke();
  }

  function animer(t) {
    if (!canvas.isConnected) { boucle = 0; return; }
    let bouge = false;
    for (let i = 0; i < 4; i++) {
      const cible = opts.actif === i + 1 ? 1 : 0;
      if (Math.abs(levee[i] - cible) > 0.002) { levee[i] += (cible - levee[i]) * 0.14; bouge = true; } else levee[i] = cible;
    }
    if (t - derniere > 33 && (!reduit || bouge || appui)) { derniere = t; dessiner(t); }
    boucle = requestAnimationFrame(animer);
  }

  // Interactions : survol, glisser pour tourner, clic pour choisir un niveau
  function local(ev) { const r = canvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
  function touche(p) {
    for (let k = cibles.length - 1; k >= 0; k--) if (dedans(p, cibles[k].poly)) return cibles[k].n;
    return 0;
  }
  canvas.addEventListener('pointerdown', (ev) => {
    appui = { x: ev.clientX, dep: decalage, bouge: false };
    try { canvas.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (appui) {
      const dx = ev.clientX - appui.x;
      if (Math.abs(dx) > 4) appui.bouge = true;
      if (appui.bouge) { decalage = appui.dep + (dx / Math.max(W, 1)) * Math.PI * 1.6; if (reduit) dessiner(performance.now()); }
      return;
    }
    const n = touche(local(ev));
    if (n !== survol) { survol = n; canvas.style.cursor = n ? 'pointer' : 'grab'; if (reduit) dessiner(performance.now()); }
  });
  const fin = (ev) => {
    if (!appui) return;
    const clic = !appui.bouge;
    appui = null;
    if (clic && ev.type === 'pointerup') {
      const n = touche(local(ev));
      if (n && opts.choisir) opts.choisir(n);
    }
  };
  canvas.addEventListener('pointerup', fin);
  canvas.addEventListener('pointercancel', fin);
  canvas.addEventListener('pointerleave', () => { if (!appui && survol) { survol = 0; if (reduit) dessiner(performance.now()); } });

  window.DeskPyramide = {
    monter(hote, o) {
      if (!hote) return;
      opts = Object.assign(opts, o || {});
      if (canvas.parentNode !== hote) {
        hote.prepend(canvas);
        if (obs) { obs.disconnect(); obs.observe(canvas); }
      }
      taille();
      if (!boucle) boucle = requestAnimationFrame(animer);
    },
  };
  if (!obs) window.addEventListener('resize', () => canvas.isConnected && taille());
})();

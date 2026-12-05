/* Le Desk (Audencia Finance) — application de suivi des missions (navigateur, sans étape de build) */
(() => {
  'use strict';

  // ------------------------------------------------------------------ outils
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const JOUR = 864e5;
  const pad = (n) => String(n).padStart(2, '0');
  const isoJour = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const aujourdhui = () => isoJour(new Date());
  const d0 = (s) => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
  const ecartJours = (a, b) => Math.round((d0(a) - d0(b)) / JOUR);
  const MOIS_COURT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  const fmtDate = (s) => { if (!s) return ''; const d = d0(s); return `${d.getDate()} ${MOIS_COURT[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`; };
  const fmtPts = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(Math.round(n))} pts`;
  const pluriel = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;
  // Durées en minutes -> « 2 h 30 », « 45 min »
  const fmtDuree = (min) => { min = Math.round(min || 0); if (min < 60) return `${min} min`; const h = Math.floor(min / 60), r = min % 60; return r ? `${h} h ${pad(r)}` : `${h} h`; };
  function ilYA(iso) {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 90) return "à l'instant";
    if (s < 3600) return `il y a ${Math.round(s / 60)} min`;
    if (s < 86400) return `il y a ${Math.round(s / 3600)} h`;
    const j = ecartJours(aujourdhui(), isoJour(new Date(iso)));
    if (j === 1) return 'hier';
    if (j < 7) return `il y a ${j} jours`;
    return 'le ' + fmtDate(isoJour(new Date(iso)));
  }
  function dansJ(fin) {
    const j = ecartJours(fin, aujourdhui());
    if (j > 1) return `dans ${j} jours`;
    if (j === 1) return 'demain';
    if (j === 0) return "aujourd'hui";
    if (j === -1) return 'depuis hier';
    return `depuis ${-j} jours`;
  }
  const lienSur = (u) => (/^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : null);

  const ICONES = {
    tdb: '<path d="M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-4H4zM14 8h6V4h-6z"/>',
    missions: '<path d="M5 6h14M5 12h14M5 18h9"/>',
    agenda: '<path d="M5 6h14v14H5zM5 10h14M9 3v4M15 3v4"/>',
    alertes: '<path d="M6 17h12l-1.5-2.5V10a4.5 4.5 0 0 0-9 0v4.5zM10 20h4"/>',
    equipe: '<path d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5M16 11a2.5 2.5 0 1 0 0-5M17.5 14.8c1.7.5 2.7 1.9 3 4.2"/>',
  };
  ICONES.dataroom = '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM8 13h8"/>';
  ICONES.cours = '<path d="M2.5 8.5 12 4l9.5 4.5L12 13zM6.5 10.5V16c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3v-5.5M21.5 8.5V14"/>';
  ICONES.cv = '<path d="M6 3.5h8.5L19 8v12.5H6zM14.5 3.5V8H19"/><circle cx="10.5" cy="11" r="1.8"/><path d="M8 16c.4-1.4 1.3-2.1 2.5-2.1s2.1.7 2.5 2.1M14.5 11.5h2M14.5 14.5h2"/>';
  ICONES.guide = '<path d="M5 4.5h9.5L19 9v10.5H5zM14.5 4.5V9H19M8.5 13h7M8.5 16.5h5"/>';
  const icone = (n) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[n]}</svg>`;

  // États d'une mission : libellé + symbole (jamais la couleur seule)
  const ETATS = {
    avance:    { nom: 'En avance',          sym: '▲' },
    rythme:    { nom: 'Dans les temps',     sym: '●' },
    retard:    { nom: 'En retard',          sym: '▼' },
    depassee:  { nom: 'Échéance dépassée',  sym: '!' },
    a_valider: { nom: 'À valider',          sym: '◆' },
    validee:   { nom: 'Validée',            sym: '✓' },
    a_venir:   { nom: 'À venir',            sym: '○' },
  };
  const NIVEAUX = {
    'au-dessus':  { nom: 'Au-dessus du rythme', etat: 'avance' },
    'dans':       { nom: 'Dans le rythme',      etat: 'rythme' },
    'en-dessous': { nom: 'En dessous du rythme', etat: 'retard' },
    'aucune':     { nom: 'Aucune mission en cours', etat: 'a_venir' },
  };
  const ROLES = { admin: 'Administrateur', responsable: 'Responsable', membre: 'Membre' };

  // ------------------------------------------------------------------ état
  const CFG = window.SUIVI_AF_CONFIG || {};
  const etatApp = {
    session: null, moi: null, pret: false,
    profils: [], missions: [], journal: [], params: null, invitations: [],
    documents: [], docsDispo: true,
    cours: [], coursDispo: true, filiere: 'corporate',
    orgaNiveau: 1, // niveau sélectionné dans la pyramide de l'équipe
    polesOuverts: new Set(), // tableaux de l'équipe dépliés (tous réduits par défaut)
    activite: null, // dernière activité de chaque membre (administrateurs seulement)
    photosUrl: {}, // chemin -> { url, fin }
    vue: 'tableau-de-bord',
    f: { q: '', pole: '', etat: '', qui: 'toutes' },
    tdbPole: '',
    mois: (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })(),
    majLe: null, direct: false,
    dlg: null, // { type, id, ... }
  };
  const VUES = ['tableau-de-bord', 'missions', 'agenda', 'alertes', 'equipe', 'data-room', 'cours', 'cv-lm', 'guide', 'profil'];
  const BUCKET = 'data-room';
  const TAILLE_MAX = 50 * 1024 * 1024;
  let sb = null;

  // ------------------------------------------------------------------ calculs
  const P = () => etatApp.params || { tolerance: 10, jours_alerte: 7, jours_inactif: 7, poles: [], sous_poles: [], types_mission: [], nom_asso: 'Association' };
  const profil = (id) => etatApp.profils.find((p) => p.id === id);
  const nomDe = (id) => { const p = profil(id); return p ? `${p.prenom} ${p.nom}`.trim() : 'Ancien membre'; };
  const initiales = (id) => { const p = profil(id); return p ? ((p.prenom[0] || '') + (p.nom[0] || '')).toUpperCase() : '?'; };
  const equipeDe = (m) => (m.mission_membres || []).map((x) => x.profil_id);
  const estAssigne = (m, id = etatApp.moi?.id) => equipeDe(m).includes(id);
  const estAdmin = () => etatApp.moi?.role === 'admin';
  function controle(p, pole, sousPole) {
    if (!p || !p.actif) return false;
    if (p.role === 'admin') return true;
    return p.role === 'responsable' && (!p.pole || p.pole === pole) && (!p.sous_pole || p.sous_pole === (sousPole || null));
  }
  const peutControler = (m) => controle(etatApp.moi, m.pole, m.sous_pole);
  const peutMettreAJour = (m) => peutControler(m) || ((estAssigne(m) || m.cree_par === etatApp.moi?.id) && m.statut !== 'validee');
  const peutDeposer = () => ['admin', 'responsable'].includes(etatApp.moi?.role);
  const fmtTaille = (o) => (o == null ? '' : o < 1024 ? `${o} o` : o < 1048576 ? `${Math.round(o / 1024)} Ko` : `${(o / 1048576).toFixed(1).replace('.', ',')} Mo`);
  const extDe = (n) => { const m = /\.([a-z0-9]{1,5})$/i.exec(n || ''); return m ? m[1].toUpperCase() : 'DOC'; };
  // Le stockage n'accepte que des noms simples : on garde le vrai nom à part, pour l'affichage
  function cheminStockage(nom) {
    const propre = String(nom).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').slice(-80) || 'fichier';
    return `${crypto.randomUUID()}/${propre}`;
  }
  const peutValider = (m) => peutControler(m) && (estAdmin() || !estAssigne(m));

  // Rythme attendu : linéaire du premier au dernier jour (50 % à mi-parcours, 100 % à l'échéance)
  function attendu(m, t = Date.now()) {
    const s = d0(m.debut).getTime(), e = d0(m.fin).getTime() + JOUR;
    if (t <= s) return 0;
    if (t >= e) return 100;
    return ((t - s) / (e - s)) * 100;
  }
  function etatDe(m) {
    if (m.statut === 'validee') return 'validee';
    if (m.statut === 'a_valider') return 'a_valider';
    const t = Date.now();
    if (t >= d0(m.fin).getTime() + JOUR) return 'depassee';
    if (t < d0(m.debut).getTime()) return 'a_venir';
    const e = m.progression - attendu(m);
    if (e >= P().tolerance) return 'avance';
    if (e >= -P().tolerance) return 'rythme';
    return 'retard';
  }
  // Synthèse d'un groupe de missions (association, pôle, personne)
  function synthese(liste) {
    const r = { total: liste.length, actives: 0, retard: 0, aValider: 0, validees: 0, aTemps: 0, aVenir: 0, fait: 0, att: 0 };
    let sFait = 0, sAtt = 0;
    for (const m of liste) {
      const e = etatDe(m);
      if (e === 'validee') {
        r.validees++;
        if (!m.soumise_le || isoJour(new Date(m.soumise_le)) <= m.fin) r.aTemps++;
        continue;
      }
      if (e === 'a_venir') { r.aVenir++; continue; }
      r.actives++;
      if (e === 'a_valider') r.aValider++;
      if (e === 'retard' || e === 'depassee') r.retard++;
      sFait += m.progression;
      sAtt += e === 'a_valider' ? Math.min(100, attendu(m)) : attendu(m);
    }
    if (r.actives) { r.fait = sFait / r.actives; r.att = sAtt / r.actives; }
    r.ecart = r.fait - r.att;
    r.niveau = !r.actives ? 'aucune' : r.ecart >= P().tolerance ? 'au-dessus' : r.ecart >= -P().tolerance ? 'dans' : 'en-dessous';
    return r;
  }
  function alertes() {
    const out = [];
    const moi = etatApp.moi;
    if (!moi) return out;
    for (const m of etatApp.missions) {
      const e = etatDe(m), mien = estAssigne(m), ctrl = peutControler(m);
      const j = ecartJours(m.fin, aujourdhui());
      const enCours = ['avance', 'rythme', 'retard', 'depassee'].includes(e);
      const inactif = enCours ? Math.floor((Date.now() - new Date(m.updated_at).getTime()) / JOUR) : 0;
      const att = Math.round(attendu(m));
      if (mien) {
        if (e === 'depassee') out.push({ pour: 'moi', niv: 'depassee', m, texte: `Échéance dépassée ${dansJ(m.fin)} : ${m.progression} % réalisé.` });
        else if (e === 'retard') out.push({ pour: 'moi', niv: 'retard', m, texte: `En retard sur le rythme : ${m.progression} % réalisé pour ${att} % attendu.` });
        else if (enCours && j <= P().jours_alerte) out.push({ pour: 'moi', niv: 'rythme', m, texte: `Échéance ${dansJ(m.fin)} : il reste ${100 - m.progression} % à réaliser.` });
        if (enCours && inactif >= P().jours_inactif) out.push({ pour: 'moi', niv: 'a_venir', m, texte: `Aucune mise à jour depuis ${inactif} jours. Indiquez où vous en êtes.` });
      }
      if (ctrl) {
        if (e === 'a_valider' && peutValider(m)) out.push({ pour: 'perimetre', niv: 'a_valider', m, texte: `Déclarée terminée par ${equipeDe(m).map(nomDe).join(', ') || 'son équipe'} : à vérifier et valider.` });
        if (!mien && e === 'depassee') out.push({ pour: 'perimetre', niv: 'depassee', m, texte: `Échéance dépassée ${dansJ(m.fin)} : ${m.progression} % réalisé.` });
        else if (!mien && e === 'retard') out.push({ pour: 'perimetre', niv: 'retard', m, texte: `En retard sur le rythme : ${m.progression} % réalisé pour ${att} % attendu.` });
        if (!mien && enCours && inactif >= P().jours_inactif) out.push({ pour: 'perimetre', niv: 'a_venir', m, texte: `Aucune mise à jour depuis ${inactif} jours.` });
        if (e !== 'validee' && !equipeDe(m).length) out.push({ pour: 'perimetre', niv: 'a_venir', m, texte: 'Personne n\'est assigné à cette mission.' });
      }
    }
    const ordre = { depassee: 0, retard: 1, a_valider: 2, rythme: 3, a_venir: 4 };
    return out.sort((a, b) => ordre[a.niv] - ordre[b.niv] || a.m.fin.localeCompare(b.m.fin));
  }

  // ------------------------------------------------------------------ composants
  const badge = (e) => `<span class="badge etat-${e}"><span class="badge-sym" aria-hidden="true">${ETATS[e].sym}</span>${ETATS[e].nom}</span>`;
  function barre(fait, att, e, opts = {}) {
    const f = Math.max(0, Math.min(100, fait)), a = Math.max(0, Math.min(100, att));
    const repere = opts.sansRepere ? '' : `<span class="rythme-repere" style="left:${a.toFixed(1)}%"></span>`;
    const txt = opts.sansRepere ? `Avancement ${Math.round(f)} %` : `Avancement ${Math.round(f)} %, rythme attendu ${Math.round(a)} %`;
    return `<span class="rythme etat-${e}${opts.grand ? ' rythme-grand' : ''}" role="img" aria-label="${txt}" title="${txt}">
      <span class="rythme-piste"><span class="rythme-fait" style="width:${f.toFixed(1)}%"></span></span>${repere}</span>`;
  }
  // Photo de profil (URL signée en cache) ou initiales
  function avatar(id, cls = '') {
    const p = profil(id), u = p?.photo && etatApp.photosUrl[p.photo];
    return u ? `<img class="avatar ${cls}" src="${esc(u.url)}" alt="" title="${esc(nomDe(id))}">`
      : `<span class="avatar avatar-init ${cls}" title="${esc(nomDe(id))}" aria-hidden="true">${esc(initiales(id))}</span>`;
  }
  async function chargerPhotos() {
    const manquants = [...new Set(etatApp.profils.map((p) => p.photo).filter(Boolean))].filter((c) => !etatApp.photosUrl[c] || etatApp.photosUrl[c].fin < Date.now());
    if (!manquants.length) return;
    const r = await sb.storage.from('photos').createSignedUrls(manquants, 3600);
    for (const x of r.data || []) if (x.signedUrl) etatApp.photosUrl[x.path] = { url: x.signedUrl, fin: Date.now() + 3500e3 };
  }
  const pastilles = (ids) => ids.length
    ? `<span class="pastilles">${ids.slice(0, 4).map((id) => avatar(id, 'pastille')).join('')}${ids.length > 4 ? `<span class="pastille pastille-plus">+${ids.length - 4}</span>` : ''}</span>`
    : '<span class="discret">Non assignée</span>';
  const options = (liste, sel, vide) => (vide !== undefined ? `<option value="">${esc(vide)}</option>` : '') + liste.map((v) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(v)}</option>`).join('');
  const perimetre = (p) => (p.pole ? p.pole + (p.sous_pole ? ' / ' + p.sous_pole : '') : 'Tous les pôles');

  function toast(msg, type = 'info') {
    const t = document.createElement('div');
    t.className = 'toast toast-' + type;
    t.textContent = msg;
    $('#toasts').append(t);
    setTimeout(() => t.remove(), type === 'erreur' ? 7000 : 3500);
  }
  function msgErreur(e) {
    const m = (e && (e.message || e.msg)) || String(e);
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Connexion impossible. Vérifiez votre accès à Internet puis réessayez.';
    if (/row-level security|permission denied/i.test(m)) return "Action non autorisée avec votre rôle.";
    if (/JWT expired/i.test(m)) return 'Session expirée : reconnectez-vous.';
    if (/Error sending (recovery|confirmation|magic link)? ?e?mail|SMTP/i.test(m)) return "L'e-mail n'a pas pu partir : le service d'envoi d'e-mails n'est pas encore configuré. Contactez un administrateur.";
    if (/rate limit|only request this after|security purposes/i.test(m)) return 'Trop de demandes rapprochées. Patientez quelques minutes avant de réessayer.';
    if (/should be different from the old/i.test(m)) return "Le nouveau mot de passe doit être différent de l'ancien.";
    if (/Password should be at least/i.test(m)) return 'Le mot de passe doit contenir au moins 8 caractères.';
    if (/Auth session missing/i.test(m)) return 'Le lien de réinitialisation a expiré. Demandez-en un nouveau à un administrateur.';
    return m;
  }
  async function exec(promesse, succes) {
    try {
      const r = await promesse;
      if (r && r.error) throw r.error;
      if (succes) toast(succes, 'ok');
      return r || true;
    } catch (e) { toast(msgErreur(e), 'erreur'); return null; }
  }

  // ------------------------------------------------------------------ vues
  // Activité : nombre de mises à jour du journal par jour, sur deux périodes de 28 jours
  function activite(ids) {
    const n = 28, fin = d0(aujourdhui()).getTime() + JOUR;
    const cour = new Array(n).fill(0), prec = new Array(n).fill(0);
    for (const j of etatApp.journal) {
      if (!ids.has(j.mission_id)) continue;
      const k = Math.floor((fin - new Date(j.created_at).getTime()) / JOUR);
      if (k >= 0 && k < n) cour[n - 1 - k]++;
      else if (k >= n && k < 2 * n) prec[2 * n - 1 - k]++;
    }
    const jours = cour.map((_, i) => new Date(fin - (n - i) * JOUR));
    const somme = (t) => t.reduce((x, y) => x + y, 0);
    return { cour, prec, jours, total: somme(cour), totalPrec: somme(prec) };
  }
  const variation = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null);
  const tempsMission = (id) => etatApp.tempsMissions?.[id] || { minutes: 0, personnes: 0 };
  const tempsDe = (liste) => liste.reduce((t, m) => t + tempsMission(m.id).minutes, 0);
  // Temps déclaré par jour sur 28 jours (et le total des 28 précédents), pour un ensemble de missions
  function tempsJours(ids) {
    const n = 28, fin = d0(aujourdhui()).getTime() + JOUR;
    const cour = new Array(n).fill(0); let prec = 0;
    for (const t of etatApp.tempsJours || []) {
      if (!ids.has(t.mission_id)) continue;
      const k = Math.floor((fin - d0(t.jour).getTime()) / JOUR) - 1;
      if (k >= 0 && k < n) cour[n - 1 - k] += Number(t.minutes);
      else if (k >= n && k < 2 * n) prec += Number(t.minutes);
    }
    return { cour, total: cour.reduce((x, y) => x + y, 0), prec };
  }
  function sparkline(vals) {
    const max = Math.max(1, ...vals), w = 100, h = 32;
    const pts = vals.map((v, i) => `${((i / (vals.length - 1)) * w).toFixed(1)},${(h - 2 - (v / max) * (h - 4)).toFixed(1)}`).join(' ');
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" vector-effect="non-scaling-stroke"/></svg>`;
  }
  function graphActivite(a) {
    const max = Math.max(4, ...a.cour, ...a.prec), W = 1000, H = 220;
    const echelle = Math.ceil(max / 4) * 4;
    const x = (i) => (i / (a.cour.length - 1)) * W, y = (v) => H - (v / echelle) * H;
    const ligne = (t) => t.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const grille = [0, 0.5, 1].map((f) => `<line x1="0" x2="${W}" y1="${(H - f * H).toFixed(1)}" y2="${(H - f * H).toFixed(1)}" vector-effect="non-scaling-stroke"/>`).join('');
    const donnees = a.jours.map((d, i) => `${d.getDate()} ${MOIS_COURT[d.getMonth()]}|${a.cour[i]}|${a.prec[i]}`).join(';');
    const lib = (d) => `${d.getDate()} ${MOIS_COURT[d.getMonth()]}`;
    return `<div class="graph" data-points="${esc(donnees)}">
      <div class="graph-axe-y" aria-hidden="true"><span>${echelle}</span><span>${echelle / 2}</span><span>0</span></div>
      <div class="graph-zone">
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Mises à jour par jour sur 28 jours : ${a.total} au total, contre ${a.totalPrec} sur les 28 jours précédents">
          <g class="graph-grille">${grille}</g>
          <polyline class="graph-prec" points="${ligne(a.prec)}" vector-effect="non-scaling-stroke"/>
          <polyline class="graph-cour" points="${ligne(a.cour)}" vector-effect="non-scaling-stroke"/>
        </svg>
        <span class="graph-curseur" hidden></span>
        <div class="graph-bulle" role="status" hidden></div>
      </div>
      <div class="graph-axe-x" aria-hidden="true"><span>${lib(a.jours[0])}</span><span>${lib(a.jours[13])}</span><span>${lib(a.jours[27])}</span></div>
    </div>`;
  }

  function vueTableauDeBord() {
    const poles = [...new Set([...P().poles, ...etatApp.missions.map((m) => m.pole)])];
    const filtre = etatApp.tdbPole;
    const missions = etatApp.missions.filter((m) => !filtre || m.pole === filtre);
    const s = synthese(missions);
    const niv = NIVEAUX[s.niveau];
    const sujet = filtre ? `Le pôle ${filtre}` : P().nom_asso;
    const phrase = s.niveau === 'aucune'
      ? `${sujet} n'a aucune mission en cours`
      : `${sujet} est ${niv.nom.toLowerCase()}`;

    const moi = etatApp.moi;
    const mesEnCours = etatApp.missions.filter((m) => estAssigne(m) && m.statut !== 'validee').length;
    const aValider = etatApp.missions.filter((m) => etatDe(m) === 'a_valider' && peutValider(m)).length;
    const nbAlertes = alertes().length;
    const ids = new Set(missions.map((m) => m.id));
    const act = activite(ids);
    const varAct = variation(act.total, act.totalPrec);
    const tj = tempsJours(ids);
    const depuis = Date.now() - 28 * JOUR;
    const monTemps = (etatApp.temps || []).filter((t) => t.profil_id === moi.id && ids.has(t.mission_id) && new Date(t.created_at).getTime() >= depuis).reduce((x, t) => x + t.minutes, 0);
    const debut = act.jours[0], finP = act.jours[27];
    const periode = `${debut.getDate()} ${MOIS_COURT[debut.getMonth()]} – ${finP.getDate()} ${MOIS_COURT[finP.getMonth()]} ${finP.getFullYear()}`;
    const fmtVar = (v) => (v === null ? '' : `<span class="kpi-var ${v >= 0 ? 'hausse' : 'baisse'}"><span aria-hidden="true">${v >= 0 ? '▲' : '▼'}</span> ${Math.abs(v)} %</span>`);

    const incomplet = moi.role === 'membre' && (!moi.pole || !moi.sous_pole);
    let h = banniereInstall() + (incomplet ? `<section class="rappel-profil"><p><strong>Complétez votre profil</strong> : indiquez votre pôle et votre sous-pôle pour apparaître au bon endroit dans l'organigramme et dans les équipes.</p><a class="btn btn-petit" href="#profil">Compléter</a></section>` : '') + `<header class="tdb-entete">
      <div><p class="surtitre">Bonjour ${esc(moi.prenom)}</p><h1>Tableau de bord</h1></div>
      <div class="tdb-outils">
        <select id="tdb-pole" data-change="tdb-pole" aria-label="Périmètre affiché">${options(poles, filtre, "Toute l'association")}</select>
        <span class="puce-periode">${icone('agenda')}${periode}</span>
      </div>
    </header>

    <section class="hero">
      <div class="hero-haut">
        <p class="hero-label">Rythme ${filtre ? 'du pôle' : "de l'association"}</p>
        <span class="pastille-live${etatApp.direct ? ' actif' : ''}">${etatApp.direct ? 'En direct' : 'Actualisé'}</span>
      </div>
      <h2 class="rythme-phrase">${esc(phrase)}</h2>
      ${s.actives ? `<p class="hero-sous">${Math.round(s.fait)} % réalisé pour ${Math.round(s.att)} % attendu à ce jour, sur ${pluriel(s.actives, 'mission en cours', 'missions en cours')}.</p>` : ''}
      <div class="raccourcis">
        <button class="raccourci" type="button" data-action="raccourci" data-vue="missions" data-qui="miennes"><strong>${mesEnCours}</strong> ${mesEnCours > 1 ? 'missions pour vous' : 'mission pour vous'}</button>
        ${moi.role !== 'membre' ? `<button class="raccourci" type="button" data-action="raccourci" data-vue="missions" data-etat="a_valider"><strong>${aValider}</strong> à valider</button>` : ''}
        <button class="raccourci" type="button" data-action="raccourci" data-vue="alertes"><strong>${nbAlertes}</strong> ${nbAlertes > 1 ? 'alertes' : 'alerte'}</button>
      </div>
    </section>

    <section class="kpis" aria-label="Chiffres clés">
      <div class="kpi">
        <span class="kpi-nom">Avancement moyen</span>
        <span class="kpi-ligne"><span class="kpi-val">${s.actives ? Math.round(s.fait) + ' %' : '–'}</span>${s.actives ? `<span class="badge etat-${niv.etat}"><span class="badge-sym" aria-hidden="true">${ETATS[niv.etat].sym}</span>${fmtPts(s.ecart)}</span>` : ''}</span>
        ${s.actives ? barre(s.fait, s.att, niv.etat) : '<span class="kpi-pied">Aucune mission en cours</span>'}
        ${s.actives ? `<span class="kpi-pied">Attendu à ce jour : ${Math.round(s.att)} % (tolérance ${P().tolerance} pts)</span>` : ''}
      </div>
      <div class="kpi">
        <span class="kpi-nom">Missions en cours</span>
        <span class="kpi-ligne"><span class="kpi-val">${s.actives}</span>${s.aVenir ? `<span class="kpi-sec">+${s.aVenir} à venir</span>` : ''}</span>
        <span class="kpi-pied${s.retard ? ' kpi-pied-alerte' : ''}">${s.retard ? `${pluriel(s.retard, 'mission en retard', 'missions en retard')}` : 'Aucune mission en retard'}</span>
      </div>
      <div class="kpi">
        <span class="kpi-nom">Validation</span>
        <span class="kpi-ligne"><span class="kpi-val">${s.aValider}</span><span class="kpi-sec">à valider</span></span>
        <span class="kpi-pied">${pluriel(s.validees, 'mission validée', 'missions validées')}${s.validees ? `, dont ${s.aTemps} dans les délais` : ''}</span>
      </div>
      <div class="kpi kpi-spark">
        <span class="kpi-nom">Temps déclaré, 28 jours</span>
        <span class="kpi-ligne"><span class="kpi-val">${fmtDuree(tj.total)}</span>${fmtVar(variation(tj.total, tj.prec))}</span>
        ${sparkline(tj.cour)}
        <span class="kpi-pied">Dont ${fmtDuree(monTemps)} pour vous</span>
      </div>
    </section>`;


    // Par pôle et sous-pôle
    const lignesPoles = [];
    for (const pole of (filtre ? [filtre] : poles)) {
      const duPole = missions.filter((m) => m.pole === pole);
      if (!duPole.length) continue;
      lignesPoles.push({ nom: pole, s: synthese(duPole), niveau: 0, temps: tempsDe(duPole) });
      const sous = [...new Set(duPole.map((m) => m.sous_pole).filter(Boolean))];
      for (const sp of sous) { const l = duPole.filter((m) => m.sous_pole === sp); lignesPoles.push({ nom: sp, s: synthese(l), niveau: 1, temps: tempsDe(l) }); }
    }
    // Prochaines échéances (missions non validées, échéance à venir)
    const auj = aujourdhui();
    const prochaines = missions.filter((m) => m.statut !== 'validee' && m.fin >= auj).sort((x, y) => x.fin.localeCompare(y.fin)).slice(0, 6);
    h += `<div class="grille-2">
    <section class="carte carte-graph">
      <div class="carte-tete">
        <div>
          <h2>Activité de l'équipe</h2>
          <p class="carte-chiffre">${act.total} <span>${act.total > 1 ? 'mises à jour' : 'mise à jour'}</span></p>
          <p class="carte-var">${varAct === null ? 'Pas de donnée sur la période précédente' : `${fmtVar(varAct)} par rapport aux 28 jours précédents (${act.totalPrec})`}</p>
        </div>
        <ul class="legende" aria-label="Légende">
          <li><span class="leg-trait"></span>28 derniers jours</li>
          <li><span class="leg-trait leg-pointille"></span>28 jours précédents</li>
        </ul>
      </div>
      ${graphActivite(act)}
    </section>
      <section class="carte"><div class="carte-tete"><h2>Prochaines échéances</h2><button class="lien" type="button" data-action="raccourci" data-vue="agenda">Agenda</button></div>
        ${prochaines.length ? `<ul class="prochaines">${prochaines.map((m) => {
          const e = etatDe(m), j = ecartJours(m.fin, auj), d = d0(m.fin);
          return `<li class="etat-${e}"><span class="proch-date"><strong>${d.getDate()}</strong>${MOIS_COURT[d.getMonth()]}</span>
            <span class="proch-corps"><button class="lien proch-titre" type="button" data-action="ouvrir" data-id="${m.id}">${esc(m.titre)}</button><span class="discret">${esc(m.pole)} · ${j === 0 ? "aujourd'hui" : j === 1 ? 'demain' : `dans ${j} jours`}</span></span>
            <span class="proch-pct">${m.progression} %</span></li>`;
        }).join('')}</ul>` : '<p class="discret">Aucune échéance à venir.</p>'}
      </section>
    </div>
    <section class="carte"><div class="carte-tete"><h2>Par pôle</h2></div>${lignesPoles.length ? tableRythme(lignesPoles, 'Pôle', { temps: true }) : '<p class="discret">Aucune mission pour ce périmètre.</p>'}</section>`;

    // Par membre
    const lignesMembres = etatApp.profils
      .filter((p) => p.actif && (!filtre || p.pole === filtre || missions.some((m) => estAssigne(m, p.id))))
      .map((p) => ({ nom: `${p.prenom} ${p.nom}`, sous: p.poste || ROLES[p.role], s: synthese(missions.filter((m) => estAssigne(m, p.id))), niveau: 0,
        temps: (etatApp.temps || []).filter((t) => t.profil_id === p.id && ids.has(t.mission_id)).reduce((x, t) => x + t.minutes, 0) }))
      .filter((l) => l.s.total);
    h += `<section class="carte"><div class="carte-tete"><h2>Par membre</h2></div>${lignesMembres.length ? tableRythme(lignesMembres, 'Membre', { temps: estAdmin() }) : '<p class="discret">Aucune mission assignée pour ce périmètre.</p>'}</section>`;

    // Activité récente
    const recents = etatApp.journal.filter((j) => ids.has(j.mission_id)).slice(0, 10);
    h += `<section class="carte"><div class="carte-tete"><h2>Activité récente</h2></div>${recents.length ? `<ul class="fil">${recents.map(ligneJournal).join('')}</ul>` : '<p class="discret">Les mises à jour des membres apparaîtront ici.</p>'}</section>`;
    return h;
  }
  function tableRythme(lignes, titre, opts = {}) {
    return `<div class="table-defile"><table class="table-rythme">
      <thead><tr><th>${titre}</th><th>Avancement et rythme attendu</th><th class="num">Réalisé</th><th class="num">Écart</th><th>Situation</th><th class="num">En retard</th><th class="num">Validées</th>${opts.temps ? '<th class="num">Temps déclaré</th>' : ''}</tr></thead>
      <tbody>${lignes.map((l) => {
        const n = NIVEAUX[l.s.niveau];
        return `<tr class="${l.niveau ? 'ligne-sous' : ''}">
          <th scope="row">${esc(l.nom)}${l.sous ? `<span class="sous-nom">${esc(l.sous)}</span>` : ''}</th>
          <td class="col-barre">${l.s.actives ? barre(l.s.fait, l.s.att, n.etat) : '<span class="discret">–</span>'}</td>
          <td class="num">${l.s.actives ? Math.round(l.s.fait) + ' %' : '–'}</td>
          <td class="num">${l.s.actives ? fmtPts(l.s.ecart) : '–'}</td>
          <td><span class="badge etat-${n.etat}"><span class="badge-sym" aria-hidden="true">${ETATS[n.etat].sym}</span>${n.nom}</span></td>
          <td class="num">${l.s.retard}</td>
          <td class="num">${l.s.validees}</td>
          ${opts.temps ? `<td class="num">${l.temps ? fmtDuree(l.temps) : '–'}</td>` : ''}
        </tr>`;
      }).join('')}</tbody></table></div>`;
  }
  function ligneJournal(j) {
    const m = etatApp.missions.find((x) => x.id === j.mission_id);
    const qui = j.auteur ? nomDe(j.auteur) : 'Système';
    const quoi = {
      creation: 'a créé',
      progression: `a mis à jour (${j.progression} %)`,
      soumission: 'a déclaré terminée',
      validation: 'a validé',
      renvoi: `a renvoyé en cours (${j.progression} %)`,
      modification: 'a modifié',
      commentaire: 'a commenté',
    }[j.type];
    return `<li><span class="fil-quand">${ilYA(j.created_at)}</span>
      <span><strong>${esc(qui)}</strong> ${quoi}${m ? ` <button class="lien" type="button" data-action="ouvrir" data-id="${m.id}">${esc(m.titre)}</button>` : ''}${j.message ? `<span class="fil-msg">${esc(j.message)}</span>` : ''}</span></li>`;
  }

  function missionsFiltrees() {
    const f = etatApp.f, q = f.q.trim().toLowerCase();
    return etatApp.missions.filter((m) => {
      if (f.pole && m.pole !== f.pole) return false;
      if (f.qui === 'miennes' && !estAssigne(m)) return false;
      const e = etatDe(m);
      if (f.etat === 'en_cours' && ['validee', 'a_venir'].includes(e)) return false;
      if (f.etat === 'retard' && !['retard', 'depassee'].includes(e)) return false;
      if (f.etat && !['en_cours', 'retard'].includes(f.etat) && e !== f.etat) return false;
      if (q && !(`${m.titre} ${m.type} ${m.pole} ${m.sous_pole || ''} ${equipeDe(m).map(nomDe).join(' ')}`.toLowerCase().includes(q))) return false;
      return true;
    }).sort((a, b) => (a.statut === 'validee') - (b.statut === 'validee') || a.fin.localeCompare(b.fin));
  }
  function carteMission(m) {
    const e = etatDe(m), att = attendu(m);
    const fini = e === 'validee' || e === 'a_valider';
    let action = '';
    if (e === 'a_valider' && peutValider(m)) action = `<button class="btn btn-principal btn-petit" type="button" data-action="ouvrir" data-id="${m.id}">Vérifier</button>`;
    else if (peutMettreAJour(m) && !fini) action = `<button class="btn btn-petit" type="button" data-action="ouvrir" data-id="${m.id}">Mettre à jour</button>`;
    return `<li class="mission">
      <div class="mission-tete">
        <button class="mission-titre" type="button" data-action="ouvrir" data-id="${m.id}">${esc(m.titre)}</button>
        ${badge(e)}
      </div>
      <p class="mission-meta">${esc(m.type)}, ${esc(m.pole)}${m.sous_pole ? ' / ' + esc(m.sous_pole) : ''}${metaTemps(m)}</p>
      <div class="mission-rythme">
        ${barre(m.progression, att, e, { sansRepere: fini || e === 'a_venir' })}
        <span class="mission-pct">${m.progression} %</span>
        ${fini || e === 'a_venir' ? '' : `<span class="discret">attendu ${Math.round(att)} %</span>`}
      </div>
      <div class="mission-pied">
        ${pastilles(equipeDe(m))}
        <span class="mission-date">${e === 'validee' ? 'Échéance du ' + fmtDate(m.fin) : `Échéance le ${fmtDate(m.fin)} (${dansJ(m.fin)})`}</span>
        ${action}
      </div>
    </li>`;
  }
  function vueMissions() {
    const f = etatApp.f;
    const poles = [...new Set([...P().poles, ...etatApp.missions.map((m) => m.pole)])];
    const liste = missionsFiltrees();
    const etats = [['', 'Tous les états'], ['en_cours', 'En cours (toutes)'], ['retard', 'En retard ou dépassées'], ['a_valider', 'À valider'], ['validee', 'Validées'], ['a_venir', 'À venir']];
    return `<header class="entete">
      <h1>Missions</h1>
      <button class="btn btn-principal" type="button" data-action="nouvelle">Nouvelle mission</button>
    </header>
    <div class="filtres">
      <div class="segment" role="group" aria-label="Missions affichées">
        <button type="button" data-action="filtre-qui" data-qui="toutes" aria-pressed="${f.qui === 'toutes'}">Toutes</button>
        <button type="button" data-action="filtre-qui" data-qui="miennes" aria-pressed="${f.qui === 'miennes'}">Mes missions</button>
      </div>
      <select id="f-pole" data-change="filtre" data-cle="pole" aria-label="Pôle">${options(poles, f.pole, 'Tous les pôles')}</select>
      <select id="f-etat" data-change="filtre" data-cle="etat" aria-label="État">${etats.map(([v, n]) => `<option value="${v}"${v === f.etat ? ' selected' : ''}>${n}</option>`).join('')}</select>
      <input id="f-q" type="search" placeholder="Rechercher une mission ou un membre" value="${esc(f.q)}" data-input="recherche" aria-label="Rechercher">
    </div>
    ${liste.length ? `<ul class="missions">${liste.map(carteMission).join('')}</ul>`
      : `<div class="vide"><p>${etatApp.missions.length ? 'Aucune mission ne correspond à ces filtres.' : "Aucune mission pour l'instant."}</p>
          ${etatApp.missions.length ? '<button class="btn" type="button" data-action="filtres-raz">Effacer les filtres</button>' : '<button class="btn btn-principal" type="button" data-action="nouvelle">Créer la première mission</button>'}</div>`}`;
  }

  function vueAgenda() {
    const mois = etatApp.mois, an = mois.getFullYear(), mo = mois.getMonth();
    const premier = new Date(an, mo, 1), decal = (premier.getDay() + 6) % 7;
    const nbJours = new Date(an, mo + 1, 0).getDate();
    const parJour = {};
    for (const m of etatApp.missions) (parJour[m.fin] = parJour[m.fin] || []).push(m);
    const auj = aujourdhui();
    let cases = '';
    for (let i = 0; i < decal; i++) cases += '<div class="jour jour-vide"></div>';
    for (let j = 1; j <= nbJours; j++) {
      const cle = `${an}-${pad(mo + 1)}-${pad(j)}`;
      const ms = parJour[cle] || [];
      cases += `<div class="jour${cle === auj ? ' jour-auj' : ''}"><span class="jour-num">${j}</span>
        ${ms.map((m) => { const e = etatDe(m); return `<button class="puce etat-${e}" type="button" data-action="ouvrir" data-id="${m.id}" title="${esc(m.titre)} – ${ETATS[e].nom}"><span aria-hidden="true">${ETATS[e].sym}</span> ${esc(m.titre)}</button>`; }).join('')}</div>`;
    }
    for (let i = (decal + nbJours) % 7; i > 0 && i < 7; i++) cases += '<div class="jour jour-vide"></div>';
    const prefixe = `${an}-${pad(mo + 1)}`;
    const duMois = etatApp.missions.filter((m) => m.fin.startsWith(prefixe)).sort((a, b) => a.fin.localeCompare(b.fin));
    const token = P().agenda_token;
    const urlIcs = token ? `${CFG.supabaseUrl}/rest/v1/rpc/agenda_ics?token=${token}&apikey=${encodeURIComponent(CFG.supabaseKey)}` : '';
    return `<header class="entete">
      <h1>Agenda des échéances</h1>
      <div class="mois-nav">
        <button class="btn btn-petit" type="button" data-action="mois" data-pas="-1" aria-label="Mois précédent">‹</button>
        <strong class="mois-nom">${MOIS[mo]} ${an}</strong>
        <button class="btn btn-petit" type="button" data-action="mois" data-pas="1" aria-label="Mois suivant">›</button>
        <button class="btn btn-petit" type="button" data-action="mois" data-pas="0">Aujourd'hui</button>
      </div>
    </header>
    <section class="bloc calendrier-bloc">
      <div class="calendrier" aria-hidden="true">
        ${['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((j) => `<div class="jour-nom">${j}</div>`).join('')}
        ${cases}
      </div>
      <h2 class="${duMois.length ? '' : 'masque-grand'}">Échéances de ${MOIS[mo].toLowerCase()}</h2>
      ${duMois.length ? `<ul class="echeances">${duMois.map((m) => `<li>
          <span class="echeance-date">${fmtDate(m.fin)}</span>
          <button class="lien" type="button" data-action="ouvrir" data-id="${m.id}">${esc(m.titre)}</button>
          <span class="discret">${esc(m.pole)}${equipeDe(m).length ? ', ' + esc(equipeDe(m).map(nomDe).join(', ')) : ''}</span>
          ${badge(etatDe(m))}</li>`).join('')}</ul>` : '<p class="discret">Aucune échéance ce mois-ci.</p>'}
    </section>
    <section class="bloc">
      <h2>Relier au Google Agenda de l'association</h2>
      <p>Ajoutez ce lien dans Google Agenda : toutes les échéances y apparaissent et se mettent à jour seules. Google actualise les agendas abonnés à son rythme, souvent en quelques heures, pas à la minute.</p>
      <div class="copie">
        <input type="text" readonly value="${esc(urlIcs)}" id="url-ics" aria-label="Lien d'abonnement à l'agenda">
        <button class="btn" type="button" data-action="copier" data-cible="url-ics">Copier le lien</button>
      </div>
      <ol class="etapes">
        <li>Dans Google Agenda, à gauche : « Autres agendas », bouton +, puis « À partir de l'URL ».</li>
        <li>Collez le lien, puis validez.</li>
        <li>Le lien est le même pour tous : chaque membre peut refaire ces deux étapes dans son propre agenda.</li>
      </ol>
      <p class="discret">Pour un rappel sur une échéance précise, ouvrez la mission et choisissez « Ajouter à Google Agenda ».</p>
      <button class="btn" type="button" data-action="ics">Télécharger les échéances (.ics)</button>
    </section>`;
  }

  function vueAlertes() {
    const a = alertes();
    const bloc = (titre, liste, vide) => `<section class="bloc"><h2>${titre}</h2>${liste.length ? `<ul class="alertes">${liste.map((x) => `<li class="alerte etat-${x.niv}">
        <span class="alerte-sym" aria-hidden="true">${ETATS[x.niv].sym}</span>
        <div><button class="lien alerte-titre" type="button" data-action="ouvrir" data-id="${x.m.id}">${esc(x.m.titre)}</button>
        <p>${esc(x.texte)}</p></div>
        <button class="btn btn-petit" type="button" data-action="ouvrir" data-id="${x.m.id}">Ouvrir</button></li>`).join('')}</ul>` : `<p class="discret">${vide}</p>`}</section>`;
    const moi = a.filter((x) => x.pour === 'moi'), per = a.filter((x) => x.pour === 'perimetre');
    const responsable = etatApp.moi.role !== 'membre';
    return `<header class="entete"><h1>Alertes</h1></header>
      ${estAdmin() ? carteAlertesEmail() : ''}
      ${bloc('Vos missions', moi, 'Rien à signaler sur vos missions.')}
      ${responsable ? bloc(`Votre périmètre (${esc(perimetre(etatApp.moi))})`, per, 'Rien à signaler dans votre périmètre.') : ''}
      <p class="discret">Une alerte apparaît quand une échéance approche (${P().jours_alerte} jours), quand l'avancement passe sous le rythme attendu de plus de ${P().tolerance} points, ou sans mise à jour depuis ${P().jours_inactif} jours.</p>`;
  }

  function vueEquipe() {
    const admin = estAdmin();
    const groupes = {};
    const groupeDe = (p) => p.pole || (p.role === 'membre' ? 'Pôle non renseigné' : 'Bureau / tous les pôles');
    for (const p of etatApp.profils) (groupes[groupeDe(p)] ||= []).push(p);
    let h = `<header class="entete"><h1>Équipe</h1><span class="discret">${pluriel(etatApp.profils.filter((p) => p.actif).length, 'compte actif', 'comptes actifs')}</span></header>`;
    h += organigramme();
    const voitActivite = admin && !!etatApp.activite;
    if (voitActivite) h += syntheseActivite();
    for (const [pole, gens] of Object.entries(groupes).sort()) {
      const ouvert = etatApp.polesOuverts.has(pole), nbActifs = gens.filter((p) => p.actif).length;
      h += `<section class="bloc bloc-repli${ouvert ? ' ouvert' : ''}"><h2><button type="button" class="repli-titre" data-action="pole-repli" data-pole="${esc(pole)}" aria-expanded="${ouvert}">
        <span>${esc(pole)}</span><span class="discret repli-nb">${pluriel(nbActifs, 'membre', 'membres')}</span><span class="repli-btn">${ouvert ? 'Réduire' : 'Afficher'}<svg class="repli-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></span></button></h2>
        ${ouvert ? '' : '</section>'}`;
      if (!ouvert) continue;
      h += `<div class="table-defile"><table class="table-equipe">
        <thead><tr><th>Membre</th><th>Poste</th><th>Rôle dans le suivi</th><th class="num">Missions en cours</th><th>Situation</th>${voitActivite ? '<th>Dernière activité</th>' : ''}${admin ? '<th></th>' : ''}</tr></thead><tbody>
        ${gens.sort((a, b) => a.nom.localeCompare(b.nom)).map((p) => {
          const s = synthese(etatApp.missions.filter((m) => estAssigne(m, p.id)));
          const n = NIVEAUX[s.niveau];
          return `<tr class="${p.actif ? '' : 'inactif'}">
            <th scope="row"><span class="membre-id">${avatar(p.id, 'avatar-moyen')}<span>${esc(p.prenom)} ${esc(p.nom)}${p.id === etatApp.moi.id ? ' <span class="discret">(vous)</span>' : ''}${p.actif ? '' : ' <span class="discret">(désactivé)</span>'}
              <span class="sous-nom membre-contact"><a href="mailto:${esc(p.email)}">${esc(p.email)}</a>${p.telephone ? ` · <a href="tel:${esc(p.telephone.replace(/[^0-9+]/g, ''))}">${esc(p.telephone)}</a>` : ''}</span></span></span></th>
            <td>${esc(p.poste || '')}${p.sous_pole ? `<span class="sous-nom">${esc(p.sous_pole)}</span>` : ''}</td>
            <td>${ROLES[p.role]}${p.role === 'responsable' ? `<span class="sous-nom">valide : ${esc(perimetre(p))}</span>` : ''}</td>
            <td class="num">${s.actives}</td>
            <td>${s.actives ? `<span class="badge etat-${n.etat}"><span class="badge-sym" aria-hidden="true">${ETATS[n.etat].sym}</span>${n.nom}</span>` : '<span class="discret">–</span>'}</td>
            ${voitActivite ? celluleActivite(p) : ''}
            ${admin ? `<td class="num"><button class="btn btn-petit" type="button" data-action="membre" data-id="${p.id}">Modifier</button></td>` : ''}
          </tr>`;
        }).join('')}</tbody></table></div></section>`;
    }
    if (admin) h += vueAdmin();
    return h;
  }
  const INV_CREES = '__invitations_creees__';   // clé du bloc « comptes déjà créés » dans polesOuverts
  function celluleActivite(p) {
    const { a, inactif } = infoActivite(p);
    return `<td class="${inactif ? 'activite-alerte' : ''}">${a ? ilYA(a.vu_le) : 'Jamais connecté'}${a && a.appli ? ' <span class="puce-appli" title="Dernière visite depuis l\'application installée">appli</span>' : ''}${inactif && p.email ? `<a class="sous-nom" href="${esc(lienRelance([p]))}">Relancer</a>` : ''}</td>`;
  }
  function vueAdmin() {
    const inv = etatApp.invitations;
    const attente = inv.filter((i) => !i.utilisee_le), crees = inv.filter((i) => i.utilisee_le);
    const enAttente = attente.length, creesOuvert = etatApp.polesOuverts.has(INV_CREES);
    const tableInv = (liste) => `<div class="table-defile"><table class="table-equipe"><thead><tr><th>Membre</th><th>E-mail</th><th>Pôle</th><th>Poste</th><th>Rôle</th><th>Code</th><th>Compte</th><th></th></tr></thead><tbody>
        ${liste.map((i) => `<tr>
          <th scope="row">${esc(i.prenom)} ${esc(i.nom)}</th><td>${esc(i.email)}</td>
          <td>${esc(i.pole || 'Tous')}${i.sous_pole ? `<span class="sous-nom">${esc(i.sous_pole)}</span>` : ''}</td>
          <td>${esc(i.poste || '')}</td><td>${ROLES[i.role]}</td>
          <td><code>${esc(i.code)}</code></td>
          <td>${i.utilisee_le ? 'Créé' : '<span class="discret">En attente</span>'}</td>
          <td class="num">${i.utilisee_le ? '' : `<button class="btn btn-petit" type="button" data-action="inv-message" data-email="${esc(i.email)}">Copier le message</button> `}<button class="btn btn-petit" type="button" data-action="inv-suppr" data-email="${esc(i.email)}">Retirer</button></td>
        </tr>`).join('')}</tbody></table></div>`;
    const pr = P();
    return `<section class="bloc"><h2>Invitations</h2>
      <p>Chaque membre crée son compte avec son e-mail et son code personnel. Son pôle, son poste et son rôle viennent de cette liste. ${pluriel(enAttente, 'invitation en attente', 'invitations en attente')} sur ${inv.length}.</p>
      ${attente.length ? tableInv(attente) : (inv.length ? '<p class="discret">Toutes les invitations ont été utilisées.</p>' : '')}
      ${crees.length ? `<div class="inv-crees${creesOuvert ? ' ouvert' : ''}">
        <button type="button" class="repli-titre" data-action="pole-repli" data-pole="${INV_CREES}" aria-expanded="${creesOuvert}">
          <span>Comptes déjà créés</span><span class="discret repli-nb">${crees.length}</span><span class="repli-btn">${creesOuvert ? 'Réduire' : 'Afficher'}<svg class="repli-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></span></button>
        ${creesOuvert ? tableInv(crees) : ''}
      </div>` : ''}
      <div class="actions">
        <button class="btn btn-principal" type="button" data-action="inv-ajout">Inviter un membre</button>
        <button class="btn" type="button" data-action="inv-import">Importer une liste</button>
        ${enAttente ? '<button class="btn" type="button" data-action="inv-messages">Copier tous les messages en attente</button>' : ''}
      </div>
    </section>
    <section class="bloc"><h2>Réglages</h2>
      <form id="form-reglages" class="form-grille">
        <label>Nom de l'association<input name="nom_asso" value="${esc(pr.nom_asso)}" required></label>
        <label>Tolérance autour du rythme (points)<input name="tolerance" type="number" min="0" max="50" value="${pr.tolerance}" required></label>
        <label>Alerte d'échéance proche (jours)<input name="jours_alerte" type="number" min="1" max="60" value="${pr.jours_alerte}" required></label>
        <label>Alerte sans mise à jour (jours)<input name="jours_inactif" type="number" min="1" max="60" value="${pr.jours_inactif}" required></label>
        <label>Pôles (un par ligne)<textarea name="poles" rows="4">${esc(pr.poles.join('\n'))}</textarea></label>
        <label>Sous-pôles (un par ligne)<textarea name="sous_poles" rows="4">${esc(pr.sous_poles.join('\n'))}</textarea></label>
        <label class="large">Types de mission (un par ligne)<textarea name="types_mission" rows="5">${esc(pr.types_mission.join('\n'))}</textarea></label>
        <div class="large"><button class="btn btn-principal" type="submit">Enregistrer les réglages</button></div>
      </form>
    </section>`;
  }

  function ligneDocument(d) {
    const fichier = d.genre === 'fichier', depot = peutDeposer();
    const lien = lienSur(d.url);
    const maj = new Date(d.updated_at) - new Date(d.created_at) > 60000;
    return `<li class="document">
      <span class="doc-type${fichier ? '' : ' doc-lien'}" aria-hidden="true">${fichier ? esc(extDe(d.nom_fichier)) : 'LIEN'}</span>
      <div class="doc-corps">
        <strong class="doc-titre">${esc(d.titre)}</strong>
        ${d.description ? `<p class="doc-desc">${esc(d.description)}</p>` : ''}
        <p class="discret">${fichier ? `${esc(d.nom_fichier)}, ${fmtTaille(d.taille)}` : 'Document en ligne'}<br>Ajouté le ${fmtDate(isoJour(new Date(d.created_at)))} par ${esc(d.ajoute_par ? nomDe(d.ajoute_par) : 'un administrateur')}${maj ? `, mis à jour ${ilYA(d.updated_at)}` : ''}</p>
      </div>
      <div class="doc-actions">
        ${fichier ? `<button class="btn btn-principal btn-petit" type="button" data-action="doc-telecharger" data-id="${d.id}">Télécharger</button>`
          : (lien ? `<a class="btn btn-principal btn-petit" href="${esc(lien)}" target="_blank" rel="noopener noreferrer">Ouvrir</a>` : '')}
        ${depot && fichier ? `<button class="btn btn-petit" type="button" data-action="doc-remplacer" data-id="${d.id}">Remplacer</button>` : ''}
        ${depot ? `<button class="btn btn-petit btn-danger" type="button" data-action="doc-supprimer" data-id="${d.id}">Retirer</button>` : ''}
      </div>
    </li>`;
  }
  function vueDataRoom() {
    const depot = peutDeposer();
    const bouton = '<button class="btn btn-principal" type="button" data-action="doc-ajout">Ajouter un document</button>';
    let h = `<header class="entete"><h1>Data Room</h1>${depot && etatApp.docsDispo && etatApp.documents.length ? bouton : ''}</header>`;
    if (!etatApp.docsDispo) return h + '<div class="vide"><p>La Data Room n\'est pas encore activée dans la base de données.</p><p class="discret">Un administrateur doit relancer le script supabase/schema.sql.</p></div>';
    if (!etatApp.documents.length) {
      return h + `<div class="vide"><p>La Data Room est vide.</p>
        <p class="discret">${depot ? 'Déposez un fichier, ou ajoutez le lien d\'un document en ligne. Tous les membres y auront accès.' : 'Les responsables y déposeront les fichiers de l\'association.'}</p>${depot ? bouton : ''}</div>`;
    }
    return h + `<ul class="documents">${etatApp.documents.map(ligneDocument).join('')}</ul>
      <p class="discret">Un fichier déposé ici est une copie conservée : pour le modifier, téléchargez-le, puis remplacez-le par la nouvelle version. Pour travailler à plusieurs en même temps, ajoutez le lien d'un document en ligne (Excel Online, Google Sheets).</p>`;
  }

  // ------------------------------------------------------------------ cours (PDF, filières Corporate et Market)
  const FILIERES = { corporate: 'Corporate', market: 'Market' };
  const FILIERES_DESC = {
    corporate: "Finance d'entreprise : comptabilité, analyse financière, valorisation, financement et métiers du deal.",
    market: 'Finance de marché : produits, marchés, gestion de portefeuille et métiers de la salle des marchés.',
  };
  // Couverture de publication, à la manière des rapports des fonds d'investissement :
  // trois styles qui alternent (bande, encart, photo), titre exact du cours en Jost fin, accent glacier.
  const STYLES_COUV = ['bande', 'encart', 'photo'];
  // Photos d'illustration de l'association (dossier Drive « Photos illustrations », copiées dans illustrations/).
  // Chaque cours reçoit la suivante dans l'ordre de dépôt : un cours garde sa photo quand d'autres sont ajoutés.
  // Pour en ajouter : déposer le fichier dans illustrations/ et l'ajouter à cette liste, avec son cadrage.
  const ILLUSTRATIONS = [
    ['escalier.jpg', '50% 50%'], ['bureau.jpg', '35% 50%'], ['immeubles.jpg', '50% 35%'],
    ['conference.jpg', '45% 50%'], ['poignee-de-main.jpg', '55% 50%'], ['avion.jpg', '62% 50%'],
  ];
  function illustrationCours(c) {
    const ordre = [...etatApp.cours].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    const i = Math.max(0, ordre.findIndex((x) => x.id === c.id));
    const [fichier, cadrage] = ILLUSTRATIONS[i % ILLUSTRATIONS.length];
    return `background-image:url('illustrations/${fichier}?v=29');background-position:${cadrage}`;
  }
  function couverturePublication(c) {
    const style = STYLES_COUV[(Math.max(1, c.numero) - 1) % 3];
    // Le titre exact du cours, en entier : jamais coupé ni mis en capitales, la taille baisse pour les titres longs
    const n = (c.titre || '').length;
    const longueur = n > 90 ? ' pub-tres-long' : n > 55 ? ' pub-long' : '';
    // Même texte, avec l'espace insécable du français avant : ; ! ? pour éviter « : » en début de ligne
    const titre = esc(c.titre).replace(/ ([:;!?»])/g, '\u202F$1');
    const clair = style === 'encart';
    const marque = `<span class="pub-marque"><img src="${clair ? 'logo-af.png?v=29' : 'logo-af-blanc.png?v=29'}" alt="">Audencia Finance</span>`;   // emblème affiché seulement en bas (style photo)
    const collection = `<span class="pub-coll">${FILIERES[c.filiere]} · ${pad(c.numero)}</span>`;
    const photo = `<span class="pub-photo" style="${illustrationCours(c)}"></span>`;
    if (style === 'photo') {
      return `<span class="pub-couv pub-photo-pleine couv-${c.filiere}${longueur}" aria-hidden="true">${photo}<span class="pub-voile"></span>
        <span class="pub-centre"><span class="pub-titre">${titre}</span>${collection}</span>
        <span class="pub-bas">${marque}</span></span>`;
    }
    return `<span class="pub-couv pub-${style} couv-${c.filiere}${longueur}" aria-hidden="true">
      <span class="pub-haut">${marque}${collection}</span>
      <span class="pub-bloc"><span class="pub-titre">${titre}</span><span class="pub-trait"></span></span>
      ${photo}</span>`;
  }
  function carteCours(c) {
    const depot = peutDeposer();
    return `<article class="cours-carte">
      <button class="cours-visuel" type="button" data-action="cours-ouvrir" data-id="${c.id}" aria-label="Ouvrir le cours ${c.numero} : ${esc(c.titre)}">
        ${couverturePublication(c)}
      </button>
      <div class="cours-corps">
        <span class="cours-num">Cours ${c.numero}</span>
        <h2 class="cours-titre">${esc(c.titre)}</h2>
        ${c.description ? `<p class="cours-desc">${esc(c.description)}</p>` : ''}
        <p class="cours-meta">PDF · ${fmtTaille(c.taille)} · ajouté le ${fmtDate(isoJour(new Date(c.created_at)))}${new Date(c.updated_at) - new Date(c.created_at) > 60000 ? `, mis à jour ${ilYA(c.updated_at)}` : ''}</p>
        <div class="cours-actions">
          <button class="btn btn-principal btn-petit" type="button" data-action="cours-ouvrir" data-id="${c.id}">Ouvrir le cours</button>
          ${depot ? `<span class="cours-gestion"><button class="lien" type="button" data-action="cours-modifier" data-id="${c.id}">Modifier</button>
          <button class="lien lien-danger" type="button" data-action="cours-retirer" data-id="${c.id}">Retirer</button></span>` : ''}
        </div>
      </div>
    </article>`;
  }
  function vueCours() {
    const fil = etatApp.filiere, depot = peutDeposer();
    const liste = etatApp.cours.filter((c) => c.filiere === fil).sort((a, b) => a.numero - b.numero);
    const nb = (f) => etatApp.cours.filter((c) => c.filiere === f).length;
    const bouton = `<button class="btn btn-principal" type="button" data-action="cours-ajout">Ajouter un cours</button>`;
    let h = `<header class="entete"><div><p class="surtitre">Formation</p><h1>Cours</h1></div>${depot && etatApp.coursDispo ? bouton : ''}</header>`;
    if (!etatApp.coursDispo) return h + '<div class="vide"><p>Les cours ne sont pas encore activés dans la base de données.</p><p class="discret">Un administrateur doit lancer le script supabase/cours.sql.</p></div>';
    h += `<div class="cours-filieres" role="tablist" aria-label="Filière">${Object.entries(FILIERES).map(([k, n]) => `<button type="button" role="tab" aria-selected="${k === fil}" data-action="cours-filiere" data-filiere="${k}"><span class="cours-fil-nom">Cours ${n}</span><span class="cours-fil-nb">${pluriel(nb(k), 'cours', 'cours')}</span></button>`).join('')}</div>
      <p class="cours-intro">${esc(FILIERES_DESC[fil])}</p>`;
    if (!liste.length) {
      return h + `<div class="vide"><p>Aucun cours ${FILIERES[fil]} pour le moment.</p><p class="discret">${depot ? 'Ajoutez le premier support de cours, en PDF.' : 'Les responsables y déposeront les supports de cours en PDF.'}</p>${depot ? bouton : ''}</div>`;
    }
    return h + `<div class="cours-grille">${liste.map(carteCours).join('')}</div>`;
  }

  // ------------------------------------------------------------------ CV & lettre de motivation
  // Deux modèles (Word ou PDF) déposés par un administrateur, stockés sous cv-lm/
  const MODELES = { cv: 'Modèle de CV', lm: 'Modèle de lettre de motivation' };
  function vueCvLm() {
    const pr = P(), admin = estAdmin();
    const carte = (cle) => {
      const chemin = pr[cle + '_chemin'], nom = pr[cle + '_nom'] || '', pdf = /\.pdf$/i.test(nom);
      const depot = admin ? `<form class="guide-depot form-modele" data-cle="${cle}">
          <label>${chemin ? 'Remplacer le fichier' : 'Déposer le fichier'} (Word ou PDF)<input type="file" name="fichier" accept=".pdf,.doc,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword" required></label>
          <p class="msg-erreur" id="err-modele-${cle}" role="alert" hidden></p>
          <div class="actions"><button class="btn${chemin ? '' : ' btn-principal'}" type="submit">${chemin ? 'Remplacer' : 'Déposer'}</button>${chemin ? `<button class="lien lien-danger" type="button" data-action="modele-retirer" data-cle="${cle}">Retirer</button>` : ''}</div>
        </form>` : '';
      return `<section class="carte cvlm-carte">
        <div class="guide-carte">
          <span class="guide-ico ${chemin ? (pdf ? 'pdf' : 'word') : 'vide'}" aria-hidden="true">${chemin ? (pdf ? 'PDF' : 'WORD') : '—'}</span>
          <div class="guide-corps">
            <h2>${MODELES[cle]}</h2>
            ${chemin ? `<p class="discret">${esc(nom)}, ${fmtTaille(pr[cle + '_taille'])}${pr[cle + '_maj'] ? ` · mis à jour le ${fmtDate(isoJour(new Date(pr[cle + '_maj'])))}` : ''}</p>
            <div class="actions"><button class="btn btn-principal" type="button" data-action="modele-ouvrir" data-cle="${cle}">${pdf ? 'Ouvrir' : 'Télécharger'}</button></div>`
            : '<p class="discret">Pas encore disponible.</p>'}
          </div>
        </div>
        ${depot}
      </section>`;
    };
    return `<header class="entete"><div><p class="surtitre">Carrière</p><h1>CV &amp; lettre de motivation</h1></div></header>
      <div class="cvlm-docs">${carte('cv')}${carte('lm')}</div>`;
  }

  const estPdf = (f) => !!f && (f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
  function formCours(c) {
    const neuf = !c, fil = c ? c.filiere : etatApp.filiere;
    const suivant = Math.max(0, ...etatApp.cours.filter((x) => x.filiere === fil).map((x) => x.numero)) + 1;
    ouvrirDlg(`<h2 id="dlg-titre">${neuf ? 'Ajouter un cours' : `Modifier le cours ${c.numero}`}</h2>
      <form id="form-cours" class="form-grille" data-id="${neuf ? '' : c.id}" novalidate>
        <label>Filière<select name="filiere">${Object.entries(FILIERES).map(([k, n]) => `<option value="${k}"${k === fil ? ' selected' : ''}>Cours ${n}</option>`).join('')}</select></label>
        <label>Numéro du cours<input type="number" name="numero" min="0" max="99" required value="${neuf ? suivant : c.numero}"></label>
        <label class="large">Titre<input name="titre" required maxlength="120" value="${neuf ? '' : esc(c.titre)}" placeholder="ex. Le monde du Corporate Finance"></label>
        <label class="large">Description (facultatif)<textarea name="description" rows="3" maxlength="400" placeholder="Ce que l'on apprend dans ce cours">${neuf ? '' : esc(c.description || '')}</textarea></label>
        <label class="large">${neuf ? 'Support du cours, en PDF (50 Mo maximum)' : 'Remplacer le PDF (facultatif)'}<input type="file" name="fichier" accept="application/pdf,.pdf"></label>
        ${neuf ? '' : `<p class="discret large">Fichier actuel : ${esc(c.nom_fichier)}, ${fmtTaille(c.taille)}.</p>`}
        <p class="msg-erreur large" id="err-cours" role="alert" hidden></p>
        <div class="actions large"><button class="btn btn-principal" type="submit">${neuf ? 'Ajouter le cours' : 'Enregistrer'}</button><button class="btn" type="button" data-action="fermer">Annuler</button></div>
      </form>`, { type: 'form-cours' });
  }
  async function deposerCours(fichier, filiere) {
    if (!estPdf(fichier)) return { erreur: 'Seuls les fichiers PDF sont acceptés pour les cours.' };
    if (fichier.size > TAILLE_MAX) return { erreur: `Ce fichier pèse ${fmtTaille(fichier.size)} : la limite est de 50 Mo.` };
    const base = `cours/${filiere}/${crypto.randomUUID()}`;
    const r = await sb.storage.from(BUCKET).upload(base + '.pdf', fichier, { contentType: 'application/pdf', upsert: false });
    if (r.error) return { erreur: "L'envoi du PDF a échoué : " + msgErreur(r.error) };
    return { chemin: base + '.pdf', vignette: null, nom_fichier: fichier.name, taille: fichier.size };
  }

  // ------------------------------------------------------------------ mon profil
  function vueProfil() {
    const m = etatApp.moi, admin = estAdmin(), pr = P();
    const lecture = (n, v) => `<div><dt>${n}</dt><dd>${v ? esc(v) : '<span class="discret">Non renseigné</span>'}</dd></div>`;
    return `<header class="entete"><div><p class="surtitre">Compte</p><h1>Mon profil</h1></div></header>
    <div class="profil-grille">
      <section class="carte profil-identite">
        <div class="profil-photo">
          ${avatar(m.id, 'avatar-grand')}
          <label class="btn btn-petit">Changer la photo<input type="file" accept="image/jpeg,image/png,image/webp" data-change="photo-profil" hidden></label>
          ${m.photo ? '<button class="lien" type="button" data-action="photo-retirer">Retirer la photo</button>' : ''}
        </div>
        <form id="form-profil" class="form-grille">
          <label>Prénom<input name="prenom" required maxlength="60" value="${esc(m.prenom)}" autocomplete="given-name"></label>
          <label>Nom<input name="nom" maxlength="60" value="${esc(m.nom)}" autocomplete="family-name"></label>
          <label class="large">Téléphone<input type="tel" name="telephone" maxlength="30" value="${esc(m.telephone || '')}" placeholder="06 12 34 56 78" autocomplete="tel"></label>
          <p class="discret large">Votre photo, votre e-mail et votre téléphone sont visibles par les membres de l'association dans l'onglet Équipe.</p>
          <p class="msg-erreur large" id="err-profil" role="alert" hidden></p>
          <div class="actions large"><button class="btn btn-principal" type="submit">Enregistrer</button></div>
        </form>
      </section>

      <section class="carte">
        <div class="carte-tete"><h2>E-mail de connexion</h2></div>
        <p>Adresse actuelle : <strong>${esc(m.email)}</strong></p>
        <form id="form-email" class="form-grille">
          <label>Nouvelle adresse<input type="email" name="email" required autocomplete="email"></label>
          <label>Confirmer la nouvelle adresse<input type="email" name="email2" required autocomplete="off"></label>
          <p class="discret large">Après le changement, vous vous connecterez avec la nouvelle adresse. Votre mot de passe ne change pas.</p>
          <p class="msg-erreur large" id="err-email" role="alert" hidden></p>
          <div class="actions large"><button class="btn" type="submit">Changer d'adresse</button></div>
        </form>
      </section>

      <section class="carte">
        <div class="carte-tete"><h2>Rôle dans l'association</h2></div>
        ${admin ? `<form id="form-profil-role" class="form-grille">
          <label>Poste<input name="poste" maxlength="80" value="${esc(m.poste || '')}" placeholder="Président, VP, Responsable Event…"></label>
          <label>Rôle dans le suivi<select name="role">${Object.entries(ROLES).map(([v, n]) => `<option value="${v}"${v === m.role ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
          <label>Pôle<select name="pole">${options([...new Set([...pr.poles, m.pole].filter(Boolean))], m.pole || '', 'Tous les pôles (bureau)')}</select></label>
          <label>Sous-pôle<select name="sous_pole">${options([...new Set([...pr.sous_poles, m.sous_pole].filter(Boolean))], m.sous_pole || '', 'Tout le pôle')}</select></label>
          <p class="discret large">En tant qu'administrateur, vous pouvez modifier votre rôle. Il doit toujours rester au moins un administrateur actif.</p>
          <p class="msg-erreur large" id="err-profil-role" role="alert" hidden></p>
          <div class="actions large"><button class="btn" type="submit">Enregistrer le rôle</button></div>
        </form>`
        : `<form id="form-mes-infos" class="form-grille">
          <label class="large">Poste<input name="poste" maxlength="80" value="${esc(m.poste || '')}" placeholder="Chargé·e de communication, Analyste…"></label>
          ${m.role === 'membre' ? `
          <label>Pôle (filière)<select name="pole">${options([...new Set([...pr.poles, m.pole].filter(Boolean))], m.pole || '', 'Choisir…')}</select></label>
          <label>Sous-pôle<select name="sous_pole">${options([...new Set([...pr.sous_poles, m.sous_pole].filter(Boolean))], m.sous_pole || '', 'Choisir…')}</select></label>
          <p class="discret large">Pôle : Corporate finance, Marchés financiers ou Bureau. Sous-pôle : Communication, Event, Expertise… Ils vous placent dans l'organigramme et dans les listes d'équipe. Votre sous-pôle n'est pas dans la liste ? Demandez à un administrateur de l'ajouter.</p>`
          : `<dl class="fiche large">${lecture('Pôle', m.pole || 'Tous les pôles')}${lecture('Sous-pôle', m.sous_pole)}</dl>
          <p class="discret large">Votre pôle et votre sous-pôle fixent les missions que vous validez : ils sont réglés par un administrateur.</p>`}
          <dl class="fiche large">${lecture('Rôle dans le suivi', ROLES[m.role])}</dl>
          <p class="msg-erreur large" id="err-mes-infos" role="alert" hidden></p>
          <div class="actions large"><button class="btn" type="submit">Enregistrer</button></div>
        </form>`}
      </section>

      <section class="carte">
        <div class="carte-tete"><h2>Récapitulatif par e-mail</h2></div>
        <label class="case"><input type="checkbox" data-change="alertes-email"${m.alertes_email !== false ? ' checked' : ''}> Recevoir chaque vendredi le récapitulatif de mes missions en cours</label>
        <p class="discret">Un e-mail le vendredi à 17 h, seulement si vous avez des missions en cours : leur statut (en retard ou dans les temps), leur échéance et leur avancement.${P().alertes_email_actif ? '' : " L'envoi automatique n'est pas encore activé par le bureau."}</p>
      </section>

      <section class="carte">
        <div class="carte-tete"><h2>Installer l'application</h2></div>
        ${estAppli() ? '<p>Vous utilisez l\'application installée. ✓</p>'
          : `<p class="discret">Installez Le Desk sur votre téléphone ou votre ordinateur (Windows, Mac) : il s'ouvre dans sa propre fenêtre, comme une application, sans passer par le navigateur.</p><p class="install-consigne">${consigneInstall()}</p><p><button class="lien" type="button" data-action="aide-install">Sur ordinateur ou un autre navigateur</button></p>`}
      </section>

      <section class="carte">
        <div class="carte-tete"><h2>Mot de passe</h2></div>
        <p class="discret">8 caractères minimum.</p>
        <button class="btn" type="button" data-action="mdp-changer">Changer de mot de passe</button>
      </section>
    </div>`;
  }
  // Recadre la photo en carré de 400 px (JPEG), pour un fichier léger
  function photoCarree(fichier) {
    return new Promise((ok, ko) => {
      const img = new Image(), url = URL.createObjectURL(fichier);
      img.onload = () => {
        const c = Math.min(img.naturalWidth, img.naturalHeight), t = Math.min(400, c);
        const cv = document.createElement('canvas'); cv.width = cv.height = t;
        cv.getContext('2d').drawImage(img, (img.naturalWidth - c) / 2, (img.naturalHeight - c) / 2, c, c, 0, 0, t, t);
        URL.revokeObjectURL(url);
        cv.toBlob((b) => (b ? ok(b) : ko(new Error('Image illisible'))), 'image/jpeg', 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('Image illisible')); };
      img.src = url;
    });
  }
  const majProfil = (photo) => { const m = etatApp.moi; return sb.rpc('modifier_mon_profil', { p_prenom: m.prenom, p_nom: m.nom, p_telephone: m.telephone || null, p_photo: photo }); };
  async function changerPhoto(fichier) {
    if (!fichier) return;
    if (!/^image\/(jpeg|png|webp)$/.test(fichier.type)) return toast('Choisissez une image JPEG, PNG ou WebP.', 'erreur');
    if (fichier.size > 15 * 1024 * 1024) return toast('Image trop lourde (15 Mo maximum).', 'erreur');
    let blob;
    try { blob = await photoCarree(fichier); } catch { return toast("Cette image n'a pas pu être lue.", 'erreur'); }
    const ancien = etatApp.moi.photo, chemin = `${etatApp.moi.id}/${crypto.randomUUID()}.jpg`;
    const up = await sb.storage.from('photos').upload(chemin, blob, { contentType: 'image/jpeg', upsert: false });
    if (up.error) return toast("L'envoi de la photo a échoué : " + msgErreur(up.error), 'erreur');
    const r = await majProfil(chemin);
    if (r.error) { await sb.storage.from('photos').remove([chemin]); return toast(msgErreur(r.error), 'erreur'); }
    if (ancien) await sb.storage.from('photos').remove([ancien]);
    toast('Photo mise à jour.', 'ok'); charger();
  }

  // ------------------------------------------------------------------ guide d'utilisation (Word ou PDF)
  const estGuide = (f) => !!f && /\.(pdf|docx?)$/i.test(f.name);
  function vueGuide() {
    const pr = P(), admin = estAdmin(), g = pr.guide_chemin;
    const pdf = g && /\.pdf$/i.test(pr.guide_nom || '');
    const depot = `<form id="form-guide" class="guide-depot">
        <label>${g ? 'Remplacer le guide' : 'Déposer le guide'} (Word ou PDF, 50 Mo maximum)<input type="file" name="fichier" accept=".pdf,.doc,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword" required></label>
        <p class="msg-erreur" id="err-guide" role="alert" hidden></p>
        <div class="actions"><button class="btn ${g ? '' : 'btn-principal'}" type="submit">${g ? 'Remplacer' : 'Déposer le guide'}</button>${g ? '<button class="lien lien-danger" type="button" data-action="guide-retirer">Retirer le guide</button>' : ''}</div>
      </form>`;
    let h = `<header class="entete"><div><p class="surtitre">Aide</p><h1>Guide d'utilisation</h1></div></header>`;
    if (!g) {
      return h + `<div class="vide guide-vide">${icone('guide')}<p>Le guide d'utilisation du Desk sera bientôt disponible.</p>
        <p class="discret">${admin ? 'Déposez-le ici dès qu\'il est prêt, en Word ou en PDF : tous les membres y auront accès.' : 'Le bureau le mettra en ligne ici. En attendant, une question ? Contactez un administrateur.'}</p></div>
        ${admin ? `<section class="carte">${depot}</section>` : ''}`;
    }
    return h + `<section class="carte guide-carte">
        <span class="guide-ico ${pdf ? 'pdf' : 'word'}" aria-hidden="true">${pdf ? 'PDF' : 'WORD'}</span>
        <div class="guide-corps">
          <h2>Guide d'utilisation du Desk</h2>
          <p class="discret">${esc(pr.guide_nom)}, ${fmtTaille(pr.guide_taille)}${pr.guide_maj ? ` · mis à jour le ${fmtDate(isoJour(new Date(pr.guide_maj)))}` : ''}</p>
          <p>Créer son compte, mettre à jour ses missions, déclarer son temps, consulter les cours et la Data Room : tout le fonctionnement du Desk, pas à pas.</p>
          <div class="actions"><button class="btn btn-principal" type="button" data-action="guide-ouvrir">${pdf ? 'Ouvrir le guide' : 'Télécharger le guide'}</button></div>
        </div>
      </section>
      ${admin ? `<section class="carte">${depot}</section>` : ''}`;
  }

  // ------------------------------------------------------------------ alertes par e-mail (administrateurs)
  let apercuEmail = null; // résultat du mode « apercu » de la fonction alertes-email
  async function chargerApercuEmail() {
    const r = await sb.functions.invoke('alertes-email', { body: { mode: 'apercu' } });
    apercuEmail = r.error ? { erreur: true } : r.data;
    if (etatApp.vue === 'alertes') rendre();
  }
  function carteAlertesEmail() {
    if (etatApp.envois === null || P().alertes_email_actif === undefined) return '';
    const actif = !!P().alertes_email_actif, a = apercuEmail;
    if (!a) chargerApercuEmail();
    const parJour = {};
    for (const e of (etatApp.envois || []).filter((x) => x.mode !== 'essai')) {
      const j = (parJour[e.jour] ||= { ok: 0, err: 0 });
      if (e.statut === 'envoye') j.ok++; else j.err++;
    }
    const dernier = Object.entries(parJour)[0];
    const essai = (etatApp.envois || []).find((x) => x.mode === 'essai');
    return `<section class="carte carte-email">
      <div class="carte-tete">
        <div><h2>Récapitulatif hebdomadaire par e-mail</h2><p class="discret">Envoyé chaque vendredi à 17 h depuis la boîte Gmail de l'association : chaque membre reçoit l'avancement de ses missions en cours (en retard ou dans les temps).</p></div>
        <span class="badge ${actif ? 'etat-avance' : 'etat-a_venir'}"><span class="badge-sym" aria-hidden="true">${actif ? '●' : '○'}</span>${actif ? 'Envoi automatique activé' : 'Envoi automatique désactivé'}</span>
      </div>
      <p>${!a ? 'Calcul des destinataires…' : a.erreur ? 'Aperçu indisponible pour le moment.'
        : a.destinataires ? `Envoyé maintenant, le récapitulatif partirait à <strong>${pluriel(a.destinataires, 'membre', 'membres')}</strong> (${pluriel(a.missions, 'mission en cours', 'missions en cours')} au total)${a.desabonnes ? `, ${a.desabonnes} désabonné${a.desabonnes > 1 ? 's' : ''}` : ''}.`
        : "Aucun membre n'a de mission en cours : aucun e-mail ne partirait."}
        ${a && !a.erreur && !a.configure ? '<br><span class="texte-alerte">Les secrets GMAIL_USER et GMAIL_APP_PASSWORD ne sont pas configurés dans Supabase.</span>' : ''}</p>
      <p class="discret">${dernier ? `Dernier récapitulatif : ${fmtDate(dernier[0])}, ${pluriel(dernier[1].ok, 'e-mail envoyé', 'e-mails envoyés')}${dernier[1].err ? `, <span class="texte-alerte">${dernier[1].err} en erreur</span>` : ''}.` : 'Aucun récapitulatif envoyé pour le moment.'}
        ${essai ? ` Dernier essai : ${ilYA(essai.created_at)}, ${essai.statut === 'envoye' ? 'reçu par vous' : `<span class="texte-alerte">en erreur</span>`}.` : ''}</p>
      <div class="actions">
        <button class="btn btn-principal" type="button" data-action="email-essai">M'envoyer un e-mail de test</button>
        <button class="btn" type="button" data-action="email-actif">${actif ? "Désactiver l'envoi automatique" : "Activer l'envoi automatique"}</button>
        <button class="btn" type="button" data-action="email-maintenant">Envoyer le récapitulatif maintenant</button>
      </div>
    </section>`;
  }
  async function appelEmail(el, mode) {
    el.disabled = true;
    const r = await sb.functions.invoke('alertes-email', { body: { mode } });
    el.disabled = false;
    let erreur = r.error ? msgErreur(r.error) : null;
    if (r.error?.context?.json) { try { erreur = (await r.error.context.json()).erreur || erreur; } catch { /* réponse illisible */ } }
    return { erreur, data: r.data };
  }

  // ------------------------------------------------------------------ organigramme en pyramide (onglet Équipe)
  // Le niveau de chacun se déduit de son profil : poste (Président, VP, Secrétaire, Trésorier), rôle, pôle.
  const NIVEAUX_ORGA = [
    { n: 1, nom: 'Présidence', c: ['#d4b060', '#b8963e'] },
    { n: 2, nom: 'Bureau', c: ['#3f66b4', '#2c4f97'] },
    { n: 3, nom: 'Responsables de pôle', c: ['#25457f', '#1a3566'] },
    { n: 4, nom: 'Membres', c: ['#173158', '#0f2647'] },
  ];
  function niveauOrga(p) {
    const poste = p.poste || '';
    if (/ancien/i.test(poste)) return 4;
    if (/pr[ée]siden/i.test(poste)) return 1;
    if (/^\s*vp\b|vice[- ]pr/i.test(poste) || /secr[ée]taire|tr[ée]sori/i.test(poste)) return 2;
    if (p.role === 'responsable' || /^\s*responsable/i.test(poste)) return 3;
    return 4;
  }
  const filiereDe = (p) => (/corporate/i.test(p.pole || '') ? 'Corpo' : /march/i.test(p.pole || '') ? 'Market' : '');
  function organigramme() {
    const actifs = etatApp.profils.filter((p) => p.actif);
    const parNiveau = { 1: [], 2: [], 3: [], 4: [] };
    for (const p of actifs) parNiveau[niveauOrga(p)].push(p);
    for (const k in parNiveau) parNiveau[k].sort((a, b) => `${a.nom}${a.prenom}`.localeCompare(`${b.nom}${b.prenom}`));
    const sel = etatApp.orgaNiveau;
    // Légende des niveaux (boutons) ; la pyramide 3D elle-même est dessinée par pyramide.js
    const legende = NIVEAUX_ORGA.map((niv) => `<button type="button" class="orga-niv${sel === niv.n ? ' actif' : ''}${niv.n === 1 ? ' or' : ''}" data-action="orga-niveau" data-niveau="${niv.n}" aria-pressed="${sel === niv.n}">
        <span class="orga-niv-num">0${niv.n}</span><span class="orga-niv-nom">${esc(niv.nom)}</span><span class="orga-niv-nb">${parNiveau[niv.n].length}</span></button>`).join('');
    const niv = NIVEAUX_ORGA[sel - 1], gens = parNiveau[sel];
    const carte = (p) => `<li><button class="orga-pers" type="button" data-action="${estAdmin() ? 'membre' : 'orga-niveau'}" data-id="${p.id}" data-niveau="${sel}">${avatar(p.id, 'avatar-moyen')}<span><strong>${esc(p.prenom)} ${esc(p.nom)}</strong><span class="sous-nom">${esc(p.poste || ROLES[p.role])}${p.sous_pole ? ` · ${esc(p.sous_pole)}` : ''}${filiereDe(p) ? ` · ${filiereDe(p)}` : ''}</span></span></button></li>`;
    let detail;
    if (sel === 4) {
      const poles = {};
      for (const p of gens) (poles[p.sous_pole || 'Sans pôle'] ||= []).push(p);
      detail = Object.entries(poles).sort(([a], [b]) => (a === 'Sans pôle') - (b === 'Sans pôle') || a.localeCompare(b)).map(([pole, liste]) => {
        const nb = (f) => liste.filter((p) => filiereDe(p) === f).length;
        return `<div class="orga-pole"><p class="orga-pole-nom">${pole === 'Sans pôle' ? 'Sans pôle' : `Pôle ${esc(pole)}`}<span>${nb('Market') ? `Market · ${nb('Market')}` : ''}${nb('Market') && nb('Corpo') ? ' &nbsp; ' : ''}${nb('Corpo') ? `Corpo · ${nb('Corpo')}` : ''}</span></p><ul class="orga-liste">${liste.map(carte).join('')}</ul></div>`;
      }).join('');
    } else detail = `<ul class="orga-liste">${gens.map(carte).join('')}</ul>`;
    return `<section class="orga-scene" aria-label="Organigramme">
        <div class="orga-legende">
          <p class="hero-label">Organigramme · ${esc(P().nom_asso)}</p>
          <div class="orga-nivs" role="group" aria-label="Niveaux de la pyramide">${legende}</div>
          <p class="orga-aide">Faites tourner la pyramide, cliquez sur un niveau.</p>
        </div>
        <div class="orga-3d"></div>
      </section>
      <section class="carte orga-detail" aria-live="polite">
        <h2>${esc(niv.nom)} <span class="discret">· ${pluriel(gens.length, 'personne', 'personnes')}</span></h2>
        ${gens.length ? detail : '<p class="discret">Personne à ce niveau pour le moment.</p>'}
        ${estAdmin() ? '<p class="discret orga-note">Le niveau de chacun vient de son profil : poste (Président, VP, Secrétaire, Trésorier), rôle et pôle. Pour le corriger : Modifier, dans la liste ci-dessous.</p>' : ''}
      </section>`;
  }

  // ------------------------------------------------------------------ rendu
  const RENDUS = { 'tableau-de-bord': vueTableauDeBord, missions: vueMissions, agenda: vueAgenda, alertes: vueAlertes, equipe: vueEquipe, 'data-room': vueDataRoom, cours: vueCours, 'cv-lm': vueCvLm, guide: vueGuide, profil: vueProfil };
  function rendre() {
    if (!etatApp.pret) return;
    const main = $('#main');
    const actif = document.activeElement;
    const idActif = actif && main.contains(actif) && actif.id ? actif.id : null;
    let pos = null;
    try { pos = idActif ? actif.selectionStart : null; } catch { /* champ sans sélection */ }
    // Ne pas écraser un formulaire en cours de saisie (réglages) lors d'une actualisation automatique
    if (main.dataset.saisie === '1' && main.dataset.vue === etatApp.vue && actif && actif.closest && actif.closest('#form-reglages')) return;
    main.innerHTML = RENDUS[etatApp.vue]();
    if (window.DeskGlobe) window.DeskGlobe.monter(main.querySelector('.hero'));
    if (window.DeskPyramide && main.querySelector('.orga-3d')) {
      window.DeskPyramide.monter(main.querySelector('.orga-3d'), { actif: etatApp.orgaNiveau, choisir: (n) => { etatApp.orgaNiveau = n; rendre(); } });
    }
    main.dataset.vue = etatApp.vue;
    if (idActif) {
      const n = document.getElementById(idActif);
      if (n) { n.focus(); try { if (pos !== null) n.setSelectionRange(pos, pos); } catch { /* ignore */ } }
    }
    rendreNav();
  }
  function rendreNav() {
    const nb = alertes().length;
    const items = [['tableau-de-bord', 'Tableau de bord', 'tdb', 'Synthèse'], ['missions', 'Missions', 'missions'], ['agenda', 'Agenda', 'agenda'], ['alertes', 'Alertes', 'alertes'], ['equipe', 'Équipe', 'equipe'], ['data-room', 'Data Room', 'dataroom', 'Data'], ['cours', 'Cours', 'cours'], ['cv-lm', 'CV &amp; LM', 'cv', 'CV'], ['guide', "Guide d'utilisation", 'guide', 'Guide']];
    const groupe = { 'tableau-de-bord': 'Pilotage', equipe: 'Association' };
    const lienInstall = estAppli() ? '' : `<button type="button" class="nav-lien nav-installer" data-action="aide-install">${ICO_INSTALLER}<span>Installer l'application</span></button>`;
    $('#nav').innerHTML = items.map(([v, n, i, court]) => `${groupe[v] ? `<span class="nav-groupe">${groupe[v]}</span>` : ''}<a href="#${v}" class="nav-lien"${etatApp.vue === v ? ' aria-current="page"' : ''}>${icone(i)}<span${court ? ` class="nav-long"` : ''}>${n}</span>${court ? `<span class="nav-court" aria-hidden="true">${court}</span>` : ''}${v === 'alertes' && nb ? `<span class="nav-nb" aria-label="${nb} alertes">${nb}</span>` : ''}</a>`).join('') + lienInstall;
    const moi = etatApp.moi;
    $('#compte-nom').innerHTML = `<a href="#profil" class="compte-lien"${etatApp.vue === 'profil' ? ' aria-current="page"' : ''}>${avatar(moi.id, 'avatar-compte')}<span>${esc(moi.prenom)} ${esc(moi.nom)}</span></a>`;
    $('#compte-poste').textContent = [moi.poste, ROLES[moi.role]].filter(Boolean).join(', ');
    $('#marque-nom').textContent = P().nom_asso;
    const sync = $('#sync');
    sync.className = 'marque-sync' + (etatApp.direct ? ' en-direct' : '');
    sync.textContent = etatApp.majLe ? `${etatApp.direct ? 'En direct' : 'Actualisé'} à ${pad(etatApp.majLe.getHours())}:${pad(etatApp.majLe.getMinutes())}` : '';
    sync.title = etatApp.direct ? 'Les changements des autres membres apparaissent immédiatement.' : 'Actualisation automatique chaque minute.';
  }
  function allerA(vue) {
    etatApp.vue = VUES.includes(vue) ? vue : 'tableau-de-bord';
    $('#main').dataset.saisie = '0';
    rendre();
    window.scrollTo(0, 0);
  }

  // ------------------------------------------------------------------ données
  let enCharge = false, encoreUneFois = false;
  // ---- application installable et dernière activité
  const estAppli = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const estIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const estTelephone = () => window.matchMedia && matchMedia('(max-width: 900px)').matches && matchMedia('(pointer: coarse)').matches;
  let invitInstall = null;   // proposition d'installation du navigateur (Android, Chrome, Edge)
  window.addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); invitInstall = ev; if (etatApp.pret) rendre(); });
  window.addEventListener('appinstalled', () => { invitInstall = null; toast("Le Desk est installé sur votre écran d'accueil."); if (etatApp.pret) rendre(); });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* sans service worker, le site fonctionne normalement */ });
  }
  const lireLocal = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const ecrireLocal = (k, v) => { try { localStorage.setItem(k, v); } catch { /* stockage indisponible */ } };
  // Navigateur et système, pour donner la bonne consigne d'installation
  function navigateur() {
    const ua = navigator.userAgent;
    const os = estIOS() ? 'ios' : /Android/i.test(ua) ? 'android' : /Macintosh|Mac OS X/.test(ua) ? 'mac' : /Windows/.test(ua) ? 'windows' : 'autre';
    const nav = /Edg\//.test(ua) ? 'edge' : /Firefox\/|FxiOS/.test(ua) ? 'firefox' : /OPR\//.test(ua) ? 'opera'
      : /Chrome\/|CriOS|Chromium/.test(ua) ? 'chrome' : /Safari\//.test(ua) ? 'safari' : 'autre';
    return { os, nav };
  }
  const ICO_PARTAGE = '<svg class="ico-partage" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4l4 4M6 11H5a1 1 0 00-1 1v8a1 1 0 001 1h14a1 1 0 001-1v-8a1 1 0 00-1-1h-1"/></svg>';
  const ICO_INSTALLER = '<svg class="ico-partage" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 8v6m0 0l-2.5-2.5M12 14l2.5-2.5M8 21h8"/></svg>';
  // Consigne pour le navigateur utilisé (texte seul)
  function texteInstall({ os, nav }) {
    if (os === 'ios') return nav === 'safari' || nav === 'autre'
      ? `Dans Safari, touchez <strong>Partager</strong> ${ICO_PARTAGE} puis <strong>Sur l'écran d'accueil</strong>.`
      : `Touchez <strong>Partager</strong> ${ICO_PARTAGE} dans la barre d'adresse, puis <strong>Sur l'écran d'accueil</strong> (iOS 16.4 ou plus récent). Sinon, ouvrez Le Desk dans Safari.`;
    if (os === 'android') return nav === 'firefox'
      ? `Dans le menu <strong>⋮</strong>, choisissez <strong>Installer</strong> ou <strong>Ajouter à l'écran d'accueil</strong>.`
      : `Dans le menu <strong>⋮</strong> du navigateur, choisissez <strong>Installer l'application</strong> ou <strong>Ajouter à l'écran d'accueil</strong>.`;
    if (nav === 'safari') return `Dans la barre des menus de Safari : <strong>Fichier</strong>, puis <strong>Ajouter au Dock…</strong> (macOS Sonoma 14 ou plus récent). Le Desk s'ouvre ensuite depuis le Dock et le Launchpad.`;
    if (nav === 'edge') return `Cliquez sur l'icône ${ICO_INSTALLER} <strong>Application disponible</strong> à droite de la barre d'adresse, ou menu <strong>…</strong> → <strong>Applications</strong> → <strong>Installer ce site en tant qu'application</strong>.`;
    if (nav === 'chrome' || nav === 'opera') return `Cliquez sur l'icône ${ICO_INSTALLER} <strong>Installer</strong> à droite de la barre d'adresse, ou menu <strong>⋮</strong> → <strong>Caster, enregistrer et partager</strong> → <strong>Installer la page en tant qu'application</strong>.`;
    if (nav === 'firefox') return `Firefox ne sait pas encore installer d'application sur ordinateur. Ouvrez Le Desk dans <strong>Chrome</strong>, <strong>Edge</strong> ou <strong>Safari</strong> pour l'installer (il faudra vous y connecter une première fois).`;
    return `Dans le menu du navigateur, cherchez <strong>Installer l'application</strong>. Chrome, Edge et Safari le permettent.`;
  }
  function consigneInstall() {
    if (invitInstall) return `<button class="btn btn-principal btn-petit" type="button" data-action="installer">Installer l'application</button>`;
    return `<span>${texteInstall(navigateur())}</span>`;
  }
  // Fenêtre d'aide : la consigne pour ce navigateur, puis celle des autres
  function aideInstall() {
    const ici = navigateur();
    const tous = [
      ['Chrome (Windows, Mac)', { os: 'windows', nav: 'chrome' }], ['Edge (Windows, Mac)', { os: 'windows', nav: 'edge' }],
      ['Safari (Mac)', { os: 'mac', nav: 'safari' }], ['iPhone et iPad', { os: 'ios', nav: 'safari' }],
      ['Android', { os: 'android', nav: 'chrome' }], ['Firefox (ordinateur)', { os: 'windows', nav: 'firefox' }],
    ];
    ouvrirDlg(`<h2 id="dlg-titre">Installer Le Desk</h2>
      <p>Le Desk s'installe comme une application, sur ordinateur (Windows, Mac) comme sur téléphone : une icône dans le menu Démarrer, le Dock ou l'écran d'accueil, et une fenêtre à part, sans barre de navigateur. Rien à télécharger depuis un magasin d'applications, et les mises à jour sont automatiques.</p>
      ${estAppli() ? '<p class="zone-action">Vous utilisez déjà l\'application installée. ✓</p>' : `<div class="zone-action"><h3>Sur ce navigateur</h3><p>${invitInstall ? '' : texteInstall(ici)}</p>${invitInstall ? consigneInstall() : ''}</div>`}
      <h3>Sur les autres navigateurs</h3>
      <dl class="install-liste">${tous.map(([n, c]) => `<div><dt>${n}</dt><dd>${texteInstall(c)}</dd></div>`).join('')}</dl>
      <p class="discret">Pour désinstaller : clic droit sur l'icône (Windows, Mac), ou appui long sur l'icône (téléphone).</p>`);
  }
  function banniereInstall() {
    if (estAppli() || lireLocal('desk-install-ferme')) return '';
    return `<section class="install-bandeau" aria-label="Installer l'application">
      <img src="icone-192.png" alt="" width="44" height="44">
      <div><strong>${estTelephone() ? "Le Desk sur votre écran d'accueil" : 'Installez Le Desk sur votre ordinateur'}</strong><p>${estTelephone() ? 'Ouvrez vos missions en un geste, en plein écran comme une application.' : 'Une icône dans le Dock ou le menu Démarrer, et une fenêtre à part, comme une application.'} ${consigneInstall()} <button class="lien-clair" type="button" data-action="aide-install">Autres navigateurs</button></p></div>
      <button class="install-fermer" type="button" data-action="install-fermer" aria-label="Masquer">×</button>
    </section>`;
  }
  let dernierSignal = 0;
  function signalerActivite() {
    if (Date.now() - dernierSignal < 5 * 60e3) return;
    dernierSignal = Date.now();
    sb.rpc('signaler_activite', { p_appli: estAppli() }).then(() => {}, () => {});
  }
  const JOURS_INACTIF = 14;
  function infoActivite(p) {
    const a = etatApp.activite && etatApp.activite[p.id];
    const jours = a ? ecartJours(aujourdhui(), isoJour(new Date(a.vu_le))) : null;
    return { a, jours, inactif: p.actif && (jours === null || jours >= JOURS_INACTIF) };
  }
  function lienRelance(gens) {
    const lien = location.origin + location.pathname;
    const corps = `Bonjour,\n\nOn ne t'a pas vu sur Le Desk depuis un moment. Prends deux minutes pour mettre à jour l'avancement de tes missions :\n${lien}\n\nAstuce : installe Le Desk sur ton téléphone pour l'ouvrir en un geste.\n\nLa bise AF`;
    const dest = gens.map((p) => p.email).join(',');
    return `mailto:${gens.length === 1 ? encodeURIComponent(dest) : `?bcc=${encodeURIComponent(dest)}`}${gens.length === 1 ? '?' : '&'}subject=${encodeURIComponent('Le Desk : tes missions t\'attendent')}&body=${encodeURIComponent(corps)}`;
  }
  function syntheseActivite() {
    if (!etatApp.activite) return '';
    const actifs = etatApp.profils.filter((p) => p.actif);
    const infos = actifs.map((p) => ({ p, ...infoActivite(p) }));
    const semaine = infos.filter((x) => x.jours !== null && x.jours < 7).length;
    const appli = infos.filter((x) => x.a && x.a.appli).length;
    const inactifs = infos.filter((x) => x.inactif).sort((a, b) => (b.jours ?? 1e9) - (a.jours ?? 1e9));
    return `<section class="bloc activite-synthese" aria-label="Activité des membres">
      <h2>Activité des membres</h2>
      <div class="activite-chiffres">
        <div><strong>${semaine}</strong><span>actifs ces 7 derniers jours</span></div>
        <div class="${inactifs.length ? 'alerte' : ''}"><strong>${inactifs.length}</strong><span>sans activité depuis ${JOURS_INACTIF} jours ou plus</span></div>
        <div><strong>${appli}</strong><span>avec l'application installée</span></div>
      </div>
      ${inactifs.length ? `<p class="activite-noms">${inactifs.map((x) => `<span>${esc(x.p.prenom)} ${esc(x.p.nom)} <span class="discret">· ${x.a ? ilYA(x.a.vu_le) : 'jamais connecté'}</span></span>`).join('')}</p>
        <a class="btn btn-petit" href="${esc(lienRelance(inactifs.map((x) => x.p)))}">Relancer par e-mail (${inactifs.length})</a>` : '<p class="discret">Tout le monde est passé récemment.</p>'}
    </section>`;
  }

  async function charger() {
    if (enCharge) { encoreUneFois = true; return; }
    enCharge = true;
    try {
      const uid = etatApp.session.user.id;
      const [p, m, j, par, docs, tps, tpsM, tpsJ, crs] = await Promise.all([
        sb.from('profils').select('*').order('nom'),
        sb.from('missions').select('*, mission_membres(profil_id)').order('fin'),
        sb.from('journal').select('*').order('created_at', { ascending: false }).limit(1000),
        sb.from('parametres').select('*').eq('id', 1).maybeSingle(),
        sb.from('documents').select('*').order('created_at', { ascending: false }),
        sb.from('temps').select('*').order('created_at', { ascending: false }).limit(3000),
        sb.rpc('temps_missions'),
        sb.rpc('temps_par_jour', { p_jours: 56 }),
        sb.from('cours').select('*').order('numero'),
      ]);
      const err = p.error || m.error || j.error || par.error;
      if (err) throw err;
      etatApp.profils = p.data; etatApp.missions = m.data; etatApp.journal = j.data; etatApp.params = par.data;
      // La Data Room ne doit pas bloquer le reste si sa table n'est pas encore installée
      etatApp.docsDispo = !docs.error; etatApp.documents = docs.data || [];
      // Temps de travail : ne bloque pas le reste si la table n'est pas encore installée
      etatApp.temps = tps.error ? [] : tps.data;
      etatApp.tempsMissions = Object.fromEntries((tpsM.error ? [] : tpsM.data).map((t) => [t.mission_id, { minutes: Number(t.minutes), personnes: t.personnes }]));
      etatApp.tempsJours = tpsJ.error ? [] : tpsJ.data;
      etatApp.coursDispo = !crs.error; etatApp.cours = crs.data || [];
      etatApp.moi = p.data.find((x) => x.id === uid) || null;
      if (etatApp.moi?.actif) signalerActivite();
      try { await chargerPhotos(); } catch { /* photos indisponibles : initiales */ }
      if (etatApp.moi?.role === 'admin') {
        const inv = await sb.from('invitations').select('*').order('nom');
        if (!inv.error) etatApp.invitations = inv.data;
        const env = await sb.from('alertes_envois').select('*').order('created_at', { ascending: false }).limit(60);
        etatApp.envois = env.error ? null : env.data;
        const act = await sb.from('activite').select('*');
        etatApp.activite = act.error ? null : Object.fromEntries(act.data.map((a) => [a.profil_id, a]));
      }
      etatApp.majLe = new Date();
      const actif = !!(etatApp.moi && etatApp.moi.actif && etatApp.params);
      etatApp.pret = actif;
      afficherEcran(actif ? 'app' : 'ecran-inactif');
      if (actif) { rendre(); rafraichirDialogue(); }
    } catch (e) {
      if (!etatApp.pret) { afficherEcran('ecran-auth'); montrerErreur('err-connexion', msgErreur(e)); }
      else toast(msgErreur(e), 'erreur');
    } finally {
      enCharge = false;
      if (encoreUneFois) { encoreUneFois = false; charger(); }
    }
  }
  let minuteur = null;
  const planifier = () => { clearTimeout(minuteur); minuteur = setTimeout(charger, 350); };
  let canal = null, intervalle = null;
  function ecouter() {
    arreter();
    canal = sb.channel('suivi-af')
      .on('postgres_changes', { event: '*', schema: 'public' }, planifier)
      .subscribe((statut) => { etatApp.direct = statut === 'SUBSCRIBED'; if (etatApp.pret) rendreNav(); });
    intervalle = setInterval(() => { if (!document.hidden) charger(); }, 60000);
  }
  function arreter() {
    if (canal) { sb.removeChannel(canal); canal = null; }
    clearInterval(intervalle);
    etatApp.direct = false;
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && etatApp.session) charger(); });

  function afficherEcran(id) {
    for (const e of ['ecran-config', 'ecran-auth', 'app', 'ecran-inactif']) $('#' + e).hidden = e !== id;
  }
  function montrerErreur(id, msg) { const n = $('#' + id); n.textContent = msg || ''; n.hidden = !msg; }

  // ------------------------------------------------------------------ dialogues
  const dlg = $('#dlg');
  function ouvrirDlg(html, info) {
    etatApp.dlg = info || { type: 'autre' };
    dlg.innerHTML = `<button class="dlg-fermer" type="button" data-action="fermer" aria-label="Fermer">×</button>${html}`;
    dlg.dataset.saisie = '0';
    if (!dlg.open) dlg.showModal();
  }
  function fermerDlg() { etatApp.dlg = null; if (dlg.open) dlg.close(); }
  dlg.addEventListener('close', () => { etatApp.dlg = null; });
  dlg.addEventListener('cancel', (ev) => { if (etatApp.recuperation) ev.preventDefault(); });
  dlg.addEventListener('input', () => { dlg.dataset.saisie = '1'; });
  function rafraichirDialogue() {
    const d = etatApp.dlg;
    if (!d || d.type !== 'mission' || dlg.dataset.saisie === '1') return;
    if (!etatApp.missions.some((m) => m.id === d.id)) { fermerDlg(); toast('Cette mission vient d\'être supprimée.'); return; }
    ouvrirMission(d.id, true);
  }

  const HISTO = {};
  // Temps passé sur une mission : total pour tous, détail par personne selon les droits
  function metaTemps(m) {
    const t = tempsMission(m.id).minutes, est = m.temps_estime_minutes;
    if (!t && !est) return '';
    return ` · <span class="meta-temps${est && t > est ? ' texte-alerte' : ''}" title="Temps déclaré${est ? ' / temps estimé' : ''}">${fmtDuree(t)}${est ? ` / ${fmtDuree(est)}` : ''}</span>`;
  }
  function ligneTemps(m) {
    const t = tempsMission(m.id), est = m.temps_estime_minutes;
    if (!t.minutes && !est) return '';
    const parPers = {};
    for (const x of (etatApp.temps || []).filter((x) => x.mission_id === m.id)) parPers[x.profil_id] = (parPers[x.profil_id] || 0) + x.minutes;
    const detail = Object.entries(parPers).sort((a, b) => b[1] - a[1]).map(([pid, min]) => `${pid === etatApp.moi.id ? 'vous' : esc(nomDe(pid))} ${fmtDuree(min)}`).join(', ');
    const pct = est ? Math.round((t.minutes / est) * 100) : null;
    return `<div><dt>Temps passé</dt><dd>${fmtDuree(t.minutes)}${est ? ` sur ${fmtDuree(est)} estimées (<span class="${pct > 100 ? 'texte-alerte' : ''}">${pct} %</span>)` : ''}${t.personnes ? `, ${pluriel(t.personnes, 'personne', 'personnes')}` : ''}${detail ? `<span class="sous-nom">Dont ${detail}</span>` : ''}</dd></div>`;
  }
  async function ouvrirMission(id, silencieux) {
    const m = etatApp.missions.find((x) => x.id === id);
    if (!m) return;
    const e = etatDe(m), att = attendu(m), ctrl = peutControler(m);
    const fini = e === 'validee' || e === 'a_valider';
    const lien = lienSur(m.lien_livrable);
    const ecart = m.progression - att;
    let h = `<h2 id="dlg-titre">${esc(m.titre)}</h2>
      <p class="dlg-meta">${badge(e)} <span>${esc(m.type)}, ${esc(m.pole)}${m.sous_pole ? ' / ' + esc(m.sous_pole) : ''}</span></p>
      ${m.description ? `<p class="description">${esc(m.description)}</p>` : ''}
      <dl class="fiche">
        <div><dt>Période</dt><dd>du ${fmtDate(m.debut)} au ${fmtDate(m.fin)}${e === 'validee' ? '' : ` (échéance ${dansJ(m.fin)})`}</dd></div>
        <div><dt>Équipe</dt><dd>${equipeDe(m).map(nomDe).map(esc).join(', ') || 'Personne pour le moment'}</dd></div>
        ${lien ? `<div><dt>Livrable</dt><dd><a href="${esc(lien)}" target="_blank" rel="noopener noreferrer">${esc(lien.replace(/^https?:\/\//, '').slice(0, 60))}</a></dd></div>` : ''}
        ${ligneTemps(m)}
        ${m.valide_par ? `<div><dt>Validation</dt><dd>par ${esc(nomDe(m.valide_par))}, ${ilYA(m.valide_le)}</dd></div>` : ''}
      </dl>
      <div class="rythme-hero">
        ${barre(m.progression, att, e, { grand: true, sansRepere: fini || e === 'a_venir' })}
        <dl class="rythme-chiffres">
          <div><dt>Réalisé</dt><dd>${m.progression} %</dd></div>
          ${fini || e === 'a_venir' ? '' : `<div><dt>Attendu à ce jour</dt><dd>${Math.round(att)} %</dd></div><div><dt>Écart</dt><dd>${fmtPts(ecart)}</dd></div>`}
        </dl>
      </div>`;

    if (e === 'a_valider' && peutValider(m)) {
      h += `<form id="form-validation" class="zone-action" data-id="${m.id}">
        <h3>Vérification</h3>
        <p>L'équipe a déclaré cette mission terminée. Validez-la, ou renvoyez-la avec un motif.</p>
        <label>Commentaire (obligatoire pour un renvoi)<textarea name="commentaire" rows="2"></textarea></label>
        <label class="champ-court">Avancement en cas de renvoi (%)<input type="number" name="progression" min="0" max="95" step="5" value="80"></label>
        <div class="actions">
          <button class="btn btn-principal" type="submit" value="valider">Valider la mission</button>
          <button class="btn" type="submit" value="renvoyer">Renvoyer en cours</button>
        </div></form>`;
    } else if (e === 'a_valider' && ctrl && !peutValider(m)) {
      h += `<p class="zone-action">Cette mission vous est assignée : un autre responsable ou un administrateur doit la valider.</p>`;
    }
    if (peutMettreAJour(m) && e !== 'validee' && !(e === 'a_valider' && peutValider(m))) {
      h += `<form id="form-avancement" class="zone-action" data-id="${m.id}">
        <h3>${e === 'a_valider' ? 'Corriger l\'avancement' : 'Où en êtes-vous ?'}</h3>
        <div class="curseur">
          <input type="range" name="progression" min="0" max="100" step="5" value="${m.progression}" aria-label="Avancement en pourcentage" data-input="curseur">
          <output id="curseur-val">${m.progression} %</output>
        </div>
        <fieldset class="temps-saisie"><legend>Temps passé depuis votre dernière mise à jour (obligatoire)</legend>
          <label>Heures<input type="number" name="heures" min="0" max="24" step="1" inputmode="numeric" placeholder="0"></label>
          <label>Minutes<select name="minutes"><option value="0">00</option><option value="15">15</option><option value="30">30</option><option value="45">45</option></select></label>
        </fieldset>
        <label>Lien vers le livrable (facultatif)<input type="url" name="lien_livrable" placeholder="https://…" value="${esc(m.lien_livrable || '')}"></label>
        <label>Commentaire (facultatif)<textarea name="commentaire" rows="2" placeholder="Ce qui a avancé, ce qui bloque…"></textarea></label>
        <p class="discret">À 100 %, la mission part en validation auprès d'un responsable.</p>
        <div class="actions"><button class="btn btn-principal" type="submit" id="btn-avancement">Enregistrer l'avancement</button></div>
      </form>`;
    } else if (e !== 'validee' && !ctrl) {
      h += `<p class="zone-action discret">Seules les personnes assignées à cette mission peuvent mettre à jour son avancement.</p>`;
    }
    h += `<div class="actions actions-secondaires">
        <a class="btn btn-petit" href="${esc(lienGoogleAgenda(m))}" target="_blank" rel="noopener noreferrer">Ajouter à Google Agenda</a>
        ${ctrl || (peutMettreAJour(m) && e !== 'validee') ? `<button class="btn btn-petit" type="button" data-action="modifier" data-id="${m.id}">Modifier</button>` : ''}
        ${ctrl && e === 'validee' ? `<button class="btn btn-petit" type="button" data-action="rouvrir" data-id="${m.id}">Rouvrir</button>` : ''}
        ${ctrl ? `<button class="btn btn-petit btn-danger" type="button" data-action="supprimer" data-id="${m.id}">Supprimer</button>` : ''}
      </div>
      <h3>Historique</h3><ul class="fil" id="historique">${HISTO[id] || '<li class="discret">Chargement…</li>'}</ul>`;
    ouvrirDlg(h, { type: 'mission', id });
    const r = await sb.from('journal').select('*').eq('mission_id', id).order('created_at', { ascending: false }).limit(100);
    const hist = $('#historique');
    if (hist && etatApp.dlg?.id === id) {
      const html = r.error ? `<li class="discret">${esc(msgErreur(r.error))}</li>` : (r.data.map((j) => ligneJournal({ ...j, mission_id: null })).join('') || '<li class="discret">Aucune activité.</li>');
      if (!r.error) HISTO[id] = html;
      hist.innerHTML = html;
    }
    if (!silencieux) dlg.scrollTop = 0;
  }
  function lienGoogleAgenda(m) {
    const f = m.fin.replaceAll('-', ''), f1 = isoJour(new Date(d0(m.fin).getTime() + JOUR + 3600e3)).replaceAll('-', '');
    const details = `${m.type} – ${m.pole}${m.sous_pole ? ' / ' + m.sous_pole : ''}\nÉquipe : ${equipeDe(m).map(nomDe).join(', ') || 'non assignée'}\n${location.origin}${location.pathname}#missions`;
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Échéance – ' + m.titre)}&dates=${f}/${f1}&details=${encodeURIComponent(details)}`;
  }

  function formMission(m) {
    const moi = etatApp.moi, pr = P();
    const neuf = !m;
    m = m || { titre: '', description: '', type: pr.types_mission[0] || 'Autre', pole: moi.pole || pr.poles[0] || '', sous_pole: moi.sous_pole || '', debut: aujourdhui(), fin: isoJour(new Date(Date.now() + 28 * JOUR)), mission_membres: moi.role === 'membre' ? [{ profil_id: moi.id }] : [] };
    const equipe = equipeDe(m);
    const poles = [...new Set([...pr.poles, m.pole].filter(Boolean))];
    const types = [...new Set([...pr.types_mission, m.type].filter(Boolean))];
    const gens = etatApp.profils.filter((p) => p.actif || equipe.includes(p.id));
    ouvrirDlg(`<h2 id="dlg-titre">${neuf ? 'Nouvelle mission' : 'Modifier la mission'}</h2>
      <form id="form-mission" class="form-grille" data-id="${neuf ? '' : m.id}">
        <label class="large">Titre<input name="titre" required maxlength="120" value="${esc(m.titre)}"></label>
        <label class="large">Description (facultatif)<textarea name="description" rows="2">${esc(m.description || '')}</textarea></label>
        <label>Type<select name="type">${options(types, m.type)}</select></label>
        <label>Pôle<select name="pole" required>${options(poles, m.pole)}</select></label>
        <label>Sous-pôle<select name="sous_pole">${options(pr.sous_poles, m.sous_pole || '', 'Tout le pôle')}</select></label>
        <label>Temps estimé en heures (facultatif)<input type="number" name="temps_estime" min="0" max="1600" step="0.5" inputmode="decimal" value="${m.temps_estime_minutes ? +(m.temps_estime_minutes / 60).toFixed(2) : ''}" placeholder="ex. 12"></label>
        <label>Début<input type="date" name="debut" required value="${m.debut}"></label>
        <label>Échéance<input type="date" name="fin" required value="${m.fin}"></label>
        <fieldset class="large"><legend>Qui travaille dessus ?</legend>
          ${choixEquipe(gens, equipe)}
        </fieldset>
        <p class="msg-erreur large" id="err-mission" role="alert" hidden></p>
        <div class="actions large">
          <button class="btn btn-principal" type="submit">${neuf ? 'Créer la mission' : 'Enregistrer'}</button>
          <button class="btn" type="button" data-action="${neuf ? 'fermer' : 'ouvrir'}" data-id="${neuf ? '' : m.id}">Annuler</button>
        </div>
      </form>`, { type: 'form-mission' });
  }

  // Choix des membres d'une mission : regroupés par pôle (Communication, Démarchage, Expertise…),
  // avec la filière (Corpo, Market, Bureau) et une recherche par nom ou par pôle
  function choixEquipe(gens, equipe) {
    const groupes = {};
    for (const p of gens) (groupes[p.sous_pole || 'Sans pôle'] ||= []).push(p);
    const fil = (p) => filiereDe(p) || (/bureau/i.test(p.pole || '') || !p.pole ? 'Bureau' : p.pole);
    const blocs = Object.entries(groupes)
      .sort(([a], [b]) => (a === 'Sans pôle') - (b === 'Sans pôle') || a.localeCompare(b))
      .map(([pole, liste]) => `<div class="choix-groupe">
        <div class="choix-tete"><span class="choix-pole">${pole === 'Sans pôle' ? 'Sans pôle' : `Pôle ${esc(pole)}`} <span class="discret">${liste.length}</span></span>
          <button type="button" class="lien-btn" data-action="equipe-pole">Tout cocher</button></div>
        ${liste.sort((a, b) => `${a.nom}${a.prenom}`.localeCompare(`${b.nom}${b.prenom}`)).map((p) => `<label class="choix-pers" data-cherche="${esc(`${p.prenom} ${p.nom} ${p.sous_pole || ''} ${fil(p)} ${p.poste || ''}`.toLowerCase())}">
          <input type="checkbox" name="equipe" value="${p.id}"${equipe.includes(p.id) ? ' checked' : ''}>
          <span class="choix-nom">${esc(p.prenom)} ${esc(p.nom)}${p.poste ? `<span class="sous-nom">${esc(p.poste)}</span>` : ''}</span>
          <span class="puce-filiere puce-${fil(p) === 'Corpo' ? 'corpo' : fil(p) === 'Market' ? 'market' : 'bureau'}">${esc(fil(p))}</span>
        </label>`).join('')}
      </div>`).join('');
    return `<div class="choix-outils"><input type="search" data-input="cherche-membre" placeholder="Rechercher un nom, un pôle (Expertise, Démarchage…)" aria-label="Rechercher un membre">
        <span class="discret" id="choix-nb">${pluriel(equipe.length, 'membre sélectionné', 'membres sélectionnés')}</span></div>
      <div class="choix-equipe">${blocs}<p class="discret choix-vide" hidden>Aucun membre ne correspond.</p></div>`;
  }
  function majChoixNb(zone) {
    const n = zone.querySelectorAll('input[name="equipe"]:checked').length;
    const nb = zone.querySelector('#choix-nb');
    if (nb) nb.textContent = pluriel(n, 'membre sélectionné', 'membres sélectionnés');
  }

  function formMembre(id) {
    const p = profil(id), pr = P();
    ouvrirDlg(`<h2 id="dlg-titre">${esc(p.prenom)} ${esc(p.nom)}</h2>
      <p class="discret">${esc(p.email)}</p>
      <form id="form-membre" class="form-grille" data-id="${p.id}">
        <label>Prénom<input name="prenom" required value="${esc(p.prenom)}"></label>
        <label>Nom<input name="nom" value="${esc(p.nom)}"></label>
        <label>Pôle<select name="pole">${options([...new Set([...pr.poles, p.pole].filter(Boolean))], p.pole || '', 'Tous les pôles (bureau)')}</select></label>
        <label>Sous-pôle<select name="sous_pole">${options([...new Set([...pr.sous_poles, p.sous_pole].filter(Boolean))], p.sous_pole || '', 'Tout le pôle')}</select></label>
        <label>Poste<input name="poste" value="${esc(p.poste || '')}" placeholder="Président, VP, Responsable Event…"></label>
        <label>Rôle dans le suivi<select name="role">${Object.entries(ROLES).map(([v, n]) => `<option value="${v}"${v === p.role ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <p class="discret large">Un responsable valide les missions de son pôle, ou de son seul sous-pôle s'il en a un. Un administrateur valide tout et gère les comptes.</p>
        <label class="case large"><input type="checkbox" name="actif"${p.actif ? ' checked' : ''}> Compte actif (décochez pour retirer l'accès)</label>
        <div class="actions large"><button class="btn btn-principal" type="submit">Enregistrer</button><button class="btn" type="button" data-action="fermer">Annuler</button></div>
      </form>
      <section class="large">
        <h3>Mot de passe oublié</h3>
        <p class="discret">Crée un lien personnel (valable 1 heure, une seule utilisation) pour que ${esc(p.prenom)} choisisse un nouveau mot de passe. Envoyez-le-lui vous-même ; ne l'ouvrez pas, sinon il ne servira plus.</p>
        <button class="btn" type="button" data-action="lien-mdp" data-id="${p.id}">Créer un lien de réinitialisation</button>
      </section>`, { type: 'form-membre' });
  }
  function formInvitation() {
    const pr = P();
    ouvrirDlg(`<h2 id="dlg-titre">Inviter un membre</h2>
      <form id="form-invitation" class="form-grille">
        <label>Prénom<input name="prenom" required></label>
        <label>Nom<input name="nom" required></label>
        <label class="large">Adresse e-mail<input type="email" name="email" required></label>
        <label>Pôle<select name="pole">${options(pr.poles, '', 'Tous les pôles (bureau)')}</select></label>
        <label>Sous-pôle<select name="sous_pole">${options(pr.sous_poles, '', 'Tout le pôle')}</select></label>
        <label>Poste<input name="poste" placeholder="Président, VP, Responsable Event, Membre…"></label>
        <label>Rôle dans le suivi<select name="role"><option value="membre">Membre</option><option value="responsable">Responsable (valide les missions)</option><option value="admin">Administrateur</option></select></label>
        <p class="msg-erreur large" id="err-invitation" role="alert" hidden></p>
        <div class="actions large"><button class="btn btn-principal" type="submit">Créer l'invitation</button><button class="btn" type="button" data-action="fermer">Annuler</button></div>
      </form>`, { type: 'form-invitation' });
  }
  function formImport() {
    ouvrirDlg(`<h2 id="dlg-titre">Importer une liste de membres</h2>
      <p>Collez la liste depuis Excel ou Google Sheets, ou choisissez un fichier CSV. Colonnes, dans cet ordre :</p>
      <p><code>prenom ; nom ; email ; pole ; sous_pole ; poste ; role</code></p>
      <p class="discret">Rôle : <code>membre</code>, <code>responsable</code> ou <code>admin</code>. Pôle vide = tous les pôles. Une invitation déjà présente est mise à jour, son code ne change pas.</p>
      <form id="form-import">
        <input type="file" id="import-fichier" accept=".csv,.txt,text/csv" aria-label="Fichier CSV">
        <label>Liste<textarea name="liste" rows="9" id="import-texte" placeholder="Camille;Durand;camille.durand@exemple.fr;Corporate finance;;Présidente;responsable"></textarea></label>
        <p class="msg-erreur" id="err-import" role="alert" hidden></p>
        <div class="actions"><button class="btn btn-principal" type="submit">Importer</button><button class="btn" type="button" data-action="fermer">Annuler</button></div>
      </form>`, { type: 'form-import' });
  }
  function lireListe(texte) {
    const lignes = texte.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lignes.length) return { rangs: [], erreurs: ['La liste est vide.'] };
    const sep = [';', '\t', ','].find((s) => lignes[0].includes(s)) || ';';
    const couper = (l) => l.split(sep).map((c) => c.trim().replace(/^"(.*)"$/, '$1').trim());
    let cols = ['prenom', 'nom', 'email', 'pole', 'sous_pole', 'poste', 'role'];
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, '_').replace(/^_|_$/g, '');
    const tete = couper(lignes[0]).map(norm);
    if (tete.includes('email') || tete.includes('e_mail') || tete.includes('mail')) {
      cols = tete.map((c) => ({ e_mail: 'email', mail: 'email', sous_poles: 'sous_pole', souspole: 'sous_pole', poles: 'pole' }[c] || c));
      lignes.shift();
    }
    const rangs = [], erreurs = [];
    lignes.forEach((l, i) => {
      const v = couper(l), o = {};
      cols.forEach((c, k) => { o[c] = v[k] || ''; });
      const email = (o.email || '').toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !o.prenom) { erreurs.push(`Ligne ${i + 1} ignorée : prénom ou e-mail manquant (${l.slice(0, 40)})`); return; }
      const r = norm(o.role || '');
      rangs.push({ email, prenom: o.prenom, nom: o.nom || '', pole: o.pole || null, sous_pole: o.sous_pole || null, poste: o.poste || null,
        role: r.startsWith('admin') ? 'admin' : /^(resp|chef|president|vp|vice)/.test(r) ? 'responsable' : 'membre' });
    });
    return { rangs, erreurs };
  }
  const messageInvitation = (i) => `Bonjour ${i.prenom},\n\nTon accès au Desk, l'outil de suivi des missions de ${P().nom_asso}, est prêt.\n1. Ouvre ${location.origin}${location.pathname}\n2. Onglet « Première connexion »\n3. E-mail : ${i.email}\n4. Code d'invitation : ${i.code}\n5. Choisis ton mot de passe.\n\nTu pourras ensuite mettre à jour l'avancement de tes missions dès qu'il change.`;
  const messageLienMdp = (p, lien) => `Bonjour ${p.prenom},\n\nVoici ton lien pour choisir un nouveau mot de passe sur le Desk de ${P().nom_asso} :\n${lien}\n\nIl est valable 1 heure et ne sert qu'une fois. Ouvre-le, choisis ton mot de passe, et tu seras connecté. Ton e-mail de connexion : ${p.email}`;
  async function copier(texte, succes) {
    try { await navigator.clipboard.writeText(texte); toast(succes || 'Copié.', 'ok'); }
    catch { ouvrirDlg(`<h2 id="dlg-titre">Copiez ce texte</h2><textarea rows="12" readonly class="large">${esc(texte)}</textarea>`); }
  }
  function formDocument() {
    ouvrirDlg(`<h2 id="dlg-titre">Ajouter un document</h2>
      <form id="form-document" class="form-pile" novalidate>
        <fieldset><legend>Que voulez-vous ajouter ?</legend>
          <label class="case"><input type="radio" name="genre" value="fichier" checked data-change="doc-genre"> Un fichier (Excel, PDF…), conservé ici</label>
          <label class="case"><input type="radio" name="genre" value="lien" data-change="doc-genre"> Le lien d'un document en ligne, modifiable à plusieurs en temps réel</label>
        </fieldset>
        <label id="champ-fichier">Fichier (50 Mo maximum)<input type="file" name="fichier" data-change="doc-fichier"></label>
        <label id="champ-lien" hidden>Adresse du document<input type="url" name="url" placeholder="https://…"></label>
        <label>Titre<input name="titre" required maxlength="120"></label>
        <label>Description (facultatif)<textarea name="description" rows="2"></textarea></label>
        <p class="msg-erreur" id="err-document" role="alert" hidden></p>
        <div class="actions"><button class="btn btn-principal" type="submit">Ajouter à la Data Room</button><button class="btn" type="button" data-action="fermer">Annuler</button></div>
      </form>`, { type: 'form-document' });
  }
  function formRemplacement(id) {
    const d = etatApp.documents.find((x) => x.id === id);
    ouvrirDlg(`<h2 id="dlg-titre">Remplacer le fichier</h2>
      <p>« ${esc(d.titre)} » : la nouvelle version prend la place de ${esc(d.nom_fichier)}. L'ancienne est supprimée.</p>
      <form id="form-remplacement" class="form-pile" data-id="${d.id}">
        <label>Nouvelle version (50 Mo maximum)<input type="file" name="fichier" required></label>
        <p class="msg-erreur" id="err-document" role="alert" hidden></p>
        <div class="actions"><button class="btn btn-principal" type="submit">Remplacer le fichier</button><button class="btn" type="button" data-action="fermer">Annuler</button></div>
      </form>`, { type: 'form-remplacement' });
  }
  // Envoie un fichier dans le stockage ; renvoie { chemin, nom_fichier, taille } ou un message d'erreur
  async function deposerFichier(fichier) {
    if (!fichier || !fichier.size) return { erreur: 'Choisissez un fichier.' };
    if (fichier.size > TAILLE_MAX) return { erreur: `Ce fichier pèse ${fmtTaille(fichier.size)} : la limite est de 50 Mo.` };
    const chemin = cheminStockage(fichier.name);
    const r = await sb.storage.from(BUCKET).upload(chemin, fichier, { contentType: fichier.type || 'application/octet-stream', upsert: false });
    if (r.error) return { erreur: "L'envoi du fichier a échoué : " + msgErreur(r.error) };
    return { chemin, nom_fichier: fichier.name, taille: fichier.size };
  }
  function formMotDePasse(recuperation) {
    etatApp.recuperation = !!recuperation;
    ouvrirDlg(`<h2 id="dlg-titre">${recuperation ? 'Choisissez un nouveau mot de passe' : 'Changer de mot de passe'}</h2>
      <form id="form-mdp">
        <label>Nouveau mot de passe (8 caractères minimum)<input type="password" name="password" minlength="8" required autocomplete="new-password"></label>
        <p class="msg-erreur" id="err-mdp" role="alert" hidden></p>
        <div class="actions"><button class="btn btn-principal" type="submit">Enregistrer le mot de passe</button></div>
      </form>`, { type: 'form-mdp' });
    // Arrivée par le lien de l'e-mail : le dialogue reste ouvert tant que le mot de passe n'est pas enregistré
    if (recuperation) $('.dlg-fermer', dlg)?.remove();
  }
  function confirmer(titre, texte, libelle, action) {
    ouvrirDlg(`<h2 id="dlg-titre">${esc(titre)}</h2><p>${esc(texte)}</p>
      <div class="actions"><button class="btn btn-danger" type="button" id="btn-confirmer">${esc(libelle)}</button><button class="btn" type="button" data-action="fermer">Annuler</button></div>`, { type: 'confirmation' });
    $('#btn-confirmer').addEventListener('click', action, { once: true });
  }
  function telechargerIcs() {
    const e = (t) => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Le Desk AF//FR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + e(P().nom_asso + ' – Échéances')];
    for (const m of etatApp.missions) {
      const f1 = isoJour(new Date(d0(m.fin).getTime() + JOUR + 3600e3));
      l.push('BEGIN:VEVENT', `UID:${m.id}@suivi-af`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${m.fin.replaceAll('-', '')}`, `DTEND;VALUE=DATE:${f1.replaceAll('-', '')}`,
        'SUMMARY:' + e(`Échéance – ${m.titre} (${m.pole})`), 'DESCRIPTION:' + e(`Équipe : ${equipeDe(m).map(nomDe).join(', ') || 'non assignée'}\nAvancement : ${m.progression} %`), 'TRANSP:TRANSPARENT', 'END:VEVENT');
    }
    l.push('END:VCALENDAR');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([l.join('\r\n') + '\r\n'], { type: 'text/calendar' }));
    a.download = 'echeances-le-desk.ics';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ------------------------------------------------------------------ actions
  const ACTIONS = {
    'auth-onglet': (el) => {
      const insc = el.dataset.onglet === 'inscription';
      $('#form-connexion').hidden = insc; $('#form-inscription').hidden = !insc;
      $('#tab-connexion').setAttribute('aria-selected', String(!insc)); $('#tab-inscription').setAttribute('aria-selected', String(insc));
    },
    'mdp-oublie': async () => {
      // Pas d'envoi d'e-mail automatique : un administrateur crée le lien depuis Équipe > Modifier
      montrerErreur('err-connexion', "Contactez un administrateur du bureau : il vous enverra un lien personnel pour choisir un nouveau mot de passe.");
    },
    'mdp-changer': () => formMotDePasse(false),
    deconnexion: async () => { await sb.auth.signOut(); },
    fermer: fermerDlg,
    ouvrir: (el) => ouvrirMission(el.dataset.id),
    nouvelle: () => formMission(null),
    modifier: (el) => formMission(etatApp.missions.find((m) => m.id === el.dataset.id)),
    rouvrir: async (el) => {
      if (await exec(sb.from('missions').update({ statut: 'en_cours', progression: 90 }).eq('id', el.dataset.id), 'Mission rouverte à 90 %.')) { dlg.dataset.saisie = '0'; await charger(); }
    },
    supprimer: (el) => {
      const m = etatApp.missions.find((x) => x.id === el.dataset.id);
      confirmer('Supprimer cette mission ?', `« ${m.titre} » et son historique seront supprimés définitivement.`, 'Supprimer la mission', async () => {
        if (await exec(sb.from('missions').delete().eq('id', m.id), 'Mission supprimée.')) { fermerDlg(); charger(); }
      });
    },
    'filtre-qui': (el) => { etatApp.f.qui = el.dataset.qui; rendre(); },
    raccourci: (el) => {
      if (el.dataset.vue === 'missions') etatApp.f = { q: '', pole: '', etat: el.dataset.etat || '', qui: el.dataset.qui || 'toutes' };
      if (location.hash.slice(1) === el.dataset.vue) allerA(el.dataset.vue); else location.hash = el.dataset.vue;
    },
    'filtres-raz': () => { etatApp.f = { q: '', pole: '', etat: '', qui: 'toutes' }; rendre(); },
    mois: (el) => {
      const pas = Number(el.dataset.pas), d = new Date();
      etatApp.mois = pas ? new Date(etatApp.mois.getFullYear(), etatApp.mois.getMonth() + pas, 1) : new Date(d.getFullYear(), d.getMonth(), 1);
      rendre();
    },
    copier: (el) => copier($('#' + el.dataset.cible).value, 'Lien copié.'),
    ics: telechargerIcs,
    'photo-retirer': () => confirmer('Retirer votre photo ?', 'Vos initiales seront affichées à la place.', 'Retirer la photo', async () => {
      const ancien = etatApp.moi.photo;
      if (!(await exec(majProfil(null), 'Photo retirée.'))) return;
      if (ancien) await sb.storage.from('photos').remove([ancien]);
      fermerDlg(); charger();
    }),
    'guide-ouvrir': async () => {
      const pr = P(), pdf = /\.pdf$/i.test(pr.guide_nom || '');
      const onglet = pdf ? window.open('', '_blank') : null;
      const r = await sb.storage.from(BUCKET).createSignedUrl(pr.guide_chemin, 600);
      if (r.error) { if (onglet) onglet.close(); return toast('Ouverture impossible : ' + msgErreur(r.error), 'erreur'); }
      if (onglet) onglet.location.href = r.data.signedUrl;
      else location.href = `${r.data.signedUrl}&download=${encodeURIComponent(pr.guide_nom)}`;
    },
    'modele-ouvrir': async (el) => {
      const cle = el.dataset.cle, pr = P(), nom = pr[cle + '_nom'] || '', pdf = /\.pdf$/i.test(nom);
      const onglet = pdf ? window.open('', '_blank') : null;
      const r = await sb.storage.from(BUCKET).createSignedUrl(pr[cle + '_chemin'], 600);
      if (r.error) { if (onglet) onglet.close(); return toast('Ouverture impossible : ' + msgErreur(r.error), 'erreur'); }
      if (onglet) onglet.location.href = r.data.signedUrl;
      else location.href = `${r.data.signedUrl}&download=${encodeURIComponent(nom)}`;
    },
    'modele-retirer': (el) => {
      const cle = el.dataset.cle;
      confirmer(`Retirer le ${MODELES[cle].toLowerCase()} ?`, 'Le fichier sera supprimé. Vous pourrez en déposer un nouveau.', 'Retirer', async () => {
        const ancien = P()[cle + '_chemin'];
        if (!(await exec(sb.from('parametres').update({ [cle + '_chemin']: null, [cle + '_nom']: null, [cle + '_taille']: null, [cle + '_maj']: null }).eq('id', 1), 'Fichier retiré.'))) return;
        if (ancien) await sb.storage.from(BUCKET).remove([ancien]);
        fermerDlg(); charger();
      });
    },
    'guide-retirer': () => confirmer('Retirer le guide ?', "Le fichier du guide d'utilisation sera supprimé. Vous pourrez en déposer un nouveau.", 'Retirer le guide', async () => {
      const ancien = P().guide_chemin;
      if (!(await exec(sb.from('parametres').update({ guide_chemin: null, guide_nom: null, guide_taille: null, guide_maj: null }).eq('id', 1), 'Guide retiré.'))) return;
      if (ancien) await sb.storage.from(BUCKET).remove([ancien]);
      fermerDlg(); charger();
    }),
    'email-essai': async (el) => {
      const { erreur, data } = await appelEmail(el, 'essai');
      if (erreur) { toast(erreur, 'erreur'); return charger(); }
      toast(`E-mail de test envoyé à ${data.a}. Il peut mettre quelques minutes à arriver : regardez aussi les indésirables.`, 'ok'); charger();
    },
    'email-actif': async () => {
      const actif = !P().alertes_email_actif;
      if (await exec(sb.from('parametres').update({ alertes_email_actif: actif }).eq('id', 1), actif ? 'Envoi automatique activé : prochain récapitulatif vendredi à 17 h.' : 'Envoi automatique désactivé.')) charger();
    },
    'email-maintenant': (el) => confirmer('Envoyer le récapitulatif maintenant ?', `Chaque membre qui a des missions en cours reçoit tout de suite son récapitulatif${apercuEmail?.destinataires ? ` (${apercuEmail.destinataires} personnes)` : ''}. Personne ne le recevra une deuxième fois aujourd'hui.`, 'Envoyer', async () => {
      fermerDlg();
      const { erreur, data } = await appelEmail(el, 'manuel');
      if (erreur) return toast(erreur, 'erreur');
      toast(`${pluriel(data.envoyes, 'e-mail envoyé', 'e-mails envoyés')}${data.erreurs ? `, ${data.erreurs} en erreur` : ''}.`, data.erreurs ? 'erreur' : 'ok');
      apercuEmail = null; charger();
    }),
    'pole-repli': (el) => { const p = el.dataset.pole, o = etatApp.polesOuverts; o.has(p) ? o.delete(p) : o.add(p); rendre(); document.querySelector(`.repli-titre[data-pole="${CSS.escape(p)}"]`)?.focus(); },
    'equipe-pole': (el) => {
      const cases = [...el.closest('.choix-groupe').querySelectorAll('.choix-pers:not([hidden]) input')];
      const tout = cases.every((c) => c.checked);
      cases.forEach((c) => { c.checked = !tout; });
      el.textContent = tout ? 'Tout cocher' : 'Tout décocher';
      majChoixNb(el.closest('fieldset'));
    },
    installer: async () => {
      if (!invitInstall) return;
      invitInstall.prompt();
      try { await invitInstall.userChoice; } catch { /* ignore */ }
      invitInstall = null; rendre();
    },
    'aide-install': () => aideInstall(),
    'install-fermer': () => { ecrireLocal('desk-install-ferme', '1'); rendre(); },
    'orga-niveau': (el) => { etatApp.orgaNiveau = Number(el.dataset.niveau) || 1; rendre(); },
    'cours-filiere': (el) => { etatApp.filiere = el.dataset.filiere; rendre(); },
    'cours-ajout': () => formCours(null),
    'cours-modifier': (el) => formCours(etatApp.cours.find((x) => x.id === el.dataset.id)),
    'cours-ouvrir': async (el) => {
      const c = etatApp.cours.find((x) => x.id === el.dataset.id);
      const onglet = window.open('', '_blank');
      const r = await sb.storage.from(BUCKET).createSignedUrl(c.chemin, 600);
      if (r.error) { if (onglet) onglet.close(); return toast('Ouverture impossible : ' + msgErreur(r.error), 'erreur'); }
      if (onglet) onglet.location.href = r.data.signedUrl; else location.href = r.data.signedUrl;
    },
    'cours-retirer': (el) => {
      const c = etatApp.cours.find((x) => x.id === el.dataset.id);
      confirmer('Retirer ce cours ?', `Le cours ${c.numero} « ${c.titre} » (${FILIERES[c.filiere]}) et son PDF seront supprimés définitivement.`, 'Retirer le cours', async () => {
        if (!(await exec(sb.from('cours').delete().eq('id', c.id).select().single(), 'Cours retiré.'))) return;
        await sb.storage.from(BUCKET).remove([c.chemin, c.vignette].filter(Boolean));
        fermerDlg(); charger();
      });
    },
    'doc-ajout': formDocument,
    'doc-remplacer': (el) => formRemplacement(el.dataset.id),
    'doc-telecharger': async (el) => {
      const d = etatApp.documents.find((x) => x.id === el.dataset.id);
      el.disabled = true;
      const r = await sb.storage.from(BUCKET).createSignedUrl(d.chemin, 120);
      el.disabled = false;
      if (r.error) return toast('Téléchargement impossible : ' + msgErreur(r.error), 'erreur');
      // Le nom d'origine est ajouté ici : la bibliothèque encode deux fois les accents
      location.href = `${r.data.signedUrl}&download=${encodeURIComponent(d.nom_fichier)}`;
    },
    'doc-supprimer': (el) => {
      const d = etatApp.documents.find((x) => x.id === el.dataset.id);
      confirmer('Retirer ce document ?', d.genre === 'fichier' ? `« ${d.titre} » sera supprimé définitivement de la Data Room.` : `Le lien « ${d.titre} » sera retiré. Le document en ligne lui-même n'est pas supprimé.`, 'Retirer le document', async () => {
        if (!(await exec(sb.from('documents').delete().eq('id', d.id).select().single(), 'Document retiré.'))) return;
        if (d.chemin) await sb.storage.from(BUCKET).remove([d.chemin]);
        fermerDlg(); charger();
      });
    },
    membre: (el) => formMembre(el.dataset.id),
    'lien-mdp': async (el) => {
      const p = profil(el.dataset.id);
      el.disabled = true;
      const r = await sb.functions.invoke('lien-mot-de-passe', { body: { profil_id: p.id, redirect_to: location.origin + location.pathname } });
      el.disabled = false;
      let erreur = r.error ? msgErreur(r.error) : null;
      if (r.error?.context?.json) { try { erreur = (await r.error.context.json()).erreur || erreur; } catch { /* réponse illisible */ } }
      if (erreur) return toast(erreur, 'erreur');
      const texte = messageLienMdp(p, r.data.lien);
      ouvrirDlg(`<h2 id="dlg-titre">Lien pour ${esc(p.prenom)} ${esc(p.nom)}</h2>
        <p>Envoyez ce message à ${esc(p.prenom)} (WhatsApp, e-mail…). Le lien expire dans 1 heure ; s'il a expiré, créez-en un nouveau.</p>
        <textarea id="txt-lien-mdp" rows="9" readonly class="large">${esc(texte)}</textarea>
        <div class="actions"><button class="btn btn-principal" type="button" data-action="copier-lien-mdp">Copier le message</button><button class="btn" type="button" data-action="fermer">Fermer</button></div>`);
    },
    'copier-lien-mdp': () => copier($('#txt-lien-mdp').value, 'Message copié.'),
    'inv-ajout': formInvitation,
    'inv-import': formImport,
    'inv-message': (el) => copier(messageInvitation(etatApp.invitations.find((i) => i.email === el.dataset.email)), 'Message d\'invitation copié.'),
    'inv-messages': () => copier(etatApp.invitations.filter((i) => !i.utilisee_le).map(messageInvitation).join('\n\n----------\n\n'), 'Messages copiés.'),
    'inv-suppr': (el) => {
      const i = etatApp.invitations.find((x) => x.email === el.dataset.email);
      confirmer('Retirer cette invitation ?', i.utilisee_le ? `Le compte de ${i.prenom} ${i.nom} existe déjà : il reste actif. Pour retirer son accès, désactivez le compte dans la liste de l'équipe.` : `${i.prenom} ${i.nom} ne pourra plus créer de compte avec ce code.`, 'Retirer l\'invitation', async () => {
        if (await exec(sb.from('invitations').delete().eq('email', i.email), 'Invitation retirée.')) { fermerDlg(); charger(); }
      });
    },
  };
  // Graphique d'activité : curseur vertical et bulle au survol (souris, doigt)
  function survolGraph(ev) {
    const zone = ev.target.closest && ev.target.closest('.graph-zone');
    if (!zone) return;
    const pts = zone.parentNode.dataset.points.split(';').map((t) => t.split('|'));
    const r = zone.getBoundingClientRect();
    const x = Math.max(0, Math.min(r.width, (ev.clientX ?? 0) - r.left));
    const i = Math.round((x / r.width) * (pts.length - 1));
    const px = (i / (pts.length - 1)) * r.width;
    const cur = zone.querySelector('.graph-curseur'), bulle = zone.querySelector('.graph-bulle');
    cur.hidden = false; bulle.hidden = false;
    cur.style.left = px + 'px';
    const [jour, c, pr] = pts[i];
    bulle.innerHTML = `<strong>${esc(jour)}</strong><span><i class="leg-trait"></i>${c} mise${c > 1 ? 's' : ''} à jour</span><span><i class="leg-trait leg-pointille"></i>${pr} sur la période précédente</span>`;
    const bw = bulle.offsetWidth;
    bulle.style.left = Math.max(0, Math.min(r.width - bw, px - bw / 2)) + 'px';
  }
  document.addEventListener('pointermove', survolGraph);
  document.addEventListener('pointerdown', survolGraph);
  document.addEventListener('pointerout', (ev) => {
    const zone = ev.target.closest && ev.target.closest('.graph-zone');
    if (!zone || zone.contains(ev.relatedTarget)) return;
    zone.querySelector('.graph-curseur').hidden = true; zone.querySelector('.graph-bulle').hidden = true;
  });

  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-action]');
    if (el && ACTIONS[el.dataset.action]) ACTIONS[el.dataset.action](el, ev);
  });
  document.addEventListener('change', (ev) => {
    if (ev.target.name === 'equipe' && ev.target.closest('fieldset')) majChoixNb(ev.target.closest('fieldset'));
    const el = ev.target;
    if (el.dataset.change === 'tdb-pole') { etatApp.tdbPole = el.value; rendre(); }
    if (el.dataset.change === 'photo-profil') changerPhoto(el.files[0]);
    if (el.dataset.change === 'alertes-email') exec(sb.rpc('regler_mes_alertes', { p_email: el.checked }), el.checked ? 'Récapitulatif par e-mail activé.' : 'Vous ne recevrez plus le récapitulatif par e-mail.').then(charger);
    if (el.dataset.change === 'filtre') { etatApp.f[el.dataset.cle] = el.value; rendre(); }
    if (el.dataset.change === 'doc-genre') {
      const lien = el.value === 'lien';
      $('#champ-fichier').hidden = lien; $('#champ-lien').hidden = !lien;
    }
    if (el.dataset.change === 'doc-fichier' && el.files[0] && !el.form.titre.value) el.form.titre.value = el.files[0].name.replace(/\.[a-z0-9]{1,5}$/i, '');
    if (el.id === 'import-fichier' && el.files[0]) el.files[0].text().then((t) => { $('#import-texte').value = t; });
  });
  document.addEventListener('input', (ev) => {
    const el = ev.target;
    if (el.dataset.input === 'recherche') { etatApp.f.q = el.value; rendre(); }
    if (el.dataset.input === 'cherche-membre') {
      const zone = el.closest('fieldset'), q = el.value.trim().toLowerCase();
      let vus = 0;
      zone.querySelectorAll('.choix-groupe').forEach((g) => {
        let n = 0;
        g.querySelectorAll('.choix-pers').forEach((l) => { const ok = !q || l.dataset.cherche.includes(q); l.hidden = !ok; n += ok; });
        g.hidden = !n; vus += n;
      });
      zone.querySelector('.choix-vide').hidden = vus > 0;
    }
    if (el.dataset.input === 'curseur') {
      $('#curseur-val').textContent = el.value + ' %';
      $('#btn-avancement').textContent = Number(el.value) >= 100 ? 'Déclarer la mission terminée' : "Enregistrer l'avancement";
    }
    if (el.closest('#form-reglages')) $('#main').dataset.saisie = '1';
  });

  document.addEventListener('submit', async (ev) => {
    const f = ev.target;
    ev.preventDefault();
    const bouton = ev.submitter;
    const v = Object.fromEntries(new FormData(f).entries());
    if (bouton) bouton.disabled = true;
    try {
      if (f.id === 'form-connexion') {
        montrerErreur('err-connexion', '');
        const r = await sb.auth.signInWithPassword({ email: v.email.trim(), password: v.password });
        if (r.error) montrerErreur('err-connexion', /Invalid login/i.test(r.error.message) ? 'E-mail ou mot de passe incorrect.' : /not confirmed/i.test(r.error.message) ? 'Adresse non confirmée : cliquez sur le lien reçu par e-mail.' : msgErreur(r.error));
      }
      else if (f.id === 'form-inscription') {
        montrerErreur('err-inscription', '');
        const email = v.email.trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return montrerErreur('err-inscription', 'Saisissez une adresse e-mail valide.');
        if ((v.password || '').length < 8) return montrerErreur('err-inscription', 'Le mot de passe doit contenir au moins 8 caractères.');
        const verif = await sb.rpc('verifier_invitation', { p_email: email, p_code: v.code || '' });
        if (verif.error) return montrerErreur('err-inscription', msgErreur(verif.error));
        if (verif.data === 'deja') return montrerErreur('err-inscription', 'Un compte existe déjà pour cette adresse : utilisez « Se connecter ».');
        if (verif.data === 'refus') return montrerErreur('err-inscription', "E-mail ou code d'invitation incorrect. Vérifiez le message reçu du bureau.");
        if (verif.data === 'premier' && !v.prenom.trim()) {
          $('#champs-premier').hidden = false; f.prenom.focus();
          return montrerErreur('err-inscription', 'Indiquez votre prénom et votre nom pour créer le compte administrateur.');
        }
        const r = await sb.auth.signUp({ email, password: v.password, options: { data: { code: (v.code || '').trim(), prenom: v.prenom.trim(), nom: v.nom.trim() } } });
        if (r.error) return montrerErreur('err-inscription', /already registered/i.test(r.error.message) ? 'Un compte existe déjà pour cette adresse : utilisez « Se connecter ».' : /Database error/i.test(r.error.message) ? "Inscription refusée : e-mail ou code d'invitation incorrect." : msgErreur(r.error));
        if (!r.data.session) { ACTIONS['auth-onglet']({ dataset: { onglet: 'connexion' } }); toast('Compte créé. Confirmez votre adresse via l\'e-mail reçu, puis connectez-vous.', 'ok'); }
      }
      else if (f.id === 'form-mdp') {
        const r = await sb.auth.updateUser({ password: v.password });
        if (r.error) return montrerErreur('err-mdp', msgErreur(r.error));
        etatApp.recuperation = false;
        fermerDlg(); toast('Mot de passe enregistré.', 'ok');
      }
      else if (f.id === 'form-avancement') {
        const id = f.dataset.id, prog = Number(v.progression);
        const lien = v.lien_livrable.trim();
        const minutes = Math.round(Number(v.heures || 0) * 60 + Number(v.minutes || 0));
        if (!(minutes > 0)) { f.heures.focus(); return toast('Indiquez le temps passé depuis votre dernière mise à jour.', 'erreur'); }
        if (minutes > 1440) return toast('24 heures au maximum par mise à jour.', 'erreur');
        if (lien && !lienSur(lien)) return toast('Le lien doit commencer par https://', 'erreur');
        const r = await exec(sb.from('missions').update({ progression: prog, lien_livrable: lien || null }).eq('id', id).select().single(), prog >= 100 ? 'Mission déclarée terminée, envoyée en validation.' : 'Avancement enregistré.');
        if (!r) return;
        await exec(sb.from('temps').insert({ mission_id: id, profil_id: etatApp.moi.id, minutes }));
        if (v.commentaire.trim()) await exec(sb.from('journal').insert({ mission_id: id, auteur: etatApp.moi.id, type: 'commentaire', message: v.commentaire.trim() }));
        dlg.dataset.saisie = '0';
        await charger();
      }
      else if (f.id === 'form-validation') {
        const id = f.dataset.id, valider = bouton && bouton.value === 'valider';
        if (!valider && !v.commentaire.trim()) return toast('Indiquez le motif du renvoi dans le commentaire.', 'erreur');
        const r = await exec(sb.from('missions').update(valider ? { statut: 'validee' } : { statut: 'en_cours', progression: Math.min(95, Number(v.progression) || 80) }).eq('id', id).select().single(), valider ? 'Mission validée.' : 'Mission renvoyée en cours.');
        if (!r) return;
        if (v.commentaire.trim()) await exec(sb.from('journal').insert({ mission_id: id, auteur: etatApp.moi.id, type: 'commentaire', message: v.commentaire.trim() }));
        dlg.dataset.saisie = '0';
        await charger();
      }
      else if (f.id === 'form-mission') {
        montrerErreur('err-mission', '');
        if (v.fin < v.debut) return montrerErreur('err-mission', "L'échéance doit être après la date de début.");
        const equipe = new FormData(f).getAll('equipe');
        const est = String(v.temps_estime || '').replace(',', '.').trim();
        const donnees = { titre: v.titre.trim(), description: v.description.trim() || null, type: v.type, pole: v.pole, sous_pole: v.sous_pole || null, debut: v.debut, fin: v.fin, temps_estime_minutes: est ? Math.round(parseFloat(est) * 60) : null };
        let id = f.dataset.id;
        if (!id) {
          const r = await sb.from('missions').insert(donnees).select().single();
          if (r.error) return montrerErreur('err-mission', msgErreur(r.error));
          id = r.data.id;
          if (equipe.length) {
            const a = await sb.from('mission_membres').insert(equipe.map((p) => ({ mission_id: id, profil_id: p })));
            if (a.error) toast("Mission créée, mais l'équipe n'a pas pu être enregistrée : " + msgErreur(a.error), 'erreur');
          }
          toast('Mission créée.', 'ok');
        } else {
          const r = await sb.from('missions').update(donnees).eq('id', id).select().single();
          if (r.error) return montrerErreur('err-mission', msgErreur(r.error));
          const avant = equipeDe(etatApp.missions.find((m) => m.id === id));
          const plus = equipe.filter((p) => !avant.includes(p)), moins = avant.filter((p) => !equipe.includes(p));
          if (plus.length) await exec(sb.from('mission_membres').insert(plus.map((p) => ({ mission_id: id, profil_id: p }))));
          if (moins.length) await exec(sb.from('mission_membres').delete().eq('mission_id', id).in('profil_id', moins));
          toast('Mission enregistrée.', 'ok');
        }
        dlg.dataset.saisie = '0';
        await charger();
        ouvrirMission(id);
      }
      else if (f.id === 'form-profil') {
        montrerErreur('err-profil', '');
        if (!v.prenom.trim()) return montrerErreur('err-profil', 'Le prénom est obligatoire.');
        const tel = v.telephone.trim();
        if (tel && !/^[0-9 +().-]{6,30}$/.test(tel)) return montrerErreur('err-profil', 'Numéro de téléphone invalide : chiffres, espaces et + uniquement.');
        const r = await sb.rpc('modifier_mon_profil', { p_prenom: v.prenom.trim(), p_nom: v.nom.trim(), p_telephone: tel || null, p_photo: etatApp.moi.photo || null });
        if (r.error) return montrerErreur('err-profil', msgErreur(r.error));
        toast('Profil enregistré.', 'ok'); charger();
      }
      else if (f.id === 'form-mes-infos') {
        montrerErreur('err-mes-infos', '');
        const r = await sb.rpc('modifier_mes_infos', { p_poste: (v.poste || '').trim() || null, p_pole: v.pole || null, p_sous_pole: v.sous_pole || null });
        if (r.error) return montrerErreur('err-mes-infos', msgErreur(r.error));
        toast('Profil enregistré.', 'ok'); charger();
      }
      else if (f.id === 'form-email') {
        montrerErreur('err-email', '');
        const email = v.email.trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return montrerErreur('err-email', 'Saisissez une adresse e-mail valide.');
        if (email !== v.email2.trim().toLowerCase()) return montrerErreur('err-email', 'Les deux adresses ne correspondent pas.');
        const r = await sb.functions.invoke('modifier-email', { body: { email } });
        let erreur = r.error ? msgErreur(r.error) : null;
        if (r.error?.context?.json) { try { erreur = (await r.error.context.json()).erreur || erreur; } catch { /* réponse illisible */ } }
        if (erreur) return montrerErreur('err-email', erreur);
        await sb.auth.refreshSession().catch(() => {});
        f.reset(); toast(`Adresse changée : connectez-vous désormais avec ${email}.`, 'ok'); charger();
      }
      else if (f.id === 'form-profil-role') {
        montrerErreur('err-profil-role', '');
        const r = await sb.from('profils').update({ poste: v.poste.trim() || null, role: v.role, pole: v.pole || null, sous_pole: v.sous_pole || null }).eq('id', etatApp.moi.id);
        if (r.error) return montrerErreur('err-profil-role', /administrateur actif/i.test(r.error.message) ? 'Il doit rester au moins un administrateur actif : nommez-en un autre avant de changer votre rôle.' : msgErreur(r.error));
        toast('Rôle enregistré.', 'ok'); charger();
      }
      else if (f.classList.contains('form-modele')) {
        const cle = f.dataset.cle, err = 'err-modele-' + cle;
        montrerErreur(err, '');
        const fichier = f.fichier.files[0];
        if (!estGuide(fichier)) return montrerErreur(err, 'Choisissez un fichier Word (.docx) ou PDF.');
        if (fichier.size > TAILLE_MAX) return montrerErreur(err, `Ce fichier pèse ${fmtTaille(fichier.size)} : la limite est de 50 Mo.`);
        if (bouton) bouton.textContent = 'Envoi en cours…';
        const ext = fichier.name.split('.').pop().toLowerCase(), chemin = `cv-lm/${cle}-${crypto.randomUUID()}.${ext}`;
        const up = await sb.storage.from(BUCKET).upload(chemin, fichier, { contentType: fichier.type || 'application/octet-stream', upsert: false });
        if (up.error) { if (bouton) bouton.textContent = 'Déposer'; return montrerErreur(err, "L'envoi a échoué : " + msgErreur(up.error)); }
        const ancien = P()[cle + '_chemin'];
        const r = await sb.from('parametres').update({ [cle + '_chemin']: chemin, [cle + '_nom']: fichier.name, [cle + '_taille']: fichier.size, [cle + '_maj']: new Date().toISOString() }).eq('id', 1);
        if (r.error) { await sb.storage.from(BUCKET).remove([chemin]); return montrerErreur(err, msgErreur(r.error)); }
        if (ancien) await sb.storage.from(BUCKET).remove([ancien]);
        toast(`${MODELES[cle]} mis en ligne.`, 'ok'); charger();
      }
      else if (f.id === 'form-guide') {
        montrerErreur('err-guide', '');
        const fichier = f.fichier.files[0];
        if (!estGuide(fichier)) return montrerErreur('err-guide', 'Choisissez un fichier Word (.docx) ou PDF.');
        if (fichier.size > TAILLE_MAX) return montrerErreur('err-guide', `Ce fichier pèse ${fmtTaille(fichier.size)} : la limite est de 50 Mo.`);
        if (bouton) bouton.textContent = 'Envoi en cours…';
        const ext = fichier.name.split('.').pop().toLowerCase(), chemin = `guide/${crypto.randomUUID()}.${ext}`;
        const up = await sb.storage.from(BUCKET).upload(chemin, fichier, { contentType: fichier.type || 'application/octet-stream', upsert: false });
        if (up.error) { if (bouton) bouton.textContent = 'Déposer'; return montrerErreur('err-guide', "L'envoi a échoué : " + msgErreur(up.error)); }
        const ancien = P().guide_chemin;
        const r = await sb.from('parametres').update({ guide_chemin: chemin, guide_nom: fichier.name, guide_taille: fichier.size, guide_maj: new Date().toISOString() }).eq('id', 1);
        if (r.error) { await sb.storage.from(BUCKET).remove([chemin]); return montrerErreur('err-guide', msgErreur(r.error)); }
        if (ancien) await sb.storage.from(BUCKET).remove([ancien]);
        toast("Guide d'utilisation mis en ligne.", 'ok'); charger();
      }
      else if (f.id === 'form-cours') {
        montrerErreur('err-cours', '');
        const id = f.dataset.id, ancien = id ? etatApp.cours.find((x) => x.id === id) : null;
        const numero = Number(v.numero), fichier = f.fichier.files[0];
        const donnees = { filiere: v.filiere, numero, titre: v.titre.trim(), description: v.description.trim() || null };
        if (!donnees.titre) return montrerErreur('err-cours', 'Donnez un titre au cours.');
        if (!Number.isInteger(numero) || numero < 0 || numero > 99) return montrerErreur('err-cours', 'Le numéro doit être un nombre entre 0 et 99.');
        if (etatApp.cours.some((x) => x.id !== id && x.filiere === donnees.filiere && x.numero === numero)) return montrerErreur('err-cours', `Le cours ${numero} existe déjà en ${FILIERES[donnees.filiere]}.`);
        if (!ancien && !fichier) return montrerErreur('err-cours', 'Choisissez le PDF du cours.');
        let d = null;
        if (fichier) {
          if (bouton) bouton.textContent = 'Envoi en cours…';
          d = await deposerCours(fichier, donnees.filiere);
          if (bouton) bouton.textContent = ancien ? 'Enregistrer' : 'Ajouter le cours';
          if (d.erreur) return montrerErreur('err-cours', d.erreur);
        }
        const r = ancien ? await sb.from('cours').update({ ...donnees, ...(d || {}) }).eq('id', id) : await sb.from('cours').insert({ ...donnees, ...d });
        if (r.error) {
          if (d) await sb.storage.from(BUCKET).remove([d.chemin, d.vignette].filter(Boolean));
          return montrerErreur('err-cours', /duplicate|unique/i.test(r.error.message) ? `Le cours ${numero} existe déjà en ${FILIERES[donnees.filiere]}.` : msgErreur(r.error));
        }
        if (ancien && d) await sb.storage.from(BUCKET).remove([ancien.chemin, ancien.vignette].filter(Boolean));
        etatApp.filiere = donnees.filiere;
        fermerDlg(); toast(ancien ? 'Cours mis à jour.' : `Cours ${numero} ajouté.`, 'ok'); charger();
      }
      else if (f.id === 'form-document') {
        montrerErreur('err-document', '');
        const base = { titre: v.titre.trim(), description: v.description.trim() || null };
        if (!base.titre) return montrerErreur('err-document', 'Donnez un titre au document.');
        if (v.genre === 'lien') {
          if (!lienSur(v.url)) return montrerErreur('err-document', "L'adresse doit commencer par https://");
          const r = await sb.from('documents').insert({ ...base, genre: 'lien', url: v.url.trim() });
          if (r.error) return montrerErreur('err-document', msgErreur(r.error));
        } else {
          if (bouton) bouton.textContent = 'Envoi en cours…';
          const d = await deposerFichier(f.fichier.files[0]);
          if (bouton) bouton.textContent = 'Ajouter à la Data Room';
          if (d.erreur) return montrerErreur('err-document', d.erreur);
          const r = await sb.from('documents').insert({ ...base, genre: 'fichier', ...d });
          if (r.error) { await sb.storage.from(BUCKET).remove([d.chemin]); return montrerErreur('err-document', msgErreur(r.error)); }
        }
        fermerDlg(); toast('Document ajouté à la Data Room.', 'ok'); charger();
      }
      else if (f.id === 'form-remplacement') {
        montrerErreur('err-document', '');
        const ancien = etatApp.documents.find((x) => x.id === f.dataset.id);
        if (bouton) bouton.textContent = 'Envoi en cours…';
        const d = await deposerFichier(f.fichier.files[0]);
        if (bouton) bouton.textContent = 'Remplacer le fichier';
        if (d.erreur) return montrerErreur('err-document', d.erreur);
        const r = await sb.from('documents').update(d).eq('id', ancien.id).select().single();
        if (r.error) { await sb.storage.from(BUCKET).remove([d.chemin]); return montrerErreur('err-document', msgErreur(r.error)); }
        if (ancien.chemin) await sb.storage.from(BUCKET).remove([ancien.chemin]);
        fermerDlg(); toast('Fichier remplacé.', 'ok'); charger();
      }
      else if (f.id === 'form-membre') {
        const r = await exec(sb.from('profils').update({ prenom: v.prenom.trim(), nom: v.nom.trim(), pole: v.pole || null, sous_pole: v.sous_pole || null, poste: v.poste.trim() || null, role: v.role, actif: f.actif.checked }).eq('id', f.dataset.id).select().single(), 'Compte mis à jour.');
        if (r) { fermerDlg(); charger(); }
      }
      else if (f.id === 'form-invitation') {
        const r = await sb.from('invitations').insert({ email: v.email.trim().toLowerCase(), prenom: v.prenom.trim(), nom: v.nom.trim(), pole: v.pole || null, sous_pole: v.sous_pole || null, poste: v.poste.trim() || null, role: v.role });
        if (r.error) return montrerErreur('err-invitation', /duplicate|already exists/i.test(r.error.message) ? 'Cette adresse est déjà invitée.' : msgErreur(r.error));
        fermerDlg(); toast('Invitation créée.', 'ok'); charger();
      }
      else if (f.id === 'form-import') {
        const { rangs, erreurs } = lireListe(v.liste || '');
        if (!rangs.length) return montrerErreur('err-import', erreurs[0] || 'Aucune ligne exploitable.');
        const uniques = [...new Map(rangs.map((r) => [r.email, r])).values()];
        const r = await sb.from('invitations').upsert(uniques, { onConflict: 'email' });
        if (r.error) return montrerErreur('err-import', msgErreur(r.error));
        fermerDlg();
        toast(`${pluriel(uniques.length, 'invitation enregistrée', 'invitations enregistrées')}.${erreurs.length ? ' ' + pluriel(erreurs.length, 'ligne ignorée', 'lignes ignorées') + '.' : ''}`, erreurs.length ? 'info' : 'ok');
        charger();
      }
      else if (f.id === 'form-reglages') {
        const liste = (t) => [...new Set(t.split(/\r?\n/).map((x) => x.trim()).filter(Boolean))];
        const r = await exec(sb.from('parametres').update({ nom_asso: v.nom_asso.trim(), tolerance: Number(v.tolerance), jours_alerte: Number(v.jours_alerte), jours_inactif: Number(v.jours_inactif), poles: liste(v.poles), sous_poles: liste(v.sous_poles), types_mission: liste(v.types_mission) }).eq('id', 1).select().single(), 'Réglages enregistrés.');
        if (r) { $('#main').dataset.saisie = '0'; charger(); }
      }
    } finally {
      if (bouton) bouton.disabled = false;
    }
  });

  window.addEventListener('hashchange', () => { if (etatApp.pret) allerA(location.hash.slice(1)); });

  // ------------------------------------------------------------------ démarrage
  function demarrer() {
    if (!CFG.supabaseUrl || !CFG.supabaseKey || /VOTRE-PROJET|A_REMPLACER/.test(CFG.supabaseUrl + CFG.supabaseKey) || !window.supabase) {
      afficherEcran('ecran-config');
      return;
    }
    // Lien d'e-mail expiré ou déjà utilisé : Supabase renvoie l'erreur dans l'adresse (#error=…)
    const retour = new URLSearchParams(location.hash.slice(1) || location.search.slice(1));
    const erreurLien = retour.get('error_code') || retour.get('error');
    if (erreurLien) {
      history.replaceState(null, '', location.pathname);
      setTimeout(() => montrerErreur('err-connexion', /expired/i.test(erreurLien + retour.get('error_description'))
        ? 'Ce lien de réinitialisation a expiré ou a déjà servi. Demandez-en un nouveau à un administrateur.'
        : 'Lien invalide : ' + (retour.get('error_description') || erreurLien)), 0);
    }
    sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey);
    etatApp.vue = VUES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'tableau-de-bord';
    sb.auth.onAuthStateChange((evenement, session) => {
      // Les appels à la base se font hors du rappel (recommandation Supabase)
      setTimeout(() => {
        const avant = etatApp.session?.user?.id;
        etatApp.session = session;
        if (!session) {
          arreter(); etatApp.pret = false; etatApp.moi = null; etatApp.recuperation = false; fermerDlg();
          afficherEcran('ecran-auth');
          return;
        }
        if (evenement === 'PASSWORD_RECOVERY') formMotDePasse(true);
        if (avant !== session.user.id) { charger().then(ecouter); }
      }, 0);
    });
  }
  demarrer();
})();

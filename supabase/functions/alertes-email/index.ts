// Le Desk — récapitulatif des alertes par e-mail, envoyé par le compte Gmail de l'association.
// Modes :
//   quotidien : appelé par la tâche programmée (en-tête x-cle-cron) ; n'envoie qu'à 8 h, heure de Paris,
//               si l'envoi automatique est activé dans les réglages ; une fois par jour et par personne
//   apercu    : administrateur ; compte les destinataires sans rien envoyer
//   essai     : administrateur ; envoie à l'appelant son propre récapitulatif
//   manuel    : administrateur ; envoie tout de suite le récapitulatif du jour (sans doublon)
// Les règles reprennent celles de l'onglet Alertes de l'application (app.js, fonction alertes).
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.16";

const SITE = "https://audencia-finance.github.io/suivi-af/";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reponse = (corps: unknown, statut = 200) =>
  new Response(JSON.stringify(corps), { status: statut, headers: { ...CORS, "Content-Type": "application/json" } });
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// ---------- dates, heure de Paris ----------
const JOUR = 864e5;
function paris(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false,
  }).formatToParts(d).map((x) => [x.type, x.value]));
  const iso = `${p.year}-${p.month}-${p.day}`;
  const heure = Number(p.hour) % 24;
  return { iso, heure, semaine: p.weekday, maintenant: Date.UTC(+p.year, +p.month - 1, +p.day, heure, +p.minute) };
}
const d0 = (s: string) => { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return Date.UTC(y, m - 1, d); };
const ecartJours = (a: string, b: string) => Math.round((d0(a) - d0(b)) / JOUR);
const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const fmtDate = (s: string) => { const d = new Date(d0(s)); return `${d.getUTCDate()} ${MOIS[d.getUTCMonth()]}`; };

type Mission = { id: string; titre: string; pole: string; sous_pole: string | null; debut: string; fin: string; progression: number; statut: string; updated_at: string; mission_membres: { profil_id: string }[] };
type Profil = { id: string; email: string; prenom: string; nom: string; pole: string | null; sous_pole: string | null; role: string; actif: boolean; alertes_email: boolean };
type Params = { tolerance: number; jours_alerte: number; jours_inactif: number; nom_asso: string; alertes_email_actif: boolean };
type Alerte = { pour: "moi" | "perimetre"; niv: string; m: Mission; texte: string };

function calculerAlertes(p: Profil, missions: Mission[], par: Params, nomDe: (id: string) => string, auj: string, maintenant: number): Alerte[] {
  const attendu = (m: Mission) => {
    const s = d0(m.debut), e = d0(m.fin) + JOUR;
    if (maintenant <= s) return 0;
    if (maintenant >= e) return 100;
    return ((maintenant - s) / (e - s)) * 100;
  };
  const etatDe = (m: Mission) => {
    if (m.statut === "validee") return "validee";
    if (m.statut === "a_valider") return "a_valider";
    if (maintenant >= d0(m.fin) + JOUR) return "depassee";
    if (maintenant < d0(m.debut)) return "a_venir";
    const e = m.progression - attendu(m);
    if (e >= par.tolerance) return "avance";
    if (e >= -par.tolerance) return "rythme";
    return "retard";
  };
  const dansJ = (fin: string) => {
    const j = ecartJours(fin, auj);
    if (j > 1) return `dans ${j} jours`;
    if (j === 1) return "demain";
    if (j === 0) return "aujourd'hui";
    if (j === -1) return "depuis hier";
    return `depuis ${-j} jours`;
  };
  const controle = (pole: string, sp: string | null) =>
    p.actif && (p.role === "admin" || (p.role === "responsable" && (!p.pole || p.pole === pole) && (!p.sous_pole || p.sous_pole === (sp || null))));
  const out: Alerte[] = [];
  for (const m of missions) {
    const equipe = (m.mission_membres || []).map((x) => x.profil_id);
    const e = etatDe(m), mien = equipe.includes(p.id), ctrl = controle(m.pole, m.sous_pole);
    const valide = ctrl && (p.role === "admin" || !mien);
    const j = ecartJours(m.fin, auj);
    const enCours = ["avance", "rythme", "retard", "depassee"].includes(e);
    const inactif = enCours ? Math.floor((Date.now() - new Date(m.updated_at).getTime()) / JOUR) : 0;
    const att = Math.round(attendu(m));
    if (mien) {
      if (e === "depassee") out.push({ pour: "moi", niv: "depassee", m, texte: `Échéance dépassée ${dansJ(m.fin)} : ${m.progression} % réalisé.` });
      else if (e === "retard") out.push({ pour: "moi", niv: "retard", m, texte: `En retard sur le rythme : ${m.progression} % réalisé pour ${att} % attendu.` });
      else if (enCours && j <= par.jours_alerte) out.push({ pour: "moi", niv: "rythme", m, texte: `Échéance ${dansJ(m.fin)} : il reste ${100 - m.progression} % à réaliser.` });
      if (enCours && inactif >= par.jours_inactif) out.push({ pour: "moi", niv: "a_venir", m, texte: `Aucune mise à jour depuis ${inactif} jours. Indiquez où vous en êtes.` });
    }
    if (ctrl) {
      if (e === "a_valider" && valide) out.push({ pour: "perimetre", niv: "a_valider", m, texte: `Déclarée terminée par ${equipe.map(nomDe).join(", ") || "son équipe"} : à vérifier et valider.` });
      if (!mien && e === "depassee") out.push({ pour: "perimetre", niv: "depassee", m, texte: `Échéance dépassée ${dansJ(m.fin)} : ${m.progression} % réalisé.` });
      else if (!mien && e === "retard") out.push({ pour: "perimetre", niv: "retard", m, texte: `En retard sur le rythme : ${m.progression} % réalisé pour ${att} % attendu.` });
      if (!mien && enCours && inactif >= par.jours_inactif) out.push({ pour: "perimetre", niv: "a_venir", m, texte: `Aucune mise à jour depuis ${inactif} jours.` });
      if (e !== "validee" && !equipe.length) out.push({ pour: "perimetre", niv: "a_venir", m, texte: "Personne n'est assigné à cette mission." });
    }
  }
  const ordre: Record<string, number> = { depassee: 0, retard: 1, a_valider: 2, rythme: 3, a_venir: 4 };
  return out.sort((a, b) => ordre[a.niv] - ordre[b.niv] || a.m.fin.localeCompare(b.m.fin));
}

// ---------- e-mail ----------
const NIVEAUX: Record<string, { nom: string; c: string; fond: string }> = {
  depassee: { nom: "Échéance dépassée", c: "#cf3a3a", fond: "#f8dcdc" },
  retard: { nom: "En retard", c: "#b8730f", fond: "#faead0" },
  a_valider: { nom: "À valider", c: "#7850d4", fond: "#e8e0f9" },
  rythme: { nom: "Échéance proche", c: "#2c6be0", fond: "#dae6fb" },
  a_venir: { nom: "À surveiller", c: "#5b6478", fond: "#e4e8ef" },
};
function construireEmail(p: Profil, alertes: Alerte[], par: Params, essai: boolean) {
  const n = alertes.length;
  const sujet = n ? `Le Desk · ${n} point${n > 1 ? "s" : ""} d'attention aujourd'hui` : "Le Desk · aucune alerte aujourd'hui";
  const bloc = (titre: string, liste: Alerte[]) => !liste.length ? "" : `
    <tr><td style="padding:18px 28px 6px;font:600 15px Arial,sans-serif;color:#14264a">${titre}</td></tr>
    ${liste.map((a) => { const v = NIVEAUX[a.niv]; return `
    <tr><td style="padding:6px 28px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e3e7ee;border-left:4px solid ${v.c};border-radius:8px">
        <tr><td style="padding:10px 14px;font:14px/1.5 Arial,sans-serif;color:#14264a">
          <span style="display:inline-block;background:${v.fond};color:${v.c};font-weight:700;font-size:12px;border-radius:99px;padding:1px 9px">${v.nom}</span>
          <span style="color:#76829d;font-size:12px"> &nbsp;${esc(a.m.pole)} · échéance ${fmtDate(a.m.fin)}</span><br>
          <strong>${esc(a.m.titre)}</strong><br><span style="color:#4a5878">${esc(a.texte)}</span>
        </td></tr></table></td></tr>`; }).join("")}`;
  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#f4f5f8">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f5f8;padding:24px 0"><tr><td align="center">
  <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e3e7ee">
    <tr><td style="background:#152f5a;padding:22px 28px;font:700 20px Arial,sans-serif;color:#ffffff">Le Desk
      <span style="display:block;font:12px Georgia,serif;letter-spacing:3px;color:#b9c6e0;margin-top:4px">${esc(par.nom_asso || "AUDENCIA FINANCE").toUpperCase()}</span></td></tr>
    ${essai ? `<tr><td style="padding:12px 28px;background:#dae6fb;font:13px Arial,sans-serif;color:#1a3f8f">E-mail d'essai : voici le récapitulatif que vous recevriez aujourd'hui.</td></tr>` : ""}
    <tr><td style="padding:24px 28px 4px;font:15px/1.6 Arial,sans-serif;color:#14264a">Bonjour ${esc(p.prenom)},<br>
      ${n ? `voici ${n > 1 ? `les ${n} points` : "le point"} d'attention du jour sur le Desk.` : "aucune alerte ne vous concerne aujourd'hui. Bonne journée !"}</td></tr>
    ${bloc("Vos missions", alertes.filter((a) => a.pour === "moi"))}
    ${bloc(p.role === "admin" ? "L'association" : "Votre périmètre", alertes.filter((a) => a.pour === "perimetre"))}
    <tr><td style="padding:22px 28px 26px"><a href="${SITE}#alertes" style="display:inline-block;background:#152f5a;color:#ffffff;text-decoration:none;font:600 14px Arial,sans-serif;padding:11px 20px;border-radius:10px">Ouvrir le Desk</a></td></tr>
    <tr><td style="padding:16px 28px;border-top:1px solid #e3e7ee;font:12px/1.5 Arial,sans-serif;color:#76829d">Vous recevez ce récapitulatif parce que vous êtes membre du Desk d'${esc(par.nom_asso || "Audencia Finance")}. Pour ne plus le recevoir : Le Desk, Mon profil, Alertes par e-mail.</td></tr>
  </table></td></tr></table></body></html>`;
  const texte = [`Bonjour ${p.prenom},`, "", n ? `Points d'attention du jour (${n}) :` : "Aucune alerte aujourd'hui.",
    ...alertes.map((a) => `- [${NIVEAUX[a.niv].nom}] ${a.m.titre} (${a.m.pole}) : ${a.texte}`), "", `Ouvrir le Desk : ${SITE}#alertes`,
    "", "Pour ne plus recevoir ce récapitulatif : Le Desk, Mon profil, Alertes par e-mail."].join("\n");
  return { sujet, html, texte };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return reponse({ erreur: "Méthode non autorisée." }, 405);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
  let corps: { mode?: string } = {};
  try { corps = await req.json(); } catch { /* corps vide */ }
  const mode = corps.mode || "apercu";

  // Qui appelle : la tâche programmée (clé partagée) ou un administrateur connecté
  let appelant: Profil | null = null;
  if (mode === "quotidien") {
    const { data: conf } = await admin.from("alertes_config").select("cle").eq("id", 1).maybeSingle();
    if (!conf || req.headers.get("x-cle-cron") !== conf.cle) return reponse({ erreur: "Accès refusé." }, 403);
  } else {
    const jeton = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = jeton ? await admin.auth.getUser(jeton) : { data: null };
    if (!u?.user) return reponse({ erreur: "Connexion requise." }, 401);
    const { data: moi } = await admin.from("profils").select("*").eq("id", u.user.id).maybeSingle();
    if (!moi || !moi.actif || moi.role !== "admin") return reponse({ erreur: "Réservé aux administrateurs." }, 403);
    appelant = moi as Profil;
    if (!["apercu", "essai", "manuel"].includes(mode)) return reponse({ erreur: "Mode inconnu." }, 400);
  }

  const t = paris();
  const [{ data: par }, { data: profils }, { data: missions }] = await Promise.all([
    admin.from("parametres").select("*").eq("id", 1).maybeSingle(),
    admin.from("profils").select("*"),
    admin.from("missions").select("*, mission_membres(profil_id)"),
  ]);
  if (!par || !profils || !missions) return reponse({ erreur: "Lecture des données impossible." }, 500);
  if (mode === "quotidien" && (!par.alertes_email_actif || t.heure !== 8)) return reponse({ ignore: true, heure: t.heure, actif: par.alertes_email_actif });

  const noms = new Map((profils as Profil[]).map((p) => [p.id, `${p.prenom} ${p.nom}`.trim()]));
  const nomDe = (id: string) => noms.get(id) || "Ancien membre";
  const calc = (p: Profil) => calculerAlertes(p, missions as Mission[], par as Params, nomDe, t.iso, t.maintenant);

  if (mode === "apercu") {
    const liste = (profils as Profil[]).filter((p) => p.actif).map((p) => ({ p, n: calc(p).length }));
    return reponse({
      destinataires: liste.filter((x) => x.n && x.p.alertes_email).length,
      desabonnes: liste.filter((x) => x.n && !x.p.alertes_email).length,
      sans_alerte: liste.filter((x) => !x.n).length,
      alertes: liste.reduce((s, x) => s + (x.p.alertes_email ? x.n : 0), 0),
      actif: par.alertes_email_actif,
      configure: !!(Deno.env.get("GMAIL_USER") && Deno.env.get("GMAIL_APP_PASSWORD")),
    });
  }

  const user = (Deno.env.get("GMAIL_USER") || "").trim();
  const pass = (Deno.env.get("GMAIL_APP_PASSWORD") || "").replace(/\s+/g, "");
  if (!user || !pass) return reponse({ erreur: "Les secrets GMAIL_USER et GMAIL_APP_PASSWORD ne sont pas configurés." }, 500);
  const transport = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
  const expediteur = `"Le Desk · ${String(par.nom_asso || "Audencia Finance").replace(/"/g, "")}" <${user}>`;
  const journal = (profil_id: string, nb: number, statut: string, erreur: string | null = null) =>
    admin.from("alertes_envois").insert({ profil_id, jour: t.iso, mode: mode === "essai" ? "essai" : mode, nb, statut, erreur });

  if (mode === "essai") {
    const al = calc(appelant!);
    const m = construireEmail(appelant!, al, par as Params, true);
    try {
      await transport.sendMail({ from: expediteur, to: appelant!.email, subject: "[Essai] " + m.sujet, html: m.html, text: m.texte });
      await journal(appelant!.id, al.length, "envoye");
      return reponse({ envoye: 1, a: appelant!.email, alertes: al.length });
    } catch (e) {
      const msg = (e as Error).message || String(e);
      await journal(appelant!.id, al.length, "erreur", msg.slice(0, 500));
      return reponse({ erreur: /Invalid login|Username and Password|535/i.test(msg) ? "Gmail refuse la connexion : vérifiez GMAIL_USER et le mot de passe d'application." : "Envoi impossible : " + msg }, 502);
    }
  }

  // quotidien ou manuel : une fois par jour et par personne
  const { data: deja } = await admin.from("alertes_envois").select("profil_id").eq("jour", t.iso).eq("statut", "envoye").in("mode", ["quotidien", "manuel"]);
  const dejaEnvoye = new Set((deja || []).map((x) => x.profil_id));
  let envoyes = 0, erreurs = 0, ignores = 0;
  for (const p of profils as Profil[]) {
    if (!p.actif || !p.alertes_email || dejaEnvoye.has(p.id)) { ignores++; continue; }
    const al = calc(p);
    if (!al.length) { ignores++; continue; }
    const m = construireEmail(p, al, par as Params, false);
    try {
      await transport.sendMail({ from: expediteur, to: p.email, subject: m.sujet, html: m.html, text: m.texte });
      await journal(p.id, al.length, "envoye"); envoyes++;
    } catch (e) {
      await journal(p.id, al.length, "erreur", ((e as Error).message || String(e)).slice(0, 500)); erreurs++;
    }
  }
  return reponse({ envoyes, erreurs, ignores });
});

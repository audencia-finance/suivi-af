// Le Desk — récapitulatif hebdomadaire par e-mail, envoyé par le compte Gmail de l'association.
// Modes :
//   quotidien : appelé par la tâche programmée (en-tête x-cle-cron) ; n'envoie que le vendredi à 17 h,
//               heure de Paris, si l'envoi automatique est activé ; une fois par jour et par personne
//   apercu    : administrateur ; compte les destinataires sans rien envoyer
//   essai     : administrateur ; envoie à l'appelant son propre récapitulatif (bandeau « e-mail de test »)
//   manuel    : administrateur ; envoie tout de suite le récapitulatif (sans doublon le même jour)
// Contenu : les missions en cours de la personne, avec leur statut (En retard / Dans les temps),
// le pôle, l'échéance et l'avancement réalisé face à l'avancement attendu.
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.16";

const SITE = "https://audencia-finance.github.io/suivi-af/";
const LOGO = SITE + "logo-af-blanc.png";   // emblème AF en blanc, pour le bandeau
const FOND = SITE + "email-fond.jpg";      // photo du bandeau (déjà teintée bleu marine), 1200 × 640 px
const MARINE = "#0F2647";
const ENVOI = { jour: "Fri", heure: 17 };     // vendredi, 17 h (heure de Paris)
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
type Ligne = { statut: "retard" | "depassee" | "temps"; m: Mission; texte: string };

// Missions en cours (commencées, non terminées) auxquelles la personne est assignée
function missionsEnCours(p: Profil, missions: Mission[], par: Params, auj: string, maintenant: number): Ligne[] {
  const attendu = (m: Mission) => {
    const s = d0(m.debut), e = d0(m.fin) + JOUR;
    if (maintenant <= s) return 0;
    if (maintenant >= e) return 100;
    return ((maintenant - s) / (e - s)) * 100;
  };
  const out: Ligne[] = [];
  for (const m of missions) {
    if (m.statut !== "en_cours" || !(m.mission_membres || []).some((x) => x.profil_id === p.id)) continue;
    if (maintenant < d0(m.debut)) continue;                       // pas encore commencée
    const att = Math.round(attendu(m));
    const depassee = maintenant >= d0(m.fin) + JOUR;
    const retard = m.progression - attendu(m) < -par.tolerance;
    const inactif = Math.floor((Date.now() - new Date(m.updated_at).getTime()) / JOUR);
    let texte = depassee
      ? `Échéance dépassée depuis ${-ecartJours(m.fin, auj)} jour${-ecartJours(m.fin, auj) > 1 ? "s" : ""} : ${m.progression} % réalisé.`
      : `${m.progression} % réalisé · ${att} % attendu à ce jour.`;
    if (inactif >= par.jours_inactif) texte += ` Pas de mise à jour depuis ${inactif} jours.`;
    out.push({ statut: depassee ? "depassee" : retard ? "retard" : "temps", m, texte });
  }
  const ordre = { depassee: 0, retard: 1, temps: 2 };
  return out.sort((a, b) => ordre[a.statut] - ordre[b.statut] || a.m.fin.localeCompare(b.m.fin));
}

// ---------- e-mail ----------
const STATUTS: Record<string, { nom: string; c: string; fond: string }> = {
  depassee: { nom: "En retard", c: "#b42318", fond: "#fde4e1" },
  retard: { nom: "En retard", c: "#b8730f", fond: "#faead0" },
  temps: { nom: "Dans les temps", c: "#1b7a4b", fond: "#d9f2e4" },
};
function construireEmail(p: Profil, lignes: Ligne[], par: Params, essai: boolean) {
  const asso = String(par.nom_asso || "Audencia Finance");
  const sujet = `[${asso}] Récap' de la semaine — Avancement de tes missions sur le Desk`;
  const resume = `${lignes.length} mission${lignes.length > 1 ? "s" : ""} en cours${lignes.some((l) => l.statut !== "temps") ? `, dont ${lignes.filter((l) => l.statut !== "temps").length} en retard` : ", toutes dans les temps"} : le point de la semaine sur le Desk.`;
  const police = "Arial,Helvetica,sans-serif";
  // Cadre fin aux couleurs du statut, avec une ombre grise décalée en haut à droite (sans barre latérale)
  const cartes = lignes.map((l) => { const v = STATUTS[l.statut]; return `
          <tr><td style="padding:10px 0 6px">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td bgcolor="#e4e8ef" style="background:#e4e8ef;padding:6px 6px 0 0">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 0 -6px;border:1px solid ${v.c};background:#ffffff;box-shadow:6px -6px 0 #e4e8ef">
                <tr><td style="padding:16px 18px;font:14px/1.6 ${police};color:#14264a">
                  <span style="display:inline-block;background:${v.fond};color:${v.c};font-weight:700;font-size:12px;border-radius:99px;padding:1px 10px">${v.nom}</span>
                  <span style="color:#76829d;font-size:12px">&nbsp; ${esc(l.m.pole)} · échéance ${fmtDate(l.m.fin)}</span><br>
                  <strong style="display:inline-block;margin-top:6px;font-size:15px">${esc(l.m.titre)}</strong><br><span style="color:#4a5878">${esc(l.texte)}</span>
                </td></tr></table>
            </td></tr></table></td></tr>`; }).join("");
  const bouton = (fond: string, texte: string) => `<a href="${SITE}" style="display:inline-block;background:${fond};color:${texte};text-decoration:none;font:700 14px ${police};padding:12px 26px;border-radius:99px">Ouvrir le Desk</a>`;
  const html = `<!doctype html><html lang="fr" xmlns:v="urn:schemas-microsoft-com:vml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(sujet)}</title></head>
<body style="margin:0;padding:0;background:#dde3ec">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#dde3ec">${esc(resume)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#dde3ec"><tr><td align="center" style="padding:0 12px">
  <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%">

    <!-- Pré-header -->
    <tr><td style="padding:18px 4px 14px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
        <td style="font:12px/1.4 ${police};color:#4a5878">Récap' de la semaine : l'avancement de tes missions sur le Desk</td>
        <td align="right" style="font:12px/1.4 ${police};white-space:nowrap"><a href="${SITE}" style="color:#4a5878">Voir sur le Desk</a></td>
      </tr></table>
    </td></tr>

    ${essai ? `<tr><td style="padding:11px 24px;background:#dae6fb;font:13px/1.5 ${police};color:#1a3f8f;border-radius:10px 10px 0 0">E-mail de test : voici l'aperçu du récapitulatif automatique envoyé chaque fin de semaine.</td></tr>` : ""}

    <!-- Bandeau photo : logo AF, titre, bouton -->
    <tr><td background="${FOND}" bgcolor="${MARINE}" valign="middle" style="background:${MARINE} url('${FOND}') center / cover no-repeat;${essai ? "" : "border-radius:10px 10px 0 0;"}text-align:center">
      <!--[if gte mso 9]><v:rect xmlns:v="urn:schemas-microsoft-com:vml" fill="true" stroke="false" style="width:600px;height:330px"><v:fill type="frame" src="${FOND}" color="${MARINE}" /><v:textbox inset="0,0,0,0"><![endif]-->
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:38px 32px 40px">
        <table role="presentation" cellspacing="0" cellpadding="0"><tr>
          <td style="padding-right:12px;vertical-align:middle"><img src="${LOGO}" width="52" height="44" alt="Audencia Finance" style="display:block;height:44px;width:auto;border:0"></td>
          <td style="vertical-align:middle;border-left:1px solid rgba(255,255,255,0.4);padding-left:12px;text-align:left">
            <span style="display:block;font:700 19px/1.2 ${police};color:#ffffff">Le Desk</span>
            <span style="display:block;font:10px/1.5 Georgia,'Times New Roman',serif;letter-spacing:3px;color:#dfe6f3">${esc(asso.toUpperCase())}</span>
          </td></tr></table>
        <h1 style="margin:30px 0 10px;font:700 30px/1.2 ${police};color:#ffffff">Bonjour ${esc(p.prenom)} !</h1>
        <p style="margin:0 auto 26px;max-width:440px;font:italic 18px/1.5 Georgia,'Times New Roman',serif;color:#e8eef8">La semaine touche à sa fin : voici le point d'avancement automatique de tes missions en cours sur le Desk.</p>
        ${bouton("#7fe3b4", MARINE)}
      </td></tr></table>
      <!--[if gte mso 9]></v:textbox></v:rect><![endif]-->
    </td></tr>

    <!-- Corps -->
    <tr><td style="background:#ffffff;padding:28px 32px 30px;border-radius:0 0 10px 10px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <tr><td style="padding:0 0 8px;font:700 16px ${police};color:#14264a">Tes missions</td></tr>
        ${cartes || `<tr><td style="padding:6px 0;font:14px/1.5 ${police};color:#4a5878">Aucune mission en cours pour le moment.</td></tr>`}
        <tr><td style="padding:24px 0 0;font:15px/1.6 ${police};color:#14264a">Bon week-end et à la semaine prochaine,<br>
          La bise AF <span style="color:${MARINE};font-size:16px">&#10084;&#65038;</span></td></tr>
      </table>
    </td></tr>

    <!-- Pied de page -->
    <tr><td align="center" style="padding:22px 16px 30px;font:12px/1.6 ${police};color:#4a5878">
      Cet e-mail a été envoyé à ${esc(p.email)}, membre du Desk d'${esc(asso)}.<br>
      Pour ne plus recevoir ce récapitulatif hebdomadaire : <a href="${SITE}#profil" style="color:#4a5878">Le Desk &gt; Mon profil &gt; Alertes par e-mail</a>.<br>
      <span style="color:#76829d">${esc(asso)} · Le Desk</span>
    </td></tr>
  </table></td></tr></table></body></html>`;
  const texte = [
    ...(essai ? ["E-mail de test : voici l'aperçu du récapitulatif automatique envoyé chaque fin de semaine.", ""] : []),
    `Bonjour ${p.prenom} !`, "",
    "La semaine touche à sa fin : voici le point d'avancement automatique de tes missions en cours sur le Desk.", "",
    "Tes missions :",
    ...(lignes.length ? lignes.map((l) => `- [${STATUTS[l.statut].nom}] ${l.m.titre} (${l.m.pole}, échéance ${fmtDate(l.m.fin)}) : ${l.texte}`) : ["Aucune mission en cours pour le moment."]),
    "", `Ouvrir le Desk : ${SITE}`, "", "Bon week-end et à la semaine prochaine,", "La bise AF", "",
    `Cet e-mail a été envoyé à ${p.email}, membre du Desk d'${asso}. Pour ne plus recevoir ce récapitulatif hebdomadaire : Le Desk > Mon profil > Alertes par e-mail.`,
  ].join("\n");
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
  if (mode === "quotidien" && (!par.alertes_email_actif || t.semaine !== ENVOI.jour || t.heure !== ENVOI.heure)) return reponse({ ignore: true, jour: t.semaine, heure: t.heure, actif: par.alertes_email_actif });

  const calc = (p: Profil) => missionsEnCours(p, missions as Mission[], par as Params, t.iso, t.maintenant);

  if (mode === "apercu") {
    const liste = (profils as Profil[]).filter((p) => p.actif).map((p) => ({ p, n: calc(p).length }));
    return reponse({
      destinataires: liste.filter((x) => x.n && x.p.alertes_email).length,
      desabonnes: liste.filter((x) => x.n && !x.p.alertes_email).length,
      sans_alerte: liste.filter((x) => !x.n).length,
      missions: liste.reduce((s, x) => s + (x.p.alertes_email ? x.n : 0), 0),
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
      await transport.sendMail({ from: expediteur, to: appelant!.email, subject: "[Test] " + m.sujet, html: m.html, text: m.texte });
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

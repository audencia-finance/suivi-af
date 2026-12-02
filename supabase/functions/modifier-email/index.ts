// Change l'adresse e-mail de connexion du membre connecté, sans e-mail de confirmation
// (le projet n'a pas de service d'envoi d'e-mails). Le membre ne peut modifier que la sienne.
// Déployée avec verify_jwt = false : le jeton de l'appelant est vérifié ici.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reponse = (corps: unknown, statut = 200) =>
  new Response(JSON.stringify(corps), { status: statut, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return reponse({ erreur: "Méthode non autorisée." }, 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const jeton = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jeton) return reponse({ erreur: "Connexion requise." }, 401);
  const { data: appelant, error: errAppelant } = await admin.auth.getUser(jeton);
  if (errAppelant || !appelant?.user) return reponse({ erreur: "Session expirée : reconnectez-vous." }, 401);
  const uid = appelant.user.id;

  const { data: moi } = await admin.from("profils").select("email, actif").eq("id", uid).maybeSingle();
  if (!moi || !moi.actif) return reponse({ erreur: "Compte inactif." }, 403);

  let corps: { email?: string } = {};
  try { corps = await req.json(); } catch { /* corps vide */ }
  const email = String(corps.email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) return reponse({ erreur: "Adresse e-mail invalide." }, 400);
  if (email === moi.email) return reponse({ erreur: "C'est déjà votre adresse." }, 400);

  const { data: pris } = await admin.from("profils").select("id").eq("email", email).maybeSingle();
  if (pris) return reponse({ erreur: "Cette adresse est déjà utilisée par un autre compte." }, 409);

  const { error } = await admin.auth.admin.updateUserById(uid, { email, email_confirm: true });
  if (error) return reponse({ erreur: /already|registered|exists/i.test(error.message) ? "Cette adresse est déjà utilisée par un autre compte." : error.message }, 400);

  const maj = await admin.from("profils").update({ email }).eq("id", uid);
  if (maj.error) {
    // Retour à l'ancienne adresse pour garder le compte et le profil cohérents
    await admin.auth.admin.updateUserById(uid, { email: moi.email, email_confirm: true });
    return reponse({ erreur: "Mise à jour impossible : " + maj.error.message }, 500);
  }
  return reponse({ email });
});

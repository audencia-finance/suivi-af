// Génère un lien de réinitialisation du mot de passe pour un membre, sans envoyer d'e-mail.
// Réservé aux administrateurs actifs : l'administrateur transmet lui-même le lien au membre.
// Déployée avec verify_jwt = false : le jeton de l'appelant est vérifié ici (compatible avec les nouvelles clés de signature).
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

  const url = Deno.env.get("SUPABASE_URL")!;
  const cle = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(url, cle, { auth: { persistSession: false, autoRefreshToken: false } });

  // 1. Qui appelle ?
  const jeton = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jeton) return reponse({ erreur: "Connexion requise." }, 401);
  const { data: appelant, error: errAppelant } = await admin.auth.getUser(jeton);
  if (errAppelant || !appelant?.user) return reponse({ erreur: "Session expirée : reconnectez-vous." }, 401);

  // 2. Est-ce un administrateur actif ?
  const { data: moi } = await admin.from("profils").select("role, actif").eq("id", appelant.user.id).maybeSingle();
  if (!moi || moi.role !== "admin" || !moi.actif) return reponse({ erreur: "Réservé aux administrateurs." }, 403);

  // 3. Le membre visé
  let corps: { profil_id?: string; redirect_to?: string } = {};
  try { corps = await req.json(); } catch { /* corps vide */ }
  if (!corps.profil_id) return reponse({ erreur: "Membre manquant." }, 400);
  const { data: cible } = await admin.from("profils").select("email, actif").eq("id", corps.profil_id).maybeSingle();
  if (!cible) return reponse({ erreur: "Membre introuvable." }, 404);
  if (!cible.actif) return reponse({ erreur: "Ce compte est désactivé : réactivez-le d'abord." }, 400);

  // 4. Lien à usage unique (redirect_to doit figurer dans les Redirect URLs du projet, sinon Supabase prend la Site URL)
  const { data, error } = await admin.auth.admin.generateLink({
    type: "recovery",
    email: cible.email,
    options: corps.redirect_to ? { redirectTo: corps.redirect_to } : undefined,
  });
  if (error || !data?.properties?.action_link) return reponse({ erreur: error?.message || "Lien impossible à créer." }, 500);
  return reponse({ lien: data.properties.action_link, email: cible.email });
});

// Connexion avec un compte WCA (worldcubeassociation.org).
// Échange le code OAuth contre l'identité WCA, crée le compte s'il n'existe pas,
// puis renvoie un jeton de connexion à usage unique à l'application.
// Secrets à définir dans Supabase : WCA_CLIENT_ID, WCA_CLIENT_SECRET.
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const WCA = "https://www.worldcubeassociation.org";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { code, redirect_uri } = await req.json();
    if (typeof code !== "string" || typeof redirect_uri !== "string") return json({ error: "Requête invalide" }, 400);

    const tok = await fetch(`${WCA}/oauth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri,
        client_id: Deno.env.get("WCA_CLIENT_ID") ?? "",
        client_secret: Deno.env.get("WCA_CLIENT_SECRET") ?? "",
      }),
    });
    if (!tok.ok) return json({ error: `WCA a refusé le code (${tok.status})` }, 400);
    const { access_token } = await tok.json();

    const meRes = await fetch(`${WCA}/api/v0/me`, { headers: { Authorization: `Bearer ${access_token}` } });
    if (!meRes.ok) return json({ error: `Profil WCA illisible (${meRes.status})` }, 400);
    const { me } = await meRes.json();
    if (!me?.id) return json({ error: "Profil WCA vide" }, 400);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    // Adresse interne, jamais utilisée pour envoyer des e-mails.
    const email = `wca-${me.id}@wca-login.example.com`;
    const meta = { provider_wca: true, wca_user_id: me.id, wca_id: me.wca_id ?? null, name: me.name ?? null };

    const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: meta });
    if (created.error && !/already|registered|exists/i.test(created.error.message)) throw created.error;

    const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
    if (error) throw error;
    if (!created.data?.user && data.user) await admin.auth.admin.updateUserById(data.user.id, { user_metadata: meta });

    return json({ token_hash: data.properties.hashed_token, name: me.name, wca_id: me.wca_id });
  } catch (e) {
    return json({ error: String((e as Error)?.message ?? e) }, 500);
  }
});

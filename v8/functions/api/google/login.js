// Panel sign-in with Google, step 1: send the visitor to Google to choose an account.
// We ask only who they are (name, address, picture): no access to mail, files or anything else in the account.
import { missing, b64url } from "../../_lib/panel.js";

export async function onRequestGet({ request, env }) {
  const lack = missing(env);
  if (lack.length) {
    console.error("google sign-in: not set: " + lack.join(", "));
    return new Response(null, { status: 302, headers: { Location: "/admin/?google=setup&missing=" + lack.join(",") } });
  }
  const once = b64url(crypto.getRandomValues(new Uint8Array(24)));   // ties Google's answer to this browser and this attempt
  const q = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID.trim(), redirect_uri: `https://${new URL(request.url).host}/api/google/callback`,
    response_type: "id_token", response_mode: "form_post", scope: "openid email profile",
    state: once, nonce: once, prompt: "select_account", hl: "iw"
  });
  return new Response(null, { status: 302, headers: {
    Location: "https://accounts.google.com/o/oauth2/v2/auth?" + q,
    "Cache-Control": "no-store",
    // SameSite=None: Google answers with a POST from its own site, and the cookie has to come along
    "Set-Cookie": `__Host-panel-once=${once}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=600`
  } });
}

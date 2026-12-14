// Admin sign-in, step 1 (Cloudflare Pages function): send the editor to GitHub to approve access.
// Needs GITHUB_CLIENT_ID in the Cloudflare Pages project's variables (see ADMIN.md).
export async function onRequestGet({ request, env }) {
  const id = env.GITHUB_CLIENT_ID;
  if (!id) return new Response("GITHUB_CLIENT_ID is not set", { status: 500 });
  const host = new URL(request.url).host;
  const state = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
  const q = new URLSearchParams({ client_id: id, redirect_uri: `https://${host}/api/callback`, scope: "public_repo", state });
  return new Response(null, { status: 302, headers: {
    Location: "https://github.com/login/oauth/authorize?" + q,
    "Set-Cookie": `decap_state=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`
  } });
}

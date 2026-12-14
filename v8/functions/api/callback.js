// Admin sign-in, step 2 (Cloudflare Pages function): GitHub sends the editor back here with a code;
// we swap it for a token and hand it to the admin window (only to this site's own origin).
// Needs GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in the Cloudflare Pages project's variables.
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code"), state = url.searchParams.get("state");
  const cookie = (request.headers.get("Cookie") || "").split(/;\s*/).find(c => c.startsWith("decap_state="));
  const saved = cookie ? cookie.slice("decap_state=".length) : "";

  let status = "error", payload = { error: "sign-in failed" };
  if (code && state && saved && state === saved) {
    try {
      const r = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "ruth-admin" },
        body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code })
      });
      const data = await r.json();
      if (data.access_token) { status = "success"; payload = { token: data.access_token, provider: "github" }; }
      else payload = { error: data.error_description || data.error || "no token" };
    } catch (e) { payload = { error: "could not reach GitHub" }; }
  }

  const msg = JSON.stringify(`authorization:github:${status}:${JSON.stringify(payload)}`).replace(/</g, "\\u003c");
  const html = `<!doctype html><meta charset="utf-8"><title>מתחברת…</title><script>
(function () {
  var msg = ${msg};
  function receive(e) {
    if (e.origin !== location.origin) return;
    window.opener.postMessage(msg, e.origin);
    window.removeEventListener("message", receive);
    setTimeout(function () { window.close(); }, 100);
  }
  window.addEventListener("message", receive, false);
  if (window.opener) window.opener.postMessage("authorizing:github", location.origin);
})();
</script>`;
  return new Response(html, { headers: {
    "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store",
    "Set-Cookie": "decap_state=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0"
  } });
}

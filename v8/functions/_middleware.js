// TEST BRANCH ONLY, never merge. Fakes Google and GitHub so the sign-in and the panel can be tried with no real account and no real key.
const EMAIL = "ruth.test@gmail.com", REPO = "/repos/mirideutsch2-cloud/ruth-soffer-landing";
const real = globalThis.fetch.bind(globalThis);
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const enc = o => b64(new TextEncoder().encode(JSON.stringify(o)));
const j = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const hex = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
const FILES = { works: "content/works.json", site: "content/site.json" };
const PHOTOS = ["b1","b2","b3","b4","b5","l1","l2","l3","l4","l5","w1","w2","w3","w4","w5","w6","w7","w8"].map(n => `assets/uploads/${n}.jpg`);

export async function onRequest(ctx) {
  const { request, env } = ctx, url = new URL(request.url), t = url.searchParams;
  env.GOOGLE_CLIENT_ID = "test-client"; env.PANEL_EMAILS = "RuthTest@gmail.com, miri@example.com"; env.PANEL_GITHUB_TOKEN = "fake-key-for-tests";
  if (request.headers.get("x-test-unset")) env[request.headers.get("x-test-unset")] = "";
  if (request.headers.get("x-test-emails")) env.PANEL_EMAILS = request.headers.get("x-test-emails");
  const cookie = n => ((request.headers.get("Cookie") || "").split(/;\s*/).find(c => c.startsWith(n + "=")) || "").slice(n.length + 1);
  const file = async p => (await env.ASSETS.fetch(new URL("/" + p, url))).arrayBuffer();

  globalThis.fetch = async (u, init = {}) => {
    u = new URL(typeof u === "string" ? u : u.url);
    if (u.host === "www.googleapis.com") return j({ keys: [JSON.parse(atob(cookie("test-jwk")))] });
    if (u.host !== "api.github.com") return real(u, init);
    if (init.headers.Authorization !== "Bearer fake-key-for-tests") return j({ message: "Bad credentials" }, 401);
    if (request.headers.get("x-test-dead-key")) return j({ message: "Bad credentials" }, 401);
    const p = decodeURIComponent(u.pathname).slice(REPO.length), m = init.method || "GET";
    if (u.pathname === REPO) return j({ owner: { login: "mirideutsch2-cloud" }, permissions: { push: true } });
    if (p.startsWith("/branches/")) return j({ commit: { sha: await hex("head") } });
    if (p === "/commits") return j([{ commit: { author: { name: "בדיקה", date: "2026-12-24T09:00:00Z" } } }]);
    if (m === "GET" && p.startsWith("/git/trees/main:v8/content")) return j({ tree: await Promise.all(Object.values(FILES).map(async f => ({ type: "blob", path: f.split("/")[1], sha: await hex(f), size: 1 }))) });
    if (m === "GET" && p.startsWith("/git/trees/main:v8/assets/uploads")) return j({ tree: await Promise.all(PHOTOS.map(async f => ({ type: "blob", path: f.split("/")[2], sha: await hex(f), size: 1 }))) });
    if (m === "GET" && p.startsWith("/git/blobs/")) for (const f of [...Object.values(FILES), ...PHOTOS]) if (p.endsWith(await hex(f))) { const b = new Uint8Array(await file(f)); let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return j({ content: btoa(s) }); }
    if (m === "POST" && p === "/git/blobs") return j({ sha: await hex(await new Response(init.body).text()) }, 201);
    if (m === "POST" && p === "/git/trees") return j({ sha: await hex(await new Response(init.body).text()) }, 201);
    if (m === "POST" && p === "/git/commits") return j({ sha: await hex(init.body), echo: JSON.parse(init.body) }, 201);
    if (p.startsWith("/compare/")) {
      const names = JSON.parse(request.headers.get("x-test-files") || '["v8/content/site.json"]');
      return j({ status: request.headers.get("x-test-status") || "ahead", files: names.map(n => typeof n === "string" ? { filename: n } : n) });
    }
    if (m === "PATCH" && p === "/git/refs/heads/main") return j({ ref: "refs/heads/main", echo: JSON.parse(init.body) });
    return j({ message: "Not Found (fake) " + m + " " + p }, 404);
  };

  if (url.pathname === "/api/google/login" && !t.has("real")) {
    const r = await ctx.next(), to = new URL(r.headers.get("Location"), url);
    if (to.host !== "accounts.google.com") return r;
    const q = to.searchParams, k = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
    const jwk = { ...(await crypto.subtle.exportKey("jwk", k.publicKey)), kid: "t" };
    const who = { iss: "https://accounts.google.com", aud: q.get("client_id"), exp: Date.now() / 1000 + 600, nonce: q.get("nonce"), email: EMAIL, email_verified: true, name: "רות (בדיקה)", picture: "", ...JSON.parse(t.get("claims") || "{}") };
    const body = enc({ alg: t.get("alg") || "RS256", kid: "t" }) + "." + enc(who);
    let sig = b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", k.privateKey, new TextEncoder().encode(body)));
    if (t.has("badsig")) sig = "AAAA" + sig.slice(4);
    const html = `<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><title>גוגל מדומה</title><h1>מסך בדיקה במקום גוגל</h1>
      <form method="post" action="/api/google/callback"><input type="hidden" name="state" value="${q.get("state")}"><input type="hidden" name="id_token" value="${body}.${sig}"><button>להמשיך בתור ${who.email}</button></form>
      <form method="post" action="/api/google/callback"><input type="hidden" name="state" value="${q.get("state")}"><input type="hidden" name="error" value="access_denied"><button>לבטל</button></form>`;
    const h = new Headers({ "Content-Type": "text/html; charset=utf-8" });
    h.append("Set-Cookie", r.headers.get("Set-Cookie")); h.append("Set-Cookie", `test-jwk=${btoa(JSON.stringify(jwk))}; Path=/; Secure; SameSite=None`);
    return new Response(html, { headers: h });
  }
  return ctx.next();
}

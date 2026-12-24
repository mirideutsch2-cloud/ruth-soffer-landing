// Shared by the admin panel's Google sign-in (functions/api/google) and its door to GitHub (functions/api/gh).
// Needs three variables in the Cloudflare Pages project (see ADMIN.md). None of them ever reaches the browser or this repo:
//   GOOGLE_CLIENT_ID     the Google sign-in app
//   PANEL_EMAILS         the Google addresses that may enter, separated by commas. The only list there is.
//   PANEL_GITHUB_TOKEN   a GitHub key that can write to this one repo (Secret)
export const REPO = "mirideutsch2-cloud/ruth-soffer-landing";   // keep the same as REPO, BRANCH and DIR in admin/index.html
export const BRANCH = "main";
export const DIR = "v8/";

const SESSION = "__Host-panel", DAYS = 30;
const NEEDED = ["GOOGLE_CLIENT_ID", "PANEL_EMAILS", "PANEL_GITHUB_TOKEN"];
export const missing = env => NEEDED.filter(k => !(env[k] || "").trim());

const enc = new TextEncoder();
export const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const unb64url = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));

export const readCookie = (request, name) => {
  const c = (request.headers.get("Cookie") || "").split(/;\s*/).find(c => c.startsWith(name + "="));
  return c ? c.slice(name.length + 1) : "";
};

/* Gmail ignores dots and capitals, so "Ruth.S@gmail.com" and "ruths@gmail.com" are the same account */
const plain = email => {
  const [user, host] = email.trim().toLowerCase().split("@");
  return host === "gmail.com" || host === "googlemail.com" ? user.replace(/\./g, "") + "@gmail.com" : user + "@" + host;
};
export const mayEnter = (env, email) => !!email && (env.PANEL_EMAILS || "").split(/[\s,;]+/).filter(e => e.includes("@")).some(e => plain(e) === plain(email));

/* The session is a signed cookie the page's scripts cannot read. Its signing key is derived from PANEL_GITHUB_TOKEN,
   so there is no second secret to keep, and replacing that key signs everyone out. */
async function signingKey(env) {
  const base = await crypto.subtle.importKey("raw", enc.encode(env.PANEL_GITHUB_TOKEN.trim()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const derived = await crypto.subtle.sign("HMAC", base, enc.encode("ruth-panel-session-v1"));
  return crypto.subtle.importKey("raw", derived, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function sessionCookie(env, { email, name, picture }) {
  const body = b64url(enc.encode(JSON.stringify({ email, name, picture, until: Date.now() + DAYS * 864e5 })));
  const sig = b64url(await crypto.subtle.sign("HMAC", await signingKey(env), enc.encode(body)));
  return `${SESSION}=${body}.${sig}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DAYS * 86400}`;
}
export const endSession = `${SESSION}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

/* Who is asking: { email, name, picture }, or null. The approved list is checked again on every request,
   so taking an address off PANEL_EMAILS closes the door for sessions that are already open. */
export async function whoIs(request, env) {
  const [body, sig] = readCookie(request, SESSION).split(".");
  if (!body || !sig || missing(env).length) return null;
  try {
    if (!await crypto.subtle.verify("HMAC", await signingKey(env), unb64url(sig), enc.encode(body))) return null;
    const who = JSON.parse(new TextDecoder().decode(unb64url(body)));
    return who.until > Date.now() && mayEnter(env, who.email) ? who : null;
  } catch (e) { return null; }   // a broken cookie is the same as no cookie
}

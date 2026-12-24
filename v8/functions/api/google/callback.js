// Panel sign-in with Google, step 2: Google posts back a signed note saying who chose to sign in.
// We check Google's signature, that the note was made for this site and this attempt, and that the address is approved.
import { missing, readCookie, unb64url, mayEnter, sessionCookie } from "../../_lib/panel.js";

const KEYS = "https://www.googleapis.com/oauth2/v3/certs";

const back = (result, cookie) => {
  const headers = new Headers({ Location: "/admin/?google=" + result, "Cache-Control": "no-store" });
  headers.append("Set-Cookie", "__Host-panel-once=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0");
  if (cookie) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
};

async function readNote(note, env, once) {
  const [head, body, sig] = note.split(".");
  const part = s => JSON.parse(new TextDecoder().decode(unb64url(s)));
  const { alg, kid } = part(head), who = part(body);
  const r = await fetch(KEYS, { cf: { cacheEverything: true, cacheTtl: 3600 } });
  if (!r.ok) throw new Error("Google's keys answered " + r.status);
  const jwk = (await r.json()).keys.find(k => k.kid === kid);
  if (alg !== "RS256" || !jwk) throw new Error("unknown signing key");
  const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, unb64url(sig), new TextEncoder().encode(head + "." + body))) throw new Error("bad signature");
  if (who.iss !== "https://accounts.google.com" && who.iss !== "accounts.google.com") throw new Error("wrong issuer");
  if (who.aud !== env.GOOGLE_CLIENT_ID.trim()) throw new Error("made for another site");
  if (!(who.exp * 1000 > Date.now())) throw new Error("expired");
  if (who.nonce !== once) throw new Error("made for another attempt");
  if (who.email_verified !== true) throw new Error("Google has not verified this address");
  return who;
}

export async function onRequestPost({ request, env }) {
  if (missing(env).length) return back("setup&missing=" + missing(env).join(","));
  const once = readCookie(request, "__Host-panel-once");
  try {
    const form = await request.formData();
    if (!once || form.get("state") !== once) return back("again");
    if (form.get("error")) return back(form.get("error") === "access_denied" ? "cancelled" : "failed");
    const who = await readNote(String(form.get("id_token") || ""), env, once);
    if (!mayEnter(env, who.email)) return back("not-allowed");
    return back("ok", await sessionCookie(env, { email: who.email, name: who.name || who.email.split("@")[0], picture: who.picture || "" }));
  } catch (e) {
    console.error("google sign-in: " + e.message);
    return back("failed");
  }
}

// opened by hand or refreshed: there is nothing to read here
export const onRequestGet = () => back("again");

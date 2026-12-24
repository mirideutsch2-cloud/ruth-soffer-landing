// Enquiries from the site's form (Cloudflare Pages function). Nothing is stored here or in the repo:
//   POST  the form sends { name, phone, kind }, and we pass it to the script in Ruth's Google Sheet, which adds a row.
//   GET   the admin panel's "לקוחות" button asks for the sheet's address; only someone who can edit the site gets it.
// Needs LEADS_SCRIPT_URL (a Secret) in the Cloudflare Pages project's variables: the web app address of google-sheet/leads.gs.
// Error logs never include the visitor's details.
import { REPO, whoIs } from "../_lib/panel.js";

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const fail = (status, error) => { console.error("leads: " + error); return json(status, { ok: false, error }); };

async function askSheet(env, init) {
  const r = await fetch(env.LEADS_SCRIPT_URL, { ...init, signal: AbortSignal.timeout(25000) });
  const text = await r.text();
  let data;
  try { data = JSON.parse(text); } catch (e) { throw new Error(`the sheet's script did not answer as expected (status ${r.status})`); }
  if (!data.ok) throw new Error("the sheet's script refused: " + data.error);
  return data;
}

export async function onRequestPost({ request, env, waitUntil }) {
  const from = request.headers.get("Sec-Fetch-Site");
  if (from && from !== "same-origin") return fail(403, "the form was sent from another site");
  if (!env.LEADS_SCRIPT_URL) return fail(503, "LEADS_SCRIPT_URL is not set");

  let d;
  try { d = await request.json(); } catch (e) { return fail(400, "bad request"); }
  const clean = (v, max) => typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";
  const lead = { name: clean(d && d.name, 80), phone: clean(d && d.phone, 24), kind: clean(d && d.kind, 60) };
  const digits = lead.phone.replace(/\D/g, "");
  if (lead.name.length < 2 || !lead.kind || !/^(0|972)\d{8,9}$/.test(digits)) return fail(400, "missing or wrong details");

  const saving = askSheet(env, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(lead) });
  waitUntil(saving.catch(() => {}));   // finish saving even if the visitor already left for WhatsApp; the error is reported below
  try { await saving; return json(200, { ok: true }); }
  catch (e) { return fail(502, e.message); }
}

export async function onRequestGet({ request, env }) {
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return fail(401, "not signed in to the panel");
  if (auth === "Bearer google") {   // signed in with Google: the server's own session says who it is
    if (!await whoIs(request, env)) return fail(401, "the panel sign-in has expired");
  } else {
    let repo;
    try {
      const r = await fetch("https://api.github.com/repos/" + REPO, { headers: { Authorization: auth, Accept: "application/vnd.github+json", "User-Agent": "ruth-admin" } });
      if (r.status === 401) return fail(401, "the panel sign-in has expired");
      if (!r.ok) return fail(502, "GitHub answered " + r.status);
      repo = await r.json();
    } catch (e) { return fail(502, "could not reach GitHub"); }
    if (!repo.permissions || !repo.permissions.push) return fail(403, "this account cannot edit the site");
  }

  if (!env.LEADS_SCRIPT_URL) return fail(503, "LEADS_SCRIPT_URL is not set");
  try {
    const { url } = await askSheet(env);
    if (!/^https:\/\/docs\.google\.com\/spreadsheets\//.test(url)) throw new Error("the script did not return a sheet address");
    return json(200, { ok: true, url });
  } catch (e) { return fail(502, e.message); }
}

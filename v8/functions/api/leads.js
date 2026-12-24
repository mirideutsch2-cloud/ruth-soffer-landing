// Enquiries from the site's form (Cloudflare Pages function). Nothing is stored here or in the repo:
//   POST  the form sends { name, phone, mail, kind } (mail may be empty), and we pass it to the script in Ruth's Google Sheet, which adds a row.
//   GET   for the admin panel's "לקוחות" screen: ?list gives all the enquiries, and without it only the sheet's address.
//   PATCH from the same screen: marks one enquiry in the sheet ("חזרתי אליה", "ליצור קשר שוב", or nothing).
//         Only someone who can edit the site gets to read or to mark.
// Needs two Secrets in the Cloudflare Pages project's variables: LEADS_SCRIPT_URL, the web app address of google-sheet/leads.gs,
// and LEADS_READ_KEY, the key that script makes for itself. Without the key nobody can read or mark, even with the address.
// Error logs never include the visitor's details.
const REPO = "mirideutsch2-cloud/ruth-soffer-landing";   // keep the same as REPO in admin/index.html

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

  if (!/^application\/json\b/i.test(request.headers.get("Content-Type") || "")) return fail(415, "the form sends JSON only");
  const raw = await request.text();
  if (raw.length > 2000) return fail(413, "too long for the form");
  let d;
  try { d = JSON.parse(raw); } catch (e) { return fail(400, "bad request"); }
  if (d && d.trap) return fail(400, "the robots' trap field was filled");   // the page then offers WhatsApp, so nobody real is lost quietly
  const clean = (v, max) => typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";
  const lead = { name: clean(d && d.name, 80), phone: clean(d && d.phone, 24), mail: clean(d && d.mail, 120), kind: clean(d && d.kind, 60) };
  const digits = lead.phone.replace(/\D/g, "");
  if (lead.name.length < 2 || !lead.kind || !/^(0|972)\d{8,9}$/.test(digits)) return fail(400, "missing or wrong details");
  if (lead.mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.mail)) return fail(400, "the mail address is not an address");

  const saving = askSheet(env, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(lead) });
  waitUntil(saving.catch(() => {}));   // finish saving even if the visitor closes the page; the error is reported below
  try { await saving; return json(200, { ok: true }); }
  catch (e) { return fail(502, e.message); }
}

async function fromPanel({ request, env }) {
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return fail(401, "not signed in to the panel");
  let repo;
  try {
    const r = await fetch("https://api.github.com/repos/" + REPO, { headers: { Authorization: auth, Accept: "application/vnd.github+json", "User-Agent": "ruth-admin" } });
    if (r.status === 401) return fail(401, "the panel sign-in has expired");
    if (!r.ok) return fail(502, "GitHub answered " + r.status);
    repo = await r.json();
  } catch (e) { return fail(502, "could not reach GitHub"); }
  if (!repo.permissions || !repo.permissions.push) return fail(403, "this account cannot edit the site");

  if (!env.LEADS_SCRIPT_URL) return fail(503, "LEADS_SCRIPT_URL is not set");
  try {
    const marking = request.method === "PATCH";
    if (marking || new URL(request.url).searchParams.has("list")) {
      if (!env.LEADS_READ_KEY) return fail(503, "LEADS_READ_KEY is not set");
      const ask = more => askSheet(env, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...more, key: env.LEADS_READ_KEY.trim() }) });
      if (marking) {
        const { at, name, phone, status } = JSON.parse((await request.text()).slice(0, 2000));
        await ask({ action: "mark", at, name, phone, status });
        return json(200, { ok: true });
      }
      const { leads, url } = await ask({ action: "list" });
      if (!Array.isArray(leads)) throw new Error("the script did not return a list");
      return json(200, { ok: true, leads, url });
    }
    const { url } = await askSheet(env);
    if (!/^https:\/\/docs\.google\.com\/spreadsheets\//.test(url)) throw new Error("the script did not return a sheet address");
    return json(200, { ok: true, url });
  } catch (e) {
    // "missing details" is how the script answered before it learned to list: Ruth has not pasted the new code yet
    if (/refused: Error: (wrong key|missing details)$/.test(e.message)) return fail(503, e.message);
    return fail(/no such enquiry$/.test(e.message) ? 404 : 502, e.message);
  }
}
export const onRequestGet = fromPanel, onRequestPatch = fromPanel;

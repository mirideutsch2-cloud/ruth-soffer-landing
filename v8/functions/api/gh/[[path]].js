// The panel's door to GitHub for people who signed in with Google. Decap talks to /api/gh exactly as it talks to
// api.github.com; we check who is asking, add the key on the server, and pass on only what the panel needs.
// Nothing changes on the site until the branch moves, so that is where the check on "what may change" sits:
// only the two content files and photos can be saved from here, never code.
import { REPO, BRANCH, DIR, missing, whoIs, sessionCookie } from "../../_lib/panel.js";

const API = "https://api.github.com";
const MAY_CHANGE = [
  new RegExp(`^${DIR}content/(works|site)\\.json$`),
  new RegExp(`^${DIR}assets/uploads/[^/]+\\.(jpe?g|png|webp|gif|avif|heic|heif)$`, "i")
];

const json = (status, body, extra) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra } });
const refuse = (status, message, why) => { console.error("panel door: " + why); return json(status, { message }); };

async function github(env, path, init = {}) {
  const r = await fetch(API + path, { ...init, headers: {
    Authorization: "Bearer " + env.PANEL_GITHUB_TOKEN.trim(), Accept: "application/vnd.github+json", "User-Agent": "ruth-admin", "Content-Type": "application/json"
  } });
  // GitHub refusing OUR key is not the visitor's sign-in problem, so it must not look like one
  if (r.status === 401) return refuse(502, "המפתח שמחבר את הפאנל לאתר פג או נמחק. צריך לספר למירי.", "GitHub does not accept PANEL_GITHUB_TOKEN");
  return new Response(r.body, { status: r.status, headers: { "Content-Type": r.headers.get("Content-Type") || "application/json", "Cache-Control": "no-store" } });
}

async function publish(env, request) {
  const { sha } = await request.json();
  if (!/^[0-9a-f]{40}$/.test(sha || "")) return refuse(400, "השמירה לא הושלמה. אפשר לנסות שוב.", "no commit to publish");
  const r = await github(env, `/repos/${REPO}/compare/${BRANCH}...${sha}`);
  if (!r.ok) return r;
  const { status, files = [] } = await r.json();
  if (status !== "ahead") return refuse(409, "מישהו שמר שינוי באותו זמן. צריך לרענן את הדף ולשמור שוב.", "the branch moved: " + status);
  const names = files.flatMap(f => f.previous_filename ? [f.filename, f.previous_filename] : [f.filename]);
  const other = names.find(n => !MAY_CHANGE.some(ok => ok.test(n)));
  // GitHub lists up to 300 files; a longer list could hide something
  if (other || files.length >= 300) return refuse(403, "מכאן אפשר לשמור רק את תוכן האתר ותמונות (jpg, png, webp, gif, avif, heic).", "tried to change " + (other || "300 files or more"));
  return github(env, `/repos/${REPO}/git/refs/heads/${BRANCH}`, { method: "PATCH", body: JSON.stringify({ sha, force: false }) });
}

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const path = url.pathname.slice("/api/gh".length), method = request.method, repo = "/repos/" + REPO;

  const lack = missing(env);
  if (lack.length) return refuse(503, "הכניסה עם Google עוד לא הוגדרה. חסר: " + lack.join(", "), "not set: " + lack.join(", "));
  // the cookie alone is not enough: the header can only be added by the panel's own page, never by another site
  if (request.headers.get("Authorization") !== "token google") return refuse(401, "צריך להתחבר לפאנל.", "no panel header");
  const who = await whoIs(request, env);
  if (!who) return refuse(401, "הכניסה לפאנל פגה. צריך לרענן את הדף ולהתחבר שוב.", "no valid session");

  // asked each time the panel opens, so whoever uses it at least once a month stays signed in
  if (method === "GET" && path === "/user") return json(200, { login: who.name, name: who.name, avatar_url: who.picture }, { "Set-Cookie": await sessionCookie(env, who) });

  if (method === "GET" && (path === repo || path.startsWith(repo + "/")) && !/%2e%2e|\.\./i.test(path)) return github(env, path + url.search);
  if (method === "POST" && path === repo + "/git/blobs") return github(env, path, { method, body: request.body });
  if (method === "POST" && path === repo + "/git/trees") return github(env, path, { method, body: request.body });
  if (method === "POST" && path === repo + "/git/commits") {
    const { message, tree, parents } = await request.json();
    // Who saved is written by the server. The repo is public, so the name goes in and the mail address stays out.
    const author = { name: who.name.replace(/[<>\n\r]/g, " ").trim() || "Google", email: "panel@ruth-soffer.pages.dev" };
    return github(env, path, { method, body: JSON.stringify({ message, tree, parents, author }) });
  }
  if (method === "PATCH" && path === `${repo}/git/refs/heads/${BRANCH}`) return publish(env, request);
  return refuse(403, "הפעולה הזאת לא אפשרית מהפאנל.", `${method} ${path} is not allowed`);
}

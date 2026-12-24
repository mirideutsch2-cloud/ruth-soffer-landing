/* The panel's "לקוחות" screen: every enquiry from the site's form, newest first, with ways to get in touch and a mark for who was already answered.
   The details and the marks live in Ruth's Google Sheet and pass through /api/leads. Nothing is stored in the browser. */
(function () {
  const $ = id => document.getElementById(id);
  const AGAIN = "הגיליון לא ענה כרגע. אפשר לנסות שוב בעוד דקה, ואם זה חוזר, לספר למירי.";
  const WHY = {
    401: "צריך להתחבר קודם לפאנל, ואז ללחוץ שוב על לקוחות.",
    403: "לחשבון הזה אין הרשאה לערוך את האתר, ולכן אי אפשר לראות כאן את הפניות.",
    503: "הרשימה עוד לא מחוברת לגיליון. בינתיים כל הפניות נמצאות בגיליון עצמו."
  };
  const DONE = "חזרתי אליה", RETRY = "ליצור קשר שוב";   // as they are written in the sheet: keep the same as STATUSES in google-sheet/leads.gs
  const VIEWS = [
    ["הכול", () => true, "עוד אין פניות."],
    ["עוד לא חזרתי", l => l.status !== DONE && l.status !== RETRY, "חזרת לכולן."],
    [RETRY, l => l.status === RETRY, "אין כרגע מי שצריך לחזור אליה שוב."],
    ["כבר חזרתי", l => l.status === DONE, "עוד לא סימנת לקוחה שחזרת אליה."]
  ];
  let leads = [], view = 0, readAt = 0, saving = 0;

  const ask = async (what, init) => {
    let token = "";
    try { token = (JSON.parse(localStorage.getItem("decap-cms-user")) || {}).token || ""; } catch (e) { console.error("customers: could not read the panel sign-in", e); }
    if (!token) throw Object.assign(new Error("not signed in to the panel"), { status: 401 });
    const r = await fetch("/api/leads" + what, Object.assign({ headers: { Authorization: "Bearer " + token }, cache: "no-store" }, init));
    const d = await r.json();
    if (!r.ok || !d.ok) throw Object.assign(new Error(d.error), { status: r.status });
    return d;
  };
  const isSheet = url => /^https:\/\/docs\.google\.com\/spreadsheets\//.test(url);
  const oops = text => { $("oops").textContent = text; $("oops").hidden = !text; };

  /* ---------- how things are written ---------- */
  const write = (d, how) => new Intl.DateTimeFormat("he-IL", Object.assign({ timeZone: "Asia/Jerusalem" }, how)).format(d);
  const day = d => write(d, { year: "numeric", month: "numeric", day: "numeric" });
  const when = at => {
    const d = new Date(at);
    if (isNaN(d)) return [at || "בלי תאריך", ""];   // someone wrote in the sheet by hand
    const hour = write(d, { hour: "2-digit", minute: "2-digit", hour12: false });
    const near = day(d) === day(new Date()) ? "היום" : day(d) === day(new Date(Date.now() - 864e5)) ? "אתמול" : write(d, { weekday: "long" });
    return [write(d, { day: "numeric", month: "long", year: "numeric" }), near + ", " + hour];
  };
  const digits = phone => phone.replace(/\D/g, "").replace(/^972/, "0");
  const pretty = phone => { const n = digits(phone); return n.length === 10 ? n.slice(0, 3) + "-" + n.slice(3, 6) + "-" + n.slice(6) : phone; };
  const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };   // text only, never HTML

  /* ---------- one client ---------- */
  const line = lead => {
    const [date, hour] = when(lead.at), n = digits(lead.phone), acts = el("div", { className: "rl__acts" });
    const way = (name, href, more) => acts.append(el("a", Object.assign({ className: "rp__btn", href, ariaLabel: name + ", " + lead.name }, more), name));
    if (n.length >= 9) { way("להתקשר", "tel:" + n); way("וואטסאפ", "https://wa.me/972" + n.slice(1), { target: "_blank", rel: "noopener noreferrer" }); }
    if (/^[^\s@?&]+@[^\s@?&]+$/.test(lead.mail || "")) way("מייל", "mailto:" + lead.mail);
    const marks = el("div", { className: "rl__marks" }, ...[DONE, RETRY].map(status =>
      el("button", { type: "button", ariaPressed: String(lead.status === status), disabled: !!lead.busy, onclick: () => mark(lead, lead.status === status ? "" : status) }, status)));
    return el("li", {},
      el("div", {}, el("b", {}, lead.name || "בלי שם"), el("span", {}, lead.kind)),
      el("div", { className: "rl__when" }, el("b", {}, date), el("span", {}, hour)),
      el("bdi", { className: "rl__phone", dir: "ltr" }, pretty(lead.phone)), acts, marks);
  };

  function draw() {
    $("count").textContent = leads.length === 1 ? "פנייה אחת" : leads.length + " פניות";
    $("pick").replaceChildren(...VIEWS.map(([name, has], i) =>
      el("button", { type: "button", ariaPressed: String(i === view), onclick: () => { view = i; draw(); $("pick").children[i].focus(); } }, name, el("span", {}, String(leads.filter(has).length)))));
    const shown = leads.filter(VIEWS[view][1]);
    $("all").replaceChildren(...(shown.length ? shown.map(line) : [el("li", { className: "rl__none" }, VIEWS[view][2])]));
  }

  /* the mark shows at once, and goes back if the sheet did not take it */
  async function mark(lead, status) {
    const { at, name, phone, status: was } = lead;
    lead.status = status; lead.busy = true; saving++; oops(""); draw();
    try { await ask("", { method: "PATCH", body: JSON.stringify({ at, name, phone, status }) }); }
    catch (e) {
      console.error("customers, marking:", e.status || "", e.message);
      lead.status = was;
      oops(e.status === 404 ? "הפנייה של " + name + " השתנתה בגיליון, ולכן הסימון לא נשמר. אפשר לרענן את הדף ולנסות שוב."
        : e.status === 401 ? "הכניסה לפאנל פגה, ולכן הסימון של " + name + " לא נשמר. צריך להתחבר שוב." : "הסימון של " + name + " לא נשמר. אפשר לנסות שוב.");
    }
    lead.busy = false; saving--; draw();
  }

  async function read() {
    const d = await ask("?list");
    leads = d.leads; readAt = Date.now();
    if (isSheet(d.url)) $("sheet").href = d.url; else $("sheet").hidden = true;
    if (!leads.length) { $("say").textContent = "עוד אין פניות. כשמישהי תשאיר פרטים באתר, היא תופיע כאן."; return; }
    draw();
    $("moment").hidden = true; $("leads").hidden = false;
  }

  /* back from a call or from WhatsApp: whoever wrote meanwhile should be here too */
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !readAt || saving || Date.now() - readAt < 6e4) return;
    read().catch(e => { console.error("customers, refreshing:", e.status || "", e.message); oops("הרשימה לא התעדכנה עכשיו, וייתכן שחסרה בה פנייה חדשה. אפשר לרענן את הדף."); });
  });

  read().catch(async e => {
    console.error("customers:", e.status || "", e.message);
    $("say").textContent = WHY[e.status] || AGAIN;
    if (e.status === 401 || e.status === 403) return;
    /* the list did not come, so offer the sheet itself */
    try { const { url } = await ask(""); if (isSheet(url)) { $("instead").href = url; $("instead").hidden = false; } }
    catch (e2) { console.error("customers, the sheet's address:", e2.status || "", e2.message); }
  });
})();

/* The panel's "לקוחות" screen: every enquiry from the site's form, newest first.
   The details come from Ruth's Google Sheet through /api/leads and stay only on the screen: nothing is stored in the browser. */
(async function () {
  const $ = id => document.getElementById(id);
  const AGAIN = "הגיליון לא ענה כרגע. אפשר לנסות שוב בעוד דקה, ואם זה חוזר, לספר למירי.";
  const WHY = {
    401: "צריך להתחבר קודם לפאנל, ואז ללחוץ שוב על לקוחות.",
    403: "לחשבון הזה אין הרשאה לערוך את האתר, ולכן אי אפשר לראות כאן את הפניות.",
    503: "הרשימה עוד לא מחוברת לגיליון. בינתיים כל הפניות נמצאות בגיליון עצמו."
  };
  let token = "";
  try { token = (JSON.parse(localStorage.getItem("decap-cms-user")) || {}).token || ""; } catch (e) { console.error("customers: could not read the panel sign-in", e); }
  const ask = async what => {
    const r = await fetch("/api/leads" + what, { headers: { Authorization: "Bearer " + token }, cache: "no-store" });
    const d = await r.json();
    if (!r.ok || !d.ok) throw Object.assign(new Error(d.error), { status: r.status });
    return d;
  };
  const isSheet = url => /^https:\/\/docs\.google\.com\/spreadsheets\//.test(url);

  /* ---------- how things are written ---------- */
  const TZ = "Asia/Jerusalem";
  const write = (d, how) => new Intl.DateTimeFormat("he-IL", Object.assign({ timeZone: TZ }, how)).format(d);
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

  const line = lead => {
    const [date, hour] = when(lead.at), n = digits(lead.phone), acts = el("div", { className: "rl__acts" });
    if (n.length >= 9) acts.append(
      el("a", { className: "rp__btn", href: "tel:" + n, ariaLabel: "להתקשר אל " + lead.name }, "להתקשר"),
      el("a", { className: "rp__btn", href: "https://wa.me/972" + n.slice(1), target: "_blank", rel: "noopener noreferrer", ariaLabel: "וואטסאפ אל " + lead.name }, "וואטסאפ"));
    return el("li", {},
      el("div", {}, el("b", {}, lead.name || "בלי שם"), el("span", {}, lead.kind)),
      el("div", { className: "rl__when" }, el("b", {}, date), el("span", {}, hour)),
      el("bdi", { className: "rl__phone", dir: "ltr" }, pretty(lead.phone)), acts);
  };

  try {
    if (!token) throw Object.assign(new Error("not signed in to the panel"), { status: 401 });
    const { leads, url } = await ask("?list");
    if (!leads.length) { $("say").textContent = "עוד אין פניות. כשמישהי תשאיר פרטים באתר, היא תופיע כאן."; return; }
    $("count").textContent = leads.length === 1 ? "פנייה אחת" : leads.length + " פניות";
    $("all").append(...leads.map(line));
    if (isSheet(url)) $("sheet").href = url; else $("sheet").hidden = true;
    $("moment").hidden = true; $("leads").hidden = false;
  } catch (e) {
    console.error("customers:", e.status || "", e.message);
    $("say").textContent = WHY[e.status] || AGAIN;
    if (e.status === 401 || e.status === 403) return;
    /* the list did not come, so offer the sheet itself */
    try { const { url } = await ask(""); if (isSheet(url)) { $("instead").href = url; $("instead").hidden = false; } }
    catch (e2) { console.error("customers, the sheet's address:", e2.status || "", e2.message); }
  }
})();

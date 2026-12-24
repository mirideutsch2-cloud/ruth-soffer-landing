/* רות סופר — landing v8 (on the "עור" clinic structure). Runs after gsap-boot.js.
   Progressive: the page is complete without it (CSS :has drives the works chooser). */
const RUTH_WA = "972526358724";   // Ruth's WhatsApp (the admin panel value in content/site.json wins)
/* waits for the admin-panel content (js/cms.js) to be applied, then runs */
document.addEventListener("DOMContentLoaded", () => (window.__ruthCms || Promise.resolve()).then(() => {
  const root = document.documentElement;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (!hasGsap) root.classList.remove("js");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- WhatsApp ---------- */
  const WA = window.RUTH_WA_CMS || RUTH_WA;
  if (WA) $$("[data-wa]").forEach(a => { a.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent("היי רות, אשמח לשמוע פרטים על איפור קבוע"); a.rel = "noopener"; a.target = "_blank"; });

  /* ---------- every "contact" button opens the form (sheet on mobile, centred window on desktop) instead of scrolling down ---------- */
  let fDlg, fHome;
  function openForm() {
    const form = $("#lead"); if (!form) return;
    if (!fDlg) {
      fDlg = document.createElement("dialog");
      fDlg.className = "fsheet consult--v2";
      fDlg.setAttribute("data-lenis-prevent", "");
      fDlg.setAttribute("aria-label", "טופס השארת פרטים");
      fDlg.innerHTML = '<button type="button" class="fsheet__x" aria-label="סגירה"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="fsheet__in"></div>';
      document.body.append(fDlg);
      const done = () => {
        document.documentElement.classList.remove("has-fsheet");
        if (fHome && fHome.isConnected) fHome.replaceWith($("#lead"));
        fHome = null;
        window.__lenis?.start();
      };
      const shut = () => { if (fDlg.open) fDlg.close(); done(); };
      fDlg.querySelector(".fsheet__x").addEventListener("click", shut);
      fDlg.addEventListener("click", e => { if (e.target === fDlg) shut(); });
      fDlg.addEventListener("close", done);
    }
    if (window.gsap) { gsap.killTweensOf(form); gsap.set(form, { clearProps: "opacity,transform" }); }
    fHome = document.createComment("lead");
    form.replaceWith(fHome);
    fDlg.querySelector(".fsheet__in").append(form);
    window.__lenis?.stop();
    document.documentElement.classList.add("has-fsheet");
    fDlg.showModal();
    fDlg.querySelector(".fsheet__in").scrollTop = 0;
    $("#f-name", fDlg)?.focus({ preventScroll: true });
  }

  /* ---------- smooth anchors ---------- */
  $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
    const id = a.getAttribute("href"); if (id.length < 2) return;
    const t = document.querySelector(id); if (!t) return;
    e.preventDefault(); closeSheet();
    if (id === "#lead" || id === "#consult") { openForm(); return; }
    /* the keyboard goes along with the scroll, so the next Tab continues from there */
    if (!t.hasAttribute("tabindex")) t.tabIndex = -1;
    t.focus({ preventScroll: true });
    const st = id === "#faq" && window.__faqST;   /* pinned FAQ: land where it is fully revealed */
    if (st && window.__lenis) { window.__lenis.scrollTo(st.end, { duration: 1.2 }); return; }
    if (st) { scrollTo({ top: st.end, behavior: reduced ? "auto" : "smooth" }); return; }
    if (window.__lenis) window.__lenis.scrollTo(t, { offset: id === "#main" ? 0 : -24, duration: 1.2 });
    else t.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    if (id === "#lead" || id === "#consult") setTimeout(() => $("#f-name")?.focus({ preventScroll: true }), reduced ? 0 : 1300);
  }));

  /* ---------- header: hide on scroll down, scrollspy, mobile sheet ---------- */
  const hd = $(".hd"), menuBtn = $(".hd__menu"), sheet = $("#hd-sheet");
  function closeSheet() { if (!sheet.hidden) { sheet.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); } }
  menuBtn.addEventListener("click", () => { const open = sheet.hidden; sheet.hidden = !open; menuBtn.setAttribute("aria-expanded", String(open)); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !sheet.hidden) { closeSheet(); menuBtn.focus(); } });
  let lastY = scrollY;
  addEventListener("scroll", () => {
    const y = scrollY;
    hd.classList.toggle("is-hidden", y > 240 && y > lastY + 4 && sheet.hidden);
    if (y < lastY - 4 || y < 240) hd.classList.remove("is-hidden");
    lastY = y;
  }, { passive: true });
  const links = $$(".hd__links a");
  const spy = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    links.forEach(l => l.classList.toggle("is-on", l.getAttribute("href") === "#" + en.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  ["works", "healing", "ruth", "path", "faq"].forEach(id => { const s = document.getElementById(id); s && spy.observe(s); });

  /* ---------- mobile dock steps aside at the form ---------- */
  const dock = $(".dock"), form = $("#lead");
  new IntersectionObserver(([en]) => dock.classList.toggle("is-away", en.isIntersecting), { threshold: 0.15 }).observe(form);

  /* ---------- morning calculator ---------- */
  const mins = $("[data-mins]");
  const paintMins = () => {
    const m = +mins.value, h = Math.round(m * 365 / 60);
    $("[data-hours]").textContent = h;
    $("[data-days]").textContent = (h / 24).toFixed(1).replace(/\.0$/, "");
    $("[data-mins-out]").textContent = m;
    mins.setAttribute("aria-valuetext", m + " דקות");
    mins.style.setProperty("--fill", ((m - mins.min) / (mins.max - mins.min) * 100) + "%");
  };
  mins.addEventListener("input", paintMins); paintMins();

  /* ---------- works chooser: kind → form preselect; thumbnails → big specimen ---------- */
  const kindFor = v => $(`#lead input[name=kind][value=${v}]`);
  $$(".pick input").forEach(r => r.addEventListener("change", () => { const t = kindFor(r.value); if (t) t.checked = true; }));
  $$("[data-pick]").forEach(a => a.addEventListener("click", () => { const t = kindFor(a.dataset.pick); if (t) t.checked = true; }));
  /* works: thumbnails → a before/after pair in the big circle; drag to compare.
     Data lives in js/works-data.js (window.RUTH_WORKS). */
  const W = window.RUTH_WORKS || {};
  const showPair = (box, item) => {
    const after = $("[data-after]", box), before = $("[data-before]", box), empty = $("[data-before-empty]", box);
    const now = window.ruthPhoto(item.after), was = window.ruthPhoto(item.before);
    after.src = now.src; Object.assign(after.style, now.style); after.alt = "אחרי: " + item.cap;
    if (was.src) { before.src = was.src; Object.assign(before.style, was.style); before.alt = "לפני: " + item.cap; before.hidden = false; empty.hidden = true; }
    else { before.removeAttribute("src"); before.hidden = true; empty.hidden = false; }
    /* no 'before' photo yet: show the 'after' photo whole, without the slider or an empty slot */
    box.classList.toggle("is-solo", !was.src);
    const fig = box.closest("figure"); if (fig) fig.classList.toggle("is-solo", !was.src);
    const cap = $(`[data-cap-out=${box.dataset.cmp}]`); if (cap) cap.textContent = item.cap;
  };
  const galIdx = {};
  const galCount = () => { const c = $(".gal__count"), k = ($(".pick input:checked") || {}).value || "brows", l = W[k] || []; if (c) c.innerHTML = '<bdi dir="ltr"><b>' + ((galIdx[k] || 0) + 1) + "</b> / " + l.length + "</bdi>"; };
  const galGo = (kind, i, dir) => {
    const list = W[kind], box = $(`[data-cmp=${kind}]`); if (!list || !list.length || !box) return;
    i = (i + list.length) % list.length; galIdx[kind] = i;
    const p = $(`.ans__p[data-a=${kind}]`); if (p) $$(".th", p).forEach((x, k) => { x.classList.toggle("is-on", k === i); x.setAttribute("aria-pressed", String(k === i)); });
    const item = list[i];
    if (hasGsap && !reduced) gsap.to(box, { opacity: .2, x: dir ? dir * 24 : 0, duration: .2, onComplete: () => { showPair(box, item); gsap.fromTo(box, { x: dir ? -dir * 24 : 0 }, { opacity: 1, x: 0, duration: .5, ease: "power2.out", clearProps: "opacity,transform" }); } });
    else showPair(box, item);
    galCount();
  };
  const galFig = $("#works .diag__obj");
  if (galFig) {
    const arrow = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const mk = (cls, label, d, step) => { const b = document.createElement("button"); b.type = "button"; b.className = "gal__nav " + cls; b.setAttribute("aria-label", label); b.innerHTML = arrow(d); b.addEventListener("click", () => { const k = ($(".pick input:checked") || {}).value || "brows"; galGo(k, (galIdx[k] || 0) + step, step); }); return b; };
    galFig.append(mk("gal__nav--prev", "התמונה הקודמת", "M9 6l6 6-6 6", -1), mk("gal__nav--next", "התמונה הבאה", "M15 6l-6 6 6 6", 1));
    const hint = document.createElement("p"); hint.className = "gal__hint"; hint.setAttribute("aria-hidden", "true"); hint.innerHTML = "<i>‹</i>גררי לפני ואחרי<i>›</i>"; galFig.append(hint);
    const cnt = document.createElement("p"); cnt.className = "gal__count"; cnt.setAttribute("aria-live", "polite"); galFig.append(cnt);
    $$(".pick input").forEach(r => r.addEventListener("change", galCount));
  }
  $$(".ans__p").forEach(p => {
    const kind = p.dataset.a, box = $(`[data-cmp=${kind}]`), list = W[kind], wrap = $(".thumbs", p);
    if (!box) return;
    if (list && list.length && wrap) {
      wrap.innerHTML = "";
      list.forEach((item, i) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "th" + (i ? "" : " is-on"); b.setAttribute("aria-label", item.cap); b.setAttribute("aria-pressed", String(!i));
        const im = document.createElement("img"); im.loading = "lazy"; im.alt = ""; const ph = window.ruthPhoto(item.after); im.src = ph.src; Object.assign(im.style, ph.style); b.append(im);
        b.addEventListener("click", () => galGo(kind, i));
        wrap.append(b);
      });
      showPair(box, list[0]);
    }
  });
  galCount();
  $$(".cmp").forEach(box => {
    const r = $(".cmp__range", box);
    const set = v => box.style.setProperty("--p", v + "%");
    r.addEventListener("input", () => { set(r.value); box.classList.add("is-used"); }); set(r.value);
  });

  /* ---------- mobile: morning timeline stays put with its heading; only the clock and the text change ---------- */
  const tlBody = $(".layer__body"), tlList = $(".layer__body .tl"), tlHead = $(".layer__head"), tlGrid = $(".layer__grid");
  if (tlBody && tlList && tlHead && tlGrid && matchMedia("(max-width: 820px)").matches && !reduced) {
    const its = $$("li", tlList).map(li => ({ t: li.querySelector(".tl__t").textContent.trim(), b: li.querySelector("b").textContent, p: li.querySelector("p").textContent }));
    const wrap = document.createElement("div"); wrap.className = "tlx-wrap";
    wrap.innerHTML = '<div class="tlx"><ol class="tl tlx__row"><li><span class="tl__t"><bdi dir="ltr" class="tlx__time"></bdi></span><div class="tl__x"><div class="tlx__reel"><div class="tlx__track"></div></div></div></li></ol></div>';
    const stage = $(".tlx", wrap), track = $(".tlx__track", wrap), timeEl = $(".tlx__time", wrap), reel = $(".tlx__reel", wrap);
    its.forEach(x => {
      const d = document.createElement("div"); d.className = "tlx__it";
      const bb = document.createElement("b"); bb.textContent = x.b; const pp = document.createElement("p"); pp.textContent = x.p;
      d.append(bb, pp); track.append(d);
    });
    tlGrid.prepend(wrap); stage.prepend(tlHead); tlBody.classList.add("has-slot");
    const fit = () => { reel.style.setProperty("--reel-h", "auto"); const h = Math.max(...$$(".tlx__it", wrap).map(e => e.offsetHeight)) + 8; reel.style.setProperty("--reel-h", h + "px"); wrap.style.setProperty("--tlx-h", stage.offsetHeight + "px"); };
    const toMin = t => { const m = /^(\d+):(\d+)$/.exec(t); return m ? +m[1] * 60 + +m[2] : null; };
    const fmt = v => String(Math.floor(v / 60)).padStart(2, "0") + ":" + String(Math.round(v % 60)).padStart(2, "0");
    let idx = -1, shown = "";
    const setTime = txt => { if (txt === shown) return; const wasWord = shown && toMin(shown) === null, isWord = toMin(txt) === null; timeEl.textContent = txt; if (shown && (isWord || wasWord)) { timeEl.classList.remove("is-flip"); void timeEl.offsetWidth; timeEl.classList.add("is-flip"); } shown = txt; };
    const run = () => {
      const r = wrap.getBoundingClientRect(), dist = wrap.offsetHeight - stage.offsetHeight - 40;
      const f = Math.min(1, Math.max(0, (-r.top + innerHeight * .1) / Math.max(1, dist))) * (its.length - 1);
      const k = Math.min(its.length - 1, Math.round(f));
      const a = toMin(its[Math.floor(f)].t), nb = its[Math.min(its.length - 1, Math.floor(f) + 1)], bm = toMin(nb.t), t = f - Math.floor(f);
      if (a !== null && bm !== null) { const q = Math.min(1, Math.max(0, (t - .05) / .4)); setTime(fmt(a + (bm - a) * q)); }
      else setTime(t >= .5 ? nb.t : its[Math.floor(f)].t);
      if (k !== idx) { idx = k; track.style.transform = "translateY(" + (-k * reel.offsetHeight) + "px)"; track.classList.add("is-spin"); setTimeout(() => track.classList.remove("is-spin"), 450); }
    };
    fit(); run(); document.fonts && document.fonts.ready.then(() => { fit(); idx = -1; run(); });
    addEventListener("scroll", run, { passive: true }); addEventListener("resize", () => { fit(); idx = -1; run(); });
  }

  /* ---------- mobile: "ומה אם..." words rise in ---------- */
  const turn = $(".turn--wide");
  if (turn && matchMedia("(max-width: 820px)").matches && !reduced) {
    let n = 0;
    const walk = node => Array.from(node.childNodes).forEach(c => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { frag.append(w); return; } const sp = document.createElement("span"); sp.className = "tw"; sp.style.setProperty("--i", n++); sp.textContent = w; frag.append(sp); });
        c.replaceWith(frag);
      } else if (c.nodeType === 1) walk(c);
    });
    walk(turn); turn.removeAttribute("data-reveal"); turn.style.opacity = 1;
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { turn.classList.add("is-in"); io.disconnect(); } }), { threshold: .6 });
    io.observe(turn);
  }

  /* ---------- healing: drag the days ---------- */
  const ticks = $$("[data-heal] li"), hs = $("[data-heal-spec]");
  let healCur = -1;
  const paintHeal = i => {
    if (i === healCur) return;
    const li = ticks[i], prev = healCur; healCur = i;
    ticks.forEach((x, k) => x.classList.toggle("is-on", k === i));
    $$(".heal__ph", hs).forEach((x, k) => { x.classList.toggle("is-prev", k === prev); x.classList.toggle("is-on", k === i); });
    if (!healPinned()) healRing(i / (ticks.length - 1));
    const day = $(".heal__day"); if (day && prev > -1) { day.classList.remove("is-pop"); void day.offsetWidth; day.classList.add("is-pop"); }
    hs.style.setProperty("--o", li.dataset.o); hs.style.setProperty("--c", li.dataset.c); hs.style.setProperty("--b", li.dataset.b + "px");
    const d = li.querySelector(".ticks__d").textContent.trim(), h = li.querySelector("h3").textContent;
    $("[data-heal-num]").textContent = d;
    $("[data-heal-unit]").textContent = d === "0" ? "יום הטיפול" : (d === "1" ? "יום אחרי · " : "ימים אחרי · ") + h;
  };
  /* ring: thicker fill + a dot riding its head; on desktop the stage is pinned and only the days scroll */
  const ringFg = $(".heal__ring-fg"), ringHead = $(".heal__ring-head"), pin = $(".heal__pin"), win = $(".heal__win"), list = $("[data-heal]");
  const pinMQ = matchMedia("(min-width:821px) and (min-height:600px)");
  function healPinned() { return pinMQ.matches && pin; }
  function healRing(p) {
    if (ringFg) ringFg.style.strokeDashoffset = 100 - p * 100;
    if (ringHead) ringHead.style.transform = "rotate(" + (p * 360) + "deg)";
  }
  const healScroll = () => {
    const on = healPinned();
    pin && pin.classList.toggle("is-pinned", !!on);
    if (!on) { if (list) list.style.transform = ""; return; }
    const r = pin.getBoundingClientRect(), dist = pin.offsetHeight - innerHeight + 96;
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, dist)));
    const f = p * (ticks.length - 1), i0 = Math.floor(f), i1 = Math.min(ticks.length - 1, i0 + 1), t = f - i0;
    const c = k => ticks[k].offsetTop + ticks[k].offsetHeight / 2;
    list.style.transform = "translateY(" + (win.clientHeight * 0.42 - (c(i0) + (c(i1) - c(i0)) * t)) + "px)";
    healRing(p);
    paintHeal(Math.round(f));
  };
  /* a plain list for screen readers: the days change with the scroll, and a click is only a shortcut */
  ticks.forEach((li, i) => li.addEventListener("click", () => {
    if (!healPinned()) return paintHeal(i);
    const dist = pin.offsetHeight - innerHeight + 96, y = scrollY + pin.getBoundingClientRect().top + dist * i / (ticks.length - 1);
    window.__lenis ? window.__lenis.scrollTo(y) : scrollTo({ top: y, behavior: "smooth" });
  }));
  if (window.ScrollTrigger) ticks.forEach((li, i) => ScrollTrigger.create({ trigger: li, start: "top 67%", end: "bottom 67%", onToggle: s => s.isActive && !healPinned() && paintHeal(i) }));
  paintHeal(0);
  addEventListener("scroll", healScroll, { passive: true }); addEventListener("resize", healScroll); healScroll();

  /* ---------- FAQ: gold accordion, one open at a time ---------- */
  const faq = $("#faq");
  if (faq) {
    const qs = $$(".qa__i", faq);
    const setQ = (it, on) => { it.classList.toggle("is-open", on); $("button", it).setAttribute("aria-expanded", String(on)); };
    qs.forEach(it => $("button", it).addEventListener("click", () => {
      const on = !it.classList.contains("is-open");
      qs.forEach(x => setQ(x, false)); setQ(it, on);
    }));
  }

  /* ---------- does it hurt ---------- */
  const SENS = {
    low: "יש לקוחות שמרגישות נינוחות מאוד ואפילו נרדמות במהלך הטיפול.",
    mid: "התחושה משתנה מאישה לאישה. חשוב לי שתרגישי בנוח ושתדעי מה קורה בכל שלב.",
    high: "במהלך הטיפול ניתן להיעזר בחומרי אלחוש מתאימים, בהתאם לצורך ולהנחיות הבטיחות. נתקדם בקצב שמתאים לך."
  };
  const sensOut = $("[data-sens-out]");
  $$("[data-sens-v]").forEach(b => b.addEventListener("click", () => {
    $$("[data-sens-v]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    sensOut.textContent = SENS[b.dataset.sensV];
    if (hasGsap && !reduced) gsap.fromTo(sensOut, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: "expo.out" });
  }));

  /* ---------- hero seal: text set on a circle, read right-to-left (counter-clockwise) ---------- */
  $$("[data-seal]").forEach(ring => {
    const chars = [...ring.dataset.seal], step = 360 / chars.length;
    chars.forEach((ch, i) => { const s = document.createElement("span"); s.textContent = ch; s.style.setProperty("--a", (-i * step) + "deg"); ring.append(s); });
  });

  /* ---------- lazy film ---------- */
  $$("[data-lazy-video]").forEach(v => new IntersectionObserver(([en], o) => {
    if (!en.isIntersecting) return; o.disconnect();
    v.src = v.dataset.src; if (!reduced) v.play().catch(() => {});
  }, { rootMargin: "200px" }).observe(v));

  /* ---------- form → Google Sheet → thank-you page ---------- */
  const err = (id, on) => { $("#" + id).hidden = !on; };
  /* a fixed field drops its error right away */
  [["f-name", "e-name"], ["f-phone", "e-phone"], ["f-mail", "e-mail"], ["f-ok", "e-ok"]].forEach(([f, e]) => {
    const n = $("#" + f); if (!n) return;
    n.addEventListener(n.type === "checkbox" ? "change" : "input", () => { if (n.getAttribute("aria-invalid") === "true" || !$("#" + e).hidden) { n.removeAttribute("aria-invalid"); err(e, false); } });
  });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const name = $("#f-name"), phone = $("#f-phone"), mail = $("#f-mail"), ok = $("#f-ok");
    const digits = phone.value.replace(/\D/g, "");
    const vName = name.value.trim().length > 1, vPhone = /^0\d{8,9}$/.test(digits) || /^972\d{8,9}$/.test(digits), vOk = ok.checked;
    name.setAttribute("aria-invalid", String(!vName)); err("e-name", !vName);
    phone.setAttribute("aria-invalid", String(!vPhone)); err("e-phone", !vPhone);
    const vMail = !mail.value.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim());   // optional: empty is fine
    mail.setAttribute("aria-invalid", String(!vMail)); err("e-mail", !vMail);
    ok.setAttribute("aria-invalid", String(!vOk)); err("e-ok", !vOk);
    if (!vName) return name.focus(); if (!vPhone) return phone.focus(); if (!vMail) return mail.focus(); if (!vOk) return ok.focus();
    /* the enquiry becomes a row in Ruth's Google Sheet (functions/api/leads.js), and only a saved one reaches the thank-you page */
    const kinds = { brows: "איפור קבוע לגבות", lips: "איפור קבוע לשפתיים", both: "איפור קבוע לגבות ולשפתיים" };
    const kind = $("input[name=kind]:checked", form).value;
    const go = $(".form__go", form), done = $("#done", form);
    if (go.disabled) return;
    go.dataset.label = go.dataset.label || go.textContent; go.disabled = true; go.textContent = "שולחת…"; done.hidden = true;
    fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name.value.trim(), phone: phone.value.trim(), mail: mail.value.trim(), kind: kinds[kind], trap: $("#f-trap").value }) })
      .then(async r => { if (!r.ok) throw new Error(r.status + " " + await r.text()); })
      .then(() => {
        /* the first name and the treatment for the thank-you page (this tab only, never in the URL) */
        try {
          sessionStorage.setItem("ruthLeadName", name.value.trim().split(/\s+/)[0]);
          sessionStorage.setItem("ruthLeadKind", kind);
        } catch (_) {}
        location.href = "thanks.html";
      })
      .catch(e => {
        console.error("the enquiry was not saved to the sheet:", e);
        go.disabled = false; go.textContent = go.dataset.label;
        done.innerHTML = 'הפרטים לא נשלחו. אפשר לנסות שוב, או <a target="_blank" rel="noopener">לכתוב לרות בוואטסאפ</a>.';
        $("a", done).href = "https://wa.me/" + (window.RUTH_WA_CMS || RUTH_WA) + "?text=" + encodeURIComponent("היי רות, אשמח לשמוע פרטים על איפור קבוע");
        done.hidden = false;
      });
  });
  addEventListener("pageshow", e => {
    if (!e.persisted) return;
    const go = $(".form__go"); if (go && go.dataset.label) { go.disabled = false; go.textContent = go.dataset.label; }
    if (fDlg && fDlg.open) fDlg.close();
  });

  /* ---------- the process: one continuous path 1→2→3, turning down and back 4→5→6.
     The gold line runs along it and each stop lights up when the line arrives. ---------- */
  const stepsEl = $(".steps");
  if (stepsEl) {
    const lis = $$(".steps__i", stepsEl), animate = hasGsap && !reduced;
    stepsEl.insertAdjacentHTML("afterbegin", '<svg class="steps__path" aria-hidden="true"><path class="steps__bg"/><path class="steps__fg"/></svg>');
    const bgP = $(".steps__bg", stepsEl), fgP = $(".steps__fg", stepsEl);
    let stops = [], total = 0, reached = animate ? -1 : lis.length - 1;
    const build = () => {
      const box = stepsEl.getBoundingClientRect(), wide = matchMedia("(min-width: 821px)").matches;
      const pts = lis.map(li => { const r = $(".steps__n", li).getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; });
      const segs = [`M${pts[0][0]} ${pts[0][1]}`];
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        if (wide && Math.abs(x1 - x0) < 4 && y1 > y0 + 4) {
          const xl = Math.min(x0, 0) - Math.min(56, parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--margin")) * .45 || 40);
          const r = Math.min(48, (y1 - y0) / 2);
          segs.push(`L${xl + r} ${y0} Q${xl} ${y0} ${xl} ${y0 + r} L${xl} ${y1 - r} Q${xl} ${y1} ${xl + r} ${y1} L${x1} ${y1}`);
        } else segs.push(`L${x1} ${y1}`);
      }
      stops = segs.map((_, i) => { fgP.setAttribute("d", segs.slice(0, i + 1).join(" ")); return i ? fgP.getTotalLength() : 0; });
      const d = segs.join(" ");
      fgP.setAttribute("d", d); bgP.setAttribute("d", d);
      total = fgP.getTotalLength();
      fgP.style.strokeDasharray = total;
      fgP.style.strokeDashoffset = reached < 0 ? total : total - stops[reached];
    };
    const light = k => { lis[k].classList.add("is-on", "is-hit"); };
    if (!animate) lis.forEach((li, k) => light(k));
    build();
    document.fonts.ready.then(build);
    addEventListener("resize", () => requestAnimationFrame(build));
    if (animate) {
      ScrollTrigger.addEventListener("refresh", build);
      const reach = i => {
        if (i <= reached) return;
        const from = reached, a = from < 0 ? 0 : stops[from], span = Math.max(1, stops[i] - a), dur = Math.min(1.6, .55 + span / 900);
        reached = i;
        gsap.to(fgP, { strokeDashoffset: total - stops[i], duration: dur, ease: "power1.inOut", overwrite: true });
        for (let k = from + 1; k <= i; k++) gsap.delayedCall(dur * (stops[k] - a) / span, () => light(k));
      };
      lis.forEach((li, i) => ScrollTrigger.create({ trigger: li, start: "top 82%", once: true, onEnter: () => reach(i) }));
    }
  }

  /* ---------- PMU vs tattoo: switch the comparison and the needle depth ---------- */
  const dp = $(".depth--v2");
  if (dp) $$(".dp__b", dp).forEach(b => b.addEventListener("click", () => {
    dp.dataset.mode = b.dataset.mode;
    $$(".dp__b", dp).forEach(x => x.setAttribute("aria-pressed", String(x === b)));
  }));

  /* ---------- motion (seasoning only) ---------- */
  if (!hasGsap || reduced) { $$(".swipe,.ft__browwrap").forEach(s => s.style.setProperty("--rv", 130)); $$(".depth--v2").forEach(s => s.classList.add("is-in")); $$(".cs__line li").forEach(li => li.classList.add("is-lit")); $$(".cred").forEach(c => c.classList.add("is-in")); return; }

  document.fonts.ready.then(() => {
    const st = { p: 0 }, fig = $$(".hero__obj").find(f => f.offsetParent) || $(".hero__obj");
    const split = !!$(".spec--split", fig);
    const setP = () => fig.style.setProperty("--p", st.p.toFixed(4));
    const tl = gsap.timeline({ delay: .25 })
      .from($(".spec", fig), { scale: .94, opacity: 0, duration: 1.2, ease: "expo.out" });
    if (split) tl.fromTo(st, { p: 0 }, { p: .55, duration: 1.6, ease: "expo.out", onUpdate: setP }, "<.2");
    tl.from($(".hero__proof", fig), { opacity: 0, y: 12, duration: .6, ease: "power3.out" }, "<.6");
    if (split) tl.add(() => {
        gsap.to(st, { p: 1, ease: "none", onUpdate: setP,
          scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom 30%", scrub: 1 } });
      });
    if (matchMedia("(min-width: 821px)").matches) gsap.to(fig, { yPercent: -8, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 1 } });

    /* morning: the beam crosses the illustration while the story turns */
    const ba = $(".ba");
    if (ba) {
      const o = { p: 0 }, setBa = () => ba.style.setProperty("--p", o.p.toFixed(4)); setBa();
      gsap.to(o, { p: 1, ease: "none", onUpdate: setBa,
        scrollTrigger: { trigger: ba, start: "top 85%", end: "center 45%", scrub: 1 } });
    }
    gsap.to(".swipe", { "--rv": 130, duration: 3.2, ease: "sine.inOut",
      scrollTrigger: { trigger: ".swipe", start: matchMedia("(max-width: 820px)").matches ? "top 62%" : "top 85%", once: true } });
    /* small labels, columns, lists and images arrive softly */
    ScrollTrigger.batch(".mod", { start: "top 92%", once: true,
      onEnter: els => gsap.from(els, { opacity: 0, y: 14, duration: .8, ease: "power3.out", stagger: .08 }) });
    const faqPin = matchMedia("(min-width: 821px) and (min-height: 600px)").matches && $("#faq");
    ScrollTrigger.batch(".mag__col,.facts li," + (faqPin ? ".hurt .qa__i," : ".qa__i,") + ".sens,.price>div,.ft__acts,.ft__grid>*", { start: "top 90%", once: true,
      onEnter: els => gsap.from(els, { opacity: 0, y: 28, duration: .9, ease: "expo.out", stagger: .07 }) });
    ScrollTrigger.batch(".spec--small,.path__film .spec", { start: "top 88%", once: true,
      onEnter: els => gsap.from(els, { opacity: 0, scale: .82, rotate: -4, duration: 1.2, ease: "expo.out", stagger: .1 }) });

    /* price: the number counts up */
    $$(".price dt bdi").forEach(b => {
      const txt = b.textContent, n = parseFloat(txt.replace(/[^\d.]/g, ""));
      if (!/^₪[\d,]+$/.test(txt)) return;
      const o = { v: 0 };
      gsap.to(o, { v: n, duration: 1.6, ease: "power3.out", onUpdate: () => (b.textContent = "₪" + Math.round(o.v).toLocaleString("en-US")),
        scrollTrigger: { trigger: b, start: "top 88%", once: true } });
    });

    /* FAQ (desktop): the section holds still while it reveals, then lets the page move on */
    if (faqPin) {
      const fq = $("#faq"), img = $(".spec--small", fq), items = $$(".qa__i", fq);
      const ftl = gsap.timeline({ defaults: { ease: "none" },
        scrollTrigger: { trigger: fq, start: "top top", end: "+=110%", pin: true, scrub: .8, anticipatePin: 1 } });
      if (img) ftl.fromTo(img, { clipPath: "circle(0% at 50% 50%)", scale: 1.25 }, { clipPath: "circle(50% at 50% 50%)", scale: 1, duration: .35 }, 0);
      ftl.fromTo($(".faq__more", fq), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .2, stagger: .2 }, .05)
         .fromTo(items, { opacity: 0, y: 46, x: -30 }, { opacity: 1, y: 0, x: 0, duration: .3, stagger: .07 }, .15)
         .to({}, { duration: .1 });
      window.__faqST = ftl.scrollTrigger;
    }

    /* מי אני: credential cards rise in turn, then each plays its own moment */
    if ($(".creds")) {
      gsap.set(".cred", { opacity: 0, y: 48 });
      ScrollTrigger.create({ trigger: ".creds", start: "top 80%", once: true, onEnter: () => {
        gsap.to(".cred", { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: .14, clearProps: "transform,opacity" });
        $$(".cred").forEach((c, i) => setTimeout(() => c.classList.add("is-in"), 250 + i * 220));
        const num = $(".cred__num");
        if (num) {
          const o = { v: 0 };
          gsap.to(o, { v: +num.dataset.to, duration: 1.4, delay: .9, ease: "power2.out", onUpdate: () => (num.textContent = Math.round(o.v)) });
          gsap.fromTo(num, { scale: .4, opacity: 0 }, { scale: 1, opacity: 1, transformOrigin: "50% 50%", duration: 1.4, delay: .9, ease: "elastic.out(1,.55)" });
        }
        const path = $(".cred__path"), car = $(".cred__car");
        if (path && car) {
          const L = path.getTotalLength(), o = { t: 0 };
          gsap.to(o, { t: 1, duration: 1.8, delay: .9, ease: "power2.inOut", onUpdate: () => { const pt = path.getPointAtLength(o.t * L); car.setAttribute("cx", pt.x); car.setAttribute("cy", pt.y); } });
        }
      } });
    }

    /* מי אני: the name opens out from behind the portrait */
    if ($(".mag__mast")) {
      const mtl = gsap.timeline({ scrollTrigger: { trigger: ".mag__mast", start: "top 85%", end: "center 45%", scrub: 1 } });
      mtl.fromTo(".mag__w--a", { x: -140, opacity: .15 }, { x: 0, opacity: 1, ease: "none" }, 0)
         .fromTo(".mag__w--b", { x: 140, opacity: .15 }, { x: 0, opacity: 1, ease: "none" }, 0)
         .fromTo(".mag__plate", { scale: .9 }, { scale: 1, ease: "none" }, 0);
    }

    /* PMU vs tattoo: the needle drops in */
    if (dp) ScrollTrigger.create({ trigger: ".skin", start: "top 75%", once: true, onEnter: () => dp.classList.add("is-in") });

    /* mobile: "הגיע הזמן להתחדש" is its own screen and rises softly; then the "event soon" card follows */
    const csHead = $(".consult--v2 .cs__head");
    if (csHead && matchMedia("(max-width: 820px)").matches) {
      const h = $(".cs__h", csHead);
      h.removeAttribute("data-reveal");
      h.innerHTML = h.innerHTML.split(/<br\s*\/?>/i).map(t => `<span class="cs__ln"><span>${t}</span></span>`).join("");
      const parts = [$(".mod", csHead), ...$$(".cs__ln > span", csHead), $(".consult__lead", csHead), $(".consult__area", csHead)].filter(Boolean);
      gsap.set(parts, { opacity: 0 });
      const htl = gsap.timeline({ paused: true })
        .fromTo(parts[0], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .8, ease: "power2.out" }, 0)
        .fromTo($$(".cs__ln > span", csHead), { opacity: 0, yPercent: 110, filter: "blur(8px)" }, { opacity: 1, yPercent: 0, filter: "blur(0px)", duration: 1.4, ease: "expo.out", stagger: .22 }, .2)
        .fromTo([$(".consult__lead", csHead), $(".consult__area", csHead)], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: .15 }, .9);
      ScrollTrigger.create({ trigger: csHead, start: "top 65%", once: true, onEnter: () => htl.play() });
      gsap.from(".consult--v2 .now", { y: 70, opacity: 0, duration: 1.3, ease: "expo.out",
        scrollTrigger: { trigger: ".consult--v2 .now", start: "top 82%", once: true } });
    }

    /* the invitation: the form card rises, 45 counts up, the line runs to "the event" */
    gsap.from(".consult--v2 .form", { y: 80, opacity: 0, rotateX: 8, transformPerspective: 1200, transformOrigin: "50% 100%", duration: 1.3, ease: "expo.out",
      scrollTrigger: { trigger: ".cs__grid", start: "top 80%", once: true } });
    const c45 = $("[data-count]");
    if (c45) { const o = { v: 0 }, to = +c45.dataset.count;
      gsap.to(o, { v: to, duration: 1.8, ease: "power2.out", onUpdate: () => (c45.textContent = Math.round(o.v)), scrollTrigger: { trigger: c45, start: "top 85%", once: true } }); }
    const csl = $(".cs__line");
    if (csl) {
      const lis = $$("li", csl), ctl = gsap.timeline({ paused: true });
      ctl.fromTo(csl, { "--cs": 0 }, { "--cs": 1, duration: 2.2, ease: "power1.inOut" }, 0);
      lis.forEach((li, i) => ctl.call(() => li.classList.add("is-lit"), null, i * (2.2 / (lis.length - 1))));
      ScrollTrigger.create({ trigger: csl, start: "top 85%", once: true, onEnter: () => ctl.play() });
    }
    gsap.from(".ft__big", { y: 50, opacity: 0, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: ".ft--v2", start: "top 80%", once: true } });

    gsap.to(".ft__browwrap", { "--rv": 130, duration: 2.6, ease: "sine.inOut", scrollTrigger: { trigger: ".ft--v2", start: "top 85%", once: true } });
    gsap.from(".diag__obj .spec", { scale: .9, opacity: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: ".diag", start: "top 60%", once: true } });
    /* voices: each screenshot arrives like a new message: typing dots, then the message pops in */
    const wall = $(".voices__wall");
    if (wall) {
      /* each message waits for its own moment in the scroll */
      $$("figure", wall).forEach(f => {
        f.classList.add("is-wait");
        f.insertAdjacentHTML("beforeend", '<span class="v-typing" aria-hidden="true"><i></i><i></i><i></i></span>');
        const dots = $(".v-typing", f), img = $("img", f);
        gsap.set(dots, { opacity: 0 }); gsap.set(img, { opacity: 0 });
        const tl = gsap.timeline({ paused: true });
        tl.fromTo(dots, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .3, ease: "back.out(2.2)" }, 0)
          .to(dots, { opacity: 0, scale: .5, duration: .2, ease: "power2.in" }, .75)
          .call(() => f.classList.remove("is-wait"), null, .85)
          .fromTo(img, { opacity: 0, y: 22, scale: .92 }, { opacity: 1, y: 0, scale: 1, duration: .75, ease: "back.out(1.5)", transformOrigin: "100% 100%" }, .85);
        ScrollTrigger.create({ trigger: f, start: "top 82%", once: true, onEnter: () => tl.play() });
      });
    }

    ScrollTrigger.refresh();
    /* the page height changes after load (late images, video): measure the triggers again whenever it does */
    let lastH = document.body.scrollHeight, rto;
    new ResizeObserver(() => {
      const hh = document.body.scrollHeight;
      if (Math.abs(hh - lastH) < 3) return;
      lastH = hh; clearTimeout(rto); rto = setTimeout(() => ScrollTrigger.refresh(), 200);
    }).observe(document.body);
  });
}));

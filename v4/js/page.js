/* Ruth Soffer · landing v4 · page script (runs after gsap-boot.js) */
const RUTH_WA = "";          // e.g. "9725XXXXXXXX"
const FORM_ENDPOINT = "";    // e.g. a Make / Formspree URL

document.addEventListener("DOMContentLoaded", () => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasG = typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined";
  const mobile = () => innerWidth <= 820;
  const store = { get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} } };

  /* ---------- smooth anchors through Lenis ---------- */
  $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
    const id = a.getAttribute("href"); if (id.length < 2) return;
    const t = $(id); if (!t) return;
    e.preventDefault(); closeMenu();
    if (window.__lenis) window.__lenis.scrollTo(t, { offset: -80, duration: 1.3 });
    else t.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    if (id === "#contact") setTimeout(() => $("#f-name")?.focus({ preventScroll: true }), reduced ? 0 : 1200);
  }));

  /* ---------- header: solid after hero, scrollspy ---------- */
  const hdr = $("[data-hdr]"), hero = $(".hero");
  new IntersectionObserver(([e]) => { hdr.classList.toggle("is-solid", !e.isIntersecting); document.body.classList.toggle("at-hero", e.isIntersecting); }, { rootMargin: "-90px 0px 0px 0px", threshold: 0 }).observe(hero);
  const navLinks = $$(".hdr__nav a");
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    navLinks.forEach(a => a.setAttribute("aria-current", a.getAttribute("href") === "#" + e.target.id ? "true" : "false"));
  }), { rootMargin: "-45% 0px -50% 0px" });
  ["works", "healing", "process", "about", "faq"].forEach(id => { const s = document.getElementById(id); if (s) spy.observe(s); });

  /* ---------- mobile menu ---------- */
  const menuBtn = $("[data-menu]"), mnav = $("#mnav");
  function closeMenu() { if (!mnav || mnav.hidden) return; mnav.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); document.body.style.overflow = ""; }
  menuBtn?.addEventListener("click", () => {
    const open = mnav.hidden; mnav.hidden = !open; menuBtn.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : ""; hdr.classList.toggle("menu-open", open);
  });
  addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });

  /* ---------- hero intro ---------- */
  const heroVid = $(".chip video");
  if (reduced && heroVid) { heroVid.removeAttribute("autoplay"); heroVid.pause(); }
  if (hasG && !reduced) {
    const brow = $(".brow");
    const tl = gsap.timeline({ defaults: { ease: "expo.out" }, delay: .15 });
    tl.from(".hl__in", { yPercent: 108, duration: 1.25, stagger: .13 })
      .from(".chip", { scaleX: 0, transformOrigin: "100% 50%", duration: 1.3 }, "-=.9")
      .fromTo(brow, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1.1, ease: "power2.inOut" }, "-=.8")
      .from(".hero__copy > *, .hero__facts li", { y: 22, opacity: 0, duration: .8, stagger: .07, ease: "power3.out" }, "-=.7")
      .from(".hero__top .label", { opacity: 0, duration: .6 }, 0);
    /* hero exit: the word lifts, the capsule widens */
    gsap.to(".hero__h", { yPercent: -14, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".chip", { scaleY: 1.18, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
  }

  /* ---------- the morning clock ---------- */
  const clock = $("[data-clock]");
  if (clock) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const t = e.target.dataset.time; if (clock.textContent === t) return;
      if (hasG && !reduced) gsap.timeline().to(clock, { yPercent: -40, opacity: 0, duration: .22, ease: "power2.in" })
        .add(() => { clock.textContent = t; }).fromTo(clock, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .5, ease: "expo.out" });
      else clock.textContent = t;
    }), { rootMargin: "-45% 0px -45% 0px" });
    $$(".morning__list li").forEach(li => io.observe(li));
  }

  /* ---------- two doors: brows / lips ---------- */
  const doors = $$("[data-door]"), doorsWrap = $(".doors"), figs = $$(".strip figure"), strip = $("[data-strip]");
  const NAMES = { brows: "גבות", lips: "שפתיים" };
  function pick(kind, save = true) {
    doors.forEach(d => d.setAttribute("aria-pressed", String(d.dataset.door === kind)));
    doorsWrap.classList.toggle("has-pick", !!kind);
    figs.forEach(f => { f.hidden = !!kind && f.dataset.kind !== kind; });
    $("[data-strip-n]").textContent = figs.filter(f => !f.hidden).length;
    if (strip) strip.scrollLeft = 0;
    $$("[data-cta-label]").forEach(b => { if (!b.closest(".hdr")) b.textContent = kind ? "אני רוצה פרטים על " + NAMES[kind] : "אני רוצה פרטים"; });
    const r = $(`.choice input[value="${kind || "both"}"]`); if (r) r.checked = true;
    if (save) store.set("ruth-door", kind || "");
    if (hasG && !reduced) gsap.fromTo(figs.filter(f => !f.hidden), { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: .7, stagger: .05, ease: "expo.out" });
  }
  doors.forEach(d => d.addEventListener("click", () => pick(d.getAttribute("aria-pressed") === "true" ? null : d.dataset.door)));
  const saved = store.get("ruth-door"); if (saved) pick(saved, false);

  /* strip: buttons + drag (no wheel hijack) */
  if (strip) {
    const step = dir => { const f = figs.find(x => !x.hidden); const w = f ? f.getBoundingClientRect().width + 20 : 400; strip.scrollBy({ left: dir * w, behavior: reduced ? "auto" : "smooth" }); };
    $("[data-strip-next]").addEventListener("click", () => step(-1));   /* RTL: next is to the left */
    $("[data-strip-prev]").addEventListener("click", () => step(1));
    strip.addEventListener("keydown", e => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
    if (matchMedia("(pointer:fine)").matches) {
      let down = false, sx = 0, sl = 0, moved = 0;
      strip.addEventListener("pointerdown", e => { down = true; moved = 0; sx = e.clientX; sl = strip.scrollLeft; strip.setPointerCapture(e.pointerId); });
      strip.addEventListener("pointermove", e => { if (!down) return; const dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx)); if (moved > 4) strip.classList.add("is-drag"); strip.scrollLeft = sl - dx; });
      const up = () => { down = false; strip.classList.remove("is-drag"); };
      strip.addEventListener("pointerup", up); strip.addEventListener("pointercancel", up);
    }
  }

  /* ---------- lazy videos ---------- */
  const vio = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (!v.src && v.dataset.src) v.src = v.dataset.src; if (!reduced) v.play().catch(() => {}); }
    else v.pause();
  }), { rootMargin: "200px 0px" });
  $$("[data-lazy-video]").forEach(v => vio.observe(v));
  if (heroVid && !reduced) new IntersectionObserver(([e]) => e.isIntersecting ? heroVid.play().catch(() => {}) : heroVid.pause()).observe(heroVid);

  /* ---------- scroll seasoning ---------- */
  if (hasG && !reduced) {
    $$("[data-drift]").forEach(c => gsap.fromTo(c, { y: 0 }, { y: +c.dataset.drift, ease: "none", scrollTrigger: { trigger: ".wa", start: "top bottom", end: "bottom top", scrub: true } }));
    gsap.fromTo("[data-drift-num]", { yPercent: 14 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: ".now", start: "top bottom", end: "bottom bottom", scrub: true } });
    gsap.from(".six", { yPercent: 30, ease: "none", scrollTrigger: { trigger: ".about", start: "top 60%", end: "bottom bottom", scrub: true } });
    gsap.fromTo(".about__photo img", { yPercent: -8 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: ".about", start: "top bottom", end: "bottom top", scrub: true } });
    gsap.from(".hb", { opacity: 0, scaleX: -.6, duration: 1.1, stagger: .12, ease: "expo.out", scrollTrigger: { trigger: ".heal__line", start: "top 80%", once: true } });
    gsap.from(".steps li", { y: 30, opacity: 0, duration: .8, stagger: .08, ease: "power3.out", scrollTrigger: { trigger: ".steps", start: "top 80%", once: true } });
    gsap.from(".stats div", { y: 30, opacity: 0, duration: .8, stagger: .08, ease: "power3.out", scrollTrigger: { trigger: ".stats", start: "top 85%", once: true } });
  }

  /* ---------- depth gauge (signature) ---------- */
  const g = $("[data-gauge]");
  if (g) {
    const NS = "http://www.w3.org/2000/svg", layer = $("[data-dots]", g), needle = $("[data-needle]", g), blur = $("[data-blur]", g);
    const range = $("[data-years]", g), timeBox = range.closest(".time"), readT = $("[data-read-t]", g), readP = $("[data-read-p]", g);
    const segs = $$("[data-mode]", g);
    const rnd = (a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(20261201);
    const surf = x => 150 - 10 * Math.sin((x / 1000) * Math.PI * 2.2);    /* approximate skin surface */
    const dots = [];
    for (let i = 0; i < 150; i++) {
      const x = 500 + (rnd() - .5) * 2 * 170 * Math.sqrt(rnd());
      const c = document.createElementNS(NS, "circle");
      const r = 3 + rnd() * 3.4;
      c.setAttribute("cx", x.toFixed(1)); c.setAttribute("r", r.toFixed(1));
      layer.appendChild(c);
      dots.push({ c, x, r, pmu: surf(x) + 12 + rnd() * 62, tat: 272 + rnd() * 200, k: rnd() });
    }
    const lerp = (a, b, t) => a + (b - a) * t;
    const mix = (h1, h2, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(h1), B = p(h2); return "rgb(" + A.map((v, i) => Math.round(lerp(v, B[i], t))).join(",") + ")"; };
    const TXT = {
      pmu: [
        ["איפור קבוע · ביום הטיפול", "עובדים בתנועת ריחוף עדינה על השכבה העליונה של העור. הגוון מודגש ביום הטיפול."],
        ["איפור קבוע · אחרי שנה", "הרכב הפיגמנטים עדין יותר, והצבע דוהה בהדרגה עם הזמן."],
        ["איפור קבוע · אחרי כמה שנים", "הגוון דוהה בהדרגה לאורך שנה עד מספר שנים, וייתכן שיהיה צורך ברענון בהמשך."]
      ],
      tat: [
        ["קעקוע · ביום הטיפול", "הפיגמנט מוחדר לשכבה עמוקה יותר של העור."],
        ["קעקוע · אחרי שנה", "משתמשים בפיגמנטים בעלי הרכב מרוכז וכבד יותר, שנשארים בעור לאורך שנים רבות."],
        ["קעקוע · אחרי כמה שנים", "משתמשים בפיגמנטים בעלי הרכב מרוכז וכבד יותר, שנשארים בעור לאורך שנים רבות."]
      ]
    };
    const PHASE = ["ביום הטיפול", "אחרי שנה", "אחרי כמה שנים"];
    let mode = "pmu", t = 0, shown = { y: null };
    function paint(animate) {
      const deep = mode === "tat";
      needle.style.transform = `translateY(${deep ? 330 : 128}px)`;
      dots.forEach(d => {
        const y = deep ? d.tat : d.pmu;
        let op, col, rr;
        if (deep) { op = .92 - t * .08; col = mix("#2A2224", "#4A5677", Math.min(1, t * 1.2)); rr = d.r * (1 + t * .45); }
        else { op = Math.max(.06, 1 - t * (.78 + d.k * .2)); col = mix("#7A2A20", "#C79486", t); rr = d.r * (1 - t * .25); }
        d.c.setAttribute("fill", col); d.c.setAttribute("fill-opacity", op.toFixed(3)); d.c.setAttribute("r", rr.toFixed(2));
        if (animate && hasG && !reduced) gsap.to(d.c, { attr: { cy: y }, duration: .9 + d.k * .5, ease: "expo.out", delay: .15 + d.k * .25 });
        else d.c.setAttribute("cy", y.toFixed(1));
      });
      blur.setAttribute("stdDeviation", deep ? (t * 3.2).toFixed(2) : "0");
      const ph = t < .34 ? 0 : t < .8 ? 1 : 2;
      readT.textContent = TXT[mode][ph][0]; readP.textContent = TXT[mode][ph][1];
      range.setAttribute("aria-valuetext", PHASE[ph]);
      range.style.setProperty("--p", (t * 100) + "%");
    }
    segs.forEach(b => b.addEventListener("click", () => {
      mode = b.dataset.mode; segs.forEach(s => s.setAttribute("aria-pressed", String(s === b))); paint(true);
    }));
    timeBox.classList.add("hint");
    range.addEventListener("input", () => { t = range.value / 100; timeBox.classList.remove("hint"); paint(false); });
    paint(false);
    /* first view: the needle lands */
    if (hasG && !reduced) {
      needle.style.transition = "none"; needle.style.transform = "translateY(0px)";
      dots.forEach(d => d.c.setAttribute("fill-opacity", 0));
      ScrollTrigger.create({ trigger: g, start: "top 70%", once: true, onEnter: () => { needle.style.transition = ""; requestAnimationFrame(() => paint(true)); } });
    }
  }

  /* ---------- FAQ: accordion on phone only ---------- */
  if (mobile()) $$(".faq details").forEach((d, i) => { if (i > 0) d.removeAttribute("open"); });

  /* ---------- WhatsApp ---------- */
  if (RUTH_WA) { const wa = $("[data-wa]"); wa.href = "https://wa.me/" + RUTH_WA + "?text=" + encodeURIComponent("היי רות, אשמח לשמוע פרטים על איפור קבוע"); wa.target = "_blank"; wa.rel = "noopener"; }

  /* ---------- form ---------- */
  const form = $("[data-form]");
  form?.addEventListener("submit", async e => {
    e.preventDefault();
    const name = form.name.value.trim(), phone = form.phone.value.replace(/[^\d+]/g, "");
    const bad = [[form.name, name.length < 2], [form.phone, phone.length < 9]];
    bad.forEach(([el, b]) => el.setAttribute("aria-invalid", String(b)));
    const err = $("[data-err]", form);
    if (bad.some(([, b]) => b)) { err.hidden = false; (bad.find(([, b]) => b)[0]).focus(); return; }
    err.hidden = true;
    const data = { name, phone, kind: form.kind.value, source: "landing-v4" };
    try { if (FORM_ENDPOINT) await fetch(FORM_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }); } catch (_) {}
    const ok = $("[data-ok]", form); ok.hidden = false; ok.focus();
  });
});

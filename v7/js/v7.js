/* Ruth Soffer · V7 · motion that carries an idea
   1 hero: the eye opens (horizontal slit → frame) while "להתעורר" wakes from thin to bold
   2 morning: a pinned stage — the scroll advances the clock and draws each scene in one line
   3 the Beauty Stroke: the slider wedge, the stroke under the turning sentence
   4 works: slots for the magazine spread + cinematic crop reveals
   Everything reads and works with JS off or reduced motion. */
document.addEventListener("DOMContentLoaded", () => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasG = typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined";
  const phone = () => innerWidth <= 820;

  /* ---------- 1 · hero ---------- */
  const media = $("[data-hero-media]"), wake = $("[data-wake]");
  if (hasG && !reduced && media) {
    const img = media.querySelector("img");
    const tl = gsap.timeline({ defaults: { ease: "expo.out" }, delay: .1 });
    tl.fromTo(media, { clipPath: "inset(49.6% 0% 49.6% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 2.1, ease: "expo.inOut" })
      .fromTo(img, { scale: 1.18 }, { scale: 1, duration: 2.6, ease: "expo.out" }, "<.15")
      .fromTo(".hero .hl__in", { yPercent: 105 }, { yPercent: 0, duration: 1.3, stagger: .12 }, .55)
      .fromTo(wake, { fontWeight: 100 }, { fontWeight: 700, duration: 2.2, ease: "power2.inOut" }, .9)
      .fromTo(".hero__copy > *", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .9, stagger: .08, ease: "power3.out" }, 1.5);
    // scroll: the photo slowly closes in, the type lifts a touch faster than the page
    gsap.to(img, { scale: 1.08, yPercent: 4, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    const inset = document.querySelector("[data-hero-inset]");
    if (inset) {
      tl.fromTo(inset, { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 1.4, ease: "expo.inOut" }, 1.2)
        .fromTo(inset.querySelector("img"), { scale: 1.3 }, { scale: 1, duration: 1.8, ease: "expo.out" }, 1.25);
      gsap.to(inset, { yPercent: -45, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    }
    // a breath of life: on a mouse, the photo leans toward the pointer
    if (matchMedia("(pointer:fine)").matches) {
      const qx = gsap.quickTo(img, "x", { duration: 1.2, ease: "power3.out" }), qy = gsap.quickTo(img, "y", { duration: 1.2, ease: "power3.out" });
      document.querySelector(".hero").addEventListener("pointermove", e => { qx((e.clientX / innerWidth - .5) * -24); qy((e.clientY / innerHeight - .5) * -16); });
    }
    gsap.to(".hero__h", { yPercent: -18, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  }

  /* ---------- 2 · morning story ---------- */
  const story = $("[data-story]");
  if (story && hasG && !reduced) {
    story.classList.add("is-live");
    const scenes = $$(".scene", story), clock = $("[data-clock]"), bar = $("[data-story-bar]"), sky = $$(".story__sky i", story);
    const n = scenes.length;
    const setOn = i => scenes.forEach((s, k) => s.classList.toggle("is-on", k === i));
    setOn(0);
    const tl = gsap.timeline({ defaults: { ease: "none" } });
    scenes.forEach((s, i) => {
      const lines = $$(".ln", s), fills = $$(".fl", s), text = $$(".h3, p:not(.label)", s);
      const at = i * 1;                     // each scene owns one unit of the timeline
      tl.call(() => { setOn(i); clock.textContent = s.dataset.time; }, null, at + .001);
      if (i > 0 && sky[i]) tl.fromTo(sky[i], { opacity: 0 }, { opacity: 1, duration: .3, ease: "power1.inOut" }, at - .15);
      tl.fromTo(text, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .18, stagger: .04, ease: "power2.out" }, at);
      tl.fromTo(lines, { strokeDashoffset: 1.02 }, { strokeDashoffset: 0, duration: .3, stagger: .035 }, at + .02);
      tl.fromTo(fills, { opacity: 0 }, { opacity: 1, duration: .12 }, at + .42);
      if (i < n - 1) {
        tl.to(lines, { strokeDashoffset: -1.02, duration: .22, stagger: .02 }, at + .8);
        tl.to(fills, { opacity: 0, duration: .1 }, at + .8);
        tl.to(text, { opacity: 0, y: -16, duration: .12 }, at + .86);
      }
    });
    tl.call(() => { setOn(n - 1); clock.textContent = scenes[n - 1].dataset.time; }, null, n - .2);
    // the clock & scene must follow the scroll backwards too
    const st = ScrollTrigger.create({
      trigger: story, start: "top top", end: () => "+=" + innerHeight * (n + .4), pin: ".story__stage", scrub: .6, animation: tl,
      onUpdate: self => {
        const i = Math.min(n - 1, Math.floor(self.progress * tl.duration()));
        if (!scenes[i].classList.contains("is-on")) { setOn(i); clock.textContent = scenes[i].dataset.time; }
        bar.style.transform = "scaleX(" + self.progress.toFixed(4) + ")";
      }
    });
  }

  /* ---------- 3 · the Beauty Stroke ---------- */
  // the calculator slider = a wedge that thickens with every minute
  const mins = $("[data-mins]"), calcIn = $(".calc__in"), wedge = $(".wedge");
  if (mins && calcIn && wedge) {
    const sync = () => {
      const p = (mins.value - mins.min) / (mins.max - mins.min) * 100;
      calcIn.style.setProperty("--p", p + "%");
      calcIn.style.setProperty("--ww", wedge.getBoundingClientRect().width + "px");
    };
    mins.addEventListener("input", sync); addEventListener("resize", sync); sync();
  }
  // the stroke under the turning sentence draws with the scroll
  const draw = $("[data-stroke-draw]");
  if (draw) {
    draw.style.strokeDasharray = "1 2";
    if (hasG && !reduced) gsap.fromTo(draw, { strokeDashoffset: 1.02 }, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: ".turn", start: "top 70%", end: "bottom 60%", scrub: .5 } });
    else draw.style.strokeDashoffset = 0;
  }

  /* ---------- 4 · works: the spread ---------- */
  const spread = $("[data-spread]");
  if (spread) {
    const figs = $$("figure", spread);
    const layout = (animate) => {
      let k = 0;
      figs.forEach(f => { for (let j = 1; j <= 10; j++) f.classList.remove("s" + j); if (!f.hidden) f.classList.add("s" + (++k)); });
      if (hasG && !reduced && animate) {
        const vis = figs.filter(f => !f.hidden);
        gsap.fromTo(vis.map(f => f.querySelector(".ph")), { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 1.1, stagger: .06, ease: "expo.inOut" });
        gsap.fromTo(vis.map(f => f.querySelector("img")), { scale: 1.2 }, { scale: 1, duration: 1.6, stagger: .06, ease: "expo.out" });
      }
      if (hasG) ScrollTrigger.refresh();
    };
    layout(false);
    document.addEventListener("works:filter", e => layout(e.detail && e.detail.save));
    // cinematic crop: each frame opens from the bottom edge as it enters, the photo settles inside it
    if (hasG && !reduced) {
      figs.forEach(f => {
        const ph = f.querySelector(".ph"), img = f.querySelector("img");
        gsap.fromTo(ph, { clipPath: "inset(18% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", ease: "none", scrollTrigger: { trigger: f, start: "top 95%", end: "top 45%", scrub: .4 } });
        gsap.fromTo(img, { scale: 1.16, yPercent: -3 }, { scale: 1.07, yPercent: 3, ease: "none", scrollTrigger: { trigger: f, start: "top bottom", end: "bottom top", scrub: true } });
      });
    }
  }

  /* ---------- 5 · healing: one brow carries the days ---------- */
  const hb = $("[data-heal-brow]"), hh = $("[data-heal-h]"), hp = $("[data-heal-p]");
  const paintHeal = li => {
    if (!hb || !li) return;
    ["--o", "--c", "--b"].forEach(k => hb.style.setProperty(k, li.style.getPropertyValue(k)));
    const d = +li.dataset.d; hb.classList.toggle("is-peel", d >= 7 && d < 14);
    if (hh.textContent !== li.querySelector("h3").textContent) {
      hh.textContent = li.querySelector("h3").textContent; hp.textContent = li.querySelector("p:not(.heal__d)").textContent;
      if (hasG && !reduced) gsap.fromTo([hh, hp], { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .55, stagger: .05, ease: "expo.out" });
    }
  };
  document.addEventListener("heal:day", e => paintHeal(e.detail.li));
  paintHeal($(".heal7__ticks li.is-on") || $(".heal7__ticks li"));
  if (hb && hasG && !reduced) gsap.fromTo(hb, { clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0%)", ease: "none", scrollTrigger: { trigger: ".heal7__stage", start: "top 80%", end: "center 55%", scrub: .5 } });

  /* ---------- 6 · process: the rail under the film follows the step ---------- */
  const stepN = $("[data-step-n]"), rail = $(".process7__rail");
  if (stepN && rail) new MutationObserver(() => rail.style.setProperty("--sp", (+stepN.textContent / 6).toFixed(4))).observe(stepN, { childList: true, characterData: true, subtree: true });

  /* ---------- reveals that carry an idea (not generic fades) ---------- */
  if (hasG && !reduced) {
    // the portrait is uncovered top-down like a page being turned
    const ph = $(".about7__ph");
    if (ph) {
      gsap.fromTo(ph, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", ease: "none", scrollTrigger: { trigger: ".about7", start: "top 75%", end: "top 20%", scrub: .5 } });
      gsap.fromTo(ph.querySelector("img"), { scale: 1.15 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ".about7", start: "top bottom", end: "bottom top", scrub: true } });
    }
    // the quote's stroke and the lips are drawn with the hand's direction (right → left)
    [".quote7__stroke", ".hurt7__lips"].forEach(sel => { const el = $(sel); if (el) gsap.fromTo(el, { clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0%)", ease: "none", scrollTrigger: { trigger: el, start: "top 85%", end: "top 45%", scrub: .5 } }); });
    // real messages arrive one by one
    $$(".wa7__wall figure").forEach((f, i) => gsap.fromTo(f, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 1, ease: "expo.inOut", scrollTrigger: { trigger: f, start: "top 88%", once: true } }));
    // the price list is set like type on a press: rule, then the line
    $$(".price > div").forEach((r, i) => gsap.fromTo(r, { clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0%)", duration: 1.1, delay: i * .08, ease: "expo.inOut", scrollTrigger: { trigger: ".price", start: "top 80%", once: true } }));
    // the last scene: the headline rises out of the gold
    const ch = $(".contact7 .contact__h");
    if (ch) gsap.fromTo(ch, { yPercent: 30, opacity: 0 }, { yPercent: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: ".contact7", start: "top 85%", end: "top 35%", scrub: .5 } });
  }
});

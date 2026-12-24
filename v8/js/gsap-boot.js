/* miri-web-design — gsap-boot.js
   Load order: lenis.css, gsap, ScrollTrigger, SplitText, (Flip/Observer if needed), lenis, then this file.
   Adds: reduced-motion guard, Lenis↔ScrollTrigger, font-aware SplitText reveals (words/lines — safe for Hebrew), batch reveals, magnetic buttons, RTL helper. */
document.documentElement.classList.add("js");
gsap.registerPlugin(ScrollTrigger, window.SplitText);

const RTL = getComputedStyle(document.documentElement).direction === "rtl";
const DIR = RTL ? -1 : 1;                       // multiply physical x by DIR for directional motion
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;

const missing = ["Lenis", "SplitText"].filter(k => !window[k]);
if (missing.length) console.error("animations are off, these files did not load:", missing.join(", "));
if (reduced || missing.length) {
  document.querySelectorAll("[data-reveal],[data-split]").forEach(el => (el.style.opacity = 1));
} else {
  /* smooth scroll */
  const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.__lenis = lenis;

  document.fonts.ready.then(() => {
    /* headline reveal: masked lines (use type "words,lines" for Hebrew — NEVER "chars" with niqqud) */
    document.querySelectorAll("[data-split]").forEach(el => {
      SplitText.create(el, {
        type: "lines,words", mask: "lines", autoSplit: true,
        aria: el.matches("h1,h2,h3") ? "auto" : "none",   /* a label is allowed on headings only; other text stays readable word by word */
        onSplit: self => gsap.from(self.lines, {
          yPercent: 110, duration: 1.1, ease: "expo.out", stagger: 0.09,
          scrollTrigger: { trigger: el, start: "top 88%", once: true }
        })
      });
    });
    /* generic block reveal: blur-to-sharp + rise */
    ScrollTrigger.batch("[data-reveal]", {
      start: "top 90%", once: true,
      onEnter: els => gsap.fromTo(els, { y: 36, opacity: 0, filter: "blur(10px)" },
        { y: 0, opacity: 1, filter: "blur(0px)", duration: 1, ease: "power3.out", stagger: 0.1, overwrite: true })
    });
    ScrollTrigger.refresh();
  });

  /* magnetic buttons (desktop pointer only) */
  if (fine) document.querySelectorAll("[data-magnet]").forEach(el => {
    const xTo = gsap.quickTo(el, "x", { duration: .5, ease: "power3" }), yTo = gsap.quickTo(el, "y", { duration: .5, ease: "power3" });
    el.addEventListener("pointermove", e => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * .3); yTo((e.clientY - r.top - r.height / 2) * .3); });
    el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
  });
}
ScrollTrigger.config({ ignoreMobileResize: true });

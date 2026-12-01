/*!
 * Vanilla ports of React Bits components, used inside this client site only.
 * React Bits © 2026 David Haz — MIT + Commons Clause (see the React Bits LICENSE).
 * Ported: GradientText, ScrollReveal, ImageTrail, Stack, CountUp, ScrollVelocity.
 * Re-coloured to the Ruth Soffer logo palette; RTL-aware; every effect has a reduced-motion path.
 */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
  const RTL = document.documentElement.dir === "rtl";
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, n) => (1 - n) * a + n * b;
  const onVisible = (el, cb, opts) => new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting, e)), opts).observe(el);

  /* ---------- GradientText (linear, yoyo) ---------- */
  function gradientText(el, { colors = ["#8F8168", "#C9B99C", "#E9E0CC", "#C9B99C"], speed = 7, scale = 3, angle = 90 } = {}) {
    const loop = [...colors, colors[0]], period = 100 * scale;
    let t = 0, last = 0, raf = 0, visible = true;
    const paint = () => {
      const cycle = t / speed, swing = cycle % 2, k = swing < 1 ? swing : 2 - swing;
      const offset = (0.5 - Math.cos(Math.PI * k) / 2) * (period - 100);
      const stops = loop.map((c, i) => `${c} ${((i / (loop.length - 1)) * period - offset).toFixed(2)}%`);
      el.style.setProperty("--gt-gradient", `repeating-linear-gradient(${angle}deg, ${stops.join(", ")})`);
    };
    const tick = now => { raf = 0; t += Math.min(.05, (now - last) / 1000); last = now; paint(); if (visible) raf = requestAnimationFrame(tick); };
    paint();
    if (reduce) return;
    onVisible(el, v => { visible = v; if (v && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } });
  }

  /* ---------- ScrollReveal (words, fade + blur, scrubbed) ---------- */
  function splitWords(root) {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(w => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
            const s = document.createElement("span"); s.className = "sr-w"; s.textContent = w; frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(root);
    return [...root.querySelectorAll(".sr-w")];
  }
  function scrollReveal(el, { baseOpacity = .12, blur = 4, rotation = 2, highlight = "" } = {}) {
    if (reduce || typeof gsap === "undefined") return;
    el.setAttribute("aria-label", el.textContent.trim());
    const words = splitWords(el);
    words.forEach(w => w.setAttribute("aria-hidden", "true"));
    const state = { p: 0 }, span = .5, gap = .05, total = span + (words.length - 1) * gap;
    const glow = t => (t <= 0 || t >= 1 ? 0 : t < .35 ? t / .35 : 1 - (t - .35) / .65);
    const render = () => {
      const at = state.p * total;
      words.forEach((w, i) => {
        const t = clamp((at - i * gap) / span, 0, 1);
        w.style.opacity = t >= 1 ? "" : (baseOpacity + (1 - baseOpacity) * t).toFixed(3);
        w.style.filter = t < 1 ? `blur(${(blur * (1 - t)).toFixed(2)}px)` : "";
        if (highlight) { const g = glow(t); w.style.color = g > .01 ? `color-mix(in srgb, ${highlight} ${(g * 100).toFixed(0)}%, currentColor)` : ""; }
      });
    };
    render();
    gsap.fromTo(el, { rotate: rotation, transformOrigin: RTL ? "100% 50%" : "0% 50%" }, { rotate: 0, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom 60%", scrub: true } });
    gsap.to(state, { p: 1, ease: "none", onUpdate: render, scrollTrigger: { trigger: el, start: () => `top bottom-=${.2 * Math.min(el.offsetHeight, innerHeight)}`, end: "bottom 55%", scrub: true } });
  }

  /* ---------- ImageTrail (default variant) ---------- */
  function imageTrail(zone, srcs, { size = 170, threshold = 80, rotation = 10, lifetime = .55, appearScale = .6, exitScale = .8 } = {}) {
    if (reduce || !fine || typeof gsap === "undefined" || !srcs.length) return;
    const layer = zone.querySelector(".trail");
    const imgs = srcs.map(src => { const d = document.createElement("div"); d.className = "trail__img"; d.style.width = size + "px"; const i = document.createElement("i"); i.style.backgroundImage = `url("${src}")`; d.appendChild(i); layer.appendChild(d); return d; });
    const mouse = { x: 0, y: 0 }, last = { x: 0, y: 0 }, cache = { x: 0, y: 0 };
    let started = false, raf = 0, idx = -1, z = 1;
    const spawn = () => {
      idx = (idx + 1) % imgs.length;
      const el = imgs[idx], w = el.offsetWidth, h = el.offsetHeight, rot = gsap.utils.random(-rotation, rotation);
      gsap.killTweensOf(el);
      gsap.timeline()
        .fromTo(el, { opacity: 1, scale: appearScale, zIndex: ++z, x: cache.x - w / 2, y: cache.y - h / 2, rotation: rot },
          { duration: .4, ease: "power1", scale: 1, x: mouse.x - w / 2, y: mouse.y - h / 2, rotation: rot * .4 }, 0)
        .to(el, { duration: .4, ease: "power3", opacity: 0, scale: exitScale }, lifetime);
    };
    const loop = () => {
      raf = 0;
      cache.x = lerp(cache.x, mouse.x, .1); cache.y = lerp(cache.y, mouse.y, .1);
      if (Math.hypot(mouse.x - last.x, mouse.y - last.y) > threshold) { spawn(); last.x = mouse.x; last.y = mouse.y; }
      if (Math.abs(cache.x - mouse.x) > .5 || Math.abs(cache.y - mouse.y) > .5) raf = requestAnimationFrame(loop);
    };
    zone.addEventListener("mousemove", e => {
      const r = zone.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      if (!started) { started = true; cache.x = last.x = mouse.x; cache.y = last.y = mouse.y; }
      if (!raf) raf = requestAnimationFrame(loop);
    });
  }

  /* ---------- Stack (fan layout, drag / flick / click to send back) ---------- */
  function stack(root, { visible = 4, spread = .5, depth = .5, threshold = 90, onChange } = {}) {
    const cards = [...root.querySelectorAll(".deck__card")];
    let order = cards.map((_, i) => i);
    const place = pos => ({ x: 0, y: -pos * spread * 36, rotate: pos ? (pos % 2 ? 1 : -1) * spread * 4 : 0, scale: 1 - pos * depth * .1 });  /* "deck" layout */
    const layout = (instant) => {
      order.forEach((ci, pos) => {
        const c = cards[ci], p = place(Math.min(pos, visible - 1));
        c.style.zIndex = cards.length - pos;
        const props = { ...p, opacity: pos < visible ? 1 : 0, duration: instant || reduce ? 0 : .6, ease: "elastic.out(1,.75)" };
        gsap.to(c, props);
        c.setAttribute("aria-hidden", pos === 0 ? "false" : "true");
      });
      onChange && onChange(order[0]);
    };
    const sendBack = (dx = (RTL ? -1 : 1), dy = 0) => {
      const ci = order[0], c = cards[ci];
      const dist = Math.max(innerWidth, 900);
      gsap.to(c, { x: dx * dist * .55, y: dy * 120, rotate: dx * 18, opacity: 0, duration: reduce ? 0 : .45, ease: "power2.in", onComplete: () => {
        order = [...order.slice(1), ci];
        gsap.set(c, { x: 0, y: 0, rotate: 0, scale: .8, opacity: 0 });
        layout();
      } });
    };
    layout(true);
    let drag = null;
    root.addEventListener("pointerdown", e => {
      const top = cards[order[0]];
      if (!top.contains(e.target)) return;
      drag = { x: e.clientX, y: e.clientY, t: performance.now(), samples: [[e.clientX, e.clientY, performance.now()]], moved: 0 };
      top.setPointerCapture(e.pointerId);
      gsap.to(top, { scale: 1.035, duration: .2 });
    });
    root.addEventListener("pointermove", e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
      drag.samples.push([e.clientX, e.clientY, performance.now()]); if (drag.samples.length > 6) drag.samples.shift();
      gsap.set(cards[order[0]], { x: dx, y: dy, rotate: dx * .06 });
    });
    const end = e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y, s = drag.samples, a = s[0], b = s[s.length - 1];
      const vx = (b[0] - a[0]) / Math.max((b[2] - a[2]) / 1000, .008);
      const moved = drag.moved; drag = null;
      if (moved < 6) { sendBack(); return; }                              // click → next
      if (Math.abs(dx) > threshold || Math.abs(vx) > 650) sendBack(Math.sign(dx || vx), dy / 200);
      else gsap.to(cards[order[0]], { x: 0, y: 0, rotate: place(0).rotate, scale: 1, duration: .6, ease: "elastic.out(1,.6)" });
    };
    root.addEventListener("pointerup", end); root.addEventListener("pointercancel", end);
    return { next: () => sendBack() };
  }

  /* ---------- CountUp ---------- */
  function countUp(el, { duration = 1.6 } = {}) {
    const to = +el.dataset.count, fmt = n => Math.round(n).toLocaleString("en-US");
    if (reduce || typeof gsap === "undefined") { el.textContent = fmt(to); return; }
    const o = { v: 0 }; el.textContent = fmt(0);
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); gsap.to(o, { v: to, duration, ease: "power3.out", onUpdate: () => (el.textContent = fmt(o.v)) }); }, { threshold: .4 });
    io.observe(el);
  }

  /* ---------- ScrollVelocity (one row, RTL, skew with velocity) ---------- */
  function scrollVelocity(track, { base = 42, factor = 5, skew = 5 } = {}) {
    if (reduce) return;
    let x = 0, dirSign = RTL ? 1 : -1, last = performance.now(), lastY = scrollY, vSmooth = 0, raf = 0, visible = true;
    const tick = now => {
      raf = 0;
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const v = window.__lenis ? window.__lenis.velocity * 60 : (scrollY - lastY) / Math.max(dt, .001); lastY = scrollY;
      vSmooth += (v - vSmooth) * Math.min(1, dt * 8);
      const f = clamp(Math.abs(vSmooth) / 1000 * factor, 0, factor);
      if (vSmooth < -5) dirSign = RTL ? -1 : 1; else if (vSmooth > 5) dirSign = RTL ? 1 : -1;
      x += dirSign * base * dt * (1 + f);
      const half = track.scrollWidth / 2;
      if (x > 0) x -= half; if (x < -half) x += half;
      track.style.transform = `translate3d(${(x + (RTL ? half : 0)).toFixed(2)}px,0,0) skewX(${clamp(-vSmooth / 400, -skew, skew).toFixed(2)}deg)`;
      if (visible) raf = requestAnimationFrame(tick);
    };
    onVisible(track, vis => { visible = vis; if (vis && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } });
  }

  window.RB = { gradientText, scrollReveal, imageTrail, stack, countUp, scrollVelocity };
})();

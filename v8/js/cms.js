/* רות סופר — content from the admin panel (/admin → content/site.json, content/works.json).
   The page already has the same text built in, so if these files are missing it still works.
   Everything is written with textContent / DOM nodes, never as HTML. */
window.__ruthCms = (function () {
  const get = u => fetch(u, { cache: "no-cache" }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  const late = new Promise(r => setTimeout(() => r([null, null]), 1500));
  return Promise.race([Promise.all([get("content/site.json"), get("content/works.json")]), late])
    .then(([site, works]) => { try { apply(site || {}, works); } catch (e) { console.warn("content", e); } });

  function el(tag, attrs, kids) {
    const n = document.createElement(tag);
    for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
    (kids || []).forEach(c => n.append(c));
    return n;
  }
  function str(v) { return typeof v === "string" ? v.trim() : ""; }
  function path(v) { return str(v).replace(/^\/+/, ""); }   /* the admin saves "/assets/…"; the page uses "assets/…" */

  function photo(v) { const p = window.ruthPhoto(v); return { src: path(p.src), zoom: p.zoom, x: p.x, y: p.y }; }

  function apply(site, works) {
    const S = site.settings || {};

    /* WhatsApp: 050-1234567 → 972501234567 */
    let wa = str(S.whatsapp).replace(/\D/g, "");
    if (wa.startsWith("0")) wa = "972" + wa.slice(1);
    if (wa.length >= 11) window.RUTH_WA_CMS = wa;

    /* price: every "₪1,800" on the page */
    const priceDigits = str(S.price).replace(/[^\d,]/g, "");
    const price = priceDigits ? "₪" + priceDigits : "";
    if (price) document.querySelectorAll("bdi").forEach(b => { if (/^₪[\d,]+$/.test(b.textContent.trim())) b.textContent = price; });

    /* hero lead */
    const H = site.hero || {}, lead = document.querySelector(".hero__lead");
    if (lead && str(H.lead)) {
      lead.textContent = str(H.lead) + " ";
      if (str(H.lead_strong)) lead.append(el("b", {}, [str(H.lead_strong)]));
    }

    /* FAQ: same markup as the built-in one; a price inside an answer follows the price setting */
    const qa = document.querySelector("#faq .qa"), faq = (site.faq || []).filter(x => str(x.q) && str(x.a));
    if (qa && faq.length) {
      qa.textContent = "";
      faq.forEach((x, i) => {
        const n = i + 1, p = el("p");
        str(x.a).split(/(₪[\d,]+)/).forEach(part => {
          if (/^₪[\d,]+$/.test(part)) p.append(el("bdi", { dir: "ltr" }, [price || part]));
          else if (part) p.append(part);
        });
        qa.append(el("div", { class: "qa__i" }, [
          el("h3", { class: "qa__q" }, [el("button", { type: "button", "aria-expanded": "false", "aria-controls": "qa-" + n, id: "qq-" + n }, [
            el("span", { class: "qa__t" }, [str(x.q)]), el("i", { class: "qa__x", "aria-hidden": "true" })])]),
          el("div", { class: "qa__a", id: "qa-" + n, role: "region", "aria-labelledby": "qq-" + n }, [el("div", { class: "qa__in" }, [p])])
        ]));
      });
    }

    /* WhatsApp screenshots */
    const wall = document.querySelector(".voices__wall"), shots = (site.voices || []).filter(x => str(x.image));
    if (wall && shots.length) {
      /* the page's own markup already has each picture's size: keep it, so nothing jumps while they load */
      const size = {};
      wall.querySelectorAll("img").forEach(i => { size[i.getAttribute("src")] = { width: i.getAttribute("width"), height: i.getAttribute("height") }; });
      wall.textContent = "";
      shots.forEach(x => wall.append(el("figure", {}, [el("img", { ...size[path(x.image)], src: path(x.image), alt: str(x.alt) || "הודעת וואטסאפ מלקוחה", loading: "lazy" })])));
    }

    /* before / after pairs for the works gallery (read by main.js) */
    if (works && (works.brows || works.lips)) {
      const clean = list => (list || []).map(x => ({ cap: str(x.cap), before: photo(x.before), after: photo(x.after) })).filter(x => x.after.src);
      const W = { brows: clean(works.brows), lips: clean(works.lips) };
      if (W.brows.length || W.lips.length) window.RUTH_WORKS = Object.assign({}, window.RUTH_WORKS, W.brows.length ? { brows: W.brows } : {}, W.lips.length ? { lips: W.lips } : {});
    }
  }
})();

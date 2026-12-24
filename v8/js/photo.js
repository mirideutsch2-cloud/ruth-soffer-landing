/* רות סופר — one photo from content/*.json: a path, or { src, zoom, x, y } once its size was changed in the panel.
   The site and the panel both draw photos through here, so the panel shows exactly what visitors see.
   zoom: 1 = fills the circle, up to 3. x, y: which part of the photo is seen, in percent (50 = the middle). */
window.ruthPhoto = (function () {
  const ZOOM_MAX = 3;
  function num(o, k, lo, hi, plain) {
    if (o[k] === undefined) return plain;
    const n = Number(o[k]);
    if (o[k] === null || o[k] === "" || !Number.isFinite(n)) { console.warn("photo: bad " + k + ", shown as is", o); return plain; }
    return Math.min(hi, Math.max(lo, n));
  }
  function photo(v) {
    const o = typeof v === "string" ? { src: v } : v || {};
    const p = { src: typeof o.src === "string" ? o.src.trim() : "", zoom: num(o, "zoom", 1, ZOOM_MAX, 1), x: num(o, "x", 0, 100, 50), y: num(o, "y", 0, 100, 50) };
    p.plain = p.zoom === 1 && p.x === 50 && p.y === 50;
    /* the photo is scaled around the same point it is aligned to, so the circle never shows an empty edge */
    p.style = p.plain ? { objectPosition: "", transformOrigin: "", transform: "" }
      : { objectPosition: p.x + "% " + p.y + "%", transformOrigin: p.x + "% " + p.y + "%", transform: "scale(" + p.zoom + ")" };
    return p;
  }
  photo.ZOOM_MAX = ZOOM_MAX;
  return photo;
})();

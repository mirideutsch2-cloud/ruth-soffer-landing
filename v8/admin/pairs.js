/* The before/after gallery of the panel (widget "ruthpairs"): every work is drawn as the same circle visitors see on the site.
   A tap opens the work: change a photo, its size and what part of it is seen, the caption, the order.
   Saves the same list as before ([{ cap, before, after }]). A photo stays a plain path until its size is changed;
   then it is { src, zoom, x, y }, read by js/photo.js on both sides. The list itself (open, order, delete, photos) is kit.js. */
(function () {
  const SIDES = [["before", "לפני"], ["after", "אחרי"]];
  const save = p => (p.zoom === 1 && p.x === 50 && p.y === 50 ? p.src : { src: p.src, zoom: p.zoom, x: p.x, y: p.y });
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  /* the circle of the site. make = React's h, or the small DOM maker of panel.js; url = turns a saved path into an address */
  window.ruthDisc = function (make, work, url, cls) {
    const now = window.ruthPhoto(work.after), was = window.ruthPhoto(work.before);
    const img = (p, k) => make("img", { key: k, className: "disc__img", src: url(p.src), alt: "", style: p.style, draggable: false });
    return make("span", { className: "disc " + (cls || "") + (was.src && now.src ? "" : " is-solo") },
      now.src ? img(now, "a") : was.src ? img(was, "s") : make("span", { key: "e", className: "disc__none" }, "חסרה תמונה"),
      was.src && now.src ? make("span", { key: "b", className: "disc__before" }, img(was, "b")) : null,
      was.src && now.src ? make("i", { key: "l", className: "disc__line" }) : null);
  };

  const Pairs = createClass({
    mixins: [window.ruthKit.List],
    blank: { cap: "", before: "", after: "" },
    getInitialState() { return { split: 50 }; },
    fault() {
      const bad = this.list().findIndex(w => !(w.cap || "").trim() || !window.ruthPhoto(w.after).src);
      return bad < 0 ? "" : this.props.field.get("label") + ": בעבודה מספר " + (bad + 1) + " חסר כיתוב או חסרה תמונת אחרי";
    },
    fit(i, side, change) { this.put(i, { [side]: save(Object.assign(window.ruthPhoto(this.list()[i][side]), change)) }); },

    /* drag inside the circle: the photo follows the finger, and never leaves an empty edge */
    grab(e, i, side) {
      const img = e.currentTarget.querySelector("img"), p = window.ruthPhoto(this.list()[i][side]), size = e.currentTarget.clientWidth;
      if (!img || !img.naturalWidth) return;
      const ratio = img.naturalWidth / img.naturalHeight;
      this.drag = { i, side, X: e.clientX, Y: e.clientY, x: p.x, y: p.y, spareX: size * (Math.max(1, ratio) * p.zoom - 1), spareY: size * (Math.max(1, 1 / ratio) * p.zoom - 1) };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    pull(e) {
      const d = this.drag; if (!d) return;
      const at = (from, by, spare) => (spare < 1 ? from : Math.round(clamp(from - by / spare * 100, 0, 100)));
      this.fit(d.i, d.side, { x: at(d.x, e.clientX - d.X, d.spareX), y: at(d.y, e.clientY - d.Y, d.spareY) });
    },
    drop() { this.drag = null; },
    keys(e, i, side) {
      const by = { ArrowRight: ["x", -4], ArrowLeft: ["x", 4], ArrowDown: ["y", -4], ArrowUp: ["y", 4] }[e.key];
      if (!by) return;
      e.preventDefault();
      this.fit(i, side, { [by[0]]: clamp(window.ruthPhoto(this.list()[i][side])[by[0]] + by[1], 0, 100) });
    },

    slotView(i, work, side, label) {
      const p = window.ruthPhoto(work[side]);
      const button = (cls, text, go) => h("button", { type: "button", className: "rp__btn " + cls, onClick: go }, text);
      return h("section", { key: side, className: "rp__slot", "aria-label": "תמונת " + label },
        h("h4", null, label),
        p.src
          ? h("div", { className: "rp__grab", tabIndex: 0, role: "group", "aria-label": "תמונת " + label + ". אפשר לגרור אותה, או להזיז עם החיצים במקלדת",
              onPointerDown: e => this.grab(e, i, side), onPointerMove: this.pull, onPointerUp: this.drop, onPointerCancel: this.drop, onKeyDown: e => this.keys(e, i, side) },
              h("img", { className: "disc__img", src: this.url(p.src), alt: "", style: p.style, draggable: false }))
          : h("button", { type: "button", className: "rp__empty", onClick: () => this.pick(i, side, p.src) }, h("b", { "aria-hidden": true }, "+"), "להוסיף תמונת " + label),
        p.src ? h("label", { className: "rp__size" },
          h("span", null, "גודל התמונה"),
          h("span", { className: "rp__track" },
            h("i", { className: "rp__dot rp__dot--s", "aria-hidden": true }),
            h("input", { type: "range", min: 1, max: window.ruthPhoto.ZOOM_MAX, step: .02, value: p.zoom, "aria-label": "גודל תמונת " + label,
              style: { "--fill": (p.zoom - 1) / (window.ruthPhoto.ZOOM_MAX - 1) * 100 + "%" }, onChange: e => this.fit(i, side, { zoom: Number(e.target.value) }) }),
            h("i", { className: "rp__dot rp__dot--l", "aria-hidden": true }))) : null,
        p.src ? h("div", { className: "rp__acts" },
          button("", "להחליף", () => this.pick(i, side, p.src)),
          p.plain ? null : button("rp__btn--quiet", "לגודל הרגיל", () => this.fit(i, side, { zoom: 1, x: 50, y: 50 })),
          side === "before" ? button("rp__btn--quiet", "להסיר", () => this.put(i, { before: "" })) : null) : null);
    },

    stage(i, work, total) {
      const both = window.ruthPhoto(work.before).src && window.ruthPhoto(work.after).src, name = this.props.field.get("label");
      return h("div", { className: "rp__stage" },
        h("button", { type: "button", className: "rp__back", onClick: this.close }, h("i", { "aria-hidden": true }), "לכל ה" + name),
        h("label", { className: "rp__cap" }, h("span", null, "הכיתוב באתר"),
          h("input", { type: "text", value: work.cap || "", placeholder: this.props.field.get("name") === "lips" ? "למשל: שפתיים בגוון אלמוג" : "למשל: גבות פודרה, תקריב", onChange: e => this.put(i, { cap: e.target.value }) })),
        h("div", { className: "rp__table" },
          SIDES.map(([side, label]) => this.slotView(i, work, side, label)),
          h("section", { className: "rp__result", "aria-label": "כך זה נראה באתר" },
            h("div", { className: "rp__live", style: { "--p": this.state.split + "%" } },
              window.ruthDisc(h, work, this.url),
              both ? h("svg", { className: "rp__arc", viewBox: "0 0 100 100", "aria-hidden": true },
                h("path", { id: "rpArc", d: "M -4.5 50 A 54.5 54.5 0 0 1 104.5 50", fill: "none" }),
                h("text", null, h("textPath", { href: "#rpArc", startOffset: "27%", textAnchor: "middle" }, "אחרי")),
                h("text", null, h("textPath", { href: "#rpArc", startOffset: "73%", textAnchor: "middle" }, "לפני"))) : null,
              both ? h("input", { type: "range", dir: "ltr", min: 0, max: 100, value: this.state.split, "aria-label": "להשוות בין לפני לאחרי", onChange: e => this.setState({ split: Number(e.target.value) }) }) : null),
            h("p", null, "ככה זה ייראה באתר"))),
        h("p", { className: "rp__tip" }, "גוררים את התמונה בתוך העיגול כדי להזיז אותה. התמונות גלויות לכולם, אז כדאי לוודא שלא רואים שם או מספר טלפון."),
        this.foot(i, total, "עבודה"));
    },

    render() {
      const { field } = this.props, list = this.list(), open = this.state.open, name = field.get("label");
      const now = open !== null && list[open];
      return h("div", { className: this.cls(now ? "is-open" : ""), "data-kind": field.get("name") },
        this.note(),
        now ? this.stage(open, now, list.length) : [
          h("header", { key: "h", className: "rp__head" }, h("h2", null, name), h("p", null, list.length === 1 ? "עבודה אחת" : list.length + " עבודות")),
          h("div", { key: "g", className: "rp__grid" },
            list.map((w, i) => h("button", { type: "button", key: i, className: "rp__work rp__item", onClick: () => this.open(i), "aria-label": "לערוך: " + (w.cap || "עבודה בלי כיתוב") },
              window.ruthDisc(h, w, this.url),
              h("span", { className: "rp__name" }, w.cap || "בלי כיתוב"),
              h("span", { className: "rp__note" }, window.ruthPhoto(w.before).src ? "לפני ואחרי" : "רק אחרי"))),
            h("button", { type: "button", className: "rp__work rp__work--add", onClick: this.add }, h("span", { className: "disc disc--add", "aria-hidden": true }, "+"), h("span", { className: "rp__name" }, "להוסיף עבודה")))]);
    }
  });
  CMS.registerWidget("ruthpairs", Pairs);
})();

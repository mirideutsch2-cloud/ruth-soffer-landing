/* The rest of Ruth's screens: the messages women sent her ("ruthvoices"), the price, phone and opening words ("ruthtexts"),
   and the questions ("ruthfaq"). They save exactly the same data as Decap's own fields did. */
(function () {
  const { js, Screen, List } = window.ruthKit;
  const txt = v => (typeof v === "string" ? v : "");
  /* a writing box as tall as its text (field-sizing does it where the browser knows it) */
  const area = (value, props) => h("textarea", Object.assign({ value, rows: Math.max(2, Math.ceil(value.length / 46)) }, props));

  /* ---------- messages: the screenshots whole, on a wall like the site's ---------- */
  CMS.registerWidget("ruthvoices", createClass({
    mixins: [List],
    blank: { image: "", alt: "" },
    fault() { const bad = this.list().findIndex(w => !txt(w.image)); return bad < 0 ? "" : "בהודעה מספר " + (bad + 1) + " חסר צילום מסך"; },
    stage(i, one, total) {
      const src = txt(one.image);
      return h("div", { key: "s", className: "rp__stage" },
        h("button", { type: "button", className: "rp__back", onClick: this.close }, h("i", { "aria-hidden": true }), "לכל ההודעות"),
        h("div", { className: "rv__open" },
          src ? h("img", { className: "rv__shot", src: this.url(src), alt: "" })
              : h("button", { type: "button", className: "rv__shot rv__shot--none", onClick: () => this.pick(i, "image") }, h("b", { "aria-hidden": true }, "+"), "להוסיף צילום מסך"),
          h("div", { className: "rv__side" },
            h("label", { className: "rt__field" }, h("span", null, "מה כתוב בהודעה"),
              area(txt(one.alt), { onChange: e => this.put(i, { alt: e.target.value }) })),
            h("p", { className: "rp__tip" }, "המילים האלה מוקראות למי שלא רואה את התמונה."),
            src ? h("div", { className: "rv__acts" }, h("button", { type: "button", className: "rp__btn", onClick: () => this.pick(i, "image", src) }, "להחליף")) : null)),
        h("p", { className: "rp__tip" }, "ההודעות גלויות לכולם, אז כדאי לחתוך מהצילום שמות ומספרי טלפון לפני שמעלים."),
        this.foot(i, total, "הודעה"));
    },
    render() {
      const { field } = this.props, list = this.list(), open = this.state.open, now = open !== null && list[open];
      return h("div", { className: this.cls(now ? "is-open" : ""), "data-kind": field.get("name") }, this.note(),
        now ? this.stage(open, now, list.length) : [
          h("header", { key: "h", className: "rp__head" }, h("h2", null, field.get("label")), h("p", null, list.length === 1 ? "הודעה אחת" : list.length + " הודעות")),
          h("div", { key: "w", className: "rv__wall" },
            list.map((w, i) => h("button", { type: "button", key: i, className: "rv__card rp__item", onClick: () => this.open(i), "aria-label": "לערוך הודעה " + (i + 1) },
              txt(w.image) ? h("img", { src: this.url(w.image), alt: txt(w.alt) }) : h("span", { className: "rv__none" }, "חסר צילום מסך"))),
            h("button", { type: "button", className: "rv__card rv__card--add", onClick: this.add }, h("b", { "aria-hidden": true }, "+"), "להוסיף הודעה"))]);
    }
  }));

  /* ---------- price, phone and opening words. The parts and their names come from the settings in index.html ---------- */
  CMS.registerWidget("ruthtexts", createClass({
    mixins: [Screen],
    now() { return js(this.props.value) || {}; },
    parts() { return js(this.props.field.get("parts")); },
    fault() {
      const v = this.now(), bad = this.parts().find(p => {
        const t = txt(v[p.name]).trim();
        if (p.look === "price") return !/\d/.test(t);
        /* the same reading of the number as js/cms.js, which ignores a number that is too short */
        if (p.look === "phone") return !!t && t.replace(/\D/g, "").replace(/^0/, "972").length < 11;
        return !t;
      });
      return !bad ? "" : bad.look === "phone" ? "במספר הוואטסאפ חסרות ספרות" : "חסר: " + bad.label;
    },
    render() {
      const { field } = this.props, v = this.now();
      const put = (name, value) => this.props.onChange(Object.assign({}, v, { [name]: value }));
      return h("div", { className: this.cls("rt"), "data-kind": field.get("name") }, this.note(),
        h("header", { className: "rp__head" }, h("h2", null, field.get("label"))),
        h("div", { className: "rt__parts" }, this.parts().map(p => {
          const props = { onChange: e => put(p.name, e.target.value) }, value = txt(v[p.name]);
          return h("label", { key: p.name, className: "rt__field rt__field--" + p.look }, h("span", null, p.label),
            p.look === "text" ? area(value, props)
              : p.look === "price" ? h("span", { className: "rt__price", dir: "ltr" }, "₪", h("input", Object.assign({ type: "text", inputMode: "numeric", value, size: Math.max(3, value.length) }, props)))
              : h("input", Object.assign(p.look === "phone" ? { type: "tel", dir: "ltr" } : { type: "text" }, { value }, props)),
            p.note ? h("small", null, p.note) : null);
        })));
    }
  }));

  /* ---------- questions: one line each, the open one is written in place ---------- */
  CMS.registerWidget("ruthfaq", createClass({
    mixins: [List],
    blank: { q: "", a: "" },
    fault() { const bad = this.list().findIndex(w => !txt(w.q).trim() || !txt(w.a).trim()); return bad < 0 ? "" : "בשאלה מספר " + (bad + 1) + " חסרה השאלה או התשובה"; },
    render() {
      const { field } = this.props, list = this.list(), open = this.state.open;
      return h("div", { className: this.cls("rf"), "data-kind": field.get("name") }, this.note(),
        h("header", { className: "rp__head" }, h("h2", null, field.get("label")), h("p", null, list.length === 1 ? "שאלה אחת" : list.length + " שאלות")),
        h("ol", { className: "rf__list" }, list.map((w, i) => h("li", { key: i, className: i === open ? "is-on" : "" },
          h("button", { type: "button", className: "rf__q rp__item", "aria-expanded": i === open, onClick: () => (i === open ? this.close() : this.open(i)) },
            h("span", null, txt(w.q) || "שאלה חדשה"), h("i", { "aria-hidden": true })),
          i === open ? h("div", { className: "rp__stage rf__edit" },
            h("label", { className: "rt__field" }, h("span", null, "השאלה"), h("input", { type: "text", value: txt(w.q), onChange: e => this.put(i, { q: e.target.value }) })),
            h("label", { className: "rt__field" }, h("span", null, "התשובה"), area(txt(w.a), { onChange: e => this.put(i, { a: e.target.value }) })),
            this.foot(i, list.length, "שאלה")) : null))),
        h("button", { type: "button", className: "rp__btn rf__add", onClick: this.add }, "להוסיף שאלה"));
    }
  }));
})();

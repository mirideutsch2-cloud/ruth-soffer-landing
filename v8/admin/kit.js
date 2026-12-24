/* What Ruth's own screens share (pairs.js, words.js): a list of things on the site that is opened, ordered, deleted and given photos.
   Photo picking follows Decap's own file widget (controlID + mediaPaths). */
(function () {
  const js = v => (v && typeof v.toJS === "function" ? v.toJS() : v);

  /* a widget that uses this gives: fault() = what is missing before saving, in Ruth's words, or "" */
  const Screen = {
    getInitialState() { return { told: false }; },
    /* Decap also calls this with the next props alone */
    shouldComponentUpdate(next, state) {
      return !!(state && state !== this.state) || next.value !== this.props.value || next.getAsset !== this.props.getAsset || next.mediaPaths !== this.props.mediaPaths;
    },
    isValid() {
      const fault = this.fault();
      /* a refused save brings the reason to her, wherever she was on the page */
      const show = () => setTimeout(() => { const n = document.querySelector(".rp__fault"); if (n) n.scrollIntoView({ block: "center" }); }, 80);
      this.setState({ told: !!fault }, fault && !this.state.told ? show : undefined);
      return fault ? { error: { type: "CUSTOM", message: fault } } : true;
    },
    /* shown from the moment a save was refused until it is put right */
    note() { const fault = this.state.told && this.fault(); return fault ? h("p", { key: "note", className: "rp__fault", role: "alert" }, fault) : null; },
    cls(more) { return "rp" + (more ? " " + more : "") + (this.state.told && this.fault() ? " is-bad" : ""); }
  };

  /* + picked(i, key, path) = what to do with a photo that was chosen; blank = a new item */
  const List = {
    mixins: [Screen],
    getInitialState() { return { open: null, sure: false, cid: "rp-" + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random()) }; },
    componentDidUpdate() {
      const { mediaPaths, onRemoveInsertedMedia } = this.props, path = mediaPaths && mediaPaths.get(this.state.cid);
      if (!path || !this.slot) return;
      const { i, key } = this.slot;
      this.slot = null;
      this.put(i, { [key]: path });       // a new photo always starts at its natural size
      if (onRemoveInsertedMedia) onRemoveInsertedMedia(this.state.cid);
    },
    componentWillUnmount() { if (this.props.onRemoveMediaControl) this.props.onRemoveMediaControl(this.state.cid); },

    list() { return js(this.props.value) || []; },
    put(i, change) { this.props.onChange(this.list().map((w, k) => (k === i ? Object.assign({}, w, change) : w))); },
    url(src) { if (!src) return ""; try { return String(this.props.getAsset(src, this.props.field) || src); } catch (e) { console.warn("photo address", src, e); return src; } },
    pick(i, key, now) {
      this.slot = { i, key };
      this.props.onOpenMediaLibrary({ controlID: this.state.cid, forImage: true, privateUpload: false, value: now || "", allowMultiple: false, field: this.props.field });
    },
    box() { return document.querySelector('.rp[data-kind="' + this.props.field.get("name") + '"]'); },
    open(i) { this.setState({ open: i, sure: false }, () => { const s = this.box().querySelector(".rp__stage"); if (s) s.scrollIntoView({ block: "start" }); }); },
    close() {
      const i = this.state.open;
      this.setState({ open: null, sure: false }, () => { const c = this.box().querySelectorAll(".rp__item")[i]; if (c) { c.scrollIntoView({ block: "center" }); c.focus({ preventScroll: true }); } });
    },
    add() { const l = this.list(); this.props.onChange(l.concat(Object.assign({}, this.blank))); this.open(l.length); },
    remove(i) { this.props.onChange(this.list().filter((w, k) => k !== i)); this.setState({ open: null, sure: false }); },
    move(i, step) {
      const l = this.list().slice(), to = i + step;
      if (to < 0 || to >= l.length) return;
      l.splice(to, 0, l.splice(i, 1)[0]);
      this.props.onChange(l); this.setState({ open: to });
    },
    foot(i, total, what) {
      const button = (cls, text, go, off) => h("button", { type: "button", className: "rp__btn " + cls, disabled: !!off, onClick: go }, text);
      return h("div", { className: "rp__foot" },
        button("rp__btn--quiet", "להציג מוקדם יותר", () => this.move(i, -1), i === 0),
        button("rp__btn--quiet", "להציג מאוחר יותר", () => this.move(i, 1), i === total - 1),
        this.state.sure
          ? h("span", { className: "rp__sure", role: "alert" }, "למחוק את ה" + what + "?",
              button("rp__btn--del", "כן, למחוק", () => this.remove(i)), button("rp__btn--quiet", "לא", () => this.setState({ sure: false })))
          : button("rp__btn--gone", "למחוק " + what, () => this.setState({ sure: true })));
    }
  };

  window.ruthKit = { js, Screen, List };
})();

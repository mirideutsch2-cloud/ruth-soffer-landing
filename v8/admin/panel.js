/* The look of Ruth's panel: plain words instead of Decap's, and a home screen of our own instead of its list of collections.
   The home shows what the site shows: it reads the same content files. */
(function () {
  /* ---------- words ---------- */
  const words = {
    auth: { loggingIn: "מתחברת…" },
    app: { header: { media: "כל התמונות" } },
    editor: {
      editor: { onLeavePage: "יש שינויים שעוד לא נשמרו. לצאת בלי לשמור?", confirmLoadBackup: "נשארו כאן שינויים מהפעם הקודמת שלא נשמרו. להחזיר אותם?", loadingEntry: "פותחת…" },
      editorToolbar: { backCollection: "חזרה לראשי", unsavedChanges: "יש שינויים שעוד לא נשמרו", changesSaved: "הכול שמור",
        publish: "שמירה", publishNow: "לעדכן את האתר עכשיו", publishing: "שומרת…", published: "הכול שמור", deployButtonLabel: "לצפייה באתר" }
    },
    mediaLibrary: { mediaLibrary: { onDelete: "התמונה תימחק לגמרי. אם היא מופיעה באתר, יישאר שם מקום ריק. למחוק?" }, mediaLibraryModal: { images: "התמונות שלי", mediaAssets: "התמונות שלי", upload: "להעלות תמונה חדשה", uploading: "מעלה…", chooseSelected: "לבחור את התמונה הזאת", deleteSelected: "למחוק", noImagesFound: "עוד אין כאן תמונות", noAssetsFound: "עוד אין כאן תמונות" } },
    ui: { settingsDropdown: { logOut: "יציאה" }, toast: { onFailToPersist: "השמירה לא הצליחה, והשינויים עדיין כאן. אפשר לנסות שוב. %{details}", entrySaved: "נשמר. האתר יתעדכן בעוד כדקה", missingRequiredField: "חסר משהו לפני השמירה. סימנתי איפה" } }
  };
  const merge = (a, b) => { const o = Object.assign({}, a); for (const k in b) o[k] = b[k] && typeof b[k] === "object" ? merge(a && a[k], b[k]) : b[k]; return o; };
  const he = CMS.getLocale("he");
  if (!he) console.error("panel: Decap's Hebrew is missing, so its own words will show");
  CMS.registerLocale("he", merge(he, words));

  /* ---------- photos on their way in ----------
     A phone calls every photo "image.jpg" and makes it huge. Before Decap gets it, the photo becomes a JPEG of sensible size with a name
     of its own, so it never lands on top of a photo that is on the site, and the place where it was taken is not in the file any more. */
  const SIDE = 2000;
  const ready = new WeakSet();
  async function tidy(file) {
    const address = URL.createObjectURL(file), img = new Image();
    try {
      img.src = address; await img.decode();
      const by = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = Math.round(img.naturalWidth * by); c.height = Math.round(img.naturalHeight * by);
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .88));
      if (!blob) throw new Error("no picture came out");
      const d = new Date(), two = n => String(n).padStart(2, "0");
      return new File([blob], "photo-" + d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()) + "-" + two(d.getHours()) + two(d.getMinutes()) + two(d.getSeconds()) + ".jpg", { type: "image/jpeg" });
    } finally { URL.revokeObjectURL(address); }
  }
  document.addEventListener("change", async e => {
    const input = e.target;
    if (!input.matches || !input.matches('.nc-fileUploadButton input[type="file"]') || !input.files[0]) return;
    if (ready.delete(input)) return;
    e.stopImmediatePropagation();
    try {
      const box = new DataTransfer();
      box.items.add(await tidy(input.files[0]));
      input.files = box.files;
      ready.add(input);
      input.dispatchEvent(new Event("change", { bubbles: true }));
    } catch (err) {
      console.error("photo upload:", input.files[0] && input.files[0].type, err);
      input.value = "";
      alert("הקובץ הזה לא נפתח כתמונה. אפשר לשלוח אותה לעצמך בוואטסאפ, לשמור משם ולהעלות שוב.");
    }
  }, true);

  /* ---------- home ---------- */
  const el = (tag, props, ...kids) => {
    const n = document.createElement(tag);
    for (const k in props || {}) {
      const v = props[k];
      if (k === "key" || v === undefined) continue;
      if (k === "className") n.className = v;
      else if (k === "style") Object.assign(n.style, v);
      else n.setAttribute(k, v);
    }
    n.append(...kids.flat().filter(x => x !== null && x !== undefined));
    return n;
  };
  const url = src => src;
  const home = el("main", { id: "ruth-home", hidden: "" });
  document.body.append(home);

  /* ---------- the way in: our own page around Decap's sign-in buttons, whichever they are ---------- */
  const door = el("header", { id: "ruth-door", hidden: "" },
    el("img", { className: "rd__logo", src: "../assets/logo/name-gold-deep.svg", alt: "רות סופר" }),
    el("div", { className: "rd__copy" }, el("h1", null, el("span", null, "שלום"), el("span", null, "רות")), el("p", null, "מכאן מעדכנים את האתר שלך.")),
    el("div", { className: "rd__face" }, el("img", { src: "../assets/real/ruth.jpg", alt: "" })));
  document.body.prepend(door);

  const hello = () => { const t = new Date().getHours(); return t >= 5 && t < 12 ? "בוקר טוב," : t < 17 && t >= 12 ? "צהריים טובים," : t < 21 && t >= 17 ? "ערב טוב," : "לילה טוב,"; };
  const row = (href, icon, name, note, more, out) =>
    el("a", Object.assign({ className: "rh__row", href }, out ? { target: "_blank", rel: "noopener" } : {}),
      el("img", { className: "rh__icon", src: "icons/" + icon + ".svg", alt: "" }),
      el("span", { className: "rh__text" }, el("b", null, name), el("small", null, note)), more || null,
      el("i", { className: "rh__go", "aria-hidden": "true" }));

  async function draw() {
    const read = n => fetch("../content/" + n + ".json", { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(n + " " + r.status); return r.json(); }).catch(e => { console.error("panel home:", e); return null; });
    const [works, site] = await Promise.all([read("works"), read("site")]);
    const all = works ? [...(works.brows || []), ...(works.lips || [])].filter(w => window.ruthPhoto(w.after).src) : [];
    const minis = el("span", { className: "rh__minis", "aria-hidden": "true" }, all.slice(0, 5).map(w => window.ruthDisc(el, { after: w.after }, url)));
    const missing = "לא הצלחתי לקרוא כרגע";
    home.replaceChildren(
      el("div", { className: "rh__copy" },
        el("h1", { className: hello().length > 10 ? "is-long" : "" }, el("span", null, hello()), el("span", null, "רות")),
        el("p", null, "מה מעדכנים היום באתר?"),
        el("nav", { "aria-label": "מה אפשר לעדכן" },
          row("#/collections/works/entries/works", "before-after", "תמונות לפני ואחרי", works ? all.length + " עבודות באתר" : missing, minis),
          row("#/collections/site/entries/voices", "whatsapp", "הודעות מלקוחות", site ? (site.voices || []).length + " הודעות באתר" : missing),
          row("#/collections/site/entries/site", "consultation", "מחיר, טקסטים ושאלות", site ? "₪" + (site.settings || {}).price + " לטיפול, " + (site.faq || []).length + " שאלות" : missing),
          row("customers", "booking", "לקוחות", "הפניות שהגיעו מהאתר", null, true))),
      all[0] ? el("a", { className: "rh__view", href: "#/collections/works/entries/works", "aria-label": "התמונה הראשונה באתר. לפתוח את התמונות" },
        window.ruthDisc(el, all[0], url), el("span", { className: "rh__tag" }, "עכשיו באתר")) : "");
  }

  let shown = false;
  function check() {
    const out = !!document.querySelector('[class*="-StyledAuthenticationPage"]');
    if (door.hidden === out) { door.hidden = !out; document.body.classList.toggle("is-door", out); }
    const on = /^#\/(collections\/[^/]+\/?)?$/.test(location.hash) && !!document.querySelector('[class*="-SidebarContainer"]');
    if (on === shown) return;
    shown = on;
    home.hidden = !on;
    document.body.classList.toggle("is-home", on);
    if (on) { draw(); scrollTo(0, 0); }
  }
  new MutationObserver(check).observe(document.getElementById("nc-root") || document.body, { childList: true, subtree: true });
  addEventListener("hashchange", check);
})();

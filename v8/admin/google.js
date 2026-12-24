/* Sign-in with Google beside the GitHub one. Decap's own GitHub backend stays as it is; for a Google session it only talks to
   our server (/api/gh) instead of api.github.com. "google" is not a key: the session itself is a cookie that scripts cannot read.
   Loaded before the rest of the panel; REPO comes from index.html. */
(() => {
const GOOGLE = "google";
const SAY = {
  cancelled: "הכניסה עם Google בוטלה. אפשר לנסות שוב.",
  again: "הכניסה לא הושלמה בזמן. אפשר ללחוץ שוב על הכפתור.",
  "not-allowed": "לחשבון הגוגל הזה אין אישור להיכנס לפאנל. אפשר לבחור חשבון אחר, או לבקש ממירי לאשר אותו.",
  setup: "הכניסה עם Google עוד לא הוגדרה.",
  failed: "הכניסה עם Google לא הצליחה. אפשר לנסות שוב, ואם זה חוזר, לספר למירי."
};
const back = new URLSearchParams(location.search);   // how the trip to Google ended
if (back.has("google")) history.replaceState(null, "", location.pathname + location.hash);

const github = CMS.getBackend("github"), makeGithub = github.init;
github.init = (...args) => {
  const b = makeGithub(...args), direct = b.apiRoot, authenticate = b.authenticate, logout = b.logout, page = b.authComponent();
  let why = "";   // why a Google session was turned away, in words Ruth can read (Decap's own message is about repos)
  b.authenticate = async function (user) {
    const google = user.token === GOOGLE;
    this.apiRoot = google ? location.origin + "/api/gh" : direct;
    this._currentUserPromise = undefined;   // never carry the name from one sign-in to the next
    why = "";
    if (google) {
      const r = await fetch(this.apiRoot + "/repos/" + REPO, { headers: { Authorization: "token " + GOOGLE } });
      if (!r.ok) { why = (await r.json().catch(() => ({}))).message || SAY.failed; throw new Error(why); }
    }
    return authenticate.call(this, user);
  };
  b.logout = async function () {
    if (this.token === GOOGLE) await fetch("/api/google/logout", { method: "POST" });
    return logout.call(this);
  };
  let Page;     // Decap's own sign-in page with the Google button first
  b.authComponent = () => props => {
    const own = page(props);
    Page = Page || class extends own.type {
      componentDidMount() {
        super.componentDidMount();
        const how = back.get("google"); back.delete("google");
        if (how === "ok") return this.props.onLogin({ token: GOOGLE });
        if (how) this.setState({ loginError: (SAY[how] || SAY.failed) + (how === "setup" && back.get("missing") ? " חסר: " + back.get("missing").split(",").join(", ") : "") });
      }
      getAuthenticationPageRenderArgs() {
        const busy = this.props.inProgress;
        return { renderPageContent: ({ LoginButton, TextButton }) => h("div", { className: "ruth-login" },
          why && !busy ? h("p", { role: "status" }, why) : null,
          h(LoginButton, { disabled: busy, onClick: () => { location.href = "/api/google/login"; } }, h("span", { className: "ruth-login__g", "aria-hidden": true }), busy ? "מתחברת…" : "התחברות עם Google"),
          h(TextButton, { disabled: busy, onClick: this.handleLogin }, "התחברות עם GitHub")) };
      }
    };
    return h(Page, own.props);
  };
  return b;
};
})();

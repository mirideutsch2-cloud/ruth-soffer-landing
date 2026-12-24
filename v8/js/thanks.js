/* WhatsApp: the number from the admin panel (content/site.json), else Ruth's default */
(function () {
  var set = function (n) { n = String(n || "").replace(/\D/g, ""); if (n.charAt(0) === "0") n = "972" + n.slice(1); if (n.length < 11) return;
    document.querySelectorAll("[data-wa]").forEach(function (a) { a.href = "https://wa.me/" + n + "?text=" + encodeURIComponent("היי רות, אשמח לשמוע פרטים על איפור קבוע"); a.rel = "noopener"; a.target = "_blank"; }); };
  set("972526358724");
  fetch("content/site.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.settings) set(j.settings.whatsapp); }).catch(function () {});
})();

/* the form keeps the first name and the chosen treatment in this tab only (sessionStorage, never in the URL) */
(function () {
  try {
    var name = sessionStorage.getItem("ruthLeadName"), kind = sessionStorage.getItem("ruthLeadKind");
    if (name) { var hi = document.getElementById("tyHi"); hi.textContent = "תודה, " + name + "."; hi.hidden = false; }
    var kinds = { brows: "איפור קבוע לגבות", lips: "איפור קבוע לשפתיים", both: "גבות ושפתיים" };
    if (kind && kinds[kind]) { var k = document.getElementById("tyKind"); k.textContent = "ביקשת פרטים על: " + kinds[kind]; k.hidden = false; }
  } catch (e) {}
})();

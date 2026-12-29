/* Design-Vorschau: ersetzt den Server. Nichts wird verschickt oder gespeichert. */
(function () {
  "use strict";
  var TAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  var MONATE = ["Jänner", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  var j = new Date(), heute = TAGE[j.getDay()] + ", " + j.getDate() + ". " + MONATE[j.getMonth()] + " " + j.getFullYear();
  var hier = location.href.replace(/[^\/]*([?#].*)?$/, ""), holen = window.fetch;
  function datiert(t) { return t.replace(/(<p data-heute>)[^<]*/, "$1" + heute); }

  function seite(datei, url) {
    return holen(hier + datei).then(function (r) { return r.text(); }).then(function (t) {
      return { ok: true, url: url, headers: { get: function () { return "text/html"; } }, text: function () { return Promise.resolve(datiert(t)); } };
    });
  }
  window.fetch = function (ziel) {
    var pfad = new URL(ziel, location.href).pathname;
    if (pfad === "/logout") { return seite("index.html", location.origin + "/login"); }
    if (pfad === "/login") {
      var p = document.querySelector("input[type=password]");
      if (p && p.value === "falsch") {
        return seite("index.html", location.origin + "/login?error=" + encodeURIComponent("E-Mail oder Passwort ist falsch."));
      }
      return seite("start.html", hier + "start.html");
    }
    return Promise.reject(new Error("Vorschau ohne Server"));
  };
  HTMLFormElement.prototype.submit = function () { location.href = hier + "start.html"; };
  window.addEventListener("submit", function (e) {       // ohne Animation (reduzierte Bewegung)
    if (!e.defaultPrevented) { e.preventDefault(); location.href = hier + "start.html"; }
  });

  /* Alles ausser Anmelden, Start und Abmelden gibt es hier nicht: kurzer Hinweis statt Fehlerseite */
  var zettel, uhr;
  function hinweis() {
    if (!zettel) {
      zettel = document.createElement("div");
      zettel.setAttribute("role", "status");
      zettel.style.cssText = "position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:999;max-width:80vw;padding:10px 18px;" +
        "background:var(--tinte);color:var(--hg);font-size:14px;border-radius:var(--krakel-a);transition:opacity .3s;pointer-events:none;text-align:center";
    }
    (document.querySelector("dialog[open]") || document.body).appendChild(zettel);
    zettel.textContent = "Diese Seite ist in der Design-Vorschau nicht dabei.";
    zettel.style.opacity = 1; clearTimeout(uhr);
    uhr = setTimeout(function () { zettel.style.opacity = 0; }, 2200);
  }
  window.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("a[href], [data-anheften], [data-loesen]");
    if (!t) { return; }
    var h = t.getAttribute("href");
    if (h === "start.html") { return; }
    if (h === "/logout") {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) { e.preventDefault(); location.href = "./"; }
      return;
    }
    e.preventDefault(); e.stopPropagation(); hinweis();
  }, true);
  document.addEventListener("DOMContentLoaded", function () {
    var d = document.querySelector("[data-heute]"); if (d) { d.textContent = heute; }
  });
})();

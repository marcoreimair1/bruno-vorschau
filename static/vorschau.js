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

  /* ---------- Neue Version: nachfragen, einen ruhigen Moment abwarten, dann die Karte zeigen (Prinzip wie bei Moji) */
  var TAKT = 10000, stand = document.querySelector('meta[name="bruno-stand"]').content;
  var fragt = false, bereit = false, karte = null, beruehrt = 0, uhrwerk = 0;
  function text(adresse, art) { return holen(adresse, { cache: art }).then(function (r) { if (!r.ok) { throw new Error(r.status); } return r.text(); }); }
  function nachsehen() {
    if (fragt || bereit || document.hidden) { return; }
    fragt = true;
    text(hier + "stand.txt?" + Date.now(), "no-store").then(function (neu) {
      neu = neu.trim();
      if (!/^[0-9a-f]{12}$/.test(neu) || neu === stand) { return; }
      // Erst melden, wenn die Seiten selbst neu sind; das legt sie auch gleich frisch in den Zwischenspeicher
      return Promise.all(["", "start.html"].map(function (d) { return text(hier + d, "reload"); })).then(function (seiten) {
        if (seiten.every(function (s) { return s.indexOf('content="' + neu + '"') > 0; })) { bereit = true; clearInterval(uhrwerk); anstehen(); }
      });
    }).catch(function () { /* offline: naechstes Mal */ }).then(function () { fragt = false; });
  }
  function ruhigerMoment() {
    var h = document.documentElement, f = document.activeElement;
    return !document.hidden && Date.now() - beruehrt > 1200 && !h.matches(".auftritt, .laeuft, .drinnen") &&
      !document.querySelector("dialog[open], .naechstes-blatt, [aria-busy=true], .nav-panel:not([hidden]), .nav-blatt:not([hidden])") &&
      !(f && f.matches("input, textarea, select") && f.value);
  }
  function anstehen() { if (ruhigerMoment()) { zeigen(); } else { setTimeout(anstehen, 300); } }
  function zeigen() {
    karte = document.createElement("dialog");
    karte.className = "neu-da"; karte.setAttribute("aria-labelledby", "neu-da-titel");
    karte.innerHTML = '<img src="' + hier + 'static/bruno-froh.svg" alt=""><div class="neu-blatt"><svg class="tor-hand l" viewBox="0 0 66 34" aria-hidden="true"><path d="M2 12C2 3 14 2 15.500 10L16 22C16 30 4 31 3 23ZM16 9C17 0 30 0 31 9L31.500 25C31 33 18 33 17 25ZM32 9C33 1 45 1 46 10L46 24C45 32 33 32 32.500 24ZM47 12C48 4 60 5 60 13L59 21C58 29 47 28 47 21Z"/></svg><svg class="tor-hand r" viewBox="0 0 66 34" aria-hidden="true"><path d="M2 12C2 3 14 2 15.500 10L16 22C16 30 4 31 3 23ZM16 9C17 0 30 0 31 9L31.500 25C31 33 18 33 17 25ZM32 9C33 1 45 1 46 10L46 24C45 32 33 32 32.500 24ZM47 12C48 4 60 5 60 13L59 21C58 29 47 28 47 21Z"/></svg>' +
      '<h2 id="neu-da-titel">Neue Version ist da</h2><p>Einmal tippen, dann geht es weiter.</p>' +
      '<button type="button"><span>Jetzt laden</span><svg viewBox="0 0 300 8" preserveAspectRatio="none" aria-hidden="true"><path pathLength="100" d="M2 4Q40 1.500 78 4T152 3.600T226 4.500T298 3.800"/></svg></button></div>';
    document.body.appendChild(karte);
    karte.addEventListener("click", laden);
    karte.showModal();
  }
  function laden() {
    if (karte.classList.contains("laedt")) { return; }
    karte.classList.add("laedt"); karte.querySelector("button span").textContent = "Wird geladen …";
    setTimeout(function () { location.reload(); }, 1000);
  }
  ["pointerdown", "scroll", "keydown"].forEach(function (n) {
    document.addEventListener(n, function () { beruehrt = Date.now(); }, { capture: true, passive: true });
  });
  document.addEventListener("visibilitychange", nachsehen);
  window.addEventListener("online", nachsehen);
  uhrwerk = setInterval(nachsehen, TAKT); setTimeout(nachsehen, 2000);
})();

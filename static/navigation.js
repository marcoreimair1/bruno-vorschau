/* Navigation: Aufklapp-Menues, Blaetter der Leiste unten,
 * Suche mit Strg+K. Ohne Abhaengigkeiten; die Daten fuer die Suche stehen
 * als JSON in der Seite (shop_base.html, navigation.kontext()).
 */
(function () {
  "use strict";

  /* ---------- Aufklappen: [data-menue] und [data-blatt] zeigen auf eine id */
  var offen = null;

  function schliessen() {
    if (!offen) { return; }
    offen.knopf.setAttribute("aria-expanded", "false");
    offen.panel.hidden = true;
    offen = null;
    schwebt = false;
  }

  function oeffnen(knopf, panel) {
    schliessen();
    knopf.setAttribute("aria-expanded", "true");
    panel.hidden = false;
    offen = { knopf: knopf, panel: panel };
    var erster = panel.querySelector("a, button");
    var perTastatur = false;
    try { perTastatur = knopf.matches(":focus-visible"); } catch (x) { /* aeltere iPads */ }
    if (erster && perTastatur) { erster.focus(); }
  }

  document.addEventListener("click", function (e) {
    var knopf = e.target.closest("[data-menue], [data-blatt]");
    if (knopf) {
      if (schwebt && offen && offen.knopf === knopf) { schwebt = false; return; }      // schon von selbst offen: Klick haelt es fest
      var id = knopf.getAttribute("data-menue") || knopf.getAttribute("data-blatt");
      var panel = document.getElementById(id);
      if (!panel) { return; }
      if (offen && offen.panel === panel) { schliessen(); } else { oeffnen(knopf, panel); }
      return;
    }
    if (offen && !offen.panel.contains(e.target)) { schliessen(); }
  });

  /* ---------- Kopfzeile am PC: Menues gehen beim Drueberfahren auf und beim Wegfahren wieder zu */
  var schwebt = false, uhr = 0;    // schwebt = von selbst geoeffnet, nicht angeklickt
  Array.prototype.forEach.call(document.querySelectorAll(".nav-kopf .nav-menue"), function (platz) {
    var knopf = platz.querySelector("[data-menue]");
    var panel = knopf && document.getElementById(knopf.getAttribute("data-menue"));
    if (!panel) { return; }
    platz.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") { return; }
      clearTimeout(uhr);
      uhr = setTimeout(function () {              // kurz warten: nicht beim blossen Vorbeifahren
        if (offen && offen.panel === panel) { return; }
        oeffnen(knopf, panel); schwebt = true;
      }, 90);
    });
    platz.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") { return; }
      clearTimeout(uhr);
      if (schwebt) { uhr = setTimeout(function () { if (schwebt) { schliessen(); } }, 260); }
    });
  });

  /* ---------- Suche */
  var dlg = document.getElementById("nav-suche");
  var feld = document.getElementById("nav-suche-feld");
  var liste = document.getElementById("nav-treffer");
  var daten = [];
  try { daten = JSON.parse(document.getElementById("nav-suche-daten").textContent); } catch (x) { daten = []; }
  var treffer = [], auswahl = 0;
  var farben = {};                 // Bereich -> Farbklasse, aus dem Hauptmenue
  Array.prototype.forEach.call(document.querySelectorAll(".nav-bereiche .nav-menue"), function (m) {
    farben[m.querySelector("button").textContent.trim()] = (m.className.match(/farbe-\S+/) || [""])[0];
  });

  function norm(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function markieren() {
    Array.prototype.forEach.call(liste.children, function (li, i) {
      li.classList.toggle("aktiv", i === auswahl);
    });
  }

  function zeigen() {
    var q = norm(feld.value).trim();
    treffer = daten.filter(function (d) {
      return !q || norm(d.titel + " " + d.bereich).indexOf(q) >= 0;
    }).slice(0, 12);
    auswahl = 0;
    liste.textContent = "";
    treffer.forEach(function (d, i) {
      var li = document.createElement("li");
      li.setAttribute("role", "option");
      li.className = farben[d.bereich] || "";
      li.style.setProperty("--nr", i);
      var a = document.createElement("a");
      a.href = d.url;
      if (d.extern) { a.target = "_blank"; a.rel = "noopener"; }
      a.textContent = d.titel;
      var b = document.createElement("span");
      b.className = "muted";
      b.textContent = d.bereich;
      a.appendChild(b);
      li.appendChild(a);
      liste.appendChild(li);
    });
    if (!treffer.length) {
      var leer = document.createElement("li");
      leer.className = "leer";
      leer.textContent = "Nichts gefunden";
      liste.appendChild(leer);
    }
    markieren();
  }

  /* Sichtbarer Bereich ueber der Bildschirmtastatur (die Suche sitzt am Handy unten) */
  var sicht = window.visualViewport;
  function sichtMessen() {
    if (!dlg || !dlg.open || !sicht) { return; }
    var zoom = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
    dlg.style.setProperty("--sicht", sicht.height / zoom + "px");
    dlg.style.setProperty("--tastatur", Math.max(0, window.innerHeight - sicht.offsetTop - sicht.height) / zoom + "px");
  }
  if (sicht) { sicht.addEventListener("resize", sichtMessen); sicht.addEventListener("scroll", sichtMessen); }

  function sucheOeffnen() {
    if (!dlg || typeof dlg.showModal !== "function") { return; }
    schliessen();
    feld.value = "";
    zeigen();
    dlg.classList.add("frisch");       // Zeilen kommen nur beim Oeffnen nacheinander, nicht beim Tippen
    dlg.showModal();
    sichtMessen();
    feld.focus();
  }

  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-suche-oeffnen]")) { sucheOeffnen(); }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && offen) {
      var knopf = offen.knopf;
      var fokusDrin = offen.panel.contains(document.activeElement);
      schliessen();
      if (fokusDrin) { knopf.focus(); }
    }
    if (dlg && (e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")
        && !document.querySelector("dialog[open]:not(#nav-suche)")) {
      e.preventDefault();
      sucheOeffnen();
    }
  });

  if (dlg) {
    feld.addEventListener("input", function () { dlg.classList.remove("frisch"); zeigen(); });
    feld.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        auswahl = Math.max(0, Math.min(auswahl + 1, treffer.length - 1)); markieren(); e.preventDefault();
      } else if (e.key === "ArrowUp") {
        auswahl = Math.max(auswahl - 1, 0); markieren(); e.preventDefault();
      } else if (e.key === "Enter" && treffer[auswahl]) {
        e.preventDefault();
        var a = liste.children[auswahl].querySelector("a");
        dlg.close();
        a.click();
      }
    });
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg || e.target.closest("a")) { dlg.close(); }
    });
  }
  /* ---------- <details data-nachladen="/url">: Inhalt erst beim ersten Oeffnen holen.
     "toggle" steigt nicht auf, daher in der Capture-Phase am document. */
  document.addEventListener("toggle", function (e) {
    var d = e.target;
    if (!d.matches || !d.matches("details[data-nachladen]") || !d.open || d.dataset.geladen) { return; }
    var ziel = d.querySelector("[data-inhalt]");
    if (!ziel) { return; }
    d.dataset.geladen = "1";
    fetch(d.getAttribute("data-nachladen"), { credentials: "same-origin" })
      .then(function (r) {
        // abgelaufene Anmeldung: Umleitung auf /login nicht in die Seite setzen
        if (!r.ok || r.redirected) { throw new Error(r.status); }
        return r.text();
      })
      .then(function (html) { ziel.innerHTML = html; })
      .catch(function () {
        delete d.dataset.geladen;
        ziel.innerHTML = '<p class="muted">Konnte nicht geladen werden – bitte erneut aufklappen.</p>';
      });
  }, true);

  /* ---------- Hoehe der Kopfzeile als CSS-Variable (fuer feste Seitenleisten) */
  var kopf = document.querySelector(".nav-kopf");
  function kopfHoehe() {
    document.documentElement.style.setProperty("--kopf-hoehe", (kopf ? kopf.offsetHeight : 0) + "px");
  }
  kopfHoehe();
  if (kopf && window.ResizeObserver) { new ResizeObserver(kopfHoehe).observe(kopf); }
  else { window.addEventListener("resize", kopfHoehe); }

})();

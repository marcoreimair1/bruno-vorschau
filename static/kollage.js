/* Seitenwechsel wie bei einer Kollage: Die naechste Seite schiebt sich als Blatt mit gerissener
   Kante herein. Danach wird sie ganz normal geladen, man sieht den Wechsel nicht.
   Anmelden: login.js (Blatt kommt von rechts). Abmelden: hier, das Blatt kommt von links zurueck. */
(function () {
  "use strict";
  var html = document.documentElement, body = document.body;
  var WEICH = "cubic-bezier(.65, 0, .2, 1)";

  /* Zielseite als Blatt vorbereiten, ohne Skripte, damit nichts doppelt laeuft */
  function blatt(quelltext, vonLinks) {
    var doc = new DOMParser().parseFromString(quelltext, "text/html");
    doc.querySelectorAll("script").forEach(function (s) { s.remove(); });
    doc.querySelectorAll("[autofocus]").forEach(function (s) { s.removeAttribute("autofocus"); });
    var el = document.createElement("div"), rahmen = document.createElement("iframe");
    el.className = "naechstes-blatt" + (vonLinks ? " von-links" : ""); el.setAttribute("aria-hidden", "true");
    el.style.zoom = 1 / (parseFloat(getComputedStyle(html).zoom) || 1);     // die Zielseite bringt ihren eigenen Zoom mit
    // Gerissene Papierkante und wenige feine Wischstriche
    var h = Math.round(innerHeight * 1.1), rand = "M120 0", wisch = "", weite = Math.min(200, innerWidth * .25);
    for (var y = 0; y <= h; y += 26) { rand += "L" + (66 + Math.sin(y / 71) * 8 + Math.random() * 6).toFixed(1) + " " + y; }
    rand += "L120 " + h;
    [[.17, .9], [.46, .5], [.72, .75]].forEach(function (w) {
      var l = weite * w[1];
      wisch += '<path class="wisch" stroke-width="2.4" d="M40 ' + Math.round(h * w[0]) + "q" + (-l * .5).toFixed(0) + " 8 " + (-l).toFixed(0) + ' 1"/>';
    });
    el.innerHTML = '<svg viewBox="0 0 120 ' + h + '" preserveAspectRatio="none"><path class="rand" d="' + rand + '"/>' + wisch + "</svg>";
    rahmen.setAttribute("sandbox", "allow-same-origin"); rahmen.tabIndex = -1;
    var da = new Promise(function (ok) { rahmen.addEventListener("load", function () { ok(true); }); setTimeout(ok, vonLinks ? 3000 : 9000); });
    rahmen.srcdoc = "<!DOCTYPE html>" + doc.documentElement.outerHTML;
    el.appendChild(rahmen); body.appendChild(el);
    return { el: el, rahmen: rahmen, da: da, davor: innerWidth + weite + 130 };
  }
  window.brunoKollage = { blatt: blatt, WEICH: WEICH };

  /* ---------- Abmelden */
  var unterwegs = false, fertig = false;
  function zurAnmeldung() {
    if (fertig) { return; }
    fertig = true;
    // Kein grosser Auftritt und kein Hochschauen: die Seite steht ja schon da
    try { sessionStorage.setItem("bruno-auftritt", "1"); sessionStorage.setItem("bruno-wisch", "1"); } catch (x) { /* privat */ }
    location.replace("./");
  }

  async function abmelden(verweis) {
    var quelltext, stopp = new AbortController(), uhr = setTimeout(function () { stopp.abort(); }, 5000);
    try {
      var antwort = await fetch(verweis.href, { credentials: "same-origin", signal: stopp.signal });
      quelltext = await antwort.text();
      if (!antwort.ok || new URL(antwort.url).pathname !== "/login") { throw new Error("nicht abgemeldet"); }
    } catch (x) { location.href = verweis.href; return; }                    // dann ganz normal
    clearTimeout(uhr);
    try {
      var b = blatt(quelltext, true);
      await b.da;
      document.addEventListener("pointerdown", zurAnmeldung, true);          // Klick oder Taste: gleich fertig
      document.addEventListener("keydown", zurAnmeldung, true);
      document.querySelectorAll(".nav-panel").forEach(function (p) { p.hidden = true; });
      var leiste = innerWidth - html.clientWidth;
      html.style.overflow = "hidden"; body.style.paddingRight = leiste * parseFloat(b.el.style.zoom) + "px";
      var lauf = { duration: 1600, easing: WEICH, fill: "both" };
      document.querySelectorAll(".nav-kopf, body > main, .nav-unten").forEach(function (t) {
        t.animate([{ transform: "none" }, { transform: "translateX(" + innerWidth * .16 + "px)" }], lauf);
      });
      b.el.style.visibility = "visible";
      await b.el.animate([{ transform: "translateX(" + -b.davor + "px) rotate(-1.5deg)" }, { transform: "none" }], lauf).finished;
    } catch (x) { /* dann ohne Uebergang */ }
    zurAnmeldung();
  }

  if (!window.fetch || !window.AbortController || !body.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { return; }
  document.addEventListener("click", function (e) {
    var verweis = e.target.closest('a[href="/logout"]');
    if (!verweis || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) { return; }
    // Ungespeichertes auf der Seite (shop.js)? Dann normal weiter, der Browser fragt vor dem Abmelden nach
    var frage = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(frage);
    if (frage.defaultPrevented) { return; }
    e.preventDefault();
    if (!unterwegs) { unterwegs = true; abmelden(verweis); }
  });
})();

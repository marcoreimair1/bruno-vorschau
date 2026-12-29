/* Seiten ohne Anmeldung: Brunos Auftritt, seine Blicke und die Spur des roten Stifts.
   Der grosse Auftritt laeuft einmal je Browser-Sitzung (sessionStorage) und bricht bei
   jedem Tippen oder Klicken sofort ab – die Anmeldung muss nie darauf warten.
   Ein Doppelklick auf Brunos Kopf spielt ihn noch einmal, ein einfacher laesst ihn staunen. */
(function () {
  "use strict";
  var html = document.documentElement, body = document.body;
  var kopf = document.querySelector(".tor-kopf");
  if (!kopf || !kopf.animate) { html.classList.remove("auftritt"); return; }
  var svg = kopf.querySelector(".bf-kopf"), alles = kopf.querySelector(".bf-alles");
  var tinte = kopf.querySelector(".bf-tinte"), brille = kopf.querySelector(".bf-brille");
  var brauen = kopf.querySelectorAll(".bf-braue"), augen = kopf.querySelectorAll(".bf-auge");
  var mund = kopf.querySelector(".bf-mund"), lachen = kopf.querySelector(".bf-lachen");
  var laden = document.querySelector(".tor-laden");
  var karte = document.querySelector(".tor-karte"), titel = karte.querySelector(".tor-titel svg");
  var zettel = document.querySelector(".tor-zettel"), haende = karte.querySelectorAll(".tor-hand");
  var stift = document.querySelector(".tor-stift");
  var ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var maus = null, laeuft = false, redet = 0;
  var FEDER = "cubic-bezier(.3, 1.7, .5, 1)", SANFT = "cubic-bezier(.5, 0, .2, 1)";

  function merken() { try { sessionStorage.setItem("bruno-auftritt", "1"); } catch (x) { /* privat */ } }

  /* ------------------------------------------------------------ Blicke */
  function blick(x, y) {          // Punkt im Fenster
    var r = svg.getBoundingClientRect();
    var dx = x - (r.left + r.width * .6), dy = y - (r.top + r.height * .53);
    var n = Math.hypot(dx, dy) || 1, k = Math.min(1, n / 160);
    svg.style.setProperty("--ax", (dx / n * 13 * k).toFixed(1) + "px");
    svg.style.setProperty("--ay", (dy / n * 11 * k).toFixed(1) + "px");
    svg.style.setProperty("--kippe", (Math.max(-1, Math.min(1, dx / 500)) * 4).toFixed(2) + "deg");
  }
  function blinzeln(nurEins) {
    (nurEins ? [augen[1]] : [].slice.call(augen)).forEach(function (a) {
      a.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(.08)" }, { transform: "scaleY(1)" }],
                { duration: nurEins ? 420 : 170, easing: "ease-in-out" });
    });
  }
  function zumFeld(f) {           // Bruno liest mit: Augen folgen dem Geschriebenen
    var r = f.getBoundingClientRect();
    blick(r.left + Math.min(r.width, 20 + f.value.length * 10), r.top + 20);
  }
  function miene(name) { kopf.classList.remove("weg", "schaut", "streng", "froh", "bang", "staunt"); if (name) { kopf.classList.add(name); } }

  document.addEventListener("focusin", function (e) {
    if (!e.target.matches || !e.target.matches("input")) { return; }
    if (performance.now() < redet) { return; }      // Bruno gibt gerade einen Tipp
    miene(e.target.type === "password" ? "weg" : "schaut");
    if (!laeuft) { zumFeld(e.target); }
  });
  document.addEventListener("focusout", function () { if (!laeuft && performance.now() > redet && !kopf.matches(".bang, .staunt")) { miene(""); } });
  document.addEventListener("input", function (e) {
    redet = 0;
    miene(e.target.type === "password" ? "weg" : "schaut"); zumFeld(e.target);
  });
  if (!ruhig) {
    (function weiter() {
      setTimeout(function () { if (!laeuft && !document.hidden) { blinzeln(); } weiter(); }, 2600 + Math.random() * 3600);
    })();
  }

  /* ------------------------------------------------------------ Bleistift: schwarze Spur auf dem Papier */
  var flaeche = document.querySelector(".tor-spur"), ctx = flaeche && flaeche.getContext("2d");
  if (flaeche) { body.appendChild(flaeche); }     // nicht in der Buehne: die wird beim Heranfahren vergroessert
  var spur = [], malt = false, bild = 0, strichfarbe = "";
  function groesse() {
    var d = Math.min(2, window.devicePixelRatio || 1);
    flaeche.width = innerWidth * d; flaeche.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    strichfarbe = getComputedStyle(html).getPropertyValue("--tinte").trim();
  }
  function zeichneSpur(jetzt) {
    spur = spur.filter(function (p) { return jetzt - p.t < p.dauer; });
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.lineCap = "round"; ctx.strokeStyle = strichfarbe;
    for (var i = 1; i < spur.length; i++) {
      var a = spur[i - 1], b = spur[i];
      if (b.neu) { continue; }
      var rest = 1 - (jetzt - b.t) / b.dauer;
      ctx.globalAlpha = (b.fest ? .9 : .5) * Math.min(1, rest * 2);
      ctx.lineWidth = b.fest ? 3 : 2.2 * rest + .3;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    bild = spur.length ? requestAnimationFrame(zeichneSpur) : 0;
  }
  if (ctx) {
    groesse(); window.addEventListener("resize", groesse);
    document.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || laeuft || e.target.closest(".tor-karte, .tor-zettel, .tor-kopf")) { return; }
      malt = true; e.preventDefault();          // zeichnen statt Text markieren
      if (document.activeElement) { document.activeElement.blur(); }
      miene("schaut");
    });
    document.addEventListener("pointerup", function () { if (malt) { malt = false; miene("froh"); setTimeout(miene, 900); } });
  }
  document.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") { return; }
    var neu = !maus; maus = { x: e.clientX, y: e.clientY };
    if (laeuft || ruhig) { return; }
    blick(e.clientX, e.clientY);
    naehe(e);
    body.style.setProperty("--bx", ((.5 - e.clientX / innerWidth) * 16).toFixed(1) + "px");
    body.style.setProperty("--by", ((.5 - e.clientY / innerHeight) * 8).toFixed(1) + "px");
    if (ctx) {
      spur.push({ x: e.clientX, y: e.clientY, t: performance.now(), fest: malt, dauer: malt ? 7000 : 520, neu: neu });
      if (spur.length > 1500) { spur.shift(); }
      if (!bild) { bild = requestAnimationFrame(zeichneSpur); }
    }
  });

  /* ------------------------------------------------------------ Angst vor dem Stift, Staunen beim Druecken */
  var gewoehnt = false, wowUhr = 0;             // nach dem Wow bleibt er ruhig, bis der Stift einmal weg war
  function abstand(x, y) {                      // 1 = Rand des Gesichts
    var r = kopf.getBoundingClientRect();
    return Math.hypot((x - r.left - r.width / 2) / (r.width / 2), (y - r.top - r.height / 2) / (r.height / 2));
  }
  function entspannen() {
    svg.style.setProperty("--weicht", "0px");
    if (kopf.classList.contains("bang")) { miene(""); ruheblick(); }
  }
  function naehe(e) {
    var d = e.target.closest && e.target.closest(".tor-karte, .tor-zettel") ? 9 : abstand(e.clientX, e.clientY);
    if (d > 1.6) { gewoehnt = false; }
    if (d > 1.5 || gewoehnt || performance.now() < redet || kopf.classList.contains("staunt")) {
      if (!kopf.classList.contains("staunt")) { entspannen(); }
      return;
    }
    if (!kopf.classList.contains("bang")) { miene("bang"); }
    var r = kopf.getBoundingClientRect(), seite = e.clientX < r.left + r.width / 2 ? 1 : -1, wie = Math.min(1, (1.5 - d) / .7);
    svg.style.setProperty("--weicht", (seite * 26 * wie).toFixed(1) + "px");       // weicht zur anderen Seite aus
    svg.style.setProperty("--kippe", (seite * 5 * wie).toFixed(2) + "deg");
  }
  function staunen() {
    if (laeuft) { return; }
    clearTimeout(wowUhr); gewoehnt = true;
    stillsein(); miene("staunt");
    ["--ax", "--ay", "--weicht"].forEach(function (v) { svg.style.setProperty(v, "0px"); });
    svg.style.setProperty("--kippe", "0deg");
    wowUhr = setTimeout(function () {
      if (!laeuft && kopf.classList.contains("staunt")) { miene(""); if (!ruhig) { blinzeln(); } ruheblick(); }
    }, 1300);
  }
  html.addEventListener("mouseleave", function () { if (!laeuft) { gewoehnt = false; entspannen(); } });
  document.addEventListener("keydown", function (e) {      // Pfeiltaste, waehrend der Stift auf dem Gesicht ist
    if (/^Arrow/.test(e.key) && !e.repeat && maus && abstand(maus.x, maus.y) < 1) { staunen(); }
  });

  /* ------------------------------------------------------------ Auftritt */
  var bewegungen = [], abbruch = false, wecker = null, tempo = 1;      // tempo > 1: gemaechlicher
  function bewege(el, bilder, dauer, mehr) {
    var a = el.animate(bilder, Object.assign({ fill: "both", easing: SANFT }, mehr || {}, { duration: dauer * tempo, delay: ((mehr && mehr.delay) || 0) * tempo }));
    bewegungen.push(a);
    if (abbruch) { a.finish(); }
    return a.finished.catch(function () {});
  }
  function warte(ms) {
    return abbruch ? Promise.resolve() : new Promise(function (ok) { wecker = ok; setTimeout(ok, ms * tempo); });
  }
  function ueberspringen() {
    if (!laeuft || abbruch) { return; }
    abbruch = true;
    bewegungen.forEach(function (a) { a.finish(); });
    if (wecker) { wecker(); }
  }
  function stiftNach(x, y, winkel) {
    var b = stift.clientWidth || 170;
    stift.style.transform = "translate(" + (x - b * .055) + "px," + (y - b * .945) + "px) rotate(" + winkel + "deg)";
  }

  /* Zahl links ueber dem Ladestrich: laeuft in Zehnern mit, jede neue Ziffer zeichnet sich selbst (Feld 7 x 10) */
  var ZIFFERN = [
    "M3.7 .5C1.600 .6 .5 2.800 .6 5.400S1.900 9.700 3.600 9.500 6.600 7.300 6.400 4.600 5.200 .3 3.200 .8",
    "M1.500 2.700C2.600 2.200 3.500 1.400 4.200 .4 4 3.400 4 6.500 4.200 9.600",
    "M.9 2.700C1.100 1.100 2.400 .3 3.800 .5 5.600 .7 6.200 2.200 5.400 3.900 4.500 5.800 2.400 7.600 .7 9.300 2.600 9 4.600 9.200 6.500 9.100",
    "M1 1.500C2.200 .3 5.400 .1 5.600 2.200 5.700 3.900 4 4.600 2.700 4.700 4.600 4.600 6.400 5.400 6.200 7.200 6 9.500 2.600 10 .8 8.500",
    "M3.900 .4C3.200 2.700 2 4.700 .6 6.600 2.700 6.400 4.700 6.500 6.700 6.300M4.900 4C4.600 5.900 4.700 7.800 4.800 9.700",
    "M6 .6C4.600 .8 3.200 .7 1.700 .7 1.500 2 1.300 3.200 1.100 4.400 2.600 3.500 5.900 3.400 6.200 6.200 6.400 9.200 3 10.200 .8 8.600",
    "M5.300 .5C3 1.300 .8 4 .8 6.700 .8 8.700 2.200 9.700 3.700 9.500 5.500 9.300 6.500 7.800 6.100 6.300 5.600 4.400 2.500 4.400 1 6.600",
    "M.8 .9C2.700 .7 4.600 .8 6.400 .6 5 3.400 3.700 6.400 2.900 9.600",
    "M5.700 1.700C4.800 .1 1.700 .3 1.500 2.300 1.400 4.400 6.200 4.900 6.200 7.300 6.200 9.900 1 10 .8 7.500 .7 5 5.700 4.300 5.700 1.700",
    "M6 3.400C5.600 5.400 1.200 5.900 1 3.100 .9 1 2.900 .2 4.300 .6 6 1.100 6.100 3 5.900 4.900 5.700 6.700 5 8.200 4.200 9.600"];
  var PROZENT = "M2.200 .8C.9 .7 .5 1.900 .6 2.900 .8 4.300 3.400 4.400 3.600 2.700 3.700 1.500 3.200 .8 2.100 .8M7 .5C5 3.500 3 6.500 1.300 9.600M6.300 5.900C4.800 5.800 4.400 7 4.600 8.100 4.800 9.500 7.400 9.600 7.500 7.900 7.600 6.600 7.100 5.900 6 5.900";
  var zahlUhr = 0;
  function zahlAus() { clearInterval(zahlUhr); if (laden) { laden.querySelector(".zahl").textContent = ""; } }
  function zahlMitlaufen(strich) {
    var feld = laden.querySelector(".zahl"), alt = "";
    zahlAus();
    zahlUhr = setInterval(function () {
      var prozent = 100 - parseFloat(getComputedStyle(strich).strokeDashoffset), neu = Math.round(prozent / 10) * 10 + "%";
      if (!(prozent >= 5) || neu === alt) { return; }
      if (neu.length !== alt.length) { feld.textContent = ""; }
      neu.split("").forEach(function (z, i) {
        if (feld.children[i] && alt[i] === z) { return; }
        var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("d", ZIFFERN[z] || PROZENT); p.setAttribute("pathLength", 100);
        p.setAttribute("transform", "translate(" + (i * 9 + (z === "%" ? 1.5 : 0)) + " 0)");
        if (feld.children[i]) { feld.replaceChild(p, feld.children[i]); } else { feld.appendChild(p); }
      });
      alt = neu;
      if (neu === "100%") { clearInterval(zahlUhr); }
    }, 80);
  }

  /* Stift faehrt die Linien einer Maske ab, sie gibt dahinter die echte Zeichnung frei.
     o: svg, linien, dauer, von (Startpunkt), spitze(x, y), strich(nr) */
  function zeichnen(o) {
    var linien = [].slice.call(o.linien), gesamt = 0;
    var LUECKE = o.luecke || 70;  // so lange dauert ein Sprung, in Strichlaenge gerechnet
    var plan = linien.map(function (p) {
      var l = p.getTotalLength(), punkte = [], n = Math.max(40, Math.round(l / 14));
      for (var i = 0; i <= n; i++) { punkte.push(p.getPointAtLength(l * i / n)); }
      p.style.strokeDasharray = l + " " + (l + 60); p.style.strokeDashoffset = l + 20;
      var s = { p: p, l: l, von: gesamt + LUECKE, punkte: punkte, n: n };
      gesamt += LUECKE + l;
      return s;
    });
    // Lage der Zeichnung im Fenster (getScreenCTM uebersieht in manchen Browsern CSS-Transforms)
    var lage = o.svg.getBoundingClientRect(), feld = o.svg.viewBox.baseVal;
    var m = { a: lage.width / feld.width, d: lage.height / feld.height };
    m.e = lage.left - feld.x * m.a; m.f = lage.top - feld.y * m.d;
    var alt = o.von || { x: innerWidth * 1.1, y: innerHeight * .9 };
    stift.style.opacity = 1;
    return new Promise(function (fertig) {
      var start = 0, k = 0;
      requestAnimationFrame(function schritt(t) {
        start = start || t;
        var z = abbruch ? 1 : Math.min(1, (t - start) / o.dauer);
        var weg = gesamt * (z < .5 ? 2 * z * z * .6 + z * .4 : 1 - (2 * (1 - z) * (1 - z) * .6 + (1 - z) * .4));
        while (k < plan.length && weg >= plan[k].von + plan[k].l) {
          plan[k].p.style.strokeDashoffset = 0;
          var e = plan[k].punkte[plan[k].n]; alt = { x: e.x * m.a + m.e, y: e.y * m.d + m.f }; k++;
          if (o.strich) { o.strich(k); }
        }
        if (k < plan.length) {
          var s = plan[k], x, y;
          if (weg < s.von) {      // Sprung zum naechsten Strich
            var a = s.punkte[0], f = 1 - (s.von - weg) / LUECKE;
            x = alt.x + (a.x * m.a + m.e - alt.x) * f; y = alt.y + (a.y * m.d + m.f - alt.y) * f - Math.sin(f * Math.PI) * 26;
          } else {
            var g = (weg - s.von) / s.l; s.p.style.strokeDashoffset = s.l * (1 - g);
            var i = Math.min(s.n - 1, Math.floor(g * s.n)), r = g * s.n - i, u = s.punkte[i], v = s.punkte[i + 1];
            x = (u.x + (v.x - u.x) * r) * m.a + m.e; y = (u.y + (v.y - u.y) * r) * m.d + m.f;
          }
          stiftNach(x, y, Math.sin(t / 55) * 5 + (x / innerWidth - .5) * 24);
          if (o.spitze) { o.spitze(x, y); }
        }
        if (z < 1) { requestAnimationFrame(schritt); return; }
        linien.forEach(function (p) { p.style.strokeDasharray = p.style.strokeDashoffset = ""; });
        fertig(alt);
      });
    });
  }

  function mitte(r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

  /* Eigener Schriftzug ueber der Seite, unabhaengig von Kopf und Karte */
  function schwebend(r) {
    var el = titel.cloneNode(true); el.setAttribute("class", "schwebend");
    el.style.cssText = "position:fixed;z-index:8;margin:0;fill:var(--tinte);overflow:visible;pointer-events:none;will-change:transform;left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;height:" + r.height + "px";
    body.appendChild(el);
    return el;
  }

  async function auftritt() {
    if (laeuft) { return; }
    laeuft = true; abbruch = false; bewegungen = []; tempo = 1.4;
    clearTimeout(window.brunoNotaus);
    window.scrollTo(0, 0); miene("");
    ["--ax", "--ay", "--kippe", "--weicht"].forEach(function (v) { svg.style.removeProperty(v); });
    html.classList.remove("werkstatt"); html.classList.add("auftritt");
    try {
      var r = kopf.getBoundingClientRect(), c = mitte(r);
      var s = Math.min(innerWidth * .82, innerHeight * .62, 620) / r.width;
      var gross = "translate(" + (innerWidth / 2 - c.x) + "px," + (innerHeight * .5 - c.y) + "px) scale(" + s + ")";
      var platz = bewege(kopf, [{ transform: gross }, { transform: gross }], 1);
      html.classList.add("laeuft");
      await platz;

      // Ladestrich: laeuft mit bis zum Blatt (Zeichnen, dann die Wartezeiten von 2. und 3.)
      var ZEICHNEN = 4300;
      if (laden) {
        var bisBlatt = ZEICHNEN / tempo + 2810;
        bewege(laden, [{ opacity: 0 }, { opacity: 1 }], 600, { delay: 500 });
        bewege(laden.lastElementChild, [{ strokeDashoffset: 101 }, { strokeDashoffset: 62, offset: .4 }, { strokeDashoffset: 38, offset: .7 }, { strokeDashoffset: 0 }], bisBlatt - 500, { delay: 500, easing: "linear" });
        zahlMitlaufen(laden.lastElementChild);
      }

      // 1. Der Bleistift zeichnet Bruno
      tinte.setAttribute("mask", "url(#bf-maske)");
      var ende = await zeichnen({ svg: svg, linien: kopf.querySelectorAll(".bf-stift path"), dauer: ZEICHNEN });
      tinte.removeAttribute("mask");

      // 2. Bruno wacht auf
      bewege(svg, [{ transform: "scale(1)" }, { transform: "scale(1.07, .9)", offset: .25 }, { transform: "scale(.95, 1.08)", offset: .55 }, { transform: "scale(1)" }], 620);
      brauen.forEach(function (b) {
        bewege(b, [{ transform: "none" }, { transform: "translateY(-46px)", offset: .4 }, { transform: "translateY(6px)", offset: .7 }, { transform: "none" }], 640);
      });
      var zurSeite = stift.style.transform;
      bewege(stift, [{ transform: zurSeite }, { transform: "translate(" + Math.min(innerWidth - 90, ende.x + r.width * s * .42) + "px," + (innerHeight * (innerWidth < 700 ? .12 : .3)) + "px) rotate(28deg)" }], 620);
      if (!abbruch) { blinzeln(); }
      await warte(560);
      svg.style.setProperty("--ax", "12px"); svg.style.setProperty("--ay", "-8px");
      await warte(380);

      // 3. Der Schriftzug faellt ihm als Brille auf die Nase
      svg.style.setProperty("--ax", "0px"); svg.style.setProperty("--ay", "-12px");
      // Sie faellt als eigenes Element ueber der Zeichnung: Teile in einem SVG bewegt Safari ruckelig oder gar nicht
      var g = svg.getBoundingClientRect(), k = g.width / 622;             // k: Fensterpunkte je Einheit der Zeichnung
      var b0 = { left: g.left + 216 * k, top: g.top + 252.5 * k, width: 307 * k, height: 143 * k };
      var fallend = schwebend(b0), mal = function (x, y, w) { return "translate3d(" + x + "px," + y + "px,0) rotate(" + w + "deg)"; };
      bewege(fallend, [
        { transform: mal(150 * k, -(b0.top + innerHeight * .65), -38), easing: "cubic-bezier(.45, .05, .85, .55)" },
        { transform: mal(0, 14 * k, 5), offset: .69, easing: "ease-out" },
        { transform: mal(0, -44 * k, -5), offset: .83, easing: "ease-in" },
        { transform: mal(0, 5 * k, 1.5), offset: .94, easing: "ease-out" },
        { transform: mal(0, 0, 0) }], 900, { easing: "linear" });
      var faellt = bewegungen[bewegungen.length - 1];
      // Der Aufprall haengt am selben Start wie der Fall, damit er auch auf langsamen Geraeten zusammenpasst
      bewege(svg, [{ transform: "none" }, { transform: "translateY(3.4%) scale(1.06, .92)", offset: .3 }, { transform: "translateY(-1.5%) scale(.98, 1.04)", offset: .65 }, { transform: "none" }], 460, { delay: 490 });
      brauen.forEach(function (b) { bewege(b, [{ transform: "none" }, { transform: "translateY(-38px)" }], 300, { easing: FEDER, delay: 490 }); });
      await faellt.ready.catch(function () {});
      await warte(490);
      svg.style.setProperty("--ay", "0px");
      await warte(500);
      bewege(brille, [{ opacity: 1 }, { opacity: 1 }], 1);                // sitzt: ab jetzt gehoert sie zur Zeichnung
      fallend.remove();
      bewege(mund, [{ opacity: 0 }, { opacity: 0 }], 1);
      bewege(lachen, [{ opacity: 1, transform: "scale(.75, .5)" }, { opacity: 1, transform: "none" }], 300, { easing: FEDER });
      bewege(svg, [{ transform: "none" }, { transform: "rotate(-6deg)", offset: .3 }, { transform: "rotate(-6deg)", offset: .75 }, { transform: "none" }], 900);
      await warte(160);
      if (!abbruch) { blinzeln(true); }
      await warte(720);

      // 4. Bruno springt hinter sein Blatt, die Brille wird zum Schriftzug, die Werkstatt erscheint
      if (laden) { bewege(laden, [{ opacity: 1 }, { opacity: 0 }], 350, { easing: "ease-out" }); }
      var t0 = titel.getBoundingClientRect(), bm = mitte(b0), tm = mitte(t0);
      html.classList.add("werkstatt");
      bewege(brille, [{ opacity: 0 }, { opacity: 0 }], 1);
      bewege(karte, [
        { opacity: 1, transform: "perspective(1100px) translateY(70vh) rotateX(-38deg) rotate(5deg)" },
        { opacity: 1, transform: "perspective(1100px) translateY(-14px) rotateX(6deg) rotate(-1deg)", offset: .7 },
        { opacity: 1, transform: "none" }], 900);
      // Eigene Kopie fuer den Flug, damit die Karte darunter sich frei bewegen kann
      var flug = schwebend(t0);
      bewege(titel, [{ opacity: 0 }, { opacity: 0 }], 1);
      bewege(flug, [
        { transform: "translate(" + (bm.x - tm.x) + "px," + (bm.y - tm.y) + "px) scale(" + b0.width / t0.width + ")" },
        { transform: "translate(" + (bm.x - tm.x) * .4 + "px," + (bm.y - tm.y - 120) + "px) scale(" + (b0.width / t0.width * .9) + ") rotate(-10deg)", offset: .35 },
        { transform: "none" }], 900);
      bewege(kopf, [
        { transform: gross },
        { transform: "translate(" + (innerWidth / 2 - c.x) * .5 + "px," + -r.height * .35 + "px) scale(" + (1 + (s - 1) * .35) + ")", offset: .55 },
        { transform: "translateY(14px) scale(1.04, .94)", offset: .82 },
        { transform: "none" }], 900);
      haende.forEach(function (h) { bewege(h, [{ opacity: 0 }, { opacity: 0 }], 1); });
      var ziel = maus || { x: innerWidth * 1.15, y: innerHeight * .2 }, w = stift.clientWidth;
      bewege(stift, [{ transform: getComputedStyle(stift).transform, opacity: 1 },
                     { transform: "translate(" + (ziel.x - w * .055) + "px," + (ziel.y - w * .945) + "px) scale(" + (maus ? .24 : 1) + ")", opacity: maus ? 1 : 0 }], 820);
      await warte(880);

      // 5. Er haelt das Blatt fest, die Zeilen kommen nach
      flug.remove();
      bewege(titel, [{ opacity: 1, transform: "scale(1.12)" }, { opacity: 1, transform: "none" }], 320, { easing: FEDER });
      haende.forEach(function (h, i) {
        var grund = i ? "scaleX(-1)" : "rotate(-3deg)";
        bewege(h, [{ opacity: 1, transform: "translateY(16px) " + grund + " scaleY(.2)" }, { opacity: 1, transform: grund }], 300, { easing: FEDER, delay: i * 90 });
      });
      brauen.forEach(function (b) { bewege(b, [{ transform: "translateY(-38px)" }, { transform: "none" }], 320, { delay: 200 }); });
      if (zettel) { bewege(zettel, [{ opacity: 0, transform: "translateY(60px) rotate(6deg)" }, { opacity: 1, transform: "rotate(-.5deg)" }], 480, { easing: FEDER, delay: 120 }); }
      await warte(640);
    } finally {
      merken(); zahlAus();
      document.querySelectorAll("body > .schwebend").forEach(function (e) { e.remove(); });
      bewegungen.forEach(function (a) { a.cancel(); });
      tinte.removeAttribute("mask"); tinte.style.color = "";
      stift.style.opacity = 0; stift.style.transform = "";
      html.classList.remove("auftritt", "laeuft");
      laeuft = false;
      if (abbruch) { html.classList.remove("werkstatt"); }
      ruheblick();
    }
  }

  function ruheblick() {
    var f = document.activeElement;
    if (f && f.matches("input")) { miene(f.type === "password" ? "weg" : "schaut"); zumFeld(f); }
    else if (maus) { blick(maus.x, maus.y); }
  }

  /* Kurzer Gruss, wenn der grosse Auftritt in dieser Sitzung schon lief */
  function hochschauen() {
    kopf.animate([{ transform: "translateY(75%)" }, { transform: "translateY(-6%)", offset: .7 }, { transform: "none" }], { duration: 620, easing: "ease-out" });
    setTimeout(blinzeln, 700);
  }

  /* ------------------------------------------------------------ Falsch angemeldet */
  var buehne = document.querySelector(".tor-buehne"), mehr = karte.querySelector(".tor-mehr");
  var versuche = 0, feststell = false;
  document.addEventListener("keyup", function (e) { if (e.getModifierState) { feststell = e.getModifierState("CapsLock"); } });
  var TIPPS = [
    ["Passwort vergessen?", "Da unten kannst du ein neues anfordern."],
    ["Groß und klein zählt!", "Klappt es nicht? Unten bekommst du ein neues Passwort."],
    ["Stimmt die E-Mail?", "Wenn ja: Unten kannst du ein neues Passwort anfordern."]
  ];
  function sagen(gross, klein) {
    stillsein();
    var b = document.createElement("div"), s = document.createElement("strong"), k = document.createElement("span");
    b.className = "tor-blase"; b.setAttribute("role", "status");
    b.innerHTML = '<svg viewBox="0 0 26 24" aria-hidden="true"><path d="M25 1Q14 12 1 21Q14 21 25 15"/></svg>';
    s.textContent = gross; k.textContent = klein; b.appendChild(s); b.appendChild(k);
    b.style.marginTop = kopf.offsetTop - 24 + "px";
    buehne.appendChild(b); buehne.classList.add("redet");
    if (!ruhig) {
      b.animate([{ opacity: 0, transform: "scale(.2) rotate(-14deg)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: FEDER });
      k.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 350, delay: 750, fill: "backwards" });
    }
  }
  function stillsein() {
    var b = buehne.querySelector(".tor-blase"), k = karte.querySelector(".tor-kringel");
    if (b) { b.remove(); }
    if (k) { k.remove(); mehr.classList.remove("markiert"); }
    buehne.classList.remove("redet");
  }
  /* Der Bleistift kreist "Passwort vergessen?" ein */
  function einkreisen() {
    var link = mehr.querySelector("a"), w = link.offsetWidth + 40, h = link.offsetHeight + 22, d = "";
    for (var i = 0; i <= 26; i++) {
      var a = -2.2 + i / 26 * 7.1, r = 1 - .1 * (i / 26) + .025 * Math.sin(i * 1.7);
      d += (i ? "L" : "M") + (w / 2 + Math.cos(a) * w / 2 * r).toFixed(1) + " " + (h / 2 + Math.sin(a) * h / 2 * (r + .06)).toFixed(1);
    }
    link.insertAdjacentHTML("beforeend", '<svg class="tor-kringel" aria-hidden="true" viewBox="0 0 ' + w + " " + h + '"><path d="' + d + '"/></svg>');
    mehr.classList.add("markiert");
    if (ruhig) { return Promise.resolve(); }
    var kringel = link.querySelector(".tor-kringel"), r0 = karte.getBoundingClientRect();
    abbruch = false; tempo = 1;
    return zeichnen({ svg: kringel, linien: kringel.querySelectorAll("path"), dauer: 1700, luecke: 220,
                      von: { x: r0.right + 40, y: r0.top + 60 }, spitze: blick }).then(function () {
      var weg = stift.style.transform;
      stift.style.opacity = 0;
      stift.animate([{ transform: weg, opacity: 1 }, { transform: "translate(" + innerWidth + "px," + innerHeight * .7 + "px) rotate(40deg)", opacity: 0 }], { duration: 600, easing: "ease-in" });
    });
  }
  async function fehler(text) {
    var tipp = feststell ? ["Feststelltaste ist an!", "Ausschalten und noch einmal. Oder unten ein neues Passwort anfordern."] : TIPPS[versuche % TIPPS.length];
    versuche++; redet = performance.now() + 4200;
    if (text) {
      var b = karte.querySelector(".banner");
      if (!b) { b = document.createElement("div"); karte.insertBefore(b, karte.querySelector("form")); }
      b.className = "banner err"; b.setAttribute("role", "alert"); b.textContent = text;
    }
    miene("streng");
    if (!ruhig) {
      // Kopfschuetteln: der Kopf dreht, das Gesicht wandert etwas weiter mit
      var schritte = [0, -1, 1, -1, .7, 0];
      alles.animate(schritte.map(function (s) { return { transform: "translateX(" + s * 20 + "px) rotate(" + s * 3 + "deg)" }; }), { duration: 1500, easing: "ease-in-out" });
      [".bf-blick", ".bf-mund"].forEach(function (n) {
        kopf.querySelector(n).animate(schritte.map(function (s) { return { transform: "translateX(" + s * 17 + "px)" }; }), { duration: 1500, easing: "ease-in-out" });
      });
      await new Promise(function (ok) { setTimeout(ok, 1150); });
    }
    sagen(tipp[0], tipp[1]);
    if (!ruhig) { await new Promise(function (ok) { setTimeout(ok, 700); }); }
    miene("schaut");
    if (mehr && !karte.querySelector(".tor-kringel")) { await einkreisen(); }
    if (!ruhig) { blinzeln(true); }
  }

  /* ------------------------------------------------------------ Richtig angemeldet */
  /* Ein paar gezeichnete Schnipsel: steigen aus dem Rohr auf und schweben langsam herunter */
  function konfetti(x, y) {
    var stuecke = [], letzte = 0, farbe = getComputedStyle(html).getPropertyValue("--tinte").trim(), weit = Math.max(.45, Math.min(1, innerWidth / 900));
    var hoch = Math.max(.5, Math.min(1.15, (y - 10) / 170));      // nicht ueber den oberen Rand hinaus
    for (var i = 0; i < 15; i++) {
      var f = (i + .5) / 15 - .5;                 // gleichmaessig aufgefaechert
      stuecke.push({ x: x, y: y, vx: f * 980 * weit + 40 * Math.sin(i * 5), vy: -(300 + 260 * Math.abs(Math.sin(i * 2.4))) * hoch,
                     a: i, da: Math.sin(i * 3) * .7, p: i * 1.3, g: 7 + (i * 7 % 5), f: i % 4 });
    }
    function form(s) {
      var g = s.g;
      ctx.beginPath();
      if (s.f === 0) { ctx.moveTo(-g, 2); ctx.quadraticCurveTo(-g * .4, -g * .7, 0, 0); ctx.quadraticCurveTo(g * .4, g * .7, g, -2); }
      else if (s.f === 1) { ctx.ellipse(0, 0, g * .55, g * .5, 0, .2, 6.45); }
      else if (s.f === 2) { ctx.moveTo(-g * .6, 1); ctx.lineTo(g * .6, -1); }
      else { ctx.moveTo(-g * .6, g * .45); ctx.lineTo(0, -g * .6); ctx.lineTo(g * .6, g * .4); ctx.closePath(); }
      ctx.stroke();
    }
    requestAnimationFrame(function schritt(t) {
      var dt = Math.min(.034, letzte ? (t - letzte) / 1000 : .016); letzte = t;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.strokeStyle = farbe; ctx.lineWidth = 2.4; ctx.lineCap = ctx.lineJoin = "round";
      stuecke = stuecke.filter(function (s) {
        var brems = Math.pow(.12, dt);            // viel Luft: rasch gebremst, dann ruhiges Sinken
        s.vx *= brems; s.vy = s.vy * brems + 190 * dt; s.p += 1.7 * dt; s.a += s.da * dt;
        s.x += (s.vx + Math.sin(s.p) * 16) * dt; s.y += s.vy * dt;
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a); form(s); ctx.restore();
        return s.y < innerHeight + 20;
      });
      if (stuecke.length) { requestAnimationFrame(schritt); }
    });
  }

  var hin = null;                  // Zieladresse, sobald die Anmeldung geklappt hat
  function weiter() { if (hin) { var z = hin; hin = null; location.replace(z); } }

  /* Eine einzige Linie: Faden – Kreis – Schlaufe – Haken. Der Kopf laeuft voraus, das Ende rutscht nach,
     zuletzt loest sich die Schlaufe auf und Kreis und Haken stehen frei. */
  function fadenLegen(linie, faden, links) {
    var w = 10 - links, x = function (t) { return (links + w * t).toFixed(1); };
    var stuecke = [
      "M" + links.toFixed(1) + " 38C" + x(.12) + " 12 " + x(.25) + " 14 " + x(.36) + " 46S" + x(.62) + " 84 " + x(.7) + " 52S10 96 10 50",
      "C9 27 26 10 50 10C74 9 91 27 90 50C91 74 73 91 50 90C27 91 10 73 10 50",
      "C10 33 24 25 31 49", "Q39 56 45 68Q53 46 70 34"];
    var laengen = [], d = "", bisher = 0;
    stuecke.forEach(function (s) { d += s; linie.setAttribute("d", d); var l = linie.getTotalLength(); laengen.push(l - bisher); bisher = l; });
    var A = laengen[0], B = laengen[1], S = laengen[2], H = laengen[3], DAUER = 3400;
    var weich = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    return new Promise(function (fertig) {
      var start = 0;
      requestAnimationFrame(function schritt(t) {
        start = start || t;
        var z = abbruch ? 1 : Math.min(1, (t - start) / DAUER);
        var vorn = bisher * weich(z / .88), hinten = A * weich((z - .34) / .5), luecke = S * weich((z - .8) / .2);
        if (luecke > .01) {       // Schlaufe zieht sich von der Mitte her auf
          var m = A + B + S / 2;
          linie.style.strokeDasharray = (m - luecke / 2 - hinten) + " " + luecke + " " + Math.max(.01, vorn - m - luecke / 2) + " 9999";
        } else { linie.style.strokeDasharray = Math.max(.01, vorn - hinten) + " 9999"; }
        linie.style.strokeDashoffset = -hinten;
        var p = linie.getPointAtLength(vorn), r = faden.getBoundingClientRect();
        blick(r.left + p.x * r.width / 100, r.top + p.y * r.width / 100);
        if (z < 1) { requestAnimationFrame(schritt); } else { fertig(); }
      });
    });
  }

  async function drinnen(url, quelltext) {
    hin = url; laeuft = true; abbruch = false; bewegungen = []; tempo = 1;
    if (document.activeElement) { document.activeElement.blur(); }
    stillsein(); window.scrollTo(0, 0);
    var RUHIG = "cubic-bezier(.45, 0, .3, 1)", blatt = window.brunoKollage.blatt(quelltext);
    var faden = karte.querySelector(".tor-faden"), linie = faden.querySelector("path"), arm = buehne.querySelector(".tor-arm");
    arm.style.top = karte.offsetTop - arm.clientHeight + 26 + "px";
    html.classList.add("drinnen"); miene("schaut");
    bewege(arm, [{ transform: "translateY(115%)" }, { transform: "translateY(115%)" }], 1);
    bewege(kopf, [{ transform: "none" }, { transform: "translateY(-13%)" }], 1100, { easing: RUHIG });

    // Oben Platz machen fuer Kopf und Konfetti, wenn der Zettel hoch sitzt
    var kr = kopf.getBoundingClientRect(), unten = karte.getBoundingClientRect().bottom;
    var tiefer = Math.round(Math.max(0, Math.min(105 - kr.top, innerHeight - unten - 12)));
    var gesenkt = "translateY(" + tiefer + "px)";

    // 1. Die Zeilen gleiten nacheinander nach unten aus dem Zettel, jede in ihre Richtung
    var c = karte.getBoundingClientRect(), r = faden.getBoundingClientRect(), k = r.width / 100;
    [titel].concat([].slice.call(karte.querySelectorAll(".banner, .field, form button, .tor-mehr"))).reverse().forEach(function (z, i) {
      var l = z.getBoundingClientRect(), s = i % 2 ? 1 : -1;
      bewege(z, [{ transform: "none" }, { transform: "translate(" + s * (14 + i * 7) + "px," + (c.bottom - l.top + 70) + "px) rotate(" + s * (4 + i * 1.5) + "deg)" }],
             1150, { delay: i * 130, easing: "cubic-bezier(.6, 0, .75, .7)" });
    });
    if (zettel) { bewege(zettel, [{ opacity: 1, transform: "rotate(-.5deg)" }, { opacity: 0, transform: "translateY(40px) rotate(2deg)" }], 800, { easing: RUHIG }); }

    // 2. Ein roter Faden kommt vom linken Papierrand, legt sich zum Kreis und innen zum Haken
    bewege(buehne, [{ transform: "none" }, { transform: gesenkt }], 1300, { easing: RUHIG });
    await warte(850);
    await fadenLegen(linie, faden, (c.left - r.left) / k - 3);
    await blatt.da;
    if (!hin) { return; }

    // 3. Bestaetigt: der Faden wird schwarz; Bruno hebt das kleine Konfetti-Rohr
    var css = getComputedStyle(html);
    bewege(linie, [{ stroke: css.getPropertyValue("--rotstift").trim() }, { stroke: css.getPropertyValue("--tinte").trim() }], 700, { easing: "ease-in-out" });
    bewege(faden, [{ transform: "none" }, { transform: "scale(1.09)", offset: .4 }, { transform: "none" }], 800, { easing: "ease-in-out" });
    await warte(450);
    bewege(haende[1], [{ transform: "scaleX(-1)" }, { transform: "translateY(16px) scaleX(-1) scaleY(.1)", opacity: 0 }], 320, { easing: "ease-in" });
    bewege(arm, [{ transform: "translateY(115%)" }, { transform: "rotate(0deg)" }], 900, { delay: 280, easing: "cubic-bezier(.3, .9, .4, 1)" });
    var a = arm.getBoundingClientRect(), ziel = { x: a.left + a.width / 2, y: karte.getBoundingClientRect().top - arm.clientHeight };
    await warte(450);
    blick(ziel.x, ziel.y);
    await warte(950);

    // 4. Ein leiser Schuss in die Luft, nur ein paar Schnipsel
    var m = arm.querySelector(".knall").getBoundingClientRect();
    konfetti(m.left + m.width * .45, m.top + m.height * .8);
    bewege(arm.querySelector(".knall"), [{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "scale(1)", offset: .3 }, { opacity: 0, transform: "scale(1.15)" }], 520, { easing: "ease-out" });
    bewege(arm, [{ transform: "rotate(0deg)" }, { transform: "translate(-4px, 8px) rotate(-5deg)", offset: .22, easing: "ease-in-out" }, { transform: "rotate(0deg)" }], 760, { easing: "ease-out" });
    miene("froh"); blick(m.left, m.top - 160);
    bewege(kopf, [{ transform: "translateY(-13%)" }, { transform: "translateY(-18%) rotate(-2deg)", offset: .45, easing: "ease-in-out" }, { transform: "translateY(-13%)" }], 1300, { easing: "ease-in-out" });
    await warte(800);
    blinzeln();
    await warte(900);

    // 5. Kollage: Das naechste Blatt, das Menue, schiebt sich ruhig herein
    if (!hin) { return; }
    var seite = null, DAUER = 1700, WEICH = window.brunoKollage.WEICH;
    try { seite = blatt.rahmen.contentDocument; } catch (x) { /* dann ohne Einzelteile */ }
    if (seite) {
      [].slice.call(seite.querySelectorAll(".start-gruss, .start-fav, .start-karte")).slice(0, 12).forEach(function (t, i) {
        t.animate([{ transform: "translate(" + (70 + i * 16) + "px, 0) rotate(" + (i % 2 ? 1.6 : -1.2) + "deg)" }, { transform: "none" }],
                  { duration: 1150, delay: 620 + i * 45, easing: "cubic-bezier(.2, .7, .3, 1)", fill: "backwards" });
      });
    }
    blatt.el.style.visibility = "visible";
    bewege(buehne, [{ transform: gesenkt }, { transform: "translateX(" + -innerWidth * .8 + "px) " + gesenkt + " rotate(-3deg)" }], DAUER, { easing: WEICH });
    bewege(blatt.el, [{ transform: "translateX(" + blatt.davor + "px) rotate(1.5deg)" }, { transform: "none" }], DAUER, { easing: WEICH });
    try { body.animate([{ transform: "none" }, { transform: "translateX(-14vw)" }], { duration: DAUER, easing: WEICH, fill: "both", pseudoElement: "::before" }); } catch (x) { /* Hintergrund bleibt stehen */ }
    if (flaeche) { bewege(flaeche, [{ opacity: 1 }, { opacity: 0 }], 900, { delay: 500 }); }
    await warte(Math.max(DAUER, 620 + 11 * 45 + 1150) + 60);
    weiter();
  }

  var form = karte.querySelector('form[action="/login"]');
  if (form && !ruhig && window.brunoKollage && window.fetch && window.DOMParser) {
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var knopf = form.querySelector("button[type=submit]");
      if (knopf.getAttribute("aria-busy")) { return; }
      knopf.setAttribute("aria-busy", "true"); miene("schaut");
      var ziel, text;
      try {
        var antwort = await fetch(form.action, { method: "POST", body: new URLSearchParams(new FormData(form)), credentials: "same-origin" });
        ziel = new URL(antwort.url); text = await antwort.text();
        if (!antwort.ok || ziel.origin !== location.origin || !/html/.test(antwort.headers.get("content-type") || "")) { throw new Error("kein Formularergebnis"); }
      } catch (x) { form.submit(); return; }      // dann ganz normal absenden
      while (laeuft) { await new Promise(function (ok) { setTimeout(ok, 40); }); }
      if (ziel.pathname === "/login") {
        knopf.removeAttribute("aria-busy");
        var feld = form.querySelector("input[type=password]");
        feld.value = "";
        fehler(ziel.searchParams.get("error") || "Anmeldung nicht möglich.");
        if (window.matchMedia("(hover: hover)").matches) { feld.focus(); }
        return;
      }
      try { await drinnen(ziel.href, text); } catch (x) { hin = ziel.href; weiter(); }
    });
    window.addEventListener("pageshow", function (e) { if (e.persisted && html.classList.contains("drinnen")) { location.reload(); } });
  }

  document.addEventListener("keydown", function (e) { if (!e.repeat) { ueberspringen(); weiter(); } }, true);
  /* Der Tipp zum Ueberspringen darf nicht gleich etwas auf der fertigen Seite ausloesen */
  var sperre = 0;
  document.addEventListener("pointerdown", function () {
    if (hin) { weiter(); return; }
    if (laeuft) { sperre = performance.now() + 700; ueberspringen(); }
  }, true);
  document.addEventListener("click", function (e) {
    if (performance.now() < sperre) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  /* Druecken: Bruno staunt. Doppelt druecken: der Auftritt laeuft noch einmal */
  var zuletzt = 0;
  kopf.addEventListener("pointerdown", function (e) {
    if (e.button || laeuft) { return; }
    var jetzt = performance.now(), doppelt = jetzt - zuletzt < 380;
    zuletzt = jetzt;
    if (doppelt && !ruhig) { clearTimeout(wowUhr); stillsein(); auftritt(); } else { staunen(); }
  });
  kopf.addEventListener("mousedown", function (e) { e.preventDefault(); });            // das Feld behaelt den Cursor
  kopf.addEventListener("click", function (e) { if (!e.detail) { staunen(); } });      // Tastatur

  if (karte.hasAttribute("data-fehler")) {
    fehler("");
  } else if (html.classList.contains("auftritt")) {
    auftritt();
  } else {
    var gewischt = false;                        // vom Abmelden hereingewischt (kollage.js): Bruno steht schon da
    try { gewischt = !!sessionStorage.getItem("bruno-wisch"); sessionStorage.removeItem("bruno-wisch"); } catch (x) { /* privat */ }
    if (!ruhig && !gewischt) { hochschauen(); }
    ruheblick();
  }
})();

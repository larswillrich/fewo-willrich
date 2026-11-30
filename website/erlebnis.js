/* ===== Erlebnis-Ebene der Startseite =====
   1. Jahreszeiten im Hero: Blätter, Schnee, Blüten oder Glühwürmchen – je nach Monat, Maus = Wind
   2. Glühwürmchen im Lagerfeuer-Band: folgen sanft der Maus, Klick lässt Funken aufstieben
   3. Interaktive Umgebungskarte: Haus in der Mitte, Ziele als Pins, Route beim Überfahren
   Alles ohne externe Dienste; bei "Bewegung reduzieren" bleiben Partikel aus. */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  function lang() { return document.documentElement.lang === 'en' ? 'en' : 'de'; }
  // TRANSLATIONS ist in translations.js als const deklariert und hängt daher nicht an window
  function tr(key) {
    try { var t = TRANSLATIONS[lang()]; return (t && t[key]) || key; } catch (e) { return key; }
  }

  // Canvas an die Größe seines Elternelements binden
  function fitCanvas(canvas) {
    var r = canvas.parentElement.getBoundingClientRect();
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    canvas.style.width = r.width + 'px';
    canvas.style.height = r.height + 'px';
    return { w: r.width, h: r.height };
  }

  // Animationen nur laufen lassen, solange der Bereich sichtbar ist
  function whenVisible(el, onChange) {
    if (!('IntersectionObserver' in window)) return onChange(true);
    new IntersectionObserver(function (entries) { onChange(entries[0].isIntersecting); }, { threshold: 0.05 }).observe(el);
  }

  /* ───────────── 1. Jahreszeiten im Hero ───────────── */
  (function seasons() {
    var hero = document.getElementById('hero');
    var canvas = document.getElementById('seasonFx');
    var btn = document.getElementById('seasonToggle');
    if (!hero || !canvas || reduceMotion) { if (btn) btn.hidden = true; return; }
    var ctx = canvas.getContext('2d');
    var ORDER = ['spring', 'summer', 'autumn', 'winter'];
    var m = new Date().getMonth();
    var season = m <= 1 || m === 11 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn';
    var size = fitCanvas(canvas), parts = [], wind = 0, mouse = { x: -999, y: -999 }, running = false, last = 0;

    var STYLE = {
      autumn: { n: 34, colors: ['#C2410C', '#D97706', '#B45309', '#92400E', '#CA8A04'] },
      winter: { n: 90, colors: ['#FFFFFF'] },
      spring: { n: 40, colors: ['#FBCFE8', '#F9A8D4', '#FFF1F2', '#FECDD3'] },
      summer: { n: 38, colors: ['#FDE68A'] },
    };

    function spawn(initial) {
      var s = STYLE[season], p = {
        x: Math.random() * size.w,
        y: initial ? Math.random() * size.h : -20,
        vx: 0, vy: 0,
        r: season === 'winter' ? 1 + Math.random() * 2.6 : season === 'summer' ? 1.4 + Math.random() * 1.8 : 10 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.04,
        phase: Math.random() * Math.PI * 2,
        color: s.colors[Math.floor(Math.random() * s.colors.length)],
      };
      if (season === 'summer') { p.y = size.h * (0.35 + Math.random() * 0.6); }
      return p;
    }
    function reset() { parts = []; for (var i = 0; i < STYLE[season].n; i++) parts.push(spawn(true)); label(); }
    function label() { if (btn) btn.querySelector('span').textContent = tr('season.' + season); btn && (btn.dataset.season = season); }

    function drawLeaf(p) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, 0.55 + 0.45 * Math.sin(p.phase));
      ctx.fillStyle = p.color; ctx.globalAlpha = 0.88;
      ctx.beginPath(); ctx.moveTo(0, -p.r); ctx.quadraticCurveTo(p.r, 0, 0, p.r); ctx.quadraticCurveTo(-p.r, 0, 0, -p.r); ctx.fill();
      ctx.strokeStyle = 'rgba(60,30,10,.35)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(0, -p.r); ctx.lineTo(0, p.r); ctx.stroke();
      ctx.restore();
    }
    function drawPetal(p) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, 0.6 + 0.4 * Math.sin(p.phase));
      ctx.fillStyle = p.color; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.ellipse(0, 0, p.r * 0.75, p.r * 0.45, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    function drawFlake(p) {
      ctx.globalAlpha = 0.85; ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    function drawFly(p, t) {
      var a = 0.35 + 0.65 * Math.max(0, Math.sin(t / 500 + p.phase));
      var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 6);
      g.addColorStop(0, 'rgba(253,230,138,' + a + ')'); g.addColorStop(1, 'rgba(253,230,138,0)');
      ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 6, 0, Math.PI * 2); ctx.fill();
    }

    function step(t) {
      if (!running) return;
      var dt = Math.min(t - last, 40) || 16; last = t;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.w, size.h);
      wind *= 0.96;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.phase += 0.002 * dt + (season === 'autumn' ? 0.03 : 0.01);
        var fall = season === 'winter' ? 0.03 + p.r * 0.012 : season === 'autumn' ? 0.045 : season === 'spring' ? 0.03 : 0;
        if (season === 'summer') {
          p.vx += (Math.random() - 0.5) * 0.02; p.vy += (Math.random() - 0.5) * 0.02;
          p.vx *= 0.97; p.vy *= 0.97;
        } else {
          // sanft zur Windgeschwindigkeit hin, plus leichtes Pendeln
          p.vx += ((wind * 0.12 + Math.sin(p.phase) * 0.03) - p.vx) * 0.04;
          p.vy = fall + Math.cos(p.phase) * 0.01;
        }
        // Maus schiebt Partikel sanft weg
        var dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 120 * 120) { var f = (1 - Math.sqrt(d2) / 120) * 0.06; p.vx += dx / 120 * f * dt * 0.1; p.vy += dy / 120 * f * dt * 0.1; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt * 0.06 + p.vx * 0.02;
        if (p.x < -40) p.x = size.w + 30; else if (p.x > size.w + 40) p.x = -30;   // seitlich herumlaufen
        if (p.y > size.h + 20 || (season === 'summer' && (p.y < 0 || p.y > size.h))) {
          parts[i] = p = spawn(false);
          if (season === 'summer') { p.y = size.h * (0.35 + Math.random() * 0.6); }
        }
        if (season === 'autumn') drawLeaf(p); else if (season === 'spring') drawPetal(p); else if (season === 'winter') drawFlake(p); else drawFly(p, t);
      }
      requestAnimationFrame(step);
    }
    function setRunning(on) { if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(step); } else if (!on) running = false; }

    var lastX = null;
    hero.addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      if (lastX !== null) wind = Math.max(-3, Math.min(3, wind + (e.clientX - lastX) * 0.01));
      lastX = e.clientX;
    });
    hero.addEventListener('pointerleave', function () { mouse.x = mouse.y = -999; lastX = null; });
    hero.addEventListener('click', function (e) {
      if (e.target.closest('a,button')) return;
      var r = canvas.getBoundingClientRect(), cx = e.clientX - r.left;
      wind += cx < size.w / 2 ? 2.5 : -2.5;                 // Böe vom Klickpunkt weg
      parts.forEach(function (p) { p.vy -= season === 'summer' ? 0.2 : 0.15 * Math.random(); });
    });
    if (btn) btn.addEventListener('click', function (e) {
      e.stopPropagation();
      season = ORDER[(ORDER.indexOf(season) + 1) % ORDER.length];
      reset();
    });
    new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    window.addEventListener('resize', function () { size = fitCanvas(canvas); });
    reset();
    whenVisible(hero, setRunning);
  })();

  /* ───────────── 2. Glühwürmchen im Lagerfeuer-Band ───────────── */
  (function fireflies() {
    var canvas = document.getElementById('fireflyFx');
    if (!canvas || reduceMotion) return;
    var band = canvas.parentElement, ctx = canvas.getContext('2d');
    var size = fitCanvas(canvas), flies = [], sparks = [], mouse = null, running = false, last = 0;
    for (var i = 0; i < 46; i++) flies.push({ x: Math.random() * size.w, y: Math.random() * size.h, vx: 0, vy: 0, r: 1.2 + Math.random() * 1.6, ph: Math.random() * 6.28 });

    function step(t) {
      if (!running) return;
      var dt = Math.min(t - last, 40) || 16; last = t;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.w, size.h);
      flies.forEach(function (f) {
        f.vx += (Math.random() - 0.5) * 0.015; f.vy += (Math.random() - 0.5) * 0.015;
        if (mouse) {                                         // sanft zur Maus, aber nicht auf sie drauf
          var dx = mouse.x - f.x, dy = mouse.y - f.y, d = Math.hypot(dx, dy) || 1;
          if (d < 260 && d > 30) { f.vx += dx / d * 0.004; f.vy += dy / d * 0.004; }
        }
        f.vx *= 0.985; f.vy *= 0.985;
        f.x += f.vx * dt; f.y += f.vy * dt;
        if (f.x < -10) f.x = size.w + 10; if (f.x > size.w + 10) f.x = -10;
        if (f.y < -10) f.y = size.h + 10; if (f.y > size.h + 10) f.y = -10;
        var a = 0.25 + 0.75 * Math.max(0, Math.sin(t / 600 + f.ph));
        var g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 7);
        g.addColorStop(0, 'rgba(253,224,140,' + a + ')'); g.addColorStop(0.35, 'rgba(234,179,8,' + a * 0.35 + ')'); g.addColorStop(1, 'rgba(234,179,8,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 7, 0, Math.PI * 2); ctx.fill();
      });
      for (var i = sparks.length - 1; i >= 0; i--) {
        var s = sparks[i];
        s.vy -= 0.0009 * dt; s.vx *= 0.99; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        var k = s.life / s.max;
        ctx.fillStyle = 'rgba(' + (251) + ',' + Math.round(146 + 80 * k) + ',' + Math.round(60 * k) + ',' + k + ')';
        ctx.beginPath(); ctx.arc(s.x, s.y, 1.6 * k + 0.4, 0, Math.PI * 2); ctx.fill();
      }
      requestAnimationFrame(step);
    }
    function setRunning(on) { if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(step); } else if (!on) running = false; }

    band.addEventListener('pointermove', function (e) { var r = canvas.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; });
    band.addEventListener('pointerleave', function () { mouse = null; });
    band.addEventListener('click', function (e) {
      var r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      for (var i = 0; i < 42; i++) {
        var a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6, v = 0.08 + Math.random() * 0.25;
        sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 700 + Math.random() * 900, max: 1600 });
      }
    });
    window.addEventListener('resize', function () { size = fitCanvas(canvas); });
    whenVisible(band, setRunning);
  })();

  /* ───────────── 3. Interaktive Umgebungskarte ───────────── */
  (function umgebungskarte() {
    var svg = document.getElementById('areaMap');
    var info = document.getElementById('areaInfo');
    var grid = document.getElementById('activitiesGrid');
    if (!svg || !info || !grid) return;
    var NS = 'http://www.w3.org/2000/svg';
    // Richtung (Grad, 0 = Norden) und Entfernung (km, wie auf den Kacheln) ab dem Haus – schematisch
    var ZIELE = {
      'freilinger-see': { deg: 100, km: 2 },
      'eifelsteig': { deg: 20, km: 0.8 },
      'burg-blankenheim': { deg: 300, km: 5 },
      'ahrquelle-tiergartentunnel': { deg: 322, km: 5 },
      'nuerburgring': { deg: 118, km: 35 },
      'eifel-zoo': { deg: 222, km: 20 },
      'radioteleskop-effelsberg': { deg: 52, km: 25 },
      'freilichtmuseum-kommern': { deg: 6, km: 15 },
      'phantasialand': { deg: 24, km: 60 },
      'vulkaneifel-maare': { deg: 168, km: 40 },
    };
    var C = 300, R = 262;
    var rad = function (km) { return Math.sqrt(km / 60) * R; };   // Wurzel-Skala: nahe Ziele bekommen Platz
    function el(name, attrs, parent) { var n = document.createElementNS(NS, name); for (var k in attrs) n.setAttribute(k, attrs[k]); (parent || svg).appendChild(n); return n; }

    // Ringe
    [10, 25, 50].forEach(function (km) {
      el('circle', { cx: C, cy: C, r: rad(km), class: 'am-ring' });
      el('text', { x: C + 6, y: C - rad(km) + 14, class: 'am-ring-label' }).textContent = km + ' km';
    });
    el('text', { x: C, y: 22, class: 'am-north' }).textContent = 'N';
    var route = el('path', { class: 'am-route', d: 'M' + C + ' ' + C });
    var cards = Array.prototype.slice.call(grid.querySelectorAll('a.act-card'));
    var pins = [];

    cards.forEach(function (card, idx) {
      var slug = (card.getAttribute('href').match(/([a-z-]+)\.html$/) || [])[1];
      var z = ZIELE[slug];
      if (!z) return;
      var a = (z.deg - 90) * Math.PI / 180, r = Math.max(rad(z.km), 26);
      var x = C + Math.cos(a) * r, y = C + Math.sin(a) * r;
      var cat = (card.dataset.categories || '').split(',')[0];
      var g = el('g', { class: 'am-pin am-' + cat, tabindex: '0', role: 'link', transform: 'translate(' + x + ' ' + y + ')', style: 'animation-delay:' + (idx * 90) + 'ms' });
      el('circle', { r: 15, class: 'am-halo' }, g);
      el('circle', { r: 7.5, class: 'am-dot' }, g);
      var label = el('text', { y: -16, class: 'am-label' }, g);
      label.textContent = card.querySelector('h3').textContent.trim();
      var pin = { g: g, card: card, x: x, y: y };
      pins.push(pin);

      function show() {
        pins.forEach(function (p) { p.g.classList.toggle('is-active', p === pin); p.card.classList.toggle('is-map-active', p === pin); });
        var mx = (C + x) / 2 + (y - C) * 0.18, my = (C + y) / 2 - (x - C) * 0.18;   // leicht gebogene Route
        route.setAttribute('d', 'M' + C + ' ' + C + ' Q' + mx + ' ' + my + ' ' + x + ' ' + y);
        route.classList.remove('is-drawing'); void route.getBoundingClientRect(); route.classList.add('is-drawing');
        var dist = card.querySelector('[data-i18n$=".distance"]');
        var text = card.querySelector('[data-i18n$=".text"]');
        info.innerHTML = '';
        var h = document.createElement('h4'); h.className = 'font-serif text-3xl text-warm-800 font-semibold'; h.textContent = label.textContent;
        var d = document.createElement('p'); d.className = 'am-info-dist'; d.textContent = dist ? dist.textContent : '';
        var p = document.createElement('p'); p.className = 'text-warm-500 leading-relaxed mt-3'; p.textContent = text ? text.textContent : '';
        var go = document.createElement('a'); go.href = card.getAttribute('href'); go.className = 'am-info-link'; go.textContent = tr('map.open') + ' →';
        info.append(h, d, p, go);
        info.classList.add('has-target');
      }
      g.addEventListener('mouseenter', show);
      g.addEventListener('focus', show);
      g.addEventListener('click', function () { location.href = card.getAttribute('href'); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter') location.href = card.getAttribute('href'); });
      card.addEventListener('mouseenter', show);
    });

    // Haus in der Mitte
    var home = el('g', { class: 'am-home', transform: 'translate(' + C + ' ' + C + ')' });
    el('circle', { r: 20, class: 'am-home-pulse' }, home);
    el('circle', { r: 13, class: 'am-home-dot' }, home);
    el('path', { d: 'M-6 1 L0 -5 L6 1 M-4 0 V5 H4 V0', class: 'am-home-icon' }, home);
    var homeLabel = el('text', { y: 32, class: 'am-home-label' }, home);
    function labels() { homeLabel.textContent = tr('map.home'); }
    labels();
    new MutationObserver(function () { labels(); var a = pins.filter(function (p) { return p.g.classList.contains('is-active'); })[0]; if (a) a.g.dispatchEvent(new Event('mouseenter')); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    // Pins fallen ein, sobald die Karte sichtbar wird
    whenVisible(svg, function (on) { if (on) svg.classList.add('is-visible'); });
  })();
})();

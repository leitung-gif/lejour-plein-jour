/* Le Jour · Plein Jour · Prototyp. Kein Framework. Warenkorb und Länderwahl in localStorage, keine Anfrage verlässt den Browser.
   Preise: Basis CHF (data-chf). Andere Währungen sind Richtwerte aus der festen Kurstabelle window.LJ_FX, verrechnet wird in CHF. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  root.classList.add('js');
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HOURS = window.LJ_HOURS || [];
  var base = (d.body.getAttribute('data-base') || '');

  /* Menü */
  var burger = $('.burger'), menu = $('.menu');
  if (burger && menu) {
    burger.addEventListener('click', function () {
      var hd = $('.hd'); if (hd) menu.style.top = Math.max(0, hd.getBoundingClientRect().bottom) + 'px';
      var o = menu.classList.toggle('open');
      burger.setAttribute('aria-expanded', o);
      d.body.style.overflow = o ? 'hidden' : '';
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('open')) burger.click(); });
  }

  /* Die Stunde bei der Besucherin: Signatur 3 */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hourFor(h) {
    var best = HOURS[0];
    for (var i = 0; i < HOURS.length; i++) { if (HOURS[i].h <= h) best = HOURS[i]; }
    if (h < HOURS[0].h) best = HOURS[HOURS.length - 1];
    return best;
  }
  function clock() {
    var n = new Date(), t = pad(n.getHours()) + ':' + pad(n.getMinutes()), cur = hourFor(n.getHours());
    if (!cur) return;
    $$('[data-now]').forEach(function (el) {
      el.hidden = false;
      el.setAttribute('href', base + cur.url);
      var s = $('[data-now-text]', el); if (s) s.textContent = t + ' with you: ' + cur.line;
    });
    $$('[data-now-time]').forEach(function (el) { el.textContent = t; });
    $$('[data-now-line]').forEach(function (el) { el.textContent = cur.line; });
    $$('[data-now-title]').forEach(function (el) { el.textContent = cur.title; });
    $$('[data-now-link]').forEach(function (el) { el.setAttribute('href', base + cur.url); });
    $$('[data-now-img]').forEach(function (el) { el.src = base + cur.img; el.alt = cur.line + ', front view'; });
  }
  clock(); setInterval(clock, 30000);

  /* Tageslinie und Ringe folgen dem Scrollen */
  var dayline = $('.dayline'), chapters = $$('[data-hour]'), rings = $$('.ring'), ticking = false;
  function onScroll() {
    ticking = false;
    var y = scrollY, vh = innerHeight;
    /* Ringdrehung entfällt seit 30.11.2026 */
    if (dayline && chapters.length) {
      var first = chapters[0].getBoundingClientRect().top + y, lastEl = chapters[chapters.length - 1];
      var end = lastEl.getBoundingClientRect().top + y + lastEl.offsetHeight;
      var mid = y + vh * 0.5, on = mid > first && mid < end;
      dayline.classList.toggle('on', on);
      var val = 0, label = '';
      for (var i = 0; i < chapters.length; i++) {
        var c = chapters[i], top = c.getBoundingClientRect().top + y, h0 = +c.getAttribute('data-hour');
        var nx = chapters[i + 1], h1 = nx ? +nx.getAttribute('data-hour') : 22;
        if (mid >= top && mid < top + c.offsetHeight) {
          var f = (mid - top) / c.offsetHeight, hh = h0 + (h1 - h0) * f;
          val = (hh - 7) / 15; var H = Math.floor(hh), M = Math.floor((hh - H) * 60);
          label = pad(H) + ':' + pad(M);
        }
      }
      if (mid >= end) val = 1;
      dayline.style.setProperty('--day', Math.max(0, Math.min(1, val)).toFixed(4));
      var sp = $('span', dayline); if (sp && label) sp.textContent = label;
    }
    var st = $('.stick'), buyBtn = $('[data-add].primary');
    if (st && buyBtn) st.classList.toggle('on', buyBtn.getBoundingClientRect().bottom < 0);
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* Film: erst laden, wenn er ins Bild kommt */
  $$('video[data-src]').forEach(function (v) {
    var btn = $('.pp', v.parentNode);
    function load() { if (!v.src) { v.src = innerWidth < 700 && v.dataset.srcM ? v.dataset.srcM : v.dataset.src; } }
    function set(playing) { if (btn) { btn.setAttribute('aria-label', playing ? 'Pause film' : 'Play film'); btn.innerHTML = playing ? '<svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path fill="currentColor" d="M0 0h4v16H0zM10 0h4v16h-4z"/></svg>' : '<svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path fill="currentColor" d="M0 0l14 8-14 8z"/></svg>'; } }
    set(false);
    if (btn) btn.addEventListener('click', function () { load(); if (v.paused) { v.play(); set(true); } else { v.pause(); set(false); } });
    if (reduce || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { load(); var p = v.play(); if (p) p.then(function () { set(true); }).catch(function () { set(false); }); }
        else if (!v.paused) { v.pause(); set(false); }
      });
    }, { threshold: 0.35 }).observe(v);
  });

  /* Galerie */
  var main = $('[data-main]');
  $$('[data-src-lg]').forEach(function (b) {
    b.addEventListener('click', function () {
      main.src = b.dataset.srcLg; main.alt = b.dataset.alt || main.alt;
      $$('[data-src-lg]').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true');
    });
  });

  /* Land und Währung */
  var FX = window.LJ_FX || { rates: { CHF: 1 }, markets: { CH: 'CHF' } }, MKEY = 'lejour-market';
  var market = { c: 'CH', cur: 'CHF' };
  function guess() {
    var ls = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < ls.length; i++) {
      var m = /[-_]([A-Za-z]{2})$/.exec(ls[i] || ''), cc = m && m[1].toUpperCase();
      if (cc && FX.markets[cc]) return { c: cc, cur: FX.markets[cc] };
    }
    var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var z = { 'Europe/Zurich': 'CH', 'Europe/Berlin': 'DE', 'Europe/Paris': 'FR', 'Europe/Rome': 'IT', 'Europe/Vienna': 'AT', 'Europe/London': 'GB', 'Asia/Hong_Kong': 'HK', 'Asia/Tokyo': 'JP' }[tz];
    return z ? { c: z, cur: FX.markets[z] } : { c: 'CH', cur: 'CHF' };
  }
  (function () {
    var s = null; try { s = JSON.parse(localStorage.getItem(MKEY)); } catch (e) {}
    market = s && FX.markets[s.c] && FX.rates[s.cur] ? s : guess();
  })();
  function group(n, sep) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, sep); }
  function chf(n) { return 'CHF ' + group(n, "'"); }
  function money(n) { return market.cur === 'CHF' ? chf(n) : 'approx. ' + market.cur + ' ' + group(n * FX.rates[market.cur], ','); }
  function paint() {
    var other = market.cur !== 'CHF';
    $$('.px').forEach(function (e) { var m = money(+e.getAttribute('data-chf')); e.textContent = e.hasAttribute('data-approx') ? m : m.replace('approx. ', ''); });   /* approx. nur einmal, in der Kaufzone (30.11.2026) */
    $$('[data-fx-only]').forEach(function (e) { e.hidden = !other; });
    $$('[data-fx-cur]').forEach(function (e) { e.textContent = market.cur; });
    $$('[data-mk-country]').forEach(function (e) { e.textContent = market.c === 'XX' ? 'Intl' : market.c; });
    $$('[data-mk-cur]').forEach(function (e) { e.textContent = market.cur; });
    $$('[data-mk-country-sel]').forEach(function (e) { e.value = market.c; });
    $$('[data-mk-cur-sel]').forEach(function (e) { e.value = market.cur; });
    var kc = $('#k-country'); if (kc && !kc.dataset.touched && market.c !== 'XX') kc.value = market.c;
  }
  function setMarket(c, cur) {
    market = { c: c, cur: cur };
    try { localStorage.setItem(MKEY, JSON.stringify(market)); } catch (e) {}
    paint(); render();
  }
  $$('[data-mk]').forEach(function (mk) {
    var btn = $('.mk-btn', mk), panel = $('.mk-panel', mk);
    mk.hidden = false;
    function toggle(o) { panel.hidden = !o; btn.setAttribute('aria-expanded', o); if (o) $('select', panel).focus(); }
    btn.addEventListener('click', function () { toggle(panel.hidden); });
    d.addEventListener('click', function (e) { if (!panel.hidden && !mk.contains(e.target)) toggle(false); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { toggle(false); btn.focus(); } });
    $('[data-mk-country-sel]', mk).addEventListener('change', function (e) { setMarket(e.target.value, FX.markets[e.target.value] || 'CHF'); });
    $('[data-mk-cur-sel]', mk).addEventListener('change', function (e) { setMarket(market.c, e.target.value); });
  });
  var kcSel = $('#k-country'); if (kcSel) kcSel.addEventListener('change', function () { kcSel.dataset.touched = '1'; });

  /* Warenkorb: Preise in CHF. Neuer Schlüssel, damit ein alter Korb mit USD-Werten nicht als CHF gelesen wird. */
  var KEY = 'lejour-bag-chf', CO = d.body.classList.contains('p-co');
  function show(n) { return CO ? chf(n) : money(n); }
  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function write(b) { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch (e) {} render(); }
  function total(b) { return b.reduce(function (s, i) { return s + i.price * i.qty; }, 0); }
  function esc(s) { var e = d.createElement('i'); e.textContent = s; return e.innerHTML; }
  function itemsHtml(b) {
    if (!b.length) return '<div class="empty"><span class="disc"></span><p class="display" style="font-size:1.6rem">Your bag is ready for a watch.</p><p class="soft" style="margin:8px 0 20px">Twelve lines, 53 watches, one for every hour.</p><a class="btn" href="' + base + 'watches.html">See all watches</a></div>';
    return b.map(function (i) {
      return '<div class="item"><a class="im" href="' + base + 'watches/' + i.id + '.html"><img src="' + base + 'assets/p/' + i.id + '/02-600.webp" alt="' + esc(i.name) + '" width="88" height="88"></a><div><b>' + esc(i.name) + '</b><small>' + esc(i.dial) + ' · <span class="nw">' + esc(i.ref) + '</span></small><div class="qty"><button type="button" data-q="-1" data-id="' + i.id + '" aria-label="One fewer ' + esc(i.name) + '">−</button><span>' + i.qty + '</span><button type="button" data-q="1" data-id="' + i.id + '" aria-label="One more ' + esc(i.name) + '">+</button></div></div><div style="text-align:right"><strong>' + show(i.price * i.qty) + '</strong><button type="button" class="rm" data-rm="' + i.id + '">Remove</button></div></div>';
    }).join('');
  }
  function render() {
    var b = read(), n = b.reduce(function (s, i) { return s + i.qty; }, 0);
    $$('.bag-n').forEach(function (e) { e.textContent = n; e.setAttribute('data-n', n); });
    $$('.bag-btn').forEach(function (e) { e.setAttribute('aria-label', 'Bag, ' + n + (n === 1 ? ' watch' : ' watches')); });
    $$('[data-bag-items]').forEach(function (e) { e.innerHTML = itemsHtml(b); });
    $$('[data-bag-total]').forEach(function (e) { e.textContent = money(total(b)); });
    $$('[data-bag-total-chf]').forEach(function (e) { e.textContent = chf(total(b)); });
    $$('[data-bag-has]').forEach(function (e) { e.hidden = !b.length; });
    $$('[data-bag-lines]').forEach(function (e) {
      e.innerHTML = b.map(function (i) { return '<div><span>' + i.qty + ' × ' + esc(i.name) + ', ' + esc(i.dial) + '</span><span>' + money(i.price * i.qty) + '</span></div>'; }).join('');
    });
  }
  var drawer = $('.drawer'), scrim = $('.scrim'), lastFocus = null;
  function openBag() { if (!drawer) return; lastFocus = d.activeElement; drawer.classList.add('open'); scrim.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); $('.x', drawer).focus(); }
  function closeBag() { if (!drawer) return; drawer.classList.remove('open'); scrim.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); if (lastFocus) lastFocus.focus(); }
  d.addEventListener('click', function (e) {
    var t = e.target.closest('[data-add],[data-q],[data-rm],[data-open-bag],[data-close-bag]');
    if (!t) return;
    var b = read();
    if (t.hasAttribute('data-add')) {
      var p = JSON.parse(t.getAttribute('data-add')), f = b.filter(function (i) { return i.id === p.id; })[0];
      if (f) f.qty += 1; else { p.qty = 1; b.push(p); }
      write(b); openBag();
    } else if (t.hasAttribute('data-q')) {
      b.forEach(function (i) { if (i.id === t.getAttribute('data-id')) i.qty += +t.getAttribute('data-q'); });
      write(b.filter(function (i) { return i.qty > 0; }));
    } else if (t.hasAttribute('data-rm')) {
      write(b.filter(function (i) { return i.id !== t.getAttribute('data-rm'); }));
    } else if (t.hasAttribute('data-open-bag')) { if (drawer) { e.preventDefault(); openBag(); } }
    else closeBag();
  });
  if (scrim) scrim.addEventListener('click', closeBag);
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeBag(); });
  render(); paint();

  /* Filter und Sortierung */
  var list = $('[data-list]');
  if (list) {
    var cards = $$('.card', list), heads = $$('.line-hd', list), state = { world: 'all' }, cnt = $('[data-count]');
    var apply = function () {
      var n = 0;
      cards.forEach(function (c) { var ok = state.world === 'all' || c.dataset.world === state.world; c.hidden = !ok; if (ok) n++; });
      heads.forEach(function (h) { h.hidden = state.sorted || !(state.world === 'all' || h.dataset.world === state.world); });
      if (cnt) cnt.textContent = n + (n === 1 ? ' watch' : ' watches');
    };
    $$('[data-world-chip]').forEach(function (c) {
      c.addEventListener('click', function () {
        state.world = c.dataset.worldChip;
        $$('[data-world-chip]').forEach(function (x) { x.setAttribute('aria-pressed', x === c); });
        apply();
      });
    });
    var sel = $('[data-sort]');
    if (sel) sel.addEventListener('change', function () {
      var v = sel.value; state.sorted = v !== 'day';
      var arr = cards.slice();
      if (v === 'low') arr.sort(function (a, b) { return a.dataset.price - b.dataset.price; });
      if (v === 'high') arr.sort(function (a, b) { return b.dataset.price - a.dataset.price; });
      if (v === 'small') arr.sort(function (a, b) { return a.dataset.mm - b.dataset.mm; });
      if (v === 'day') { arr.sort(function (a, b) { return a.dataset.i - b.dataset.i; }); }
      arr.forEach(function (c) { list.appendChild(c); });
      if (v === 'day') { heads.forEach(function (h) { var f = cards.filter(function (c) { return c.dataset.line === h.dataset.line; })[0]; if (f) list.insertBefore(h, f); }); }
      apply();
    });
    var q = new URLSearchParams(location.search).get('world');
    if (q) { var ch = $('[data-world-chip="' + q + '"]'); if (ch) ch.click(); }
  }

  /* Formulare: Attrappe, nichts wird gesendet */
  $$('form[data-mock]').forEach(function (f) {
    f.setAttribute('novalidate', '');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true, firstBad = null;
      $$('[required]', f).forEach(function (i) {
        var good = i.type === 'checkbox' ? i.checked : i.value.trim() !== '' && (i.type !== 'email' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i.value));
        var er = $('#' + i.id + '-err');
        i.setAttribute('aria-invalid', !good);
        if (er) er.textContent = good ? '' : (i.dataset.err || 'Please fill in this field.');
        if (!good) { ok = false; firstBad = firstBad || i; }
      });
      if (!ok) { firstBad.focus(); return; }
      var done = $('[data-done]', f.parentNode) || $('[data-done]');
      if (f.dataset.mock === 'checkout') { location.href = 'thank-you.html'; return; }
      if (done) { done.hidden = false; done.focus(); f.hidden = true; }
    });
  });
})();

/* Zweite Runde 30.11.2026: ein Versprechen je Besuch, Auftakt-Film mit Pause, zwei Bewegungen: Licht im Tag, Leuchtband hell nach dunkel */
(function () {
  'use strict';
  var d = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Versprechen: wechselt mit jedem Seitenaufruf, bewegt sich nicht */
  var pr = d.querySelector('[data-promise]');
  if (pr) {
    try {
      var list = JSON.parse(pr.getAttribute('data-promise')), n = +(sessionStorage.getItem('lj-promise') || 0);
      pr.textContent = list[n % list.length]; sessionStorage.setItem('lj-promise', n + 1);
    } catch (e) {}
  }
  /* Auftakt-Film */
  var v = d.querySelector('[data-hero]'), b = d.querySelector('[data-hero-pp]');
  if (v && b) {
    var P = '<svg width="12" height="14" viewBox="0 0 14 16" aria-hidden="true"><path fill="currentColor" d="M0 0h4v16H0zM10 0h4v16h-4z"/></svg>';
    var G = '<svg width="12" height="14" viewBox="0 0 14 16" aria-hidden="true"><path fill="currentColor" d="M0 0l14 8-14 8z"/></svg>';
    var set = function (on) { b.innerHTML = on ? P : G; b.setAttribute('aria-label', on ? 'Pause film' : 'Play film'); };
    set(false);
    if (!reduce) { var p = v.play(); if (p) p.then(function () { set(true); }).catch(function () { set(false); }); }
    b.addEventListener('click', function () { if (v.paused) { v.play(); set(true); } else { v.pause(); set(false); } });
  }
  /* Bewegung 1: das Licht im Tag wandert mit dem Akt, der im Bild ist */
  var day = d.querySelector('.day3'), acts = Array.prototype.slice.call(d.querySelectorAll('.act[data-tone]'));
  if (day && acts.length) {
    var tt = false;
    var tone = function () {
      tt = false; var t = 'paper', lim = innerHeight * 0.55;
      acts.forEach(function (a) { if (a.getBoundingClientRect().top < lim) t = a.getAttribute('data-tone'); });
      if (day.getAttribute('data-tone') !== t) day.setAttribute('data-tone', t);
    };
    addEventListener('scroll', function () { if (!tt) { tt = true; requestAnimationFrame(tone); } }, { passive: true }); tone();
  }
  /* Bewegung 2: das Leuchtband wird dunkel, während man hindurchscrollt */
  var lume = d.querySelector('[data-lume]');
  if (lume && !reduce) {
    var tick = false;
    var upd = function () {
      tick = false;
      var r = lume.getBoundingClientRect(), h = innerHeight, t = (h - r.top) / (h + r.height * 0.6);
      lume.style.setProperty('--dark', Math.max(0, Math.min(1, t)).toFixed(3));
    };
    addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
  } else if (lume) { lume.style.setProperty('--dark', 1); }
})();

/* Dritte Runde 30.11.2026: die Startseite nimmt die Farbe der Stunde an, das Tagesband zeigt «jetzt».
   ?h=14 in der Adresse setzt die Stunde fest (für Abnahme und Vorführung). */
(function () {
  'use strict';
  var d = document, H = window.LJ_H3 || [], TH = window.LJ_TONE_H || {}, base = d.body.getAttribute('data-base') || '';
  var q = /[?&]h=(\d{1,2})/.exec(location.search), fixed = q ? Math.min(23, +q[1]) : null;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function now() { var n = new Date(); return fixed === null ? { h: n.getHours(), m: n.getMinutes() } : { h: fixed, m: 0 }; }
  function lineFor(h) {
    if (!H.length) return null;
    var best = H[H.length - 1];
    if (h >= H[0].h) { for (var i = 0; i < H.length; i++) if (H[i].h <= h) best = H[i]; }
    return best;
  }
  function all(s) { return Array.prototype.slice.call(d.querySelectorAll(s)); }
  function tick() {
    var t = now(), L = lineFor(t.h);
    /* Tagesband: Marke zwischen 07:00 und 22:00 */
    var pos = (t.h + t.m / 60 - 7) / 15;
    all('[data-dband]').forEach(function (b) {
      if (pos >= 0 && pos <= 1) { b.style.setProperty('--now', (pos * 100).toFixed(2) + '%'); b.classList.add('on'); } else b.classList.remove('on');
    });
    var hero = d.querySelector('[data-h3]');
    if (!hero || !L) return;
    var tone = TH[t.h] || (t.h < 7 ? 'night' : 'night');
    hero.setAttribute('data-t', tone);
    all('[data-h3-time]').forEach(function (e) { e.textContent = pad(t.h) + ':' + pad(t.m); });
    all('[data-h3-line]').forEach(function (e) { e.textContent = L.line; });
    all('[data-h3-hour]').forEach(function (e) { e.textContent = pad(L.h) + ':00'; });
    all('[data-h3-scene]').forEach(function (e) { e.textContent = L.scene; });
    all('[data-h3-from]').forEach(function (e) { e.textContent = 'from ' + L.frm; });
    all('[data-h3-link]').forEach(function (e) { e.setAttribute('href', base + L.url); });
    all('[data-h3-cut]').forEach(function (e) {
      var s = base + L.cut; if (e.getAttribute('src') !== s) { e.removeAttribute('srcset'); e.src = s; e.alt = L.line + ', front view'; }
    });
  }
  tick(); setInterval(tick, 20000);
})();

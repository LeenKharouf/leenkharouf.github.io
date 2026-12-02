/* project-index.js: the homepage "built" index. one big row per project, read from js/projects.js
   (the ones with a `home` number, in that order; drafts stay hidden until draft is false).

   desktop (a mouse): hovering a row shows a preview that follows the cursor with a little easing;
     the other rows dim. videos load on first hover and only play while shown.
   touch: tapping a row's arrow opens the preview under the row; tapping the name goes to the page.
   reduced motion: a still image instead of the video, and the preview sits by the cursor without easing. */
(function () {
  var list = document.getElementById('ix-list');
  if (!list || !window.PROJECTS) return;
  var ROOT = new URL('../', document.currentScript.src);
  var href = function (p) { return /^https?:/.test(p) ? p : new URL(p, ROOT).href; };
  var esc = function (s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HOVER = matchMedia('(hover: hover) and (pointer: fine)');

  var rows = window.PROJECTS.filter(function (p) { return p.home && !p.draft; })
    .sort(function (a, b) { return a.home - b.home; });

  list.innerHTML = rows.map(function (p, i) {
    var meta = p.status ? '<span class="ix-tag">' + esc(p.status) + '</span>' : (p.year ? '<span class="ix-year">' + esc(p.year) + '</span>' : '');
    var hasPrev = !!(p.preview && (p.preview.video || p.preview.image));
    return '<li class="ix-row" data-i="' + i + '">' +
      '<a class="ix-link" href="' + href(p.url) + '"><span class="ix-name">' + esc(p.title) + '</span>' +
      (p.line ? '<span class="ix-line">' + esc(p.line) + '</span>' : '') + '</a>' +
      '<span class="ix-meta">' + meta + '</span>' +
      '<a class="ix-go" href="' + href(p.url) + '" tabindex="-1" aria-hidden="true">→</a>' +
      (hasPrev ? '<button class="ix-peek" type="button" aria-expanded="false" aria-controls="ix-p' + i + '" aria-label="preview ' + esc(p.title) + '">↓</button>' : '') +
      (hasPrev ? '<div class="ix-inline" id="ix-p' + i + '" hidden></div>' : '') +
      '</li>';
  }).join('');

  // one media element per project, made the first time it's needed (so nothing loads up front)
  var media = {};
  function mediaFor(i) {
    if (media[i]) return media[i];
    var pv = rows[i].preview, el;
    if (pv.video && !REDUCED) {
      el = document.createElement('video');
      el.muted = true; el.loop = true; el.playsInline = true; el.preload = 'auto';
      el.setAttribute('muted', ''); el.setAttribute('playsinline', ''); el.setAttribute('disablepictureinpicture', '');
      el.setAttribute('controlslist', 'nodownload');
      if (pv.image) el.poster = href(pv.image);
      el.src = href(pv.video);
    } else {
      el = document.createElement('img');
      el.src = href(pv.image || pv.video); el.alt = ''; el.decoding = 'async';
    }
    el.draggable = false;
    return (media[i] = el);
  }
  var play = function (el) { if (el && el.tagName === 'VIDEO') { var p = el.play(); if (p && p.catch) p.catch(function () {}); } };
  var pause = function (el) { if (el && el.tagName === 'VIDEO') el.pause(); };

  /* ---- desktop: preview follows the cursor ---- */
  var float = document.createElement('div');
  float.className = 'ix-float'; float.setAttribute('aria-hidden', 'true');
  document.body.appendChild(float);
  var tx = 0, ty = 0, x = 0, y = 0, raf = 0, shown = -1;
  function target(e) {
    var w = float.offsetWidth || 320, h = float.offsetHeight || 240;
    tx = Math.min(e.clientX + 28, innerWidth - w - 16);
    var nav = document.querySelector('nav'), top = (nav ? nav.getBoundingClientRect().bottom : 0) + 12;   // never under the header
    ty = Math.max(top, Math.min(e.clientY - h / 2, innerHeight - h - 16));
  }
  function loop() {
    raf = 0;
    var k = REDUCED ? 1 : 0.16;
    x += (tx - x) * k; y += (ty - y) * k;
    float.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    if (shown >= 0 && (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3)) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function show(i, e) {
    if (!rows[i].preview) return hide();
    if (shown !== i) {
      if (shown >= 0) pause(media[shown]);
      var el = mediaFor(i);
      float.replaceChildren(el);
      float.classList.toggle('wide', i >= 0 && /workr|ecg/.test(rows[i].title) );
      play(el);
    }
    var first = shown < 0;
    shown = i;
    list.classList.add('hovering');
    list.querySelectorAll('.ix-row').forEach(function (r) { r.classList.toggle('on', +r.dataset.i === i); });
    target(e);
    if (first) { x = tx; y = ty + (REDUCED ? 0 : 12); }
    float.classList.add('show');
    kick();
  }
  function hide() {
    if (shown >= 0) pause(media[shown]);
    shown = -1;
    float.classList.remove('show');
    list.classList.remove('hovering');
    list.querySelectorAll('.ix-row.on').forEach(function (r) { r.classList.remove('on'); });
  }
  list.addEventListener('mouseover', function (e) {
    if (!HOVER.matches) return;
    var r = e.target.closest('.ix-row'); if (r) show(+r.dataset.i, e);
  });
  list.addEventListener('mousemove', function (e) { if (shown >= 0 && HOVER.matches) { target(e); kick(); } });
  list.addEventListener('mouseleave', hide);
  addEventListener('scroll', function () { if (shown >= 0) hide(); }, { passive: true });

  /* ---- touch: the arrow opens the preview under the row ---- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (en) { var v = en.target.querySelector('video'); if (v) en.isIntersecting ? play(v) : pause(v); });
  }, { threshold: 0.25 }) : null;
  list.addEventListener('click', function (e) {
    var b = e.target.closest('.ix-peek'); if (!b) return;
    var row = b.closest('.ix-row'), i = +row.dataset.i, box = row.querySelector('.ix-inline');
    var open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open));
    row.classList.toggle('open', open);
    if (open) {
      var el = mediaFor(i);
      box.replaceChildren(el); box.hidden = false;
      box.classList.toggle('wide', /workr|ecg/.test(rows[i].title));
      if (io) io.observe(box); else play(el);
    } else {
      pause(media[i]); box.hidden = true; if (io) io.unobserve(box);
    }
  });
})();

/* nav-contrast.js
   Keeps the nav text readable by measuring whatever sits directly behind each
   nav item and flipping the text to dark or light accordingly.
   (the header's sizes are set in js/site-header.js) */
(function () {
  var INK = '42,31,26';        // --ink
  var WARM = '247,243,236';    // --warm
  var YELLOW = '#FFD166';      // --yellow

  // one shared nav type scale for every page
  var css = document.createElement('style');
  css.textContent = [
    // (sizes live in js/site-header.js)
    'nav .nav-name,nav .nav-links a{transition:color 0.2s,text-shadow 0.2s,opacity 0.2s,border-color 0.2s;}',
    'nav .nav-name.nc-light{color:rgb(' + INK + ') !important;}',
    'nav .nav-name.nc-dark{color:rgb(' + WARM + ') !important;}',
    'nav .nav-links a.nc-light{color:rgba(' + INK + ',0.7) !important;opacity:1 !important;}',
    'nav .nav-links a.nc-dark{color:rgba(' + WARM + ',0.8) !important;opacity:1 !important;}',
    'nav .nav-links a.nc-light:hover{color:rgb(' + INK + ') !important;}',
    'nav .nav-links a.nc-dark:hover{color:' + YELLOW + ' !important;}',
    'nav .nc-img.nc-dark{text-shadow:0 1px 8px rgba(0,0,0,0.55);}',
    'nav .nc-img.nc-light{text-shadow:0 1px 8px rgba(255,255,255,0.6);}'
  ].join('\n');
  document.head.appendChild(css);

  function relLum(r, g, b) {
    function ch(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
  }

  // returns [r,g,b] for an opaque colour, or null for transparent / unparseable
  function solid(colour) {
    var m = /rgba?\(([^)]+)\)/.exec(colour);
    if (!m) return null;
    var p = m[1].split(',').map(parseFloat);
    if (p.length > 3 && p[3] < 0.5) return null;
    return [p[0], p[1], p[2]];
  }

  // brightness of just the patch of an <img> that sits under a given box,
  // so a bright spot in a dark photo still flips the text
  var tainted = {};
  function posRatio(token) {
    if (token === 'left' || token === 'top') return 0;
    if (token === 'right' || token === 'bottom') return 1;
    if (token === 'center') return 0.5;
    var pct = /^(-?[\d.]+)%$/.exec(token);
    return pct ? parseFloat(pct[1]) / 100 : 0.5;
  }
  var patch = document.createElement('canvas');
  patch.width = patch.height = 8;

  function imageLum(img, x, y, w, h) {
    var key = img.currentSrc || img.src;
    if (tainted[key] || !img.complete || !img.naturalWidth) return null;
    try {
      var r = img.getBoundingClientRect();
      var cs = getComputedStyle(img);
      var nw = img.naturalWidth, nh = img.naturalHeight;
      var fit = cs.objectFit || 'fill';
      var sx, sy, sw, sh;
      if (fit === 'cover' || fit === 'contain' || fit === 'scale-down') {
        var scale = fit === 'cover'
          ? Math.max(r.width / nw, r.height / nh)
          : Math.min(r.width / nw, r.height / nh);
        var parts = (cs.objectPosition || '50% 50%').split(/\s+/);
        var px = posRatio(parts[0]), py = posRatio(parts[1] || parts[0]);
        var ox = (r.width - nw * scale) * px, oy = (r.height - nh * scale) * py;
        sx = (x - r.left - ox) / scale; sy = (y - r.top - oy) / scale;
        sw = w / scale; sh = h / scale;
      } else {
        sx = (x - r.left) * nw / r.width; sy = (y - r.top) * nh / r.height;
        sw = w * nw / r.width; sh = h * nh / r.height;
      }
      sw = Math.max(2, Math.min(sw, nw)); sh = Math.max(2, Math.min(sh, nh));
      sx = Math.max(0, Math.min(sx - sw / 2, nw - sw));
      sy = Math.max(0, Math.min(sy - sh / 2, nh - sh));

      var ctx = patch.getContext('2d');
      ctx.clearRect(0, 0, 8, 8);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 8, 8);
      var d = ctx.getImageData(0, 0, 8, 8).data, sum = 0, n = 0;
      for (var i = 0; i < d.length; i += 4) { sum += relLum(d[i], d[i + 1], d[i + 2]); n++; }
      return sum / n;
    } catch (e) {
      tainted[key] = true;   // file:// or cross-origin — pixels are off limits
      return null;
    }
  }

  // what's behind this point: {lum: number|null, overImage: bool}
  function behind(x, y, w, h) {
    // once the header has its own solid background (js/site-header.js), that's what the text sits on
    var navEl = document.querySelector('nav');
    // the shared header says which colour it's going to (data-bg), so the text never reacts to a half-faded background
    var target = navEl && navEl.hasAttribute('data-bg') ? navEl.getAttribute('data-bg') : (navEl && getComputedStyle(navEl).backgroundColor);
    var own = target && solid(target);
    if (own) return { lum: relLum(own[0], own[1], own[2]), overImage: false };
    var els = document.elementsFromPoint(x, y) || [];
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.closest && el.closest('nav')) continue;
      if (el === document.documentElement) break;
      if (el.tagName === 'IMG') return { lum: imageLum(el, x, y, w, h), overImage: true };
      if (el.tagName === 'VIDEO' || el.tagName === 'CANVAS') return { lum: null, overImage: true };
      var cs = getComputedStyle(el);
      var bi = cs.backgroundImage;
      // ignore the site's inline SVG grain overlays — they aren't real imagery
      if (bi && bi !== 'none' && bi.indexOf('data:image/svg') === -1) {
        return { lum: null, overImage: true };
      }
      var rgb = solid(cs.backgroundColor);
      if (rgb) return { lum: relLum(rgb[0], rgb[1], rgb[2]), overImage: false };
    }
    var body = solid(getComputedStyle(document.body).backgroundColor) || [255, 255, 255];
    return { lum: relLum(body[0], body[1], body[2]), overImage: false };
  }

  var items = [].slice.call(document.querySelectorAll('nav .nav-name, nav .nav-links a'));
  if (!items.length) return;

  function paint() {
    items.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (!r.width) return;
      var info = behind(r.left + r.width / 2, r.top + r.height / 2, r.width, r.height);
      // no readable pixels (image we can't sample) -> light text + a soft shadow
      var dark = info.lum === null ? true : info.lum < 0.45;
      el.classList.toggle('nc-dark', dark);
      el.classList.toggle('nc-light', !dark);
      // busy imagery gets a soft shadow either way, so the text stays readable
      el.classList.toggle('nc-img', info.overImage);
    });
  }

  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; paint(); });
  }

  paint();
  if (document.querySelector('nav.site-nav')) {
    // the shared header: repaint only when its colour changes (js/site-header.js), never on scroll
    window.addEventListener('site-nav-bg', schedule);
    window.addEventListener('resize', schedule);
    window.addEventListener('load', paint);
    setTimeout(paint, 400);
    return;
  }
  // older pages without the shared header
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('load', paint);
  document.addEventListener('click', schedule);
  setTimeout(paint, 400);
})();

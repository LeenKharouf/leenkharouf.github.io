/* page-walk.js: the page change, with me in pixels.
   click any link or button that goes to another page of this site: one of my takes (me-clips/walkins.json) plays over the page, the pixels spread out from me
   until the page is all orange, then the browser goes to the new page. the new page starts orange (site-header.js puts
   the cover up before it draws) and the squares leave: off to the bottom left, exploding out from me, or raining down.
   the three takes take turns, one per page change. with reduced motion it is a plain page change.
   loaded by js/site-header.js on every page. */
(function () {
  var KEY = 'pw-next', TURN = 'pw-turn';
  var TAKES = [
    { name: 'blue', exit: 'left', rate: 1.25 },
    { name: 'green', exit: 'burst', rate: 1 },
    { name: 'old', exit: 'rain', rate: 1.25 }
  ];
  // the colour is the page you're going to: build orange, craft green, about yellow, home blue
  var COLOUR = { 'built.html': '#FF5500', 'craft.html': '#2F9E5E', 'about.html': '#FFC23D', 'index_6.html': '#1A6FBF', 'index.html': '#1A6FBF', '': '#1A6FBF',
    'cups.html': '#2F9E5E', 'wood.html': '#2F9E5E', 'parallax.html': '#2F9E5E' };   // pages inside craft are craft's green; everything else is a project, so build's orange
  var colourFor = function (href) { var f = new URL(href, location.href).pathname.split('/').pop(); return COLOUR[f] || '#FF5500'; };
  var rgb = function (h) { return [1, 3, 5].map(function (k) { return parseInt(h.substr(k, 2), 16); }); };
  var paleOf = function (c) { return c.map(function (v) { return Math.round(v * .2 + 255 * .8); }); };   // the wash behind me: the colour, mostly white
  var me = document.currentScript;
  var DATA = new URL('../me-clips/walkins.json?v=2', me.src).href;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var store = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } };
  var Z = 2147483646;
  var canvas = function () {
    var W = innerWidth, H = innerHeight, dpr = 1;   // big flat squares: a sharper canvas looks the same and is four times the work
    var cv = document.createElement('canvas'); cv.width = W * dpr; cv.height = H * dpr;
    cv.style.cssText = 'position:fixed;left:0;top:0;width:' + W + 'px;height:' + H + 'px;z-index:' + Z + ';pointer-events:auto;';
    cv.setAttribute('aria-hidden', 'true');
    document.documentElement.appendChild(cv);
    var g = cv.getContext('2d'); g.scale(dpr, dpr); g.imageSmoothingEnabled = false;
    return { cv: cv, g: g, W: W, H: H };
  };

  // ---- the takes, fetched once (and early: on the first hover or touch of the header, or when the page is idle)
  var walk = null;
  var load = function () {
    if (walk) return walk;
    walk = fetch(DATA).then(function (r) { return r.json(); }).then(function (d) {
      var dec = function (s) { var a = atob(s), b = new Uint8Array(a.length); for (var i = 0; i < a.length; i++) b[i] = a.charCodeAt(i); return b; };
      var T = {};
      d.takes.forEach(function (k) { T[k.name] = { dur: k.dur, cols: k.cols, rows: k.rows, fr: k.frames.map(function (f) { return { t: f[0], b: dec(f[1]) }; }) }; });
      return T;
    });
    walk.catch(function () { walk = null; });
    return walk;
  };

  // ---- the squares leaving (on the new page). st: { exit, s, gx0, gy0, mx, my, rate }
  function leave(st) {
    var c = canvas(), g = c.g, W = c.W, H = c.H, s = st.s;
    var gx0 = st.gx0, gy0 = st.gy0, GC = Math.ceil((W - gx0) / s), GR = Math.ceil((H - gy0) / s), GN = GC * GR, k;
    var off = new Float32Array(GN), vx = new Float32Array(GN), vy = new Float32Array(GN), sp = new Float32Array(GN);
    var diag = Math.hypot(W, H), a2, exit = st.exit;
    if (exit === 'left') {
      // they peel off from the bottom-left corner first and fly away down and to the left, each at a slightly different angle
      for (k = 0; k < GN; k++) { var fx = (k % GC) / GC, fy = ((k / GC) | 0) / GR;
        off[k] = .4 * (.6 * fx + .4 * (1 - fy)) + .15 * Math.random();
        a2 = Math.PI * .75 + (Math.random() - .5) * .7; vx[k] = Math.cos(a2); vy[k] = Math.sin(a2); sp[k] = diag * (2.6 + 2 * Math.random()); }
    } else if (exit === 'burst') {
      // they explode outwards from where I was: the ones nearest me go first
      var mx = st.mx == null ? GC / 2 : st.mx, my = st.my == null ? GR / 2 : st.my;
      for (k = 0; k < GN; k++) { var ex = k % GC - mx, ey = ((k / GC) | 0) - my, el = Math.hypot(ex, ey) || 1;
        a2 = Math.atan2(ey, ex) + (Math.random() - .5) * .5; vx[k] = Math.cos(a2); vy[k] = Math.sin(a2);
        off[k] = .18 * el / Math.hypot(GC, GR) + .08 * Math.random(); sp[k] = diag * (.45 + .6 * Math.random()); }
    } else {
      // rain: each column lets go at its own moment, bottom squares first, with a little jitter per square
      var colAt = []; for (k = 0; k < GC; k++) colAt.push(Math.random());
      for (k = 0; k < GN; k++) { var ry = (k / GC) | 0; off[k] = .45 * colAt[k % GC] + .25 * (1 - ry / GR) + .1 * Math.random(); vx[k] = 0; vy[k] = 1; sp[k] = H * 4.5; }
    }
    var GONE = exit === 'burst' ? 1.3 : 1.1, rate = st.rate || 1, t0 = null, INK = st.ink || '#FF5500';
    var cover = document.getElementById('pw-cover');
    var frame = function (now) {
      if (t0 === null) t0 = now;
      var u = (now - t0) / 1000 * rate / GONE * 1.4;
      g.clearRect(0, 0, W, H); g.fillStyle = INK;
      for (var k = 0; k < GN; k++) {
        var tt = Math.max(0, u - off[k]), dd = exit === 'burst' ? (tt * .6 + tt * tt * 1.2) * sp[k] : tt * tt * sp[k];
        var xx = gx0 + (k % GC) * s + vx[k] * dd, yy = gy0 + ((k / GC) | 0) * s + vy[k] * dd;
        var sz = exit === 'rain' ? Math.ceil(s) + 1 : (Math.ceil(s) + 1) * Math.max(.35, 1 - tt * 1.1);
        if (xx > W || yy > H || xx < -sz || yy < -sz) continue;
        g.fillRect(Math.floor(xx), Math.floor(yy), sz, sz);
      }
      if (cover) { cover.remove(); cover = null; }   // the canvas has its first full frame up: the plain cover can go
      if (u < 1.4) requestAnimationFrame(frame); else c.cv.remove();
    };
    requestAnimationFrame(frame);
  }

  // ---- warm the next page while I play: its html, then the stylesheets and scripts in its <head> (the fonts' css is
  // what holds the new page back), so it can draw as soon as the browser gets there instead of sitting on the colour
  var warmed = {};
  var hint = function (u) { if (warmed[u]) return; warmed[u] = 1; var l = document.createElement('link'); l.rel = 'prefetch'; l.href = u; document.head.appendChild(l); };
  function prefetch(href) {
    var u = new URL(href, location.href); u.hash = '';
    if (warmed['p:' + u.href]) return; warmed['p:' + u.href] = 1;
    fetch(u.href, { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (html) {
      var head = html.split(/<\/head>/i)[0] + (html.split(/<body[^>]*>/i)[1] || '').slice(0, 4000);
      var re = /<link\b[^>]*rel=["']?stylesheet[^>]*>|<script\b[^>]*\bsrc=[^>]*>/gi, m;
      while ((m = re.exec(head))) { var h = /(?:href|src)=["']([^"']+)["']/i.exec(m[0]); if (h) hint(new URL(h[1], u.href).href); }
    }).catch(function () {});
  }

  // ---- me coming in and filling the page (on the old page), then the browser goes to `href`
  var busy = false;
  function go(href) {
    if (busy) return; busy = true;
    prefetch(href);
    var n = (+store(TURN) || 0) % TAKES.length, pick = TAKES[n];
    store(TURN, String(n + 1));
    var gave = false, slow = setTimeout(function () { gave = true; location.href = href; }, 900);   // the takes are slow to come: just go
    load().then(function (T) {
      if (gave) return; clearTimeout(slow);
      play(T[pick.name], pick, href, colourFor(href));
    }).catch(function () { if (!gave) { clearTimeout(slow); location.href = href; } });
  }
  function play(K, pick, href, INK) {
    var INKC = rgb(INK), PALE = paleOf(INKC);
    var c = canvas(), g = c.g, W = c.W, H = c.H;
    var C = K.cols, R = K.rows, N = C * R, i, k;
    var on = function (b, k) { return b[k >> 3] & (1 << (k & 7)); };
    // the camera frame covers the screen (never squashed); sideways it is centred on where I am, so I stay in view on a phone
    var s = Math.max(W / C, H / R), sumx = 0, cnt = 0;
    K.fr.forEach(function (f, j) { if (j % 3) return; for (k = 0; k < N; k++) if (on(f.b, k)) { sumx += k % C; cnt++; } });
    var cx = cnt ? sumx / cnt : C / 2;
    var ox = Math.min(0, Math.max(W - C * s, W / 2 - (cx + .5) * s)), oy = (H - R * s) / 2;
    var sm = document.createElement('canvas'); sm.width = C; sm.height = R; var sg = sm.getContext('2d'), id = sg.createImageData(C, R), px = id.data;
    var idx = function (t) { var lo = 0, hi = K.fr.length - 1; while (lo < hi) { var m = (lo + hi + 1) >> 1; if (K.fr[m].t <= t) lo = m; else hi = m - 1; } return lo; };
    var maj = new Uint8Array(Math.ceil(N / 8)), majFor = -1;
    // each frame is the majority of itself and its neighbours, so single-frame flicker drops out
    var at = function (t) {
      var j = idx(t); if (j === majFor) return maj;
      var a = K.fr[Math.max(0, j - 1)].b, b = K.fr[j].b, c2 = K.fr[Math.min(K.fr.length - 1, j + 1)].b;
      for (var q = 0; q < maj.length; q++) maj[q] = (a[q] & b[q]) | (a[q] & c2[q]) | (b[q] & c2[q]);
      majFor = j; return maj;
    };
    var out = new Uint8Array(N), qu = new Int32Array(N);
    function outside(b) {   // the cells outside me (so the gaps inside my outline can be filled pale)
      out.fill(0); var n = 0, x, y;
      for (k = 0; k < N; k++) { x = k % C; y = (k / C) | 0; if ((!x || !y || x === C - 1 || y === R - 1) && !on(b, k)) { out[k] = 1; qu[n++] = k; } }
      while (n) { k = qu[--n]; x = k % C; y = (k / C) | 0;
        if (x > 0 && !out[k - 1] && !on(b, k - 1)) { out[k - 1] = 1; qu[n++] = k - 1; }
        if (x < C - 1 && !out[k + 1] && !on(b, k + 1)) { out[k + 1] = 1; qu[n++] = k + 1; }
        if (y > 0 && !out[k - C] && !on(b, k - C)) { out[k - C] = 1; qu[n++] = k - C; }
        if (y < R - 1 && !out[k + C] && !on(b, k + C)) { out[k + C] = 1; qu[n++] = k + C; } }
    }
    var drawn = -1;
    function drawMe(b) {
      if (drawn === majFor) { g.drawImage(sm, ox, oy, C * s, R * s); return; }   // the same take frame as last time: it's already made
      drawn = majFor; outside(b);
      for (i = 0; i < N; i++) { var p = i * 4, col = on(b, i) ? INKC : (!out[i] ? PALE : null);
        if (col) { px[p] = col[0]; px[p + 1] = col[1]; px[p + 2] = col[2]; px[p + 3] = 255; } else px[p + 3] = 0; }
      sg.putImageData(id, 0, 0); g.drawImage(sm, ox, oy, C * s, R * s);
    }
    // the squares over the whole screen, lined up with mine; each fills in its turn, nearest to me first
    var FILL = .55, F0 = Math.max(0, K.dur - FILL * .75);
    var gx0 = ox - Math.ceil(ox / s) * s, gy0 = oy - Math.ceil(oy / s) * s, GC = Math.ceil((W - gx0) / s), GR = Math.ceil((H - gy0) / s), GN = GC * GR;
    var ord = new Float32Array(GN), d = new Float32Array(GN).fill(1e9), qq = [], far = 1, b0 = at(F0);
    for (k = 0; k < GN; k++) { var gx = k % GC, gy = (k / GC) | 0, ccx = Math.floor((gx0 + (gx + .5) * s - ox) / s), ccy = Math.floor((gy0 + (gy + .5) * s - oy) / s);
      if (ccx >= 0 && ccy >= 0 && ccx < C && ccy < R && on(b0, ccy * C + ccx)) { d[k] = 0; qq.push(k); } }
    if (!qq.length) { var c0 = (GR >> 1) * GC + (GC >> 1); d[c0] = 0; qq.push(c0); }
    for (var h = 0; h < qq.length; h++) { k = qq[h]; var x = k % GC, y = (k / GC) | 0;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (v) { var nx = x + v[0], ny = y + v[1], j = ny * GC + nx; if (nx >= 0 && ny >= 0 && nx < GC && ny < GR && d[j] > d[k] + 1) { d[j] = d[k] + 1; qq.push(j); } }); }
    var mx = 0, my = 0, mn = 0;
    for (k = 0; k < GN; k++) { far = Math.max(far, d[k]); if (d[k] === 0) { mx += k % GC; my += (k / GC) | 0; mn++; } }
    for (k = 0; k < GN; k++) ord[k] = .8 * d[k] / far + .2 * Math.random();
    var eo = function (u) { return 1 - (1 - u) * (1 - u); };
    var T1 = F0 + FILL, t0 = null, sent = false;
    var frame = function (now) {
      if (t0 === null) t0 = now;
      var e = (now - t0) / 1000 * pick.rate;
      g.clearRect(0, 0, W, H);
      if (e < T1) {
        // the page washes out behind me so I read clearly, then I play, and the squares spread out from me
        g.fillStyle = 'rgba(' + PALE.join(',') + ',' + (.92 * Math.min(1, e / .25)) + ')'; g.fillRect(0, 0, W, H);
        drawMe(at(Math.min(e, K.dur)));
        if (e > F0) { var f = eo((e - F0) / FILL) * 1.02; g.fillStyle = INK;
          for (k = 0; k < GN; k++) if (ord[k] < f) g.fillRect(Math.floor(gx0 + (k % GC) * s), Math.floor(gy0 + ((k / GC) | 0) * s), Math.ceil(s) + 1, Math.ceil(s) + 1); }
        requestAnimationFrame(frame);
      } else {
        // all orange: hand over to the new page, which puts the same orange up before it draws
        g.fillStyle = INK; g.fillRect(0, 0, W, H);
        if (!sent) {
          sent = true;
          store(KEY, JSON.stringify({ ink: INK, exit: pick.exit, rate: pick.rate, s: s, gx0: gx0, gy0: gy0, mx: mn ? mx / mn : null, my: mn ? my / mn : null, at: Date.now() }));
          location.href = href;
        }
      }
    };
    requestAnimationFrame(frame);
  }

  // ---- arriving with the cover up: let the page settle a moment, then the squares leave
  var arrive = store(KEY);
  if (arrive) {
    store(KEY, null);
    var st = null; try { st = JSON.parse(arrive); } catch (e) {}
    var cover = document.getElementById('pw-cover');
    if (!st || reduce || Date.now() - (st.at || 0) > 8000) { if (cover) cover.remove(); }
    else {
      var started = false, begin = function () { if (started) return; started = true; requestAnimationFrame(function () { leave(st); }); };
      // go once the page's fonts are in (so the text doesn't jump under the squares), or after 350ms at most
      var ready = function () {
        var t = setTimeout(begin, 350);
        try { document.fonts.ready.then(function () { clearTimeout(t); requestAnimationFrame(function () { requestAnimationFrame(begin); }); }); } catch (e) {}
      };
      if (document.readyState === 'complete') begin(); else { window.addEventListener('load', begin); }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
    }
  }

  // ---- leaving: any link to another page here (not a new tab, not this same page, not a file like the resume)
  var pageLink = function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
    var url = new URL(a.href, location.href), file = url.pathname.split('/').pop();
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return null;
    return /\.html?$/i.test(file) || file.indexOf('.') < 0 ? url : null;
  };
  if (!reduce) {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var url = pageLink(e); if (!url) return;
      var box = e.target.closest('dialog[open]'); if (box) box.close();   // an open dialog sits above everything, so it would hide the animation
      e.preventDefault(); go(url.href);
    });
    var warm = function () { load(); };
    // hovering (or touching) a link starts warming that page too
    var warmLink = function (e) { var u = pageLink(e); if (u) { warm(); prefetch(u.href); } };
    document.addEventListener('pointerover', warmLink, { passive: true });
    document.addEventListener('touchstart', warmLink, { passive: true });
    if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 4000 }); else setTimeout(warm, 2500);
  }

  // coming back with the back button (the page restored as it was left): take the orange away
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    busy = false;
    [].forEach.call(document.querySelectorAll('canvas[aria-hidden="true"]'), function (cv) { if (cv.style.zIndex == Z) cv.remove(); });
    var cv = document.getElementById('pw-cover'); if (cv) cv.remove();
  });
})();

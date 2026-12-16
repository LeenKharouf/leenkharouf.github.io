/* The art side (homepage): a sheet of paper says "the art side". Scrolling turns it over: the page is
   wherever the scroll is (half a scroll, half a turn, and back again), bending the way a hand turns a page: the bottom right
   corner leads and the rest follows. Tapping it does the scrolling for you. On its back is one piece and the way to the craft page.
   The words, the arrow and the picture are ordinary html (so they can be read and laid out normally); here they are printed
   onto the two faces of a small bendable mesh (webgl). To change the picture, change the <img> in index.html.
   The html only hides (.gl) once the paper has really been drawn with ink on it. If the phone takes the drawing away (iphones
   do, when memory is short or after switching apps) the html is simply there again, on a plain sheet that still changes sides.
   Phones, and anything whose webgl is missing or gives up, get the same turn without webgl: the html itself, cut into upright
   strips that bend one after another (strips() below).
   Reduced motion or no JS: the two sides simply sit one under the other. */
(function () {
  var sec = document.querySelector('#craft.flip');
  if (!sec || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cv = document.createElement('canvas'); cv.className = 'flip-cv'; cv.setAttribute('aria-hidden', 'true');
  var phone = matchMedia('(hover: none) and (pointer: coarse), (max-width: 767px)').matches;
  var gl = phone ? null : cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
  var track = sec.querySelector('.flip-track'), stage = sec.querySelector('.flip-stage'), sheet = sec.querySelector('.sheet');
  var front = sec.querySelector('.side.front'), h2 = front.querySelector('h2'), arrow = front.querySelector('.flip-arrow');
  var img = sec.querySelector('.drawing img'), link = sec.querySelector('.flip-go');
  var shadow = document.createElement('div'); shadow.className = 'flip-shadow';
  stage.insertBefore(shadow, sheet); stage.insertBefore(cv, sheet);
  sec.classList.add('on');

  // ---- the mesh
  var NX = 60, NY = 26, NV = (NX + 1) * (NY + 1);
  var pos = new Float32Array(NV * 3), nor = new Float32Array(NV * 3), uv = new Float32Array(NV * 2), idx = new Uint16Array(NX * NY * 6);
  (function () {
    var i, j, k = 0, n = 0;
    for (j = 0; j <= NY; j++) for (i = 0; i <= NX; i++) { uv[k++] = i / NX; uv[k++] = j / NY; }
    for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) { var a = j * (NX + 1) + i, b = a + NX + 1; idx.set([a, b, a + 1, a + 1, b, b + 1], n); n += 6; }
  })();
  var VS = 'attribute vec3 p;attribute vec3 n;attribute vec2 t;uniform vec2 res,mid;uniform float d;varying vec3 vn;varying vec2 vt;' +
    'void main(){float w=(d-p.z)/d;vec2 s=(mid*w+p.xy)/res*2.0-w;gl_Position=vec4(s.x,-s.y,-p.z/(d*2.0)*w,w);vn=n;vt=t;}';
  var FS = 'precision highp float;varying vec3 vn;varying vec2 vt;uniform sampler2D A,B;' +
    'void main(){vec3 n=normalize(vn);bool f=n.z>=0.0;if(!f)n=-n;vec2 m=vec2(1.0-vt.x,vt.y);' +
    'vec4 c=f?texture2D(A,vt):texture2D(B,m);vec4 o=f?texture2D(B,m):texture2D(A,vt);' +
    'float bend=1.0-n.z;' +
    // thin paper: where it stands away from you the other side shows through a little
    'c.rgb=mix(c.rgb,c.rgb*o.rgb,0.22*smoothstep(0.1,0.8,bend));' +
    'float l=dot(n,normalize(vec3(-0.45,-0.4,0.8)));' +
    'float s=clamp(1.0+(l-0.799)*0.42,0.66,1.015);' +
    'gl_FragColor=vec4(c.rgb*mix(vec3(0.80,0.71,0.61),vec3(1.0),clamp((s-0.5)*2.0,0.0,1.03)),c.a);}'   // warm shade, like paper in a room, never grey;
  var U, bp, bn, aniso, tex, ok = false, ink = false;
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  function setup() {
  var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  function buf(name, size, data, use) { var b = gl.createBuffer(), l = gl.getAttribLocation(pr, name); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); return b; }
  bp = buf('p', 3, pos, gl.DYNAMIC_DRAW); bn = buf('n', 3, nor, gl.DYNAMIC_DRAW); buf('t', 2, uv, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  U = {}; ['res', 'mid', 'd', 'A', 'B'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
  gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  tex = [gl.createTexture(), gl.createTexture()];
  ok = gl.getProgramParameter(pr, gl.LINK_STATUS) && !gl.isContextLost();
  }
  if (gl) setup();
  function plain() { ok = false; sec.classList.remove('gl'); made = ''; measure(); kick(); }
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); plain(); });
  cv.addEventListener('webglcontextrestored', function () { setup(); if (ok) uncut(); made = ''; measure(); kick(); });

  // ---- the paper: warm white, a fine tooth, a few fibres, and an edge that isn't perfectly straight
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  var tooth = (function () {
    var c = document.createElement('canvas'), S = 256, g, d, i; c.width = c.height = S; g = c.getContext('2d'); d = g.createImageData(S, S);
    for (i = 0; i < S * S; i++) { var v = rnd() < .5 ? 0 : 1; d.data[i * 4] = v ? 255 : 92; d.data[i * 4 + 1] = v ? 255 : 72; d.data[i * 4 + 2] = v ? 255 : 48; d.data[i * 4 + 3] = rnd() * (v ? 40 : 15); }
    g.putImageData(d, 0, 0); return c;
  })();
  var edge = [];   // how far in from the true edge the paper stops, going round; the same torn line for both faces
  (function () { for (var i = 0; i < 400; i++) edge.push(rnd()); })();
  function wob(side, t) { var x = t * 46 + side * 83, i = Math.floor(x), f = x - i, a = edge[i % 400], b = edge[(i + 1) % 400]; f = f * f * (3 - 2 * f); var y = t * 190 + side * 31, k = Math.floor(y); return .6 + 2 * (a + (b - a) * f) + .8 * edge[(k * 7) % 400]; }
  function outline(g, w, h, flip) {
    var i, n = 200, X = function (x) { return flip ? w - x : x; };
    g.beginPath();
    for (i = 0; i <= n; i++) g[i ? 'lineTo' : 'moveTo'](X(i / n * w), wob(0, i / n));
    for (i = 0; i <= n; i++) g.lineTo(X(w - wob(1, i / n)), i / n * h);
    for (i = n; i >= 0; i--) g.lineTo(X(i / n * w), h - wob(2, i / n));
    for (i = n; i >= 0; i--) g.lineTo(X(wob(3, i / n)), i / n * h);
    g.closePath();
  }
  function face(flip, draw) {
    var r = sheet.getBoundingClientRect(), k = Math.min(D, 4096 / Math.max(r.width, r.height)), c = document.createElement('canvas'), g = c.getContext('2d'), i;
    var w = r.width, h = r.height; c.width = Math.round(w * k); c.height = Math.round(h * k); g.scale(k, k);
    outline(g, w, h, flip); g.save(); g.clip();
    g.fillStyle = '#FDFBF6'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'multiply'; draw(g, r); g.globalCompositeOperation = 'source-over';
    g.fillStyle = g.createPattern(tooth, 'repeat'); g.fillRect(0, 0, w, h);
    seed = flip ? 99 : 41; g.lineWidth = .6;
    for (i = 0; i < w * h / 5200; i++) { var x = rnd() * w, y = rnd() * h, a = rnd() * 6.3, l = 4 + rnd() * 11; g.strokeStyle = 'rgba(120,96,66,' + (.05 + rnd() * .1).toFixed(3) + ')'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .7) * l * 1.6, y + Math.sin(a + .7) * l * 1.6); g.stroke(); }
    g.restore();
    if (!flip) ink = inked(c, k, r);
    outline(g, w, h, flip); g.strokeStyle = 'rgba(110,88,62,.2)'; g.lineWidth = 1; g.stroke();
    return c;
  }
  // did the words really land on the paper? (dark pixels where the title is)
  function inked(c, k, r) {
    try {
      var b = h2.getBoundingClientRect(), d = c.getContext('2d').getImageData(Math.max(0, (b.left - r.left) * k), Math.max(0, (b.top - r.top) * k), Math.max(1, b.width * k), Math.max(1, b.height * k)).data, n = 0, i;
      for (i = 0; i < d.length; i += 64) if (d[i] < 90 && d[i + 3] > 200) n++;
      return n > d.length / 64 * .04;
    } catch (e) { return false; }
  }
  function upload(n, c) {
    gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, tex[n]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }
  // the html, printed where the page lays it out
  function words(g, r) {
    var st = getComputedStyle(h2), walk = document.createTreeWalker(h2, NodeFilter.SHOW_TEXT), n, rg = document.createRange();
    g.font = st.fontWeight + ' ' + st.fontSize + ' ' + st.fontFamily; g.textBaseline = 'alphabetic';
    if ('letterSpacing' in g) g.letterSpacing = st.letterSpacing;
    while ((n = walk.nextNode())) {
      var s = n.textContent.trim().toUpperCase(); if (!s) continue;
      rg.selectNodeContents(n); var b = rg.getBoundingClientRect(), m = g.measureText(s);
      g.fillStyle = getComputedStyle(n.parentNode).color;
      g.fillText(s, b.left - r.left, b.top - r.top + (m.fontBoundingBoxAscent || m.actualBoundingBoxAscent));
    }
    var a = arrow.getBoundingClientRect(), svg = arrow.querySelector('svg'), k = a.width / 140;
    g.save(); g.translate(a.left - r.left, a.top - r.top); g.scale(k, k); g.strokeStyle = getComputedStyle(arrow).color; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round';
    svg.querySelectorAll('path').forEach(function (p) { g.stroke(new Path2D(p.getAttribute('d'))); }); g.restore();
  }
  function picture(g, r) {
    if (!img.complete || !img.naturalWidth) return;
    var b = img.getBoundingClientRect(); g.imageSmoothingQuality = 'high'; g.drawImage(img, b.left - r.left, b.top - r.top, b.width, b.height);
  }

  // ---- where everything is
  var W = 0, H = 0, w = 0, h = 0, mx = 0, my = 0, D = 1, top = 0, len = 1, made = '';
  function measure() {
    top = track.getBoundingClientRect().top + scrollY; len = Math.max(1, track.offsetHeight - stage.offsetHeight);
    var s = stage.getBoundingClientRect(), r = sheet.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    W = s.width; H = s.height; w = r.width; h = r.height; mx = r.left - s.left + w / 2; my = r.top - s.top + h / 2;
    var key = [W, H, w, h, d].join(); if (key === made) return; made = key; D = d;
    if (ok) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); gl.viewport(0, 0, cv.width, cv.height); }
    shadow.style.width = w + 'px'; shadow.style.height = h + 'px'; shadow.style.left = (mx - w / 2) + 'px'; shadow.style.top = (my - h / 2) + 'px';
    if (ok) { print(0); print(1); } else cut();
    shown = '';
  }
  function print(n) { if (w && ok) upload(n, n ? face(true, picture) : face(false, words)); shown = ''; kick(); }

  // ---- bending. q is how far the turn has got (0 flat, 1 over). every point along the sheet turns through half a circle, but
  // not together: the right edge goes first and the bottom before the top, so the sheet curls over itself
  var LAG = .52, LAGY = .2;
  function bend(q, vel) {
    var i, j, k, ds = w / NX, sumx = 0, maxz = 0;
    for (j = 0; j <= NY; j++) {
      var v = j / NY, x = 0, z = 0;
      for (i = 0; i <= NX; i++) {
        var s = i / NX, t = q * (1 + LAG + LAGY) - (1 - s) * LAG - (1 - v) * LAGY;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        var th = Math.PI * t * t * (3 - 2 * t);
        th -= vel * .09 * Math.sin(s * Math.PI) * Math.sin(th);           // the air holds its middle back a little
        if (i) { x += Math.cos(th) * ds; z += Math.sin(th) * ds; }
        k = (j * (NX + 1) + i) * 3; pos[k] = x; pos[k + 1] = (v - .5) * h; pos[k + 2] = z; sumx += x; if (z > maxz) maxz = z;
      }
    }
    var ox = sumx / NV, lo = 1e9, hi = -1e9;
    for (k = 0; k < NV * 3; k += 3) { pos[k] -= ox; pos[k + 2] -= maxz * .62; if (pos[k] < lo) lo = pos[k]; if (pos[k] > hi) hi = pos[k]; }
    for (j = 0; j <= NY; j++) for (i = 0; i <= NX; i++) {
      var a = (j * (NX + 1) + Math.min(NX, i + 1)) * 3, b = (j * (NX + 1) + Math.max(0, i - 1)) * 3, c = (Math.min(NY, j + 1) * (NX + 1) + i) * 3, e = (Math.max(0, j - 1) * (NX + 1) + i) * 3;
      var ax = pos[a] - pos[b], ay = pos[a + 1] - pos[b + 1], az = pos[a + 2] - pos[b + 2], bx = pos[c] - pos[e], by = pos[c + 1] - pos[e + 1], bz = pos[c + 2] - pos[e + 2];
      k = (j * (NX + 1) + i) * 3; nor[k] = ay * bz - az * by; nor[k + 1] = az * bx - ax * bz; nor[k + 2] = ax * by - ay * bx;
      var L = Math.hypot(nor[k], nor[k + 1], nor[k + 2]) || 1; nor[k] /= L; nor[k + 1] /= L; nor[k + 2] /= L;
    }
    return [lo, hi, maxz];
  }
  // ---- the same turn without webgl: the two sides, cut into upright strips, each placed where the bending paper would be
  var N = 18, box = null, root, bits = [];
  function uncut() { if (box) { box.remove(); box = null; bits = []; } }
  function cut() {
    uncut(); if (!w) return;
    var sw = w / N, back = sec.querySelector('.sheet .side.back'), grain = '', i;
    try { grain = 'url(' + tooth.toDataURL() + ')'; } catch (e) {}
    box = document.createElement('div'); box.className = 'flip-strips'; box.setAttribute('aria-hidden', 'true');
    box.style.cssText = 'left:' + (mx - w / 2) + 'px;top:' + (my - h / 2) + 'px;width:' + w + 'px;height:' + h + 'px;perspective:' + Math.max(w, h) * 2.4 + 'px';
    root = document.createElement('div'); root.className = 'strip-root'; box.appendChild(root);
    function side(src, x, cls) {
      var f = document.createElement('div'), p = document.createElement('div'), c = src.cloneNode(true), s = document.createElement('i');
      f.className = 'strip-face ' + cls; f.style.width = (sw + 2) + 'px';
      p.className = 'strip-page'; p.style.cssText = 'width:' + w + 'px;height:' + h + 'px;left:' + (-x) + 'px';
      c.querySelectorAll('a').forEach(function (a) { a.removeAttribute('href'); a.tabIndex = -1; });
      c.querySelectorAll('img').forEach(function (m) { m.loading = 'eager'; m.alt = ''; });
      p.appendChild(c); if (grain) { var g = document.createElement('b'); g.style.backgroundImage = grain; p.appendChild(g); }
      f.appendChild(p); f.appendChild(s); return [f, s];
    }
    for (i = 0; i < N; i++) {
      var el = document.createElement('div'), a = side(front, i * sw - 1, 'a'), b = side(back, w - (i + 1) * sw - 1, 'b');
      el.className = 'strip'; el.style.width = (sw + 2) + 'px';
      el.appendChild(a[0]); el.appendChild(b[0]); root.appendChild(el); bits.push({ el: el, fa: a[0], fb: b[0], a: a[1], b: b[1] });
    }
    stage.insertBefore(box, sheet); sec.classList.add('gl');
  }
  function shade(nx, nz) { var s = 1 + ((-.45 * nx + .8 * nz) / 1 - .8) * .42; return Math.max(0, Math.min(.34, (1 - s) * 1.15)).toFixed(3); }
  function fold(q, vel) {
    var i, sw = w / N, x = 0, z = 0, sx = 0, hi = 0, lx = 0, rx = 0, at = [], arc = Math.sin(Math.PI * Math.min(1, Math.max(0, (q - .12) / .88)));
    for (i = 0; i < N; i++) {
      var s = (i + .5) / N, t = q * (1 + LAG) - (1 - s) * LAG; t = t < 0 ? 0 : t > 1 ? 1 : t;
      var th = Math.PI * t * t * (3 - 2 * t); th -= vel * .09 * Math.sin(s * Math.PI) * Math.sin(th);
      at.push([x + Math.cos(th) * sw / 2, z + Math.sin(th) * sw / 2, th]);
      bits[i].a.style.opacity = shade(-Math.sin(th), Math.cos(th)); bits[i].b.style.opacity = shade(Math.sin(th), -Math.cos(th));
      x += Math.cos(th) * sw; z += Math.sin(th) * sw; sx += x - Math.cos(th) * sw / 2;
      if (z > hi) hi = z; if (x < lx) lx = x; if (x > rx) rx = x;
    }
    var ox = sx / N, far = Math.max(w, h) * 2.4;
    for (i = 0; i < N; i++) {
      var c = at[i], X = c[0] - ox, Z = c[1] - hi * .62, b = bits[i], over = -Math.sin(c[2]) * -X + Math.cos(c[2]) * (far - Z) < 0;   // which face looks at you
      b.el.style.transform = 'translate3d(' + (w / 2 + X - sw / 2 - 1).toFixed(2) + 'px,0,' + Z.toFixed(2) + 'px) rotateY(' + (-c[2] * 57.29578).toFixed(3) + 'deg)';
      b.fa.style.visibility = over ? 'hidden' : 'visible'; b.fb.style.visibility = over ? 'visible' : 'hidden';
    }
    // a hand never turns a page dead straight: it tips a little on the way over
    root.style.transform = 'rotateZ(' + (-5 * arc).toFixed(3) + 'deg) rotateX(' + (7 * arc).toFixed(3) + 'deg)';
    return [lx - ox, rx - ox, hi];
  }
  var shown = '';
  function draw(q, vel) {
    if (ok && gl.isContextLost()) plain();
    if (!ok) {
      if (!box) return;
      var k = q.toFixed(4) + vel.toFixed(2); if (k === shown) return; shown = k;
      cast(fold(q, vel)); return;
    }
    var key = q.toFixed(4) + vel.toFixed(2); if (key === shown) return; shown = key;
    var e = bend(q, vel);
    gl.bindBuffer(gl.ARRAY_BUFFER, bp); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
    gl.bindBuffer(gl.ARRAY_BUFFER, bn); gl.bufferSubData(gl.ARRAY_BUFFER, 0, nor);
    gl.uniform2f(U.res, W, H); gl.uniform2f(U.mid, mx, my); gl.uniform1f(U.d, Math.max(w, h) * 2.4);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    if (!sec.classList.contains('gl') && ink) {     // first picture: look at it before trusting it
      var px = new Uint8Array(4); gl.readPixels(Math.round(mx * D), Math.round((H - my) * D), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      if (px[3] > 200) sec.classList.add('gl');
    }
    cast(e);
  }
  function cast(e) {
    var lift = e[2] / w, far = 1 / (1 + .62 * e[2] / (Math.max(w, h) * 2.4));   // far: how much smaller the sheet looks while it's back there
    // its shadow on the page: as wide as the sheet looks, softer and further down the higher it lifts
    shadow.style.transform = 'translate(' + ((e[0] + e[1]) / 2 + lift * 26).toFixed(1) + 'px,' + (lift * 46).toFixed(1) + 'px) scale(' + ((e[1] - e[0]) / w * far).toFixed(3) + ',' + (far * .98).toFixed(3) + ')';
    shadow.style.opacity = (1 - lift * .75).toFixed(3);
  }

  // ---- the turn: tied to the scroll. it starts while the sheet is still coming up the screen, so the page never seems stuck
  var EARLY = .28, END = .92, DONE = .9, q = .1, vel = 0, running = false, last = 0, seen = false;
  function turned() { var a = top - H * EARLY, u = (scrollY - a) / (top + len * END - a); return u < 0 ? 0 : u > 1 ? 1 : u; }
  function aim(u) { return u + .1 * Math.pow(1 - u, 3); }                 // lying there its corner is already a little up
  function tick(now) {
    var dt = Math.min(.034, (now - last) / 1000 || .016); last = now;
    var u = turned(), idle = Math.max(0, 1 - u * 8), to = aim(u) + idle * .022 * Math.sin(now / 620);   // waiting, its corner breathes
    // close behind the finger, just soft enough to smooth out the steps of a mouse wheel; never past it
    for (var i = 0; i < 4; i++) { vel += ((to - q) * 480 - vel * 44) * dt / 4; q += vel * dt / 4; }
    var still = Math.abs(to - q) < .0004 && Math.abs(vel) < .004; if (still) { q = to; vel = 0; }
    draw(Math.min(1, q), Math.max(-1.6, Math.min(1.6, vel)));
    sec.classList.toggle('over', q > (sec.classList.contains('gl') ? DONE : .5));
    if (seen && (!still || idle)) requestAnimationFrame(tick); else running = false;
  }
  function kick() { if (!running && seen) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
  function turn() { scrollTo({ top: top + len * .96, behavior: 'smooth' }); }

  front.addEventListener('click', turn);                                          // tapping the sheet turns it too
  link.addEventListener('focus', function () { if (turned() < DONE) turn(); });  // and so does reaching the link with the keyboard
  addEventListener('scroll', kick, { passive: true });
  var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); kick(); }, 120); });
  if (window.ResizeObserver) new ResizeObserver(function () { measure(); kick(); }).observe(document.body);
  new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; kick(); }, { rootMargin: '200px 0px' }).observe(stage);
  img.addEventListener('load', function () { print(1); });
  document.fonts.load('100px "Leen Cut"', 'ART').then(function () { print(0); }, function () {});
  document.fonts.ready.then(function () { print(0); });
  // back from another app or page: the canvas may have been emptied meanwhile, so draw it again
  function again() { if (!document.hidden) { shown = ''; kick(); } }
  document.addEventListener('visibilitychange', again); addEventListener('pageshow', again);
  measure();
  q = aim(turned());
})();

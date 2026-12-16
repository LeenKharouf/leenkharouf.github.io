/* fold-type.js: letters cut into tiles, printed on a sheet that folds from one shape to the next as you scroll.
   FoldType.mount(section, { letters, cols, rows, shapes, bg })
     section  a tall element with a sticky child holding a <canvas> (the scroll through it drives the folding)
     letters  one per tile, row by row
     shapes   names from SHAPES below, in order; the last one is where it lands
     mode     'hover': the same run through the shapes as scroll, but moving the pointer drives it: the further it travels, the
              further along (and back again, at the ends). stopping or leaving holds the shape.
              'focus': no scroll and no clock; the sheet bends around the pointer, the tiles under it swelling and the
              rest squeezing away, so moving across it moves the focal point. flat again when the pointer leaves.
              (o.power: how much the tile under the pointer grows, default 2.4)
              'scroll' (default) or 'play': folds through the shapes once on load (o.ms per step), then holds the last;
              o.hover: shapes to fold through when you hover or tap it, ending back on the last of `shapes`
     shapes may also be shape objects ({ X, Y }, (cols+1) x (rows+1) points), for grids other than 3 x 4
              'manual': nothing moves on its own; mount() resolves to { to(shape, ms), burst(ms) }, each returning a promise.
              to() folds from the current shape to another; burst() breaks the tiles off and flings them away (the page transition)
     bg       a colour, or 'transparent'
   webgl2; with no webgl2 or reduced motion it just shows the last shape, still. */
(function () {
  const S = (X, Y) => ({ X, Y });
  // where each tile corner sits for a 3 x 4 grid (4 x 5 points, 0..1 across and down the sheet)
  const SHAPES = {
    flat: S(
      [[0, 1/3, 2/3, 1], [0, 1/3, 2/3, 1], [0, 1/3, 2/3, 1], [0, 1/3, 2/3, 1], [0, 1/3, 2/3, 1]],
      [[0, 0, 0, 0], [.25, .25, .25, .25], [.5, .5, .5, .5], [.75, .75, .75, .75], [1, 1, 1, 1]]),
    diamond: S(
      [[.13, .30, .70, .87], [.22, .40, .60, .78], [0, .25, .75, 1], [.22, .40, .60, .78], [.13, .30, .70, .87]],
      [[.09, 0, 0, .09], [.24, .155, .155, .24], [.5, .5, .5, .5], [.76, .845, .845, .76], [.91, 1, 1, .91]]),
    hourglass: S(
      [[0, .33, .67, 1], [0, .33, .67, 1], [.28, .42, .58, .72], [0, .33, .67, 1], [0, .33, .67, 1]],
      [[0, .15, .15, 0], [.25, .25, .25, .25], [.5, .5, .5, .5], [.75, .75, .75, .75], [1, .85, .85, 1]]),
    room: S(
      [[0, .33, .67, 1], [0, .33, .67, 1], [0, .45, .55, 1], [0, .33, .67, 1], [0, .33, .67, 1]],
      [[0, .17, .17, 0], [.42, .37, .37, .42], [.5, .5, .5, .5], [.58, .63, .63, .58], [1, .83, .83, 1]]),
    lean: S(
      [[.16, .60, .72, .95], [.04, .52, .72, 1], [0, .46, .70, .84], [.12, .50, .67, .95], [.26, .60, .76, .98]],
      [[.10, 0, 0, .12], [.25, .24, .26, .28], [.49, .5, .51, .52], [.76, .76, .77, .79], [.98, .98, 1, 1]]),
    twist: S(
      [[.08, .30, .68, .88], [.04, .28, .70, .82], [.13, .45, .72, .86], [.15, .52, .78, .92], [.06, .42, .76, 1]],
      [[.03, .08, .03, .10], [.35, .20, .27, .30], [.53, .50, .55, .60], [.80, .83, .85, .86], [1, .98, .99, 1]])
  };

  // the tiles: black on white and white on black, alternating, each letter stretched to fill its tile
  function poster(letters, COLS, ROWS) {
    const T = 420, tex = document.createElement('canvas'); tex.width = COLS * T; tex.height = ROWS * T;
    const g = tex.getContext('2d');
    letters.forEach((ch, i) => {
      const c = i % COLS, r = Math.floor(i / COLS), x = c * T, y = r * T, inv = (c + r) % 2 === 1;
      const ink = inv ? '#fff' : '#0B0B0E', paper = inv ? '#0B0B0E' : '#fff';
      g.fillStyle = '#0B0B0E'; g.fillRect(x, y, T, T);
      g.fillStyle = paper; g.fillRect(x + 12, y + 12, T - 24, T - 24);
      if (inv) { g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(x + 22, y + 22, T - 44, T - 44); }
      g.font = '900 300px Archivo, "Arial Black", sans-serif'; g.textBaseline = 'alphabetic';
      const m = g.measureText(ch), gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      const mark = /[^A-Za-z0-9]/.test(ch), pad = ch === '.' ? T * .36 : mark ? T * .2 : T * .13, bw = T - pad * 2, bh = T - pad * 2;
      // letters stretch to fill the tile; punctuation keeps its shape (a comma low, an apostrophe high)
      let sx = bw / gw, sy = bh / gh, ox = 0, oy = 0;
      if (mark && ch !== '.') { sx = sy = Math.min(bw / gw, bh * .5 / gh); ox = (bw - gw * sx) / 2; oy = ch === ',' ? bh - gh * sy : 0; }
      // a narrow letter (I) is only widened so far, or it would fill its tile and vanish into it
      else if (!mark && sx > sy * 2) { sx = sy * 2; ox = (bw - gw * sx) / 2; }
      g.save(); g.translate(x + pad + ox, y + pad + oy); g.scale(sx, sy);
      g.fillStyle = ink; g.fillText(ch, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent); g.restore();
    });
    return tex;
  }

  const flatMap = ([x0, y0, x1, y1, x2, y2, x3, y3]) => (u, v) => [x0 + (x1 - x0) * u + (x3 - x0) * v + (x0 - x1 + x2 - x3) * u * v, y0 + (y1 - y0) * u + (y3 - y0) * v + (y0 - y1 + y2 - y3) * u * v];
  // the unit square onto a quad in perspective, so the far side of a fold squeezes the letters.
  // a tile folded past edge-on (not convex) would blow up in perspective, so that one maps flat
  function homography(q) {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = q;
    const cr = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
    const z = [cr(x0, y0, x1, y1, x2, y2), cr(x1, y1, x2, y2, x3, y3), cr(x2, y2, x3, y3, x0, y0), cr(x3, y3, x0, y0, x1, y1)];
    if (!(z.every(v => v > 0) || z.every(v => v < 0))) return flatMap(q);
    const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    let a, b, c = x0, d, e, f = y0, gg = 0, h = 0;
    if (Math.abs(sx) < 1e-9 && Math.abs(sy) < 1e-9) { a = x1 - x0; b = x3 - x0; d = y1 - y0; e = y3 - y0; }
    else {
      const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, den = dx1 * dy2 - dx2 * dy1;
      gg = (sx * dy2 - dx2 * sy) / den; h = (dx1 * sy - sx * dy1) / den;
      a = x1 - x0 + gg * x1; b = x3 - x0 + h * x3; d = y1 - y0 + gg * y1; e = y3 - y0 + h * y3;
    }
    if ([1, gg + 1, gg + h + 1, h + 1].some(w => w < .25)) return flatMap(q);
    return (u, v) => { const w = gg * u + h * v + 1; return [(a * u + b * v + c) / w, (d * u + e * v + f) / w]; };
  }

  async function mount(sec, o) {
    const COLS = o.cols || 3, ROWS = o.rows || 4, name = k => typeof k === 'string' ? SHAPES[k] : k;
    let KEYS = (o.shapes || ['flat', 'diamond', 'flat']).map(name);
    const MANUAL = o.mode === 'manual', REST = KEYS, PLAY = o.mode === 'play' || MANUAL, FOCUS = o.mode === 'focus', HOVER = o.mode === 'hover';
    let hp = 1;                                    // hover mode: where along the shapes the pointer has us
    const cv = sec.tagName === 'CANVAS' ? sec : sec.querySelector('canvas');
    const gl = cv.getContext('webgl2', { antialias: true });
    if (!gl) return;
    try { await document.fonts.load('900 200px Archivo'); } catch (e) {}
    const tex = poster(o.letters, COLS, ROWS);

    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
      in vec2 p; in vec2 t; uniform vec2 res; out vec2 vt;
      void main(){ vt = t; gl_Position = vec4(p / res * 2.0 - 1.0, 0, 1); gl_Position.y *= -1.0; }`));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; in vec2 vt; uniform sampler2D tx; out vec4 o;
      void main(){ o = texture(tx, vt); }`));
    gl.linkProgram(pr); gl.useProgram(pr);
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);

    // each tile is a fine mesh
    const N = 28, cells = COLS * ROWS, vpc = (N + 1) * (N + 1);
    const pos = new Float32Array(cells * vpc * 2), uv = new Float32Array(cells * vpc * 2), idx = [];
    for (let k = 0; k < cells; k++) {
      const c = k % COLS, r = Math.floor(k / COLS);
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        const q = (k * vpc + j * (N + 1) + i) * 2; uv[q] = (c + i / N) / COLS; uv[q + 1] = (r + j / N) / ROWS;
        if (i < N && j < N) { const a = k * vpc + j * (N + 1) + i, b = a + 1, d = a + N + 1, e = d + 1; idx.push(a, b, d, b, e, d); }
      }
    }
    const buf = (data, loc, usage) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage); const l = gl.getAttribLocation(pr, loc); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); return b; };
    const pb = buf(pos, 'p', gl.DYNAMIC_DRAW); buf(uv, 't', gl.STATIC_DRAW);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
    const uRes = gl.getUniformLocation(pr, 'res');
    const bg = o.bg || '#FF4A12', n = parseInt(bg.slice(1), 16);
    if (bg === 'transparent') gl.clearColor(0, 0, 0, 0); else gl.clearColor((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1);

    const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const target = () => { const r = sec.getBoundingClientRect(), span = sec.offsetHeight - innerHeight; return Math.max(0, Math.min(1, -r.top / Math.max(1, span))); };
    function lattice(p, time) {
      const seg = KEYS.length - 1, s = Math.min(seg - 1e-6, p * seg), i = Math.floor(s), f = s - i;
      const t = ease(Math.max(0, Math.min(1, (f - .2) / .8)));   // the first fifth of each step holds the shape
      const A = KEYS[i], B = KEYS[i + 1], L = { X: [], Y: [] };
      const still = PLAY ? 0 : KEYS[KEYS.length - 1] === SHAPES.flat ? Math.max(0, 1 - p * 1.25) : 1;   // a slow breath while folded; none once it has landed flat
      const bend = REDUCE ? 0 : .006 * Math.min(1, still * 3);
      for (let r = 0; r <= ROWS; r++) { L.X.push([]); L.Y.push([]); for (let c = 0; c <= COLS; c++) {
        L.X[r][c] = A.X[r][c] + (B.X[r][c] - A.X[r][c]) * t + bend * Math.sin(time * .9 + r * 1.3 + c);
        L.Y[r][c] = A.Y[r][c] + (B.Y[r][c] - A.Y[r][c]) * t + bend * Math.cos(time * .8 + c * 1.7 + r);
      } }
      return L;
    }
    // focus mode: a lens at (fx, fy) in sheet units; amt 0 (flat) .. 1 (full), all eased toward the pointer
    const F = { x: .5, y: .5, tx: .5, ty: .5, amt: 0, ta: 0 };
    const near = (a, b, s) => Math.exp(-((a - b) * (a - b)) / (s * s));
    function cuts(n, f, A) {                       // n cell widths, the cells near f weighted up, as n+1 cut positions 0..1
      const w = []; let sum = 0;
      for (let i = 0; i < n; i++) { const v = 1 + A * near((i + .5) / n, f, .3); w.push(v); sum += v; }
      const out = [0]; let acc = 0; for (let i = 0; i < n; i++) { acc += w[i]; out.push(acc / sum); } return out;
    }
    function lens() {
      const P = (o.power || 2.4) * F.amt, L = { X: [], Y: [] };
      for (let r = 0; r <= ROWS; r++) { L.X.push([]); L.Y.push([]); }
      for (let r = 0; r <= ROWS; r++) {           // each row line: columns bunch up toward fx, harder the nearer the line is to fy
        const k = near(r / ROWS, F.y, .45), xs = cuts(COLS, F.x, P * (.3 + .7 * k)), sc = 1 - .14 * F.amt * (1 - k);
        for (let c = 0; c <= COLS; c++) L.X[r][c] = .5 + (xs[c] - .5) * sc;
      }
      for (let c = 0; c <= COLS; c++) {           // and each column line likewise toward fy
        const k = near(c / COLS, F.x, .55), ys = cuts(ROWS, F.y, P * (.3 + .7 * k)), sc = 1 - .1 * F.amt * (1 - k);
        for (let r = 0; r <= ROWS; r++) L.Y[r][c] = .5 + (ys[r] - .5) * sc;
      }
      return L;
    }
    // play mode: progress runs on a clock from t0; hovering starts a new run through o.hover and back to rest
    let t0 = performance.now() + (o.delay || 0), runMs = (KEYS.length - 1) * (o.ms || 700);
    const prog = now => PLAY ? Math.max(0, Math.min(1, (now - t0) / runMs)) : HOVER ? hp : target();
    if (MANUAL) runMs = 1;
    let W = 0, H = 0, D = 1, shown = REDUCE ? 1 : prog(performance.now()), on = MANUAL, last = performance.now(), raf = 0;
    function resize() { D = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * D; cv.height = H * D; gl.viewport(0, 0, cv.width, cv.height); if (!raf) raf = requestAnimationFrame(frame); }
    addEventListener('resize', resize); resize();
    function frame(now) {
      raf = 0; const dt = Math.min(.05, (now - last) / 1000); last = now;
      const goal = REDUCE ? 1 : prog(now);
      if (PLAY) shown = goal; else shown += (goal - shown) * (1 - Math.exp(-dt * 7));
      let L;
      if (FOCUS) {
        const e = 1 - Math.exp(-dt * 6), ea = 1 - Math.exp(-dt * 4);
        F.x += (F.tx - F.x) * e; F.y += (F.ty - F.y) * e; F.amt += (F.ta - F.amt) * ea;
        L = lens();
        F.moving = Math.abs(F.tx - F.x) + Math.abs(F.ty - F.y) + Math.abs(F.ta - F.amt) > 1e-4;
      } else L = lattice(shown, now / 1000);
      const asp = o.aspect || .8, ph = Math.min(H * (o.fill || .86), W * (o.fill || .9) / asp), pw = ph * asp, ox = (W - pw) / 2, oy = (H - ph) / 2;
      F.box = [ox, oy, pw, ph];
      const P = (r, c) => [ox + L.X[r][c] * pw, oy + L.Y[r][c] * ph];
      const b = BURST ? Math.max(0, Math.min(1, (now - BURST.t0) / BURST.ms)) : 0;
      for (let k = 0; k < cells; k++) {
        const c = k % COLS, r = Math.floor(k / COLS);
        const m = homography([...P(r, c), ...P(r, c + 1), ...P(r + 1, c + 1), ...P(r + 1, c)]);
        for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
          const q = (k * vpc + j * (N + 1) + i) * 2, v = m(i / N, j / N); pos[q] = v[0] * D; pos[q + 1] = v[1] * D;
        }
        if (b > 0) {
          // breaking off: a quick crack apart, then each tile flies out from the middle, turning and shrinking, with a little fall
          const t = BURST.tiles[k], ctr = m(.5, .5), crack = 1 - Math.pow(1 - Math.min(1, b * 4), 3), fly = b * b;
          const away = crack * Math.min(W, H) * .035 + fly * Math.max(W, H) * t.far;
          const dx = t.dx * away, dy = t.dy * away + fly * H * .35, a = t.spin * (crack * .08 + fly), cs = Math.cos(a), sn = Math.sin(a), sc = 1 - .35 * fly;
          for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
            const q = (k * vpc + j * (N + 1) + i) * 2, x = pos[q] / D - ctr[0], y = pos[q + 1] / D - ctr[1];
            pos[q] = (ctr[0] + (x * cs - y * sn) * sc + dx) * D; pos[q + 1] = (ctr[1] + (x * sn + y * cs) * sc + dy) * D;
          }
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
      gl.uniform2f(uRes, cv.width, cv.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
      if (on && !(PLAY && shown >= 1 && !(BURST && b < 1)) && !(FOCUS && !F.moving)) raf = requestAnimationFrame(frame);
    }
    let BURST = null;
    const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    if (PLAY && o.hover && !REDUCE) {
      const rest = REST[REST.length - 1];
      const go = () => { if (shown < 1) return; KEYS = [rest].concat(o.hover.map(name), [rest]); runMs = (KEYS.length - 1) * (o.hoverMs || o.ms || 700); t0 = performance.now(); shown = 0; kick(); };
      sec.addEventListener('pointerenter', go); sec.addEventListener('click', go);
    }
    if (HOVER && !REDUCE) {
      // moving the pointer plays it: every pixel travelled moves it along, there and back (twist .. flat .. twist);
      // where the pointer is does not matter, and stopping or leaving holds the shape it is on
      let ph = 1, lx = null, ly = null;                       // ph 1 = the last shape (where it rests)
      const span = () => Math.max(500, sec.clientHeight * 1.1);    // pixels of movement for one full run
      sec.addEventListener('pointerenter', () => { lx = null; });
      // touch: a tap anywhere folds it on to its next shape, where it stays until the next tap. scrolling past leaves it alone
      let tap = null;
      const steps = KEYS.length - 1;
      sec.addEventListener('pointerup', ev => {
        if (ev.pointerType !== 'touch' || !tap || ev.target.closest('a')) return;
        if (Math.hypot(ev.clientX - tap.x, ev.clientY - tap.y) > 12 || ev.timeStamp - tap.t > 700) return;
        ph = ((Math.round(ph * steps) + 1) / steps) % 2; hp = ph <= 1 ? ph : 2 - ph; tap = null; kick();
      });
      sec.addEventListener('pointercancel', () => { tap = null; });
      sec.addEventListener('pointerdown', ev => { lx = ev.clientX; ly = ev.clientY; tap = { x: ev.clientX, y: ev.clientY, t: ev.timeStamp }; });
      sec.addEventListener('pointermove', ev => {
        if (ev.pointerType === 'touch') return;
        if (lx !== null) {
          const d = Math.min(60, Math.hypot(ev.clientX - lx, ev.clientY - ly));   // a jump counts as a small step, not a leap
          ph = (ph + d / span()) % 2; const m = ph; hp = m <= 1 ? m : 2 - m;   // phase 0..2, bouncing between the ends
          kick();
        }
        lx = ev.clientX; ly = ev.clientY;
      });
    }
    if (FOCUS && !REDUCE) {
      const aim = ev => {
        const r = cv.getBoundingClientRect(), b = F.box || [0, 0, r.width, r.height];
        F.tx = Math.max(-.1, Math.min(1.1, (ev.clientX - r.left - b[0]) / b[2]));
        F.ty = Math.max(-.1, Math.min(1.1, (ev.clientY - r.top - b[1]) / b[3]));
        // starting from flat, the lens opens where the pointer came in rather than sliding over from the middle
        if (F.amt < .05) { F.x = F.tx; F.y = F.ty; }
        F.ta = 1; kick();
      };
      sec.addEventListener('pointermove', aim); sec.addEventListener('pointerdown', aim);
      // a finger lifts the moment it taps, so on touch the lens stays a little while before it lets go
      let lt = 0;
      sec.addEventListener('pointerleave', ev => { clearTimeout(lt); lt = setTimeout(() => { F.ta = 0; kick(); }, ev.pointerType === 'touch' ? 1600 : 0); });
      sec.addEventListener('pointerenter', () => clearTimeout(lt));
    }
    // only draws while the section is on screen
    if (!MANUAL) new IntersectionObserver(es => { on = es[0].isIntersecting; if (on) kick(); }).observe(sec);
    frame(performance.now());
    if (MANUAL) {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      return {
        to(key, ms) { KEYS = [KEYS[KEYS.length - 1], name(key)]; runMs = ms; t0 = performance.now(); shown = 0; kick(); return wait(ms); },
        burst(ms) {
          const tiles = [];
          for (let k = 0; k < cells; k++) {
            const c = k % COLS, r = Math.floor(k / COLS), x = (c + .5) / COLS - .5, y = (r + .5) / ROWS - .5, a = Math.atan2(y, x) + (Math.random() - .5) * .9;
            tiles.push({ dx: Math.cos(a), dy: Math.sin(a), far: .55 + Math.random() * .5, spin: (Math.random() - .5) * 2.4 });
          }
          BURST = { t0: performance.now(), ms, tiles }; kick(); return wait(ms);
        }
      };
    }
  }

  window.FoldType = { mount, SHAPES };
})();

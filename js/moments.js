/* little moments: four small interactions, one per page. ported from assets/moments/demo.html.
   - Moments.cookies()  homepage   (no physics)
   - Moments.vroom()    tiny apps  (no physics)
   - Moments.carve()    craft      (needs matter-js)
   - Moments.melons()   about      (needs matter-js)
   pages that use carve/melons load matter-js 0.20.0 from cdnjs before this file. */
(function () {
  const BASE = 'assets/moments/';
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // sprite sizes + convex hulls (sp/meta.json), and the sprites themselves, loaded on demand
  let META = null;
  const metaReady = fetch(BASE + 'sp/meta.json').then(r => r.json()).then(m => (META = m));
  const IMG = {};
  // the wood shavings (s0-s7) are recoloured as they load to the fresh, cut wood inside the board: their light and shade kept,
  // mapped from a honey shadow to a pale cream
  const SHAVING = /^s\d$/;
  function tintShaving(i) {
    const c = document.createElement('canvas'); c.complete = false;
    const go = () => {
      c.width = i.naturalWidth; c.height = i.naturalHeight; c.naturalWidth = c.width; c.naturalHeight = c.height;
      const x = c.getContext('2d'); x.drawImage(i, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height), a = d.data, D = [150, 100, 54], L = [250, 231, 199];
      for (let j = 0; j < a.length; j += 4) {
        const t = Math.max(0, Math.min(1, ((a[j] * .3 + a[j + 1] * .59 + a[j + 2] * .11) - 70) / 160));
        a[j] = D[0] + (L[0] - D[0]) * t; a[j + 1] = D[1] + (L[1] - D[1]) * t; a[j + 2] = D[2] + (L[2] - D[2]) * t;
      }
      x.putImageData(d, 0, 0); c.complete = true;
    };
    c.decode = () => (i.complete ? Promise.resolve() : i.decode()).then(() => { if (!c.complete) go(); });
    if (i.complete && i.naturalWidth) go(); else i.addEventListener('load', go, { once: true });
    return c;
  }
  const img = k => {
    if (!IMG[k]) { const i = new Image(); i.src = BASE + 'sp/' + k + '.webp'; IMG[k] = SHAVING.test(k) ? tintShaving(i) : i; }
    return IMG[k];
  };

  /* ---------- physics world on a stage (a canvas over it, the floor and walls at its edges) ---------- */
  class World {
    // sky: px of open air above the stage (the canvas reaches up over the sections above, so things can fly up there)
    constructor(stage, { max = 60, explode = false, sky = 0 } = {}) {
      const { Engine, Composite } = Matter;
      this.st = stage; this.max = max; this.sky = sky;
      this.c = document.createElement('canvas'); this.c.className = 'fx'; this.c.setAttribute('aria-hidden', 'true');
      stage.appendChild(this.c); this.x = this.c.getContext('2d');
      this.e = Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8 }); this.e.gravity.y = 1.1;
      this.walls = []; this.resize();
      new ResizeObserver(() => this.resize()).observe(stage);
      // only step and draw while the stage is near the screen
      this.vis = true;
      new IntersectionObserver(es => { this.vis = es[es.length - 1].isIntersecting; }, { rootMargin: '200px' }).observe(sky ? this.c : stage);
      this.acc = 0; this.last = performance.now(); this.preview = null;
      requestAnimationFrame(t => this.loop(t));
      if (explode) {
        stage.addEventListener('pointerdown', e => this.tap(e), true);
        stage.addEventListener('pointermove', e => { stage.style.cursor = this.hit(this.pt(e)) ? 'pointer' : ''; });
      }
      World.all.push(this);
    }
    resize() {
      const { Bodies, Composite } = Matter;
      const r = this.st.getBoundingClientRect(), d = devicePixelRatio || 1;
      this.W = r.width; this.H = r.height;
      const S = this.sky; this.c.width = r.width * d; this.c.height = (r.height + S) * d; this.c.style.width = r.width + 'px'; this.c.style.height = (r.height + S) + 'px';
      this.c.style.top = -S + 'px'; this.x.setTransform(d, 0, 0, d, 0, d * S);
      Composite.remove(this.e.world, this.walls);
      const t = 200, W = this.W, H = this.H;
      this.walls = [
        Bodies.rectangle(W / 2, H + t / 2, W * 3, t, { isStatic: true, friction: .9 }),
        Bodies.rectangle(-t / 2, H / 2 - 400 - this.sky, t, H * 3 + this.sky * 2, { isStatic: true }),
        Bodies.rectangle(W + t / 2, H / 2 - 400 - this.sky, t, H * 3 + this.sky * 2, { isStatic: true })
      ];
      Composite.add(this.e.world, this.walls);
    }
    pt(e) { const r = this.st.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    bodies() { return Matter.Composite.allBodies(this.e.world).filter(b => b.sp); }
    hit(p) { return Matter.Query.point(this.bodies(), p)[0]; }
    add(key, x, y, dw, o = {}) {
      const { Bodies, Body, Composite, Vertices } = Matter;
      const m = META[key], s = dw / m.w, dh = m.h * s;
      const v = m.hull.map(([a, b]) => ({ x: a * dw, y: b * dh })), cen = Vertices.centre(v);
      const b = Bodies.fromVertices(x, y, [v], { friction: .6, frictionStatic: .9, restitution: .12, frictionAir: .012, density: .002, sleepThreshold: 40 });
      b.sp = { img: img(key), dw, dh, ox: -dw / 2 - cen.x, oy: -dh / 2 - cen.y };
      Body.setAngle(b, o.angle ?? rnd(-.6, .6)); Body.setVelocity(b, { x: o.vx ?? 0, y: o.vy ?? 0 }); Body.setAngularVelocity(b, o.va ?? rnd(-.15, .15));
      Composite.add(this.e.world, b);
      const all = this.bodies(); if (all.length > this.max) Composite.remove(this.e.world, all[0]); // oldest goes first
      return b;
    }
    // click a sprite: blast the nearby ones away. they stay wherever they land.
    tap(e) {
      const { Body, Sleeping } = Matter;
      const p = this.pt(e), h = this.hit(p); if (!h) return;
      e.stopPropagation(); e.preventDefault(); this.st.dataset.ate = Date.now();
      for (const b of this.bodies()) {
        const dx = b.position.x - p.x, dy = b.position.y - p.y, d = Math.hypot(dx, dy) || 1; if (d > 300) continue;
        const f = (1 - d / 300) * 26 + 6; Sleeping.set(b, false);
        Body.setVelocity(b, { x: dx / d * f, y: dy / d * f - 9 }); Body.setAngularVelocity(b, rnd(-.35, .35));
      }
    }
    loop(t) {
      requestAnimationFrame(t2 => this.loop(t2));
      if (!this.vis) { this.last = t; return; }
      // fixed 60fps steps, so 120Hz screens don't run the physics twice as fast
      const dt = Math.min(t - this.last, 100); this.last = t; this.acc += dt;
      while (this.acc >= 1000 / 60) { Matter.Engine.update(this.e, 1000 / 60); this.acc -= 1000 / 60; }
      const x = this.x; x.clearRect(0, -this.sky, this.W, this.H + this.sky);
      const now = performance.now();
      for (const b of this.bodies()) {
        // being eaten: shrink away, then gone
        if (b.sp.eat) { const k = (now - b.sp.eat) / 380; if (k >= 1) { Matter.Composite.remove(this.e.world, b); continue; } if (k > 0) { this.draw(b.sp, b.position.x, b.position.y, b.angle, 1 - k * k); continue; } }
        this.draw(b.sp, b.position.x, b.position.y, b.angle);
      }
      if (this.preview) { const p = this.preview; this.draw(p, p.x, p.y, p.a); }
    }
    // eat them all: they go one after another, top of the pile first
    eat() {
      const t = performance.now(), all = this.bodies().filter(b => !b.sp.eat).sort((a, b) => a.position.y - b.position.y);
      all.forEach((b, i) => { b.sp.eat = t + i * Math.min(45, 1400 / all.length) + rnd(0, 40); });
      return all.length;
    }
    draw(s, px, py, a, k = 1) {
      const x = this.x; if (!s.img.complete) return;
      x.save(); x.translate(px, py); x.rotate(a); if (k !== 1) x.scale(k, k);
      x.shadowColor = 'rgba(29,27,34,.22)'; x.shadowBlur = 8; x.shadowOffsetY = 4;
      x.drawImage(s.img, s.ox ?? -s.dw / 2, s.oy ?? -s.dh / 2, s.dw, s.dh); x.restore();
    }
  }

  World.all = [];

  // Enter and Space work like a click on the role=button bits
  const press = (el, fn) => {
    el.addEventListener('click', fn);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); } });
  };

  /* ---------- 1. homepage: free cookies ---------- */
  function cookies() {
    const jar = document.getElementById('jar'), another = document.getElementById('another');
    if (!jar) return;
    const g = jar.querySelector('.jar-in'); let h = '';
    [[30, 190], [95, 198], [150, 186], [60, 150], [125, 152], [80, 112], [140, 116]].forEach(([x, y], i) => {
      h += `<image href="${BASE}sp/c${i % 5}.webp" x="${x}" y="${y}" width="78" height="62" transform="rotate(${(i * 37) % 40 - 20} ${x + 39} ${y + 31})"/>`;
    });
    g.innerHTML = h;
    for (let i = 0; i < 5; i++) img('c' + i);

    const crumbC = document.createElement('canvas'); crumbC.className = 'mo-crumbs'; crumbC.setAttribute('aria-hidden', 'true'); document.body.appendChild(crumbC);
    const cx2 = crumbC.getContext('2d'); let crumbs = [], CW, CH;
    function sizeCr() { const d = devicePixelRatio || 1; CW = innerWidth; CH = innerHeight; crumbC.width = CW * d; crumbC.height = CH * d; cx2.setTransform(d, 0, 0, d, 0, 0); }
    sizeCr(); addEventListener('resize', sizeCr);

    const held = document.createElement('canvas'); held.className = 'mo-held'; held.setAttribute('aria-hidden', 'true'); document.body.appendChild(held); held.style.display = 'none';
    // you eat it from one side to the other: each click takes a bigger bite further in, the last one finishes it
    const BITES = 3;
    let holding = false, bites = 0, dir = 0, ck = 'c0', hx = 0, hy = 0, tx = 0, ty = 0, rot = 0, mouse = null, running = false;
    const CKW = 124;
    const ckH = () => META[ck].h * CKW / META[ck].w;
    // the cookie floats just above the cursor, so it never sits on top of the jar's own cookies
    // (and when you're clicking on the jar itself, it stays lifted clear of the lid)
    const aim = () => {
      tx = mouse.x - CKW / 2; ty = mouse.y - ckH() - 16;
      const j = jar.getBoundingClientRect(), top = j.top - 40;  // the lid pops up ~40px
      if (tx + CKW > j.left && tx < j.right && ty + ckH() > top && mouse.y < j.bottom + 20) ty = top - ckH() - 6;
    };
    // where bite k lands (cookie coords): along a line from the far edge back through the middle
    function biteAt(k) {
      const w = CKW, hh = ckH(), dx = Math.cos(dir), dy = Math.sin(dir), t = .6 - k * .45;   // three bites across
      return { x: w / 2 + dx * w * t, y: hh / 2 + dy * hh * t, dx, dy };
    }
    function drawHeld() {
      const w = CKW, hh = ckH(), d = devicePixelRatio || 1;
      held.width = w * d; held.height = hh * d; held.style.width = w + 'px'; held.style.height = hh + 'px';
      const x = held.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.drawImage(img(ck), 0, 0, w, hh);
      x.globalCompositeOperation = 'destination-out';
      for (let k = 0; k < bites; k++) {
        const b = biteAt(k), px = -b.dy, py = b.dx;  // px,py: across the bite
        // a bite = a row of overlapping teeth-sized circles, so the edge is scalloped like a real bite
        for (const [s, back, rr] of [[0, 0, .3], [-.22, .04, .22], [.22, .04, .22], [-.36, .1, .15], [.36, .1, .15]]) {
          x.beginPath(); x.arc(b.x + px * s * w - b.dx * back * w, b.y + py * s * hh - b.dy * back * hh, rr * w, 0, 7); x.fill();
        }
      }
    }
    const follow = e => { mouse = { x: e.clientX, y: e.clientY }; if (holding) aim(); };
    addEventListener('pointermove', follow, { passive: true });
    addEventListener('pointerdown', follow, { passive: true, capture: true });
    addEventListener('scroll', () => { if (holding && mouse) aim(); }, { passive: true });

    async function takeCookie() {
      if (holding) return;
      await metaReady;
      holding = true; bites = 0; dir = rnd(-Math.PI, Math.PI); ck = 'c' + Math.floor(Math.random() * 5);
      const i = img(ck); if (!i.complete) await i.decode().catch(() => {});
      drawHeld(); held.style.display = 'block'; another.classList.remove('on');
      jar.classList.add('pop'); setTimeout(() => jar.classList.remove('pop'), 650);
      // it comes up out of the jar's mouth and eases over to the cursor
      const jr = jar.getBoundingClientRect(); hx = jr.left + jr.width / 2 - CKW / 2; hy = jr.top + 30;
      if (mouse) aim(); else { tx = hx; ty = hy - 160; }
      run();
    }
    const CRUMB = ['#c98a4b', '#b97a3e', '#d9a066'];
    function bite() {
      if (bites >= BITES) return;
      const w = CKW, hh = ckH(), b = biteAt(bites);
      bites++; drawHeld();
      // crumbs fly off where the teeth went in
      const bx = hx + b.x, by = hy + b.y;
      for (let i = 0; i < 12; i++) crumbs.push({ x: bx + rnd(-10, 10), y: by + rnd(-6, 6), vx: rnd(-2.8, 2.8), vy: rnd(-3.2, .5), r: rnd(1.5, 4), c: Math.random() < .25 ? '#3b2215' : pick(CRUMB), life: 0 });
      held.animate([{ scale: '.9', rotate: '-4deg' }, { scale: '1.04', rotate: '2deg' }, { scale: '1', rotate: '0deg' }], { duration: 200, easing: 'ease-out' });
      run();
      if (bites < BITES) return;
      // the last bite: it's gone, the leftover crumbs drop where it was
      held.style.display = 'none'; holding = false;
      for (let i = 0; i < 22; i++) crumbs.push({ x: hx + rnd(w * .2, w * .8), y: hy + rnd(hh * .2, hh * .8), vx: rnd(-1.8, 1.8), vy: rnd(-2.5, 0), r: rnd(1.5, 4.5), c: Math.random() < .25 ? '#3b2215' : pick(CRUMB), life: 0 });
      setTimeout(() => { if (!holding) another.classList.add('on'); }, 900);
    }
    // while holding, every click anywhere is a bite, and it doesn't follow links or press buttons
    document.addEventListener('click', e => { if (holding) { e.preventDefault(); e.stopPropagation(); bite(); } }, true);
    press(jar, e => { if (e.type === 'keydown' && holding) bite(); else takeCookie(); });

    // the held cookie eases after the cursor; crumbs fall and fade. the loop stops when there's nothing to move.
    function run() { if (!running) { running = true; requestAnimationFrame(tick); } }
    function tick() {
      hx += (tx - hx) * .25; hy += (ty - hy) * .25; const vr = (tx - hx) * .01; rot += (vr - rot) * .2;
      held.style.transform = `translate(${hx}px,${hy}px) rotate(${rot}rad)`;
      cx2.clearRect(0, 0, CW, CH);
      for (const c of crumbs) {
        c.life++; c.vy += .25; c.x += c.vx; c.y += c.vy;
        cx2.globalAlpha = Math.max(0, 1 - c.life / 90); cx2.fillStyle = c.c; cx2.beginPath(); cx2.arc(c.x, c.y, c.r, 0, 7); cx2.fill();
      }
      cx2.globalAlpha = 1; crumbs = crumbs.filter(c => c.life < 90 && c.y < CH + 20);
      if (holding || crumbs.length) requestAnimationFrame(tick); else running = false;
    }
  }

  /* ---------- 2. tiny apps: vroom drives off ---------- */
  function vroom() {
    const car = document.getElementById('car'); if (!car) return;
    const brand = car.parentElement; let driving = false;
    function puff() {
      const r = car.getBoundingClientRect(), s = brand.getBoundingClientRect(), d = document.createElement('div');
      d.className = 'puff'; d.style.left = (r.left - s.left - 10) + 'px'; d.style.top = (r.top - s.top + r.height * .5) + 'px';
      brand.appendChild(d); setTimeout(() => d.remove(), 900);
    }
    const tween = (ms, fn) => new Promise(res => { const s = performance.now(); (function f(t) { const k = Math.min((t - s) / ms, 1); fn(k); k < 1 ? requestAnimationFrame(f) : res(); })(s); });
    async function drive() {
      if (driving) return; driving = true;
      car.classList.add('rev'); let n = 0; const pi = setInterval(() => { puff(); if (++n > 3) clearInterval(pi); }, 100);
      await wait(450); car.classList.remove('rev');
      const r = car.getBoundingClientRect(), out = innerWidth - r.left + 40, back = -(r.right + 40);
      await tween(950, k => { const e = k * k * k; car.style.transform = `translateX(${e * out}px) skewX(${-Math.min(k * 30, 16)}deg)`; });
      car.style.transform = `translateX(${back}px)`; await wait(350);
      await tween(1300, k => { const e = 1 - Math.pow(1 - k, 4); car.style.transform = `translateX(${back * (1 - e)}px) skewX(${(1 - k) * 12}deg)`; });
      await tween(380, k => { car.style.transform = `rotate(${-Math.sin(k * Math.PI) * 3}deg) scaleY(${1 - Math.sin(k * Math.PI) * .04})`; });
      car.style.transform = ''; driving = false;
    }
    press(car, drive);

    // the key: drag it onto the car to start it. close enough and the car glows; let go and it snaps in, turns, fades, and the car drives off.
    const key = document.getElementById('key'), bubble = document.getElementById('bubble');
    if (!key) return;
    let kd = null, kx = 0, ky = 0, busy = false, glowT = 0;
    // the car glows as soon as you pick the key up (or just click it), so you know where it goes
    const glow = on => { clearTimeout(glowT); car.classList.toggle('ready', on); };
    const kset = (x, y, r = 0) => { kx = x; ky = y; key.style.transform = `translate(${x}px,${y}px) rotate(${r}deg)`; };
    function nearCar() {
      const a = key.getBoundingClientRect(), b = car.getBoundingClientRect();
      return Math.hypot(a.left + a.width / 2 - (b.left + b.width / 2), a.top + a.height * .75 - (b.top + b.height / 2)) < b.width * .75;
    }
    async function home() {
      const fx = kx, fy = ky;
      await tween(450, k => { const e = 1 - Math.pow(1 - k, 3); kset(fx * (1 - e), fy * (1 - e), -8 * (1 - e)); });
      key.style.transform = ''; key.classList.add('idle');
    }
    async function start() {
      if (busy || driving) return; busy = true; glow(false);
      if (bubble) bubble.classList.add('gone');
      key.classList.remove('idle', 'drag');
      // snap into the car, turn, fade
      const a = key.getBoundingClientRect(), b = car.getBoundingClientRect();
      const dx = b.left + b.width * .5 - (a.left + a.width / 2), dy = b.top + b.height * .3 - (a.top + a.height * .75), fx = kx, fy = ky;
      await tween(220, k => kset(fx + dx * k, fy + dy * k, -8 + 8 * k));
      await tween(260, k => kset(fx + dx, fy + dy, k * 90));
      key.style.transition = 'opacity .2s'; key.style.opacity = 0;
      await drive();
      // back in its spot
      key.style.transition = 'none'; key.style.transform = ''; kx = ky = 0;
      await wait(50); key.style.transition = 'opacity .4s'; key.style.opacity = 1; key.classList.add('idle'); busy = false;
    }
    key.addEventListener('dragstart', e => e.preventDefault());
    key.addEventListener('pointerdown', e => {
      if (driving || busy || e.button > 0) return;
      e.preventDefault(); key.setPointerCapture(e.pointerId);
      key.classList.remove('idle'); key.classList.add('drag');
      kd = { x: e.clientX - kx, y: e.clientY - ky, sx: e.clientX, sy: e.clientY, moved: false }; kset(kx, ky, -8);
      glow(true);
    });
    key.addEventListener('pointermove', e => {
      if (!kd) return;
      if (Math.hypot(e.clientX - kd.sx, e.clientY - kd.sy) > 5) kd.moved = true;
      kset(e.clientX - kd.x, e.clientY - kd.y, -8); car.classList.toggle('near', nearCar());
    });
    const letGo = () => {
      if (!kd) return; const moved = kd.moved; kd = null; key.classList.remove('drag');
      const hit = moved && nearCar(); car.classList.remove('near');
      // a click without dragging: the car keeps glowing for a moment as a hint
      if (!moved) { home(); glowT = setTimeout(() => car.classList.remove('ready'), 1800); return; }
      glow(false); hit ? start() : home();
    };
    key.addEventListener('pointerup', letGo);
    key.addEventListener('pointercancel', letGo);
    // keyboard: Enter on the key puts it in the car
    key.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); start(); } });
  }

  /* ---------- 3. craft: carve it ---------- */
  // does a set of strokes say "wood"? it's drawn onto a small grid and compared, both ways, with "wood" set in a few typefaces
  // (chamfer distance: how far each carved mark is from the nearest bit of the word, and each bit of the word from the nearest mark)
  const Wood = (() => {
    const GH = 40, PAD = 4;
    let T = null;
    function field(g, w, h) {
      const d = new Float32Array(w * h), INF = 1e6, D2 = 1.414;
      for (let i = 0; i < w * h; i++) d[i] = g[i] ? 0 : INF;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; let v = d[i];
        if (x > 0) v = Math.min(v, d[i - 1] + 1);
        if (y > 0) { v = Math.min(v, d[i - w] + 1); if (x > 0) v = Math.min(v, d[i - w - 1] + D2); if (x < w - 1) v = Math.min(v, d[i - w + 1] + D2); }
        d[i] = v;
      }
      for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
        const i = y * w + x; let v = d[i];
        if (x < w - 1) v = Math.min(v, d[i + 1] + 1);
        if (y < h - 1) { v = Math.min(v, d[i + w] + 1); if (x < w - 1) v = Math.min(v, d[i + w + 1] + D2); if (x > 0) v = Math.min(v, d[i + w - 1] + D2); }
        d[i] = v;
      }
      return d;
    }
    const grid = (c, w, h) => { const a = c.getContext('2d').getImageData(0, 0, w, h).data, g = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) g[i] = a[i * 4 + 3] > 100 ? 1 : 0; return g; };
    const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    function build() {
      T = [];
      const fonts = ['700 90px Figtree, sans-serif', '600 90px Arial, sans-serif', '600 90px Georgia, serif', '90px "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive', 'italic 600 90px Arial, sans-serif'];
      for (const f of fonts) for (const word of ['wood', 'Wood', 'WOOD']) {
        const c = canvas(520, 160), x = c.getContext('2d', { willReadFrequently: true }); x.font = f; x.textBaseline = 'alphabetic'; x.fillText(word, 20, 115);
        const a = x.getImageData(0, 0, 520, 160).data; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
        for (let y = 0; y < 160; y++) for (let xx = 0; xx < 520; xx++) if (a[(y * 520 + xx) * 4 + 3] > 100) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        if (x1 < 0) continue;
        const asp = (x1 - x0 + 1) / (y1 - y0 + 1), w = Math.round(GH * asp) + PAD * 2, h = GH + PAD * 2;
        const t = canvas(w, h); t.getContext('2d').drawImage(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1, PAD, PAD, w - PAD * 2, GH);
        const g = grid(t, w, h);
        T.push({ word, f, asp, w, h, g, d: field(g, w, h) });
      }
    }
    // how many closed loops the strokes make (drawn at word size, then the enclosed gaps counted)
    function holes(strokes, x0, y0, uw, uh) {
      const H = 48, Wd = Math.max(8, Math.round(H * uw / uh)) + 8, Hh = H + 8, c = canvas(Wd, Hh), x = c.getContext('2d', { willReadFrequently: true });
      x.lineCap = x.lineJoin = 'round'; x.lineWidth = 3.4; x.strokeStyle = '#000';
      const P = ([px, py]) => [4 + (px - x0) / uh * H, 4 + (py - y0) / uh * H];
      for (const s of strokes) { x.beginPath(); s.forEach((pt, i) => { const [X, Y] = P(pt); i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); }
      // hands leave loops a little open: a stroke that ends near where it began is closed, and an end that stops just short of another stroke is joined to it
      x.beginPath();
      strokes.forEach((s, si) => {
        if (s.length < 3) return;
        const A = P(s[0]), Z = P(s[s.length - 1]);
        if (Math.hypot(A[0] - Z[0], A[1] - Z[1]) < H * .3) { x.moveTo(A[0], A[1]); x.lineTo(Z[0], Z[1]); }
        for (const E of [A, Z]) {
          let bd = H * .16, bp = null;
          strokes.forEach((o, oi) => { if (oi !== si) for (const q of o) { const Q = P(q), d = Math.hypot(Q[0] - E[0], Q[1] - E[1]); if (d < bd) { bd = d; bp = Q; } } });
          if (bp) { x.moveTo(E[0], E[1]); x.lineTo(bp[0], bp[1]); }
        }
      });
      x.stroke();
      const g = grid(c, Wd, Hh), seen = new Uint8Array(Wd * Hh);
      const fill = (i0) => { const q = [i0]; seen[i0] = 1; let n = 0; while (q.length) { const i = q.pop(); n++; const xx = i % Wd, yy = (i / Wd) | 0;
        for (const j of [xx > 0 ? i - 1 : -1, xx < Wd - 1 ? i + 1 : -1, yy > 0 ? i - Wd : -1, yy < Hh - 1 ? i + Wd : -1]) if (j >= 0 && !seen[j] && !g[j]) { seen[j] = 1; q.push(j); } } return n; };
      fill(0);
      // where each loop sits across the word, 0 (left) to 1 (right)
      const at = [];
      for (let i = 0; i < g.length; i++) if (!g[i] && !seen[i]) { const before = seen.slice(); if (fill(i) >= 30) { let sx = 0, n = 0; for (let j = 0; j < g.length; j++) if (seen[j] && !before[j]) { sx += j % Wd; n++; } at.push((sx / n - 4) / (Wd - 8)); } }
      return at;
    }
    // strokes: [[[x,y],...],...] in any units. lower is closer; about 4 or under reads as "wood"
    function score(strokes) {
      if (!T) build();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const s of strokes) for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const uw = x1 - x0, uh = y1 - y0; if (uw < 1 || uh < 1) return { s: 99 };
      const ua = uw / uh; let best = { s: 99 };
      // two o's and a d close up into loops. hands don't always close them, so missing ones cost points rather than failing outright
      const lp = holes(strokes, x0, y0, uw, uh);
      const loopCost = (lp.length >= 2 ? 0 : lp.length === 1 ? .7 : 1.6) + (lp.some(v => v > .75) ? 0 : .6) + (lp.some(v => v < .18) ? 1 : 0);
      for (const t of T) {
        const ar = Math.abs(Math.log(ua / t.asp)); if (ar > Math.log(1.7)) continue;   // far too squashed or stretched to be this word
        const c = canvas(t.w, t.h), x = c.getContext('2d', { willReadFrequently: true });
        x.lineCap = x.lineJoin = 'round'; x.lineWidth = GH * .13; x.strokeStyle = '#000';
        const sx = (t.w - PAD * 2) / uw, sy = GH / uh;
        for (const s of strokes) {
          x.beginPath();
          s.forEach(([px, py], i) => { const X = PAD + (px - x0) * sx, Y = PAD + (py - y0) * sy; i ? x.lineTo(X, Y) : x.moveTo(X, Y); });
          if (s.length === 1) x.lineTo(PAD + (s[0][0] - x0) * sx + .1, PAD + (s[0][1] - y0) * sy);
          x.stroke();
        }
        const g = grid(c, t.w, t.h), du = field(g, t.w, t.h);
        // average fit both ways, and the worst quarter of the word (a wrong or missing letter shows up there)
        const qa = [0, 0, 0, 0], qn = [0, 0, 0, 0], qb = [0, 0, 0, 0], qm = [0, 0, 0, 0]; let a = 0, na = 0, b = 0, nb = 0, ta = 0, tn = 0, tb = 0, tm = 0;
        for (let i = 0; i < g.length; i++) {
          const q = Math.min(3, Math.max(0, Math.floor(((i % t.w) - PAD) / (t.w - PAD * 2) * 4)));
          if (g[i]) { a += t.d[i]; na++; qa[q] += t.d[i]; qn[q]++; }
          if (t.g[i]) { b += du[i]; nb++; qb[q] += du[i]; qm[q]++; }
          // the top band on its own: in "wood" only the d reaches up there, at the very end
          if (i < t.w * (PAD + GH * .3)) { if (g[i]) { ta += t.d[i]; tn++; } if (t.g[i]) { tb += du[i]; tm++; } }
        }
        const top = (tn ? ta / tn : 0) + (tm ? tb / tm : 6);
        let worst = 0; for (let q = 0; q < 4; q++) worst = Math.max(worst, (qa[q] / Math.max(1, qn[q]) + qb[q] / Math.max(1, qm[q])) / 2);
        const s = (a / Math.max(1, na) + b / Math.max(1, nb)) / 2 + worst * .5 + top * .25 + ar * 1.5 + loopCost;
        if (s < best.s) best = { s, word: t.word, f: t.f, loops: lp };
      }
      return best;
    }
    // the latest strokes are tried on their own too (a second go after a messy first still counts), and with small stray marks left out
    function best(STK, minW = 0) {
      const len = a => { let l = 0; for (let i = 1; i < a.length; i++) l += Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]); return l; };
      const all = STK.slice(-14), total = all.reduce((t, a) => t + len(a), 0), tries = [];
      for (let i = all.length - 1; i >= 0; i--) tries.push(all.slice(i));
      tries.push(all.filter(a => len(a) >= total * .06));
      all.forEach((a, j) => { if (len(a) < total * .12) tries.push(all.filter((_, k) => k !== j)); });
      let r = { s: 99 };
      for (const part of tries) {
        if (!part.length) continue;
        let x0 = 1e9, x1 = -1e9; for (const s of part) for (const [x] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
        if (x1 - x0 < minW) continue;
        const sc = score(part); if (sc.s < r.s) r = sc;
      }
      return r;
    }
    return { score, best };
  })();
  window.__wood = Wood;   // for testing


  function carve() {
    const st = document.getElementById('st-wood'); if (!st) return;
    const board = document.getElementById('board'), bc = document.getElementById('bc'), bx = bc.getContext('2d');
    const slab = document.getElementById('slab'), ch = document.getElementById('chisel');
    const enter = document.getElementById('enter'), again = document.getElementById('again'), skip = document.getElementById('skip');
    const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const BI = new Image(), FI = new Image(); BI.src = BASE + 'board-pine.webp'; FI.src = BASE + 'fresh-pine.webp?v=2';
    const SH = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7']; SH.forEach(img);
    let w = null, BM, PTS = [], STK = [], TOT = 0, BW, BH, D, F, CROP, mask, mx, lab, full, dirty = true, done = false, cutting = null, t1, t2, strokes = 0, settle = 0;
    let busy = 0, lastMove = 0, skipT = 0;   // skipT: the "just take me in!" timer, started on the first cut
    const skipOn = on => { if (!skip) return; skip.classList.toggle('on', on); skip.tabIndex = on ? 0 : -1; skip.setAttribute('aria-hidden', on ? 'false' : 'true'); };
       // ms spent actually carving, for the "you've been at it a while" unlock
    const PASS = 5.6, EFFORT_MS = 14000, EFFORT_STROKES = 16;   // a clean "wood" scores about 3-4, a scribble about 7.5
    const mk = (cw, ch) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return c; };

    function sizeBoard() {
      // layout size, not the on-screen box: the slab may still be tilted
      const oldW = BW; D = devicePixelRatio || 1; BW = board.offsetWidth; BH = board.offsetHeight;
      if (!BW || !BH) return;
      bc.width = BW * D; bc.height = BH * D;
      // the wood covers the board (cropped, never stretched)
      const k = Math.max(BW / BM.w, BH / BM.h), sw = BW / k, sh = BH / k;
      CROP = { u: (BM.w - sw) / 2 / BM.w, v: (BM.h - sh) / 2 / BM.h, uw: sw / BM.w, vh: sh / BM.h };
      F = { x: 0, y: 0, w: BW, h: BH };
      drawLabel();
      const old = mask; mask = mk(bc.width, bc.height); mx = mask.getContext('2d');
      if (old) mx.drawImage(old, 0, 0, mask.width, mask.height);
      mx.setTransform(D, 0, 0, D, 0, 0);
      if (oldW && oldW !== BW) { const s = BW / oldW; PTS = PTS.map(([x, y]) => [x * s, y * s]); STK = STK.map(a => a.map(([x, y]) => [x * s, y * s])); TOT *= s; }
      dirty = true;
    }
    // the instruction, carved into the wood like the rest (its own layer, so "sand it down" keeps it)
    function drawLabel() {
      lab = mk(bc.width, bc.height); const x = lab.getContext('2d'); x.setTransform(D, 0, 0, D, 0, 0);
      const fs = Math.max(16, Math.min(32, BW * .025)), msg = 'carve "wood" into the board to open the page';
      x.font = `900 ${fs}px Figtree, system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      if ('letterSpacing' in x) x.letterSpacing = '0.02em';
      const lines = x.measureText(msg).width > BW * .86 ? ['carve "wood" into the board', 'to open the page'] : [msg];
      const top = Math.max(F.h * .1, fs * 1.6);
      lines.forEach((t, i) => x.fillText(t, BW / 2, top + i * fs * 1.3));
      dirty = true;
    }
    const drawCrop = (c, im, W, H) => { const nw = im.naturalWidth, nh = im.naturalHeight; c.drawImage(im, CROP.u * nw, CROP.v * nh, CROP.uw * nw, CROP.vh * nh, 0, 0, W, H); };
    function paint() {
      if (dirty && mask) {
        dirty = false; const W = bc.width, H = bc.height;
        // what is carved = your cuts + the carved instruction
        full = full && full.width === W && full.height === H ? full : mk(W, H);
        const fx = full.getContext('2d'); fx.clearRect(0, 0, W, H); fx.drawImage(mask, 0, 0); if (lab) fx.drawImage(lab, 0, 0);
        bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, W, H); drawCrop(bx, BI, W, H);
        t1 = t1 && t1.width === W && t1.height === H ? t1 : mk(W, H); t2 = t2 && t2.width === W && t2.height === H ? t2 : mk(W, H);
        const a = t1.getContext('2d'), b = t2.getContext('2d');
        // the fresh, lighter wood where it's been cut
        a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, W, H); drawCrop(a, FI, W, H);
        a.globalCompositeOperation = 'destination-in'; a.drawImage(full, 0, 0); a.globalCompositeOperation = 'source-over'; bx.drawImage(t1, 0, 0);
        // shadow on the upper-left inner wall, a light catch on the lower-right
        const sh = (src, dx, dy, col, blur) => {
          b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H); b.drawImage(src, 0, 0);
          b.globalCompositeOperation = 'source-in'; b.fillStyle = col; b.fillRect(0, 0, W, H);
          b.globalCompositeOperation = 'destination-out'; b.drawImage(src, dx * D, dy * D); b.globalCompositeOperation = 'source-over';
          bx.save(); bx.filter = `blur(${blur * D}px)`; bx.drawImage(t2, 0, 0); bx.restore();
        };
        // your cuts are deep (a dark wall, a darker floor line, a bright lip); the carved instruction is shallow, so its small letters stay crisp
        sh(mask, 5, 6, 'rgba(84,48,18,.6)', 2); sh(mask, 2, 2.5, 'rgba(60,32,10,.55)', .5); sh(mask, -2.5, -2.5, 'rgba(255,246,226,.8)', .6);
        if (lab) { sh(lab, 1.6, 2, 'rgba(84,48,18,.72)', .5); sh(lab, -1, -1, 'rgba(255,246,226,.8)', .3); }
      }
      chisel();
      requestAnimationFrame(paint);
    }

    // ---- the slab is lowered onto the page from above (from close to you): it starts big, a little turned, its shadow
    // spread wide and faint below it; as it comes down it shrinks to size and the shadow pulls in, sharpens and darkens; then a small thud
    let landed = false, posing = false, armed = true;
    function pose() {
      posing = false;
      const r = st.getBoundingClientRect(), vh = innerHeight;
      const start = vh * .95, end = Math.max(60, vh * .3);
      const p = Math.max(0, Math.min(1, (start - r.top) / (start - end)));
      const l = REDUCE ? 1 : 1 - Math.pow(1 - p, 2.4), k = 1 - l;   // k = height above the table
      if (k > .001) {
        slab.classList.add('moving');
        slab.style.transform = `translate3d(0,${(k * vh * .16).toFixed(1)}px,0) rotate(${(-k * 4).toFixed(2)}deg) scale(${(1 + k * .26).toFixed(4)})`;   // held low enough not to cover the section above
      } else if (slab.style.transform) {
        slab.style.transform = ''; slab.classList.remove('moving');
      }
      st.style.setProperty('--land', l.toFixed(3));
      if (l >= .999 && !landed) {
        landed = true; st.classList.add('landed');
        if (armed && !REDUCE && w) { armed = false; slab.classList.remove('thud'); void slab.offsetWidth; slab.classList.add('thud'); }
      } else if (l < .9 && landed) { landed = false; armed = true; st.classList.remove('landed'); hideChisel(); }
    }
    const askPose = () => { if (!posing) { posing = true; requestAnimationFrame(pose); } };
    addEventListener('scroll', askPose, { passive: true }); addEventListener('resize', askPose);

    // ---- the chisel: tip on the pointer, handle leaning back; it tips to trail the cut and bites in while you press
    const C = { x: 0, y: 0, tx: 0, ty: 0, a: 26, ta: 26, s: 1, ts: 1, on: false, vx: 0, t: 0 };
    const chScale = () => BW < 560 ? .56 : BW < 900 ? .68 : .84;
    function aim(e) {
      const s = st.getBoundingClientRect(), x = e.clientX - s.left, y = e.clientY - s.top;
      if (!C.on) { C.x = x; C.y = y; C.tx = x; C.ty = y; }
      C.vx = C.vx * .7 + (x - C.tx) * .3; C.tx = x; C.ty = y;
    }
    // no chisel any more: you carve with your finger (the plain pointer)
    function showChisel() {}
    function hideChisel() { C.on = false; ch.classList.remove('on'); board.classList.remove('chiselled'); }
    function chisel() {
      if (!C.on) return;
      C.t++;
      C.x += (C.tx - C.x) * .55; C.y += (C.ty - C.y) * .55;
      // moving right, the handle trails to the left; moving left, it leans further right
      const lean = Math.max(-24, Math.min(24, -C.vx * 1.6));
      C.ta = (cutting ? 34 : 26) + lean + (cutting && Math.abs(C.vx) > .6 ? Math.sin(C.t * 1.9) * .8 : 0);
      C.a += (C.ta - C.a) * .2; C.vx *= .85;
      C.ts = (cutting ? .955 : 1) * chScale(); C.s += (C.ts - C.s) * .3;
      ch.style.transform = `translate(${(C.x - 32).toFixed(1)}px,${(C.y - 318).toFixed(1)}px) rotate(${C.a.toFixed(2)}deg) scale(${C.s.toFixed(3)})`;
    }
    board.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch' && landed) showChisel(e); });
    board.addEventListener('pointerleave', () => { if (!cutting) hideChisel(); });

    const bpt = e => { const r = board.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    function cutTo(p) {
      const c = cutting; mx.save(); mx.beginPath(); mx.rect(F.x + 3, F.y + 3, F.w - 6, F.h - 6); mx.clip();
      mx.lineCap = 'round'; mx.lineJoin = 'round'; mx.lineWidth = Math.max(9, Math.min(F.h, 450) * .052); mx.strokeStyle = '#000';
      mx.beginPath(); mx.moveTo(c.x, c.y); mx.lineTo(p.x, p.y); mx.stroke(); mx.restore(); dirty = true;
    }
    // a shaving curls off the chisel while you drag, then drops into the pile
    function curl() {
      const o = board.getBoundingClientRect(), s = st.getBoundingClientRect(), c = cutting, m = META[c.key];
      const dw = Math.min(16 + c.len * .3, 78) * Math.min(1, BW / 900 + .25);
      w.preview = { img: img(c.key), dw, dh: m.h * dw / m.w, x: o.left - s.left + c.x, y: o.top - s.top + c.y - dw * .2, a: c.ang };
    }
    function drop() {
      const p = w.preview; w.preview = null;
      if (p && cutting && cutting.len > 22) w.add(cutting.key, p.x, p.y, p.dw, { angle: p.a, vx: Math.cos(cutting.ang) * rnd(1, 3), vy: rnd(-5, -2) });
    }
    // it has to actually say "wood" (or near enough: "Wood", "WOOD", a wobbly "wood"). the latest strokes are tried on their own too,
    // so a second go after a messy first still counts. or, if they've stuck at it for a good while, let them in anyway
    function said() {
      const r = Wood.best(STK, Math.min(F.w, 1000) * .16);
      if (window.CARVE_DEBUG) console.log('carve score', r);
      return r.s <= PASS;
    }
    function check() {
      if (done) return;
      const ok = said() || busy > EFFORT_MS || strokes >= EFFORT_STROKES;
      // wait until they've stopped carving for a moment, so there's time to finish the last letter
      if (ok) settle = setTimeout(finish, 1400);
    }
    function finish() {
      done = true; const o = board.getBoundingClientRect(), s = st.getBoundingClientRect(), sc = Math.min(1, BW / 900 + .25);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of PTS) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      // a little burst of shavings off the word you carved
      for (let i = 0; i < 10; i++) setTimeout(() => w.add(pick(SH), o.left - s.left + rnd(x0, x1), o.top - s.top + rnd(y0, y1), rnd(40, 70) * sc, { vx: rnd(-8, 8), vy: rnd(-14, -7) }), i * 40);
      enter.classList.add('on'); again.classList.add('on'); clearTimeout(skipT); skipOn(false);
    }
    board.addEventListener('pointerdown', e => {
      if (!mask || !landed || e.button > 0) return; clearTimeout(settle); board.setPointerCapture(e.pointerId); strokes++; board.classList.add('cutting');
      if (!skipT && !done) skipT = setTimeout(() => { if (!done) skipOn(true); }, 5000);
      showChisel(e);
      const p = bpt(e); cutting = { x: p.x, y: p.y, len: 0, ang: 0, key: pick(SH) }; PTS.push([p.x, p.y]); STK.push([[p.x, p.y]]); cutTo(p);
      lastMove = performance.now();
    });
    board.addEventListener('pointermove', e => {
      if (C.on) aim(e);
      if (!cutting) return; const p = bpt(e), d = Math.hypot(p.x - cutting.x, p.y - cutting.y); if (d < 2) return;
      const now = performance.now(); busy += Math.min(120, now - lastMove); lastMove = now;
      cutting.ang = Math.atan2(p.y - cutting.y, p.x - cutting.x); cutTo(p); PTS.push([p.x, p.y]); STK[STK.length - 1].push([p.x, p.y]); TOT += d; cutting.len += d;
      cutting.x = p.x; cutting.y = p.y; curl();
      if (cutting.len > 160) { drop(); cutting.len = 0; cutting.key = pick(SH); }
    });
    const up = e => {
      board.classList.remove('cutting'); if (!cutting) return; drop(); cutting = null; check();
      if (e && e.pointerType === 'touch') hideChisel();
    };
    board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);
    again.addEventListener('click', () => {
      mx.save(); mx.setTransform(1, 0, 0, 1, 0, 0); mx.clearRect(0, 0, mask.width, mask.height); mx.restore();
      clearTimeout(settle); dirty = true; done = false; PTS = []; STK = []; TOT = 0; strokes = 0; busy = 0; enter.classList.remove('on'); again.classList.remove('on');
      clearTimeout(skipT); skipT = 0; skipOn(false);
    });

    Promise.all([BI.decode(), FI.decode(), metaReady, document.fonts ? document.fonts.load('900 30px Figtree').catch(() => {}) : 0]).then(() => {
      BM = { w: BI.naturalWidth, h: BI.naturalHeight }; sizeBoard();
      w = new World(st, { max: 50 });
      new ResizeObserver(() => { if (board.offsetWidth !== BW || board.offsetHeight !== BH) sizeBoard(); }).observe(board);
      pose();
      requestAnimationFrame(paint);
    });
    pose();
  }

  /* ---------- 4. about: watermelons ---------- */
  function melons() {
    const st = document.getElementById('st-wm'), wm = document.getElementById('wm'); if (!st) return;
    const MEL = [['full1', 100], ['full2', 105], ['half1', 95], ['half2', 105], ['q1', 70], ['q2', 95], ['q3', 95], ['q2', 90], ['q3', 85]];
    MEL.forEach(([k]) => img(k));
    let w = null;
    // lots can pile up before the oldest go, and they can fly up over the sections above
    metaReady.then(() => { w = new World(st, { max: 140, explode: true, sky: Math.min(1400, Math.max(0, st.getBoundingClientRect().top + scrollY - 80)) }); });
    function pop() {
      if (!w || Date.now() - (+st.dataset.ate || 0) < 300) return;
      const r = wm.getBoundingClientRect(), s = st.getBoundingClientRect(), cx = r.left - s.left + r.width * .57, cy = r.top - s.top + r.height * .6;
      const sc = Math.max(.6, Math.min(1, w.W / 760)); // smaller on phones
      const q = Math.random(); let n, f, gap;
      if (q < .4) { n = 1 + Math.floor(Math.random() * 3); f = .55; gap = 220; }       // a couple plop out
      else if (q < .82) { n = 4 + Math.floor(Math.random() * 3); f = .9; gap = 80; }   // a handful
      else { n = 11 + Math.floor(Math.random() * 5); f = 1.45; gap = 22; wm.classList.remove('shake'); void wm.offsetWidth; wm.classList.add('shake'); } // a big burst
      for (let i = 0; i < n; i++) setTimeout(() => {
        const [k, dw] = pick(MEL);
        w.add(k, cx + rnd(-25, 25), cy + rnd(-25, 25), dw * rnd(.85, 1.1) * sc, { vx: rnd(-11, 11) * f * sc, vy: rnd(-15, -8) * f * Math.sqrt(sc) });
      }, i * gap * rnd(.7, 1.3));
    }
    press(wm, pop);

    // when they've piled up, a button pops up to eat them all
    const eatB = document.createElement('button');
    eatB.type = 'button'; eatB.className = 'eat-melons'; eatB.textContent = 'eat the watermelons';
    const css = document.createElement('style');
    css.textContent = '.eat-melons{position:fixed;left:50%;bottom:22px;z-index:50;font:700 1rem Raleway,sans-serif;color:#fff;background:#1D1B22;border:0;border-radius:999px;padding:.85rem 1.5rem;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.2);transform:translate(-50%,140%);opacity:0;pointer-events:none;transition:transform .45s cubic-bezier(.3,1.5,.5,1),opacity .2s}' +
      '.eat-melons.up{transform:translate(-50%,0);opacity:1;pointer-events:auto}.eat-melons:hover{background:#C94B2D}.eat-melons:focus-visible{outline:3px solid #2f6bc0;outline-offset:3px}' +
      '@media (prefers-reduced-motion:reduce){.eat-melons{transition:opacity .2s}}';
    document.head.appendChild(css); document.body.appendChild(eatB);
    let near = false;
    new IntersectionObserver(es => { near = es[es.length - 1].isIntersecting; }).observe(st);
    setInterval(() => { if (w) eatB.classList.toggle('up', near && w.bodies().filter(b => !b.sp.eat).length >= 28); }, 300);
    eatB.addEventListener('click', () => { if (w) w.eat(); eatB.classList.remove('up'); });

    // reach the bottom of the page: the painting squeezes and one watermelon pops out. again each time you come back down.
    let armed = true;
    function squeezeOne() {
      if (!w) return;
      wm.classList.remove('squeeze'); void wm.offsetWidth; wm.classList.add('squeeze');
      setTimeout(() => {
        const r = wm.getBoundingClientRect(), s = st.getBoundingClientRect(), sc = Math.max(.6, Math.min(1, w.W / 760));
        const [k, dw] = pick(MEL.slice(0, 4));  // a whole or half one
        w.add(k, r.left - s.left + r.width * .57, r.top - s.top + r.height * .55, dw * sc, { vx: rnd(-4, 4) * sc, vy: -11 * Math.sqrt(sc), va: rnd(-.2, .2) });
      }, 260);
    }
    addEventListener('scroll', () => {
      const left = document.documentElement.scrollHeight - (innerHeight + scrollY);
      if (armed && left < 40) { armed = false; squeezeOne(); }
      else if (left > 300) armed = true;
    }, { passive: true });
  }

  /* ---------- 5. wood page: shavings rain into a pile; click for more, click the pile to scatter it ---------- */
  function shavings(st) {
    if (!st) return;
    const SH = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7']; SH.forEach(img);
    metaReady.then(() => {
      const w = new World(st, { max: 70, explode: true });
      const size = () => rnd(38, 70) * Math.max(.6, Math.min(1, w.W / 1100));
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      // a first shower when the page opens
      for (let i = 0; i < 26; i++) setTimeout(() => w.add(pick(SH), rnd(.05, .95) * w.W, rnd(-260, -40), size(), { vy: rnd(0, 4) }), still ? 0 : i * 70);
      st.addEventListener('click', e => {
        if (Date.now() - (+st.dataset.ate || 0) < 300 || e.target.closest('a,button')) return;
        const p = w.pt(e);
        for (let i = 0; i < 6; i++) setTimeout(() => w.add(pick(SH), p.x + rnd(-14, 14), p.y + rnd(-14, 14), size(), { vx: rnd(-7, 7), vy: rnd(-12, -5) }), i * 35);
      });
    });
  }

  window.Moments = { World, cookies, vroom, carve, melons, shavings };
})();

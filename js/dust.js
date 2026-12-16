/* dust.js: photos buried under wood dust. brush it off with the cursor (on phones: swipe sideways over a photo);
   clear enough of it and the rest blows clean. keyboard: Tab to a photo and press Enter to blow it clean.
   usage: Dust.cover(el) on an element that holds an <img>; the dust goes on a canvas over it. */
(function () {
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const TONES = ['#dcc7a2', '#cfb68b', '#e8d8b8', '#c2a678', '#f0e4cb', '#b39367', '#d6bd92'];
  const SPECK = ['#c9ad7f', '#b8986a', '#e3cfa9', '#a8875a', '#efe0c2', '#d2b78c', '#8f7048'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- falling dust: one fixed canvas over the page, only animating while there's dust in the air ---- */
  let fx, fc, parts = [], running = false;
  function air() {
    if (fx) return;
    fx = document.createElement('canvas'); fx.setAttribute('aria-hidden', 'true');
    fx.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:400;';
    document.body.appendChild(fx); fc = fx.getContext('2d');
    const size = () => { const d = devicePixelRatio || 1; fx.width = innerWidth * d; fx.height = innerHeight * d; fc.setTransform(d, 0, 0, d, 0, 0); };
    size(); addEventListener('resize', size);
  }
  function puff(x, y, vx, vy, n, spread) {
    if (reduced) return;
    air();
    for (let i = 0; i < n; i++) parts.push({
      x: x + rnd(-spread, spread), y: y + rnd(-spread, spread),
      vx: vx * rnd(.15, .45) + rnd(-1.2, 1.2), vy: vy * rnd(.1, .3) + rnd(-2.2, .4),
      r: Math.random() < .15 ? rnd(2, 3.6) : rnd(.7, 1.9), c: pick(SPECK), life: 0, max: rnd(50, 110), sx: window.scrollX, sy: window.scrollY
    });
    if (parts.length > 1400) parts.splice(0, parts.length - 1400);
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function tick() {
    fc.clearRect(0, 0, fx.width, fx.height);
    for (const p of parts) {
      p.life++; p.vy += .16; p.vx *= .97; p.x += p.vx; p.y += p.vy;
      // particles live in page space, so they stay put when the page scrolls
      fc.globalAlpha = Math.max(0, 1 - p.life / p.max) * .9; fc.fillStyle = p.c;
      fc.beginPath(); fc.arc(p.x - (window.scrollX - p.sx), p.y - (window.scrollY - p.sy), p.r, 0, 7); fc.fill();
    }
    fc.globalAlpha = 1;
    parts = parts.filter(p => p.life < p.max);
    if (parts.length) requestAnimationFrame(tick); else { running = false; fc.clearRect(0, 0, fx.width, fx.height); }
  }

  /* ---- the dust layer ---- */
  function paint(x, W, H) {
    x.fillStyle = '#d9c29b'; x.fillRect(0, 0, W, H);
    // soft lighter and darker drifts
    for (let i = 0; i < 26; i++) {
      const cx = rnd(0, W), cy = rnd(0, H), r = rnd(W * .08, W * .35), g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      const c = pick(TONES); g.addColorStop(0, c); g.addColorStop(1, c + '00');
      x.globalAlpha = rnd(.25, .6); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    x.globalAlpha = 1;
    // fibres and flakes
    const n = Math.round(W * H / 22);
    for (let i = 0; i < n; i++) {
      x.save(); x.translate(rnd(0, W), rnd(0, H)); x.rotate(rnd(0, Math.PI));
      x.fillStyle = pick(SPECK); x.globalAlpha = rnd(.35, .95);
      const l = Math.random() < .2 ? rnd(4, 11) : rnd(1, 3.5); x.fillRect(-l / 2, -rnd(.5, 1.4) / 2, l, rnd(.6, 1.6));
      x.restore();
    }
    x.globalAlpha = 1;
    // a few thin spots, so you can just about see there's something under there
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 5; i++) {
      const cx = rnd(W * .15, W * .85), cy = rnd(H * .15, H * .85), r = rnd(W * .05, W * .14), g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    x.globalCompositeOperation = 'source-over';
  }

  function cover(el) {
    const c = document.createElement('canvas'); c.className = 'dust';
    c.setAttribute('role', 'button'); c.tabIndex = 0; c.setAttribute('aria-label', 'blow the dust off this photo');
    el.appendChild(c);
    const x = c.getContext('2d', { willReadFrequently: true });
    let W, H, k = 1, last = null, clean = false, sampleT = 0, brushed = 0;
    const small = document.createElement('canvas'); small.width = 40; small.height = 52; const sx = small.getContext('2d', { willReadFrequently: true });

    function setup() {
      const r = el.getBoundingClientRect(); if (!r.width) return false;
      const d = Math.min(devicePixelRatio || 1, 2);
      // the canvas keeps its pixels when the page resizes; css stretches it
      W = r.width; H = r.height; c.width = Math.round(W * d); c.height = Math.round(H * d);
      x.setTransform(d, 0, 0, d, 0, 0); paint(x, W, H); return true;
    }
    if (!setup()) { const ro = new ResizeObserver(() => { if (setup()) ro.disconnect(); }); ro.observe(el); }

    const local = e => { const r = c.getBoundingClientRect(); k = W / r.width; return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k, px: e.clientX + scrollX, py: e.clientY + scrollY }; };
    function stamp(px, py, rad) {
      const g = x.createRadialGradient(px, py, 0, px, py, rad);
      g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(.6, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
    function brush(e) {
      if (clean || !W) return;
      const p = local(e);
      if (!last) { last = p; return; }
      const dx = p.x - last.x, dy = p.y - last.y, dist = Math.hypot(dx, dy);
      if (dist < 1.5) return;
      const rad = Math.max(20, W * .075), step = rad / 3;
      x.globalCompositeOperation = 'destination-out';
      for (let t = 0; t <= dist; t += step) stamp(last.x + dx * t / dist, last.y + dy * t / dist, rad);
      x.globalCompositeOperation = 'source-over';
      // the dust you push comes off the photo and falls
      const sp = Math.min(dist, 60);
      puff(p.px, p.py, dx / k, dy / k, Math.round(4 + sp / 4), rad / k * .5);
      brushed += dist; last = p;
      const now = performance.now();
      if (now - sampleT > 220) { sampleT = now; if (cleared() > .58) blow(); }
    }
    function cleared() {
      sx.clearRect(0, 0, 40, 52); sx.drawImage(c, 0, 0, 40, 52);
      const a = sx.getImageData(0, 0, 40, 52).data; let gone = 0;
      for (let i = 3; i < a.length; i += 4) if (a[i] < 90) gone++;
      return gone / (a.length / 4);
    }
    // the rest blows off in one go
    function blow() {
      if (clean) return; clean = true;
      const r = c.getBoundingClientRect();
      for (let i = 0; i < 14; i++) puff(r.left + scrollX + rnd(0, r.width), r.top + scrollY + rnd(0, r.height), rnd(-30, 30), rnd(-40, -5), 18, 6);
      el.classList.add('clean');
      c.removeAttribute('role'); c.tabIndex = -1; c.removeAttribute('aria-label');
      setTimeout(() => c.remove(), reduced ? 0 : 900);
    }
    c.addEventListener('pointermove', brush);
    c.addEventListener('pointerdown', e => { last = local(e); });
    c.addEventListener('pointerleave', () => { last = null; });
    c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); blow(); } });
  }

  window.Dust = { cover };
})();

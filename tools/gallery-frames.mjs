// Re-renders the gallery preview (assets/gallery/walk/) from the Spline scene. Run it after the gallery scene changes:
//   1. serve this folder on http://127.0.0.1:8765   2. node tools/gallery-frames.mjs <folder for the pngs>
//   3. turn the pngs into webp (c at 2000 px wide, m at 900 px wide) in assets/gallery/walk/<set>/NN.webp
// needs puppeteer-core and Chrome. sets: c = craft page, wide screens; m = craft page, phones
import puppeteer from 'puppeteer-core';
const OUT = process.argv[2], N = 80, BASE = 'http://127.0.0.1:8765/';
const SETS = { c: [2000, 1000], m: [1080, 1440] };
const b = await puppeteer.launch({ protocolTimeout: 600000, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const [set, [w, h]] of Object.entries(SETS)) {
  const p = await b.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await p.goto(BASE + 'robots-none', { waitUntil: 'domcontentloaded' });
  await p.setContent('<base href="' + BASE + '"><style>html,body{margin:0;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style><canvas id="c"></canvas>');
  await p.evaluate(async (set) => {
    const { Application } = await import('https://cdn.spline.design/@splinetool/runtime@2.0.211/build/runtime.js');
    const buf = await (await fetch('http://127.0.0.1:8765/assets/gallery/gallery.splinecode')).arrayBuffer();
    const app = new Application(document.getElementById('c'), { htmlContentMode: 'inline' }); await app.start(new Uint8Array(buf));
    try { app._htmlContentOverlay.container.style.display = 'none'; } catch (e) {} try { app.pauseGameControls(); } catch (e) {}
    const cam = app._camera, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const K = [[[0, 1420, 1080], [0, 0, -40]], [[-300, 700, 1000], [-420, 40, 150]], [[-485, 240, 820], [-480, 90, 250]], [[-485, 112, 540], [-472, 100, 0]], [[-482, 110, 440], [-468, 100, -100]]];
    if (set === 'm') K[0] = [[0, 1500, 1150], [0, 0, -40]];
    const cr = (p0, p1, p2, p3, t) => .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
    window.at = v => {
      const u = v < .5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2, f = Math.min(4 - 1e-9, u * 4), i = Math.floor(f), g = j => K[clamp(j, 0, 4)];
      const [P, L] = [0, 1].map(k => [0, 1, 2].map(a => cr(g(i - 1)[k][a], g(i)[k][a], g(i + 1)[k][a], g(i + 2)[k][a], f - i)));
      let fov = set === 'm' ? 78 : 45;
      if (set === 'c') { const p = .04 + .74 * v, t = clamp((p - .06) / .66, 0, 1), k = 1 - t * t * (3 - 2 * t); fov = Math.min(84, 2 * Math.atan(Math.tan(Math.PI / 8) / (1 - .62 * k)) * 180 / Math.PI); }
      cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(...P); cam.lookAt(...L); cam.updateMatrixWorld();
      try { app._controls.requestRender(); } catch (e) {}
    };
  }, set);
  await p.evaluate(() => { at(0); }); await new Promise(r => setTimeout(r, 5000));
  for (let i = 0; i < N; i++) {
    await p.evaluate(v => new Promise(r => { at(v); let n = 0; (function f() { if (++n > 5) r(); else requestAnimationFrame(f); })(); }), i / (N - 1));
    await p.screenshot({ path: `${OUT}/${set}/${String(i).padStart(2, '0')}.png` });
  }
  console.log(set, 'done'); await p.close();
}
await b.close();

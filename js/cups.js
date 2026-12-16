// participant 001–004: four hand-painted cups, rendered with three.js
// usage: mountCups(element, { onFirstInteract, onFirstFlip })
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const W = 373, H = 380, TOP = H / 2, SEG = 144, D2R = Math.PI / 180;
const CUPS = ['001', '002', '003', '004'];
const INSIDE = ['#4c759c', '#2a2420', '#c9a985', '#6c5d4c'];
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- geometry (profile measured from the photos) ----------
const RAW = [0.4909, 0.492, 0.492, 0.492, 0.492, 0.4918, 0.4915, 0.4909, 0.4907, 0.4905, 0.4907, 0.4907, 0.4912, 0.4914, 0.4918, 0.4923, 0.493, 0.493, 0.4932, 0.4939, 0.4932, 0.4919, 0.493, 0.4936, 0.4934, 0.4929, 0.4921, 0.4923, 0.4927, 0.4932, 0.4934, 0.4923, 0.489, 0.4839, 0.4766, 0.4686, 0.46, 0.4512, 0.4402, 0.4256, 0.4053, 0.3806, 0.3566, 0.3307];

function catmull(p0, p1, p2, p3, t) {
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
}
function outerProfile() {
  const ctrl = RAW.map((v, k) => [(k < 31 ? 0.4922 : v) * W, TOP - ((k + 1) / 48) * H]);
  ctrl.push([112, -TOP + 9], [108.5, -TOP + 4.5], [106.8, -TOP + 1.5]);
  const pr = [[176, TOP - 1], [178.6, TOP + 0.6], [181.6, TOP + 0.4], [183.2, TOP - 1.6]];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    const sub = i > 28 ? 3 : 1;
    for (let s = 0; s < sub; s++) {
      const t = s / sub;
      pr.push([catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t)]);
    }
  }
  pr.push(ctrl[ctrl.length - 1]);
  return pr;
}
function innerProfile() {
  const pr = [[176, TOP - 1], [173.5, TOP - 7.5]];
  for (let k = 2; k <= 34; k++) pr.push([RAW[Math.min(k - 1, RAW.length - 1)] * W - 9.5, TOP - (k / 48) * H]);
  const s = H / 400;
  pr.push([160, -100 * s], [148, -135 * s], [120, -160 * s], [70, -171 * s], [0.01, -173 * s]);
  return pr;
}
// the photo covers the front; sides and back reuse plain glaze from beside the painting
function uOf(r, th, glazeOnly) {
  const a = Math.abs(th), sg = th < 0 ? -1 : 1;
  let tb = a;
  if (glazeOnly) {
    // inside the cup: plain glaze everywhere, never the painting
    const t = a % (50 * D2R);
    tb = t < 25 * D2R ? 60 * D2R - t : 35 * D2R + (t - 25 * D2R);
  } else if (a > 60 * D2R) {
    const t = (a - 60 * D2R) % (50 * D2R);
    tb = t < 25 * D2R ? 60 * D2R - t : 35 * D2R + (t - 25 * D2R);
  }
  return 0.5 + sg * r * Math.sin(tb) / W;
}
function revolve(pr, inward) {
  const C = SEG + 1, pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i < pr.length; i++) {
    const [r, y] = pr[i];
    const pa = pr[Math.max(0, i - 1)], pb = pr[Math.min(pr.length - 1, i + 1)];
    let nr = -(pb[1] - pa[1]), ny = pb[0] - pa[0];
    const L = Math.hypot(nr, ny) || 1; nr /= L; ny /= L;
    if ((nr < 0) !== !!inward && i > 3) { nr = -nr; ny = -ny; }
    for (let s = 0; s < C; s++) {
      const th = (s / SEG) * Math.PI * 2 - Math.PI;
      pos.push(r * Math.sin(th), y, r * Math.cos(th));
      nor.push(nr * Math.sin(th), ny, nr * Math.cos(th));
      uv.push(inward ? uOf(183, th, true) : uOf(r, th), (y + TOP) / H);
    }
  }
  for (let i = 0; i < pr.length - 1; i++) for (let s = 0; s < SEG; s++) {
    const a = i * C + s, b = (i + 1) * C + s;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ---------- arrangements ----------
const LIE = 184;
function layouts(narrow) {
  const rowX = [-720, -240, 240, 720];
  const grid = [[-230, -260], [230, -260], [-230, 260], [230, 260]];
  const P = {};
  P.row = narrow
    ? grid.map(([x, z]) => ({ p: [x, TOP, z], r: [0, 0, 0] }))
    : rowX.map(x => ({ p: [x, TOP, 0], r: [0, 0, 0] }));
  P.backs = narrow
    ? grid.map(([x, z], i) => ({ p: [x, LIE, z * 1.1], r: [-90, 0, [-8, 5, -3, 10][i]] }))
    : [-705, -235, 235, 705].map((x, i) => ({ p: [x, LIE, [0, 30, -20, 25][i]], r: [-90, 0, [-8, 5, -3, 10][i]] }));
  P.stack = [
    { p: [0, TOP, 0], r: [0, -10, 0] },
    { p: [0, H * 1.5, 0], r: [0, 12, 180] },
    { p: [0, H * 2.5, 0], r: [0, -6, 0] },
    { p: [0, H * 3.5, 0], r: [0, 16, 180] }
  ];
  P.upside = narrow
    ? grid.map(([x, z]) => ({ p: [x, TOP, z], r: [180, 0, 0] }))
    : [-705, -235, 235, 705].map(x => ({ p: [x, TOP, 0], r: [180, 0, 0] }));
  // what the camera needs to fit: centre, half-width, half-height, elevation
  const V = narrow ? {
    row: { c: [0, 200, 0], hw: 470, hh: 430, el: 24, yaw: 0 },
    backs: { c: [0, 190, 0], hw: 470, hh: 420, el: 34, yaw: 0 },
    stack: { c: [0, 760, 0], hw: 240, hh: 790, el: 6, yaw: -16 },
    upside: { c: [0, 190, 0], hw: 470, hh: 400, el: 48, yaw: 0 }
  } : {
    row: { c: [0, 190, 0], hw: 930, hh: 250, el: 10, yaw: -6 },
    backs: { c: [0, 180, 0], hw: 930, hh: 260, el: 18, yaw: 0 },
    stack: { c: [0, 760, 0], hw: 260, hh: 790, el: 6, yaw: -18 },
    upside: { c: [0, 190, 0], hw: 930, hh: 300, el: 42, yaw: 0 }
  };
  return { P, V };
}
const LIFT = { row: 240, backs: 80, stack: 520, upside: 420 };

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const clamp01 = x => clamp(x, 0, 1);
const lerp = (a, b, p) => a + (b - a) * p;
const ease = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const easeOutBack = p => { const c = 1.5, q = p - 1; return 1 + (c + 1) * q * q * q + c * q * q; };

export async function mountCups(el, opts = {}) {
  const base = opts.base || 'img/cups/';
  const FOV = 28;

  // ---------- renderer / scene ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'cups-canvas';
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 20000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe9dfd0, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.7);
  key.position.set(-900, 1800, 1300);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -1500, right: 1500, top: 1500, bottom: -1500, near: 100, far: 6000 });
  key.shadow.radius = 6;
  key.shadow.bias = -0.0006;
  scene.add(key);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), new THREE.ShadowMaterial({ opacity: 0.14 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // ---------- cups ----------
  const loader = new THREE.TextureLoader();
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const tex = url => new Promise((res, rej) => loader.load(url, t => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; res(t);
  }, undefined, rej));
  const [bodies, bases] = await Promise.all([
    Promise.all(CUPS.map(n => tex(`${base}body-${n}.webp`))),
    Promise.all(CUPS.map(n => tex(`${base}base-${n}.webp`)))
  ]);
  const outerGeo = revolve(outerProfile(), false);
  const innerGeo = revolve(innerProfile(), true);
  const baseGeo = new THREE.CircleGeometry(107, 96);

  let narrow = el.clientWidth / Math.max(1, el.clientHeight) < 1.05;
  let { P, V } = layouts(narrow);
  let arrangement = 'row';

  const cups = CUPS.map((n, i) => {
    const pose = new THREE.Object3D();
    const tilt = new THREE.Object3D();
    const spin = new THREE.Object3D();
    pose.add(tilt); tilt.add(spin); scene.add(pose);
    const glaze = new THREE.MeshPhysicalMaterial({
      map: bodies[i], roughness: 0.34, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.14, envMapIntensity: 0.55
    });
    const body = new THREE.Mesh(outerGeo, glaze);
    // the inside is glazed the same as the outside
    const inside = new THREE.Mesh(innerGeo, new THREE.MeshPhysicalMaterial({
      map: bodies[i], roughness: 0.4, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.3, side: THREE.DoubleSide
    }));
    const foot = new THREE.Mesh(baseGeo, new THREE.MeshStandardMaterial({ map: bases[i], roughness: 0.55, envMapIntensity: 0.35 }));
    foot.rotation.x = Math.PI / 2;
    foot.position.y = -TOP + 0.6;
    [body, inside, foot].forEach(m => { m.castShadow = true; m.userData.cup = i; spin.add(m); });
    const start = P.row[i];
    return {
      i, pose, tilt, spin, meshes: [body, inside, foot],
      pos: [start.p[0], start.p[1] + 900 + i * 160, start.p[2]], rot: [0, 0, 0],
      from: { p: [start.p[0], start.p[1] + 900 + i * 160, start.p[2]], r: [0, 0, 0] }, to: start,
      t0: 0, delay: 0.12 * i, dur: 1.5, lift: 0, entrance: true,
      spinA: 0, spinV: 0, tiltA: 0, tiltV: 0, tiltGoal: 0
    };
  });
  const pickables = cups.flatMap(c => c.meshes);

  // ---------- camera ----------
  const cam = { c: [0, 260, 0], dist: 4200, el: 4, yaw: -24 };
  let orbitYaw = 0, yawV = 0;   // the whole arrangement turns as you drag the ground (all the way round), and keeps a little momentum
  function goalFor() {
    const v = V[arrangement];
    const aspect = el.clientWidth / Math.max(1, el.clientHeight);
    const t = Math.tan(FOV * D2R / 2);
    // a little room all round, plus more as it turns: the near end of a row comes toward you
    const dist = 1.16 * Math.max(v.hh / t, v.hw / (t * aspect)) + 120 + v.hw * 1.15 * Math.abs(Math.sin(orbitYaw * D2R));
    return { c: v.c, dist, el: v.el, yaw: v.yaw + orbitYaw };
  }
  function placeCamera() {
    const e = cam.el * D2R, y = cam.yaw * D2R;
    camera.position.set(
      cam.c[0] + Math.sin(y) * Math.cos(e) * cam.dist,
      cam.c[1] + Math.sin(e) * cam.dist,
      cam.c[2] + Math.cos(y) * Math.cos(e) * cam.dist
    );
    camera.lookAt(cam.c[0], cam.c[1], cam.c[2]);
  }

  // ---------- arrangement changes ----------
  let now = performance.now() / 1000;
  cups.forEach(c => { c.t0 = now; });
  function goTo(name) {
    if (!P[name]) return;
    arrangement = name;
    const order = name === 'upside' ? [3, 2, 1, 0] : [0, 1, 2, 3];
    cups.forEach(c => {
      c.from = { p: c.pos.slice(), r: c.rot.slice() };
      c.to = P[name][c.i];
      c.t0 = now;
      c.delay = REDUCED ? 0 : order.indexOf(c.i) * (name === 'stack' ? 0.32 : 0.12);
      c.dur = REDUCED ? 0.01 : (name === 'stack' ? 1.1 : 1.25);
      c.lift = LIFT[name];
      c.entrance = false;
      c.tiltGoal = 0;
    });
    // keep the turn short way round, then ease most of it back so the new arrangement faces you
    const w = ((orbitYaw + 180) % 360 + 360) % 360 - 180; cam.yaw += w - orbitYaw; orbitYaw = w * 0.3; yawV = 0;
  }

  // ---------- input ----------
  const canvas = renderer.domElement;
  canvas.style.touchAction = 'pan-y';
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(x, y) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? hit.object.userData.cup : -1;
  }
  let interacted = false, flipped = false, drag = null;
  function firstInteract() {
    if (interacted) return;
    interacted = true;
    opts.onFirstInteract && opts.onFirstInteract();
  }
  // a finger: the first few pixels decide. sideways turns the cups and the page holds still; up or down scrolls the page and
  // the cups stay put. never both at once
  canvas.addEventListener('touchmove', e => { if (drag && !drag.wait && e.cancelable) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('pointerdown', e => {
    if (drag && e.pointerType === 'touch') return;   // a second finger: not ours
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, lt: performance.now(), cup: pick(e.clientX, e.clientY), moved: 0, wait: e.pointerType === 'touch' };
    if (!drag.wait) canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag) {
      if (e.pointerType === 'mouse') canvas.classList.toggle('over-cup', pick(e.clientX, e.clientY) >= 0);
      return;
    }
    if (e.pointerId !== drag.id) return;
    if (drag.wait) {
      const ax = Math.abs(e.clientX - drag.x), ay = Math.abs(e.clientY - drag.y);
      if (Math.max(ax, ay) < 6) return;
      if (ay > ax * 1.2) { drag = null; canvas.classList.remove('dragging'); return; }
      drag.wait = false; drag.moved = 7; drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = performance.now();
      try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
      return;
    }
    const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
    const dt = Math.max(1, performance.now() - drag.lt) / 1000;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.cup >= 0) {
      const c = cups[drag.cup];
      c.spinA += dx * 0.011; c.spinV = (dx * 0.011) / dt;
      // drag up pushes the top away (bottom turns toward you), drag down pulls the top toward you
      c.tiltGoal = clamp(c.tiltGoal + dy * 0.009, -1.95, 0.4);
      c.tiltA = c.tiltGoal; c.tiltV = 0;
      if (drag.moved > 6) firstInteract();
    } else {
      const d = -dx * 0.28; orbitYaw += d; yawV = clamp(d / dt, -420, 420); if (drag.moved > 6) firstInteract();
    }
    drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = performance.now();
  });
  function end(e) {
    if (!drag || e.pointerId !== drag.id) return;
    canvas.classList.remove('dragging');
    if (e.type !== 'pointercancel' && drag.moved < 6 && drag.cup >= 0) {
      const c = cups[drag.cup];
      const TAU = Math.PI * 2;
      const front = Math.round(c.spinA / TAU) * TAU;          // nearest "painting facing us"
      const atRest = Math.abs(c.tiltA) < 0.15 && Math.abs(c.spinA - front) < 0.15;
      c.spinV = 0;
      if (atRest) {
        c.tiltGoal = -1.75;            // at rest: flip it to show the bottom
      } else {
        c.tiltGoal = 0;                // moved or flipped: back to where it started, painting facing us
        c.spinGoal = front;
      }
      firstInteract();
    } else if (drag.cup >= 0 && performance.now() - drag.lt > 90) {
      cups[drag.cup].spinV = 0;
    }
    if (drag.cup < 0 && performance.now() - drag.lt > 90) yawV = 0;   // let go after stopping: no fling
    drag = null;
  }
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => canvas.classList.remove('over-cup'));

  // ---------- size ----------
  function resize() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const n = w / h < 1.05;
    if (n !== narrow) {
      narrow = n; ({ P, V } = layouts(narrow));
      goTo(arrangement);
    }
  }
  new ResizeObserver(resize).observe(el);
  resize();

  // ---------- loop (only while visible) ----------
  let visible = true, raf = 0, last = now, teaseAt = now + 2.5, teaseCup = 0;
  const start = now;
  const hintPos = new THREE.Vector3();
  function frame(ms) {
    raf = 0;
    now = ms / 1000;
    // frame timestamps can land slightly before the last one; never step backwards
    const dt = clamp(now - last, 0, 0.05); last = Math.max(last, now);
    const t = now - start;

    // until someone plays with them, a cup tips back now and then to show it can be flipped
    if (!interacted && !REDUCED && now > teaseAt) {
      const c = cups[teaseCup];
      c.tiltGoal = c.tiltGoal === 0 ? -1.05 : 0;
      teaseAt = now + (c.tiltGoal === 0 ? 3.6 : 1.4);
      if (c.tiltGoal === 0) teaseCup = (teaseCup + 1) % 4;
    }

    cups.forEach(c => {
      const raw = clamp01((now - c.t0 - c.delay) / c.dur);
      const p = c.entrance ? easeOutBack(raw) : ease(raw);
      for (let j = 0; j < 3; j++) {
        c.pos[j] = lerp(c.from.p[j], c.to.p[j], p);
        c.rot[j] = lerp(c.from.r[j], c.to.r[j], ease(raw));
      }
      if (!c.entrance) c.pos[1] += c.lift * Math.sin(Math.PI * ease(raw));

      if (drag && drag.cup === c.i) c.spinGoal = null;
      if (c.spinGoal != null && !(drag && drag.cup === c.i)) {
        c.spinA = lerp(c.spinA, c.spinGoal, 1 - Math.exp(-dt * 7));
        if (Math.abs(c.spinA - c.spinGoal) < 0.002) { c.spinA = c.spinGoal; c.spinGoal = null; }
      } else if (!(drag && drag.cup === c.i)) {
        c.spinA += c.spinV * dt;
        c.spinV *= Math.exp(-dt * 2.4);
        if (Math.abs(c.spinV) < 0.03) c.spinV = 0;
      }
      if (!(drag && drag.cup === c.i)) {
        // tilt follows its goal with a little spring
        c.tiltV += ((c.tiltGoal - c.tiltA) * 70 - c.tiltV * 12) * dt;
        c.tiltA += c.tiltV * dt;
      }
      const flip = clamp01(-c.tiltA / 1.75);
      if (!flipped && c.tiltA < -1.2 && interacted) {
        flipped = true;
        opts.onFirstFlip && opts.onFirstFlip();
      }
      const bob = REDUCED ? 0 : Math.sin(t * 1.1 + c.i * 2.3) * 1.6;
      // a flipped cup is lifted and brought forward, like holding it up to read the bottom
      c.pose.position.set(c.pos[0], c.pos[1] + bob + flip * 110, c.pos[2] + flip * 140);
      c.pose.rotation.set(c.rot[0] * D2R, (c.rot[1] + (REDUCED ? 0 : Math.sin(t * 0.7 + c.i * 1.9) * 2)) * D2R, c.rot[2] * D2R);
      c.tilt.rotation.x = c.tiltA;
      c.spin.rotation.y = c.spinA;
    });

    if (!drag && Math.abs(yawV) > 0.5) { orbitYaw += yawV * dt; yawV *= Math.exp(-dt * 4); } else if (!drag) yawV = 0;
    const g = goalFor();
    const k = REDUCED ? 1 : 1 - Math.exp(-dt * 2.6);
    for (let j = 0; j < 3; j++) cam.c[j] = lerp(cam.c[j], g.c[j], k);
    cam.dist = lerp(cam.dist, g.dist, k);
    cam.el = lerp(cam.el, g.el, k);
    cam.yaw = lerp(cam.yaw, g.yaw, k);
    placeCamera();

    // keep the hint label above the cup that's being teased
    if (opts.hint && !interacted) {
      const c = cups[teaseCup];
      hintPos.set(c.pose.position.x, c.pose.position.y + TOP + 70, c.pose.position.z).project(camera);
      opts.hint.style.transform = `translate(${(hintPos.x * 0.5 + 0.5) * el.clientWidth}px, ${(0.5 - hintPos.y * 0.5) * el.clientHeight}px) translate(-50%, -100%)`;
    }

    renderer.render(scene, camera);
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && visible && !document.hidden) { last = performance.now() / 1000; raf = requestAnimationFrame(frame); } }
  new IntersectionObserver(es => { visible = es[0].isIntersecting; wake(); }).observe(el);
  document.addEventListener('visibilitychange', wake);
  wake();

  return { goTo, get arrangement() { return arrangement; } };
}

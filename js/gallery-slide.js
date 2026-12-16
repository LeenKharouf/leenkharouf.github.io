/* Gallery slide (craft page): the section pins while you scroll. "walk through my gallery" sits on the left with
   an arrow nudging right and the whole room peeking in from the right; scrolling slides it all sideways until the
   gallery fills the screen, while the camera drops from above the room to the doorway. Then the room blurs and
   "enter" pops up: click it, click the room, or press the enter key, and the gallery opens right here (#walk-in).
   It is the real Spline gallery, rendered live: assets/gallery/gallery.splinecode is the scene from the published
   gallery (my.spline.design/untitled-Y9nSUsBsTw1NkyovWfcEUGYg), run with the same Spline runtime that page uses.
   The 3D only loads near the section; until then a still of the first view shows. It pauses off screen.
   Reduced motion, no JS or no WebGL: the section stays the still picture with the button under it. */
(function () {
  var sec = document.querySelector('#gallery.walk');
  if (!sec) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try { var t = document.createElement('canvas'); if (!(t.getContext('webgl2') || t.getContext('webgl'))) return; } catch (e) { return; }

  var RUNTIME = 'https://cdn.spline.design/@splinetool/runtime@2.0.211/build/runtime.js';
  var SCENE = 'assets/gallery/gallery.splinecode?v=3';

  var track = sec.querySelector('.walk-track');
  var stage = sec.querySelector('.walk-stage');
  var frame = sec.querySelector('.walk-frame');
  var title = sec.querySelector('.walk-title');
  var go = sec.querySelector('.walk-go');
  var goLink = document.getElementById('walk-in');
  function enter() { if (!goLink.hidden) goLink.click(); }
  var arrow = sec.querySelector('.walk-arrow');
  var cv = sec.querySelector('.walk-cv');
  var poster = sec.querySelector('.walk-poster');

  sec.classList.add('on');

  // camera path: [position, look-at] in the scene's units (the room is about 1000 x 800)
  var WIDE = [
    [[0, 1420, 1080], [0, 0, -40]],         // the whole room from above
    [[-300, 700, 1000], [-420, 40, 150]],
    [[-485, 240, 820], [-480, 90, 250]],     // dropping toward the doorway
    [[-485, 112, 540], [-472, 100, 0]],      // at the doorway, eye level
    [[-482, 110, 440], [-468, 100, -100]]    // just inside: the walk stops here
  ];
  var TALL = WIDE.slice();                    // phones: further back at the start
  TALL[0] = [[0, 1500, 1150], [0, 0, -40]];

  var app = null, cam = null, ready = false, started = false, visible = true;
  var G = {}, cur = 0, target = 0, running = false;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function tall() { return innerWidth / innerHeight < .85; }
  function cr(p0, p1, p2, p3, t) { var t2 = t * t, t3 = t2 * t; return .5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); }
  function along(K, u) {
    var seg = K.length - 1, f = Math.min(seg - 1e-9, u * seg), i = Math.floor(f), t = f - i;
    function g(j) { return K[clamp(j, 0, K.length - 1)]; }
    return [0, 1].map(function (k) { return [0, 1, 2].map(function (a) { return cr(g(i - 1)[k][a], g(i)[k][a], g(i + 1)[k][a], g(i + 2)[k][a], t); }); });
  }
  function ease(u) { return u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }

  function measure() {
    var phone = innerWidth < 761;
    sec.style.setProperty('--walk-len', phone ? '260vh' : '320vh');
    var vw = stage.clientWidth, vh = stage.clientHeight;
    var edge = parseFloat(getComputedStyle(title).left) || 16;
    var aw = arrow.offsetWidth || 100, ah = arrow.offsetHeight || 40;
    // where the gallery starts, peeking in from the right
    var fx0 = Math.round(vw * .62), fy0 = 0;
    if (phone) {
      // phones: the title across the top, the arrow under it pointing down, and the room peeking up from the bottom
      fx0 = 0;
      var nav = (document.querySelector('.site-nav') || {}).offsetHeight || 60;
      title.style.setProperty('--tw', (vw - edge * 2) + 'px');
      var th = title.offsetHeight, ty = nav + 22 + th / 2;
      title.style.setProperty('--ty', ty + 'px');
      arrow.style.setProperty('--ar', '90deg');
      arrow.style.setProperty('--ax', (edge + 6) + 'px');
      var ay = ty + th / 2 + 14 + aw / 2;
      arrow.style.setProperty('--ay', ay + 'px');
      fy0 = Math.round(Math.max(vh * .34, ay + aw / 2 + 26));
    } else {
      arrow.style.setProperty('--ar', '0deg');
      var gap = Math.max(20, vw * .022);
      title.style.setProperty('--tw', (fx0 - edge - aw - gap * 2) + 'px');
      title.style.setProperty('--ty', '50%');
      arrow.style.setProperty('--ax', (fx0 - aw - gap) + 'px');
      arrow.style.setProperty('--ay', '50%');
    }
    var ins = Math.round(vh * (phone ? .2 : .15));
    G = { vw: vw, vh: vh, edge: edge, fx0: fx0, fy0: fy0, phone: phone, ins: ins,
          trackTop: track.getBoundingClientRect().top + scrollY, trackLen: track.offsetHeight - vh };
    poster.src = tall() ? 'images/gallery/walk-poster-m.webp?v=5' : 'images/gallery/walk-poster-d.webp?v=5';
  }

  function progress() { return G.trackLen > 0 ? clamp((scrollY - G.trackTop) / G.trackLen, 0, 1) : 0; }

  function apply(p) {
    // everything slides left together; the gallery's card insets open up to the full screen as it arrives
    var e = smooth(.06, .72, p), k = 1 - e;
    var fx = G.fx0 * k, fy = G.fy0 * k;
    frame.style.setProperty('--fx', fx + 'px');
    frame.style.setProperty('--fy', fy + 'px');
    if (G.phone) frame.style.setProperty('--ci', '0 ' + (G.edge * k) + 'px 0 ' + (G.edge * k) + 'px');
    else frame.style.setProperty('--ci', (G.ins * k) + 'px ' + (G.edge * k) + 'px ' + (G.ins * k) + 'px 0');
    frame.style.setProperty('--cr', (18 * k) + 'px');
    sec.style.setProperty('--sx', (fx - G.fx0) + 'px');
    sec.style.setProperty('--sy', (fy - G.fy0) + 'px');
    // phones: lift the picture (poster and live room) so the room sits just under the arrow, not low in the strip
    frame.style.setProperty('--vy', G.phone ? (-k * (G.vh / 2 - 100)) + 'px' : '0px');
    var inside = p > .8;
    go.classList.toggle('up', inside);
    sec.classList.toggle('arrived', inside);
    if (ready) {
      var pl = along(tall() ? TALL : WIDE, ease(clamp((p - .04) / .74, 0, 1)));
      // phones: no widening for the peek (the strip under the title is wide, not narrow), so the room fills the width
      var base = G.phone ? 86 - 8 * e : tall() ? 78 : 45, f = G.phone ? 1 : (G.vw - fx) / G.vw;
      var fov = Math.min(tall() ? 120 : 84, 2 * Math.atan(Math.tan(base * Math.PI / 360) / Math.max(f, .05)) * 180 / Math.PI);
      if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
      cam.position.set(pl[0][0], pl[0][1], pl[0][2]);
      cam.lookAt(pl[1][0], pl[1][1], pl[1][2]);
      cam.updateMatrixWorld();
      // while only part of it shows, shift the picture so the room sits in the middle of the part you can see
      var dx = fx / 2, dy = G.phone ? 0 : fy / 2;
      if (cam.setViewOffset) {
        if (dx > .5 || dy > .5) cam.setViewOffset(G.vw, G.vh, dx, dy, G.vw, G.vh); else if (cam.view && cam.view.enabled) cam.clearViewOffset();
      }
      try { app._controls && app._controls.requestRender && app._controls.requestRender(); } catch (e2) {}
    }
  }

  function tick() {
    target = progress();
    var gap = target - cur;
    cur = Math.abs(gap) < .0003 ? target : cur + gap * .22;   // ease toward the scroll position
    apply(cur);
    if (cur !== target) requestAnimationFrame(tick); else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(tick); } }

  function load() {
    started = true;
    Promise.all([
      import(RUNTIME),
      fetch(SCENE).then(function (r) { if (!r.ok) throw new Error('scene ' + r.status); return r.arrayBuffer(); })
    ]).then(function (res) {
      app = new res[0].Application(cv, { htmlContentMode: 'inline' });
      return app.start(new Uint8Array(res[1]));
    }).then(function () {
      // the published page's welcome card is an overlay in the scene; the walk replaces it
      try { var ov = app._htmlContentOverlay; if (ov && ov.container) ov.container.style.display = 'none'; } catch (e) {}
      try { app.pauseGameControls(); } catch (e) {}
      cam = app._camera;
      if (!cam || !cam.position) throw new Error('no camera');
      ready = true;
      apply(cur);
      requestAnimationFrame(function () { requestAnimationFrame(function () { sec.classList.add('live'); }); });
      if (!visible) try { app.stop(); } catch (e) {}
    }).catch(function () {
      // stay on the still: the walk still grows and the button still pops, just without the 3D
      ready = false;
    });
  }

  function onScroll() {
    if (!started) {
      var top = G.trackTop - scrollY;
      if (top < innerHeight * 2 && top + G.trackLen + G.vh > -innerHeight) load();
    }
    kick();
  }

  // pause the 3D whenever the section is off screen
  if (window.IntersectionObserver) new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (app && ready) try { visible ? app.play() : app.stop(); } catch (e) {}
  }).observe(track);

  frame.addEventListener('click', function () { if (sec.classList.contains('arrived')) enter(); });
  // the enter key, like a game: only while the gallery fills the screen and you aren't typing or on another link
  addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    if (!sec.classList.contains('arrived')) return;
    var r = stage.getBoundingClientRect();
    if (Math.abs(r.top) > 2) return;
    var a = document.activeElement;
    if (a && a !== document.body) return;
    if (document.body.classList.contains('walking')) return;
    ev.preventDefault(); enter();
  });
  addEventListener('scroll', onScroll, { passive: true });
  var rt;
  addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); kick(); }, 120); });
  if (window.ResizeObserver) new ResizeObserver(function () { measure(); kick(); }).observe(document.body);

  measure();
  cur = target = progress();
  apply(cur);
  onScroll();
})();

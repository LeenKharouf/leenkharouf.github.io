/* Gallery walk (homepage): the section pins while you scroll. The picture grows from the content width to
   the full screen while the camera drops from above the room to the doorway; once you are just inside,
   the room blurs and "go inside" pops up (the whole picture links to the gallery on the craft page).
   It is the real Spline gallery, rendered live (sharp on any screen): assets/gallery/gallery.splinecode is
   the scene from the published gallery (my.spline.design/untitled-Y9nSUsBsTw1NkyovWfcEUGYg), run with the
   same Spline runtime version that page uses; scrolling moves its camera along a fixed path.
   The 3D only loads near the section; until then a still of the first view shows. It pauses off screen.
   Reduced motion, no JS or no WebGL: the section stays the still picture with the button under it. */
(function () {
  var sec = document.querySelector('#craft.walk');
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
    sec.style.setProperty('--walk-len', innerWidth < 761 ? '230vh' : '260vh');
    var vw = stage.clientWidth, vh = stage.clientHeight;
    var nav = document.querySelector('nav.site-nav');
    var navH = nav ? nav.offsetHeight : 64;
    var edge = title.offsetLeft;
    var tTop = navH + Math.min(48, vh * .05);
    title.style.setProperty('--tt', tTop + 'px');
    var top0 = tTop + title.offsetHeight + Math.max(Math.min(28, vh * .03), parseFloat(getComputedStyle(title).fontSize) * .5);   // room for the g and y descenders
    var w0 = vw - 2 * edge;
    var h0 = Math.min(w0 * (tall() ? 2 : .5625), vh - top0 - Math.min(40, vh * .05));
    G = { vw: vw, vh: vh, edge: edge, top0: top0, bot0: vh - top0 - h0,
          trackTop: track.getBoundingClientRect().top + scrollY, trackLen: track.offsetHeight - vh };
    poster.src = tall() ? 'images/gallery/walk-poster-m.webp?v=5' : 'images/gallery/walk-poster-d.webp?v=5';
  }

  function progress() { return G.trackLen > 0 ? clamp((scrollY - G.trackTop) / G.trackLen, 0, 1) : 0; }

  function apply(p) {
    // the box: content width under the title, growing to the full screen (a clip, so nothing re-lays out)
    var e = smooth(0, .22, p), k = 1 - e;
    frame.style.setProperty('--ci', (G.top0 * k) + 'px ' + (G.edge * k) + 'px ' + (G.bot0 * k) + 'px ' + (G.edge * k) + 'px');
    frame.style.setProperty('--cr', (18 * k) + 'px');
    title.style.setProperty('--to', 1 - smooth(.03, .16, p));
    title.style.setProperty('--ty', (-36 * e) + 'px');
    var inside = p > .8;
    go.classList.toggle('up', inside);
    sec.classList.toggle('arrived', inside);
    if (ready) {
      var pl = along(tall() ? TALL : WIDE, ease(clamp((p - .06) / .7, 0, 1)));
      var fov = tall() ? 78 : 45;
      if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
      cam.position.set(pl[0][0], pl[0][1], pl[0][2]);
      cam.lookAt(pl[1][0], pl[1][1], pl[1][2]);
      cam.updateMatrixWorld();
      // while the box is small, shift the picture so the room sits in the middle of the box, not the screen
      var dy = ((G.top0 - G.bot0) / 2) * k;
      if (cam.setViewOffset) {
        if (dy > .5) cam.setViewOffset(G.vw, G.vh, 0, -dy, G.vw, G.vh); else if (cam.view && cam.view.enabled) cam.clearViewOffset();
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

  frame.addEventListener('click', function () { if (sec.classList.contains('arrived')) location.href = go.href; });
  addEventListener('scroll', onScroll, { passive: true });
  var rt;
  addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); kick(); }, 120); });
  if (window.ResizeObserver) new ResizeObserver(function () { measure(); kick(); }).observe(document.body);

  measure();
  cur = target = progress();
  apply(cur);
  onScroll();
})();

/* Gallery slide (craft page): the section pins while you scroll. "walk through my gallery" sits on the left with
   an arrow nudging right and the whole room peeking in from the right; scrolling slides it all sideways until the
   gallery fills the screen, while the camera drops from above the room to the doorway. Then the room blurs and
   "enter" pops up: click it, click the room, or press the enter key, and the gallery opens right here (#walk-in).
   The move is a set of pictures rendered from the Spline gallery (js/walk-frames.js, tools/gallery-frames.mjs), so no
   3D runs until you walk in. They start loading once the page itself has settled.
   Reduced motion or no JS: the section stays the still picture with the button under it. */
(function () {
  var sec = document.querySelector('#gallery.walk');
  if (!sec) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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

  var film = null, set = '', started = false;
  var G = {}, cur = 0, target = 0, running = false;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function tall() { return innerWidth / innerHeight < .85; }
  function pick() {
    var want = tall() ? 'm' : 'c';
    if (want === set) return;
    set = want;
    film = WalkFrames(cv, 'assets/gallery/walk/' + set + '/', 80, function () { sec.classList.add('live'); });
    poster.removeAttribute('src');
    if (started) start();
  }
  function start() { started = true; film.load(); poster.src = 'assets/gallery/walk/' + set + '/blur.webp?v=1'; }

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
      arrow.style.setProperty('--ax', (document.documentElement.clientWidth - aw) / 2 + 'px');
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
    pick();
    G = { vw: vw, vh: vh, edge: edge, fx0: fx0, fy0: fy0, phone: phone,
          trackTop: track.getBoundingClientRect().top + scrollY, trackLen: track.offsetHeight - vh };
    film.size();
  }

  function progress() { return G.trackLen > 0 ? clamp((scrollY - G.trackTop) / G.trackLen, 0, 1) : 0; }

  function apply(p) {
    // everything slides left together; the room has no box: its background is the section's, and its leading edge fades into it
    var e = smooth(.06, .72, p), k = 1 - e;
    var fx = G.fx0 * k, fy = G.fy0 * k;
    frame.style.setProperty('--fx', fx + 'px');
    frame.style.setProperty('--fy', fy + 'px');
    frame.style.setProperty('--edge-fade', (Math.min(1, k * 5) * smooth(.36, .5, p)).toFixed(3));
    sec.style.setProperty('--sx', (fx - G.fx0) + 'px');
    sec.style.setProperty('--sy', (fy - G.fy0) + 'px');
    var inside = p > .8;
    go.classList.toggle('up', inside);
    sec.classList.toggle('arrived', inside);
    // phones: the picture is lifted so the room sits just under the arrow, not low in the strip, and starts a little smaller
    var tan = function (d) { return Math.tan(d * Math.PI / 360); };
    var x = G.phone ? G.vw / 2 : (G.vw - fx) / 2, y = G.phone ? G.vh / 2 - k * (G.vh / 2 - 100) : G.vh / 2;
    if (G.phone) y = Math.max(y, G.vh - fy - G.vh * .5 * tan(78) / tan(86 - 8 * e) - 260 * (1 - smooth(.36, .5, p)));   // once the floor reaches the bottom of the screen, so does the picture
    film.draw(clamp((p - .04) / .74, 0, 1), x, y, G.phone ? tan(78) / tan(86 - 8 * e) : 1);
  }

  function tick() {
    target = progress();
    var gap = target - cur;
    cur = Math.abs(gap) < .0003 ? target : cur + gap * .22;   // ease toward the scroll position
    apply(cur);
    if (cur !== target) requestAnimationFrame(tick); else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(tick); } }

  function onScroll() { kick(); }
  // the pictures wait for the page: not while the page-change squares are still leaving
  function soon() { setTimeout(function () { if (!started) start(); }, 500); }
  if (document.readyState === 'complete') soon(); else addEventListener('load', soon);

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

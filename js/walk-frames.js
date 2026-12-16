/* walk-frames.js: the gallery preview as pictures. The camera move through the Spline gallery was rendered once, frame by
   frame (tools/gallery-frames.mjs), and scrolling picks the frame to draw. No 3D runs in the page, so it stays smooth on
   phones; "walk in" still opens the real gallery.
   WalkFrames(canvas, dir, n, onReady) -> { load(), size(), draw(v, cx, cy, scale) }
   v 0..1 is how far along the move; the picture is drawn centred on (cx, cy), scale 1 = as tall as the canvas. */
window.WalkFrames = function (cv, dir, n, onReady) {
  var g = cv.getContext('2d'), VER = '?v=1';
  var blobs = new Array(n), maps = new Array(n), busy = new Array(n), started = false, first = true;
  var last = null, shown = -1, W = 0, H = 0, D = 1;
  var AHEAD = 6, KEY = 10;                       // frames kept decoded around the current one, plus every tenth as a fallback

  function url(i) { return dir + (i < 10 ? '0' : '') + i + '.webp' + VER; }
  function keep(i, at) { return i === n - 1 || i % KEY === 0 || Math.abs(i - at) <= AHEAD; }
  function decode(i) {
    if (!blobs[i] || maps[i] || busy[i]) return;
    busy[i] = true;
    createImageBitmap(blobs[i]).then(function (b) {
      busy[i] = false; maps[i] = b;
      if (last) paint();
      if (first && i === 0) { first = false; onReady && onReady(); }
    }, function () { busy[i] = false; });
  }
  function load() {
    if (started) return; started = true;
    // coarse first (0, every tenth, then the gaps), so the whole move works early and then gets smoother
    var order = [0], i;
    for (i = KEY; i < n; i += KEY) order.push(i);
    order.push(n - 1);
    [5, 2, 1].forEach(function (s) { for (i = s; i < n; i += s) if (order.indexOf(i) < 0) order.push(i); });
    var at = 0;
    (function next() {
      if (at >= order.length) return;
      var k = order[at++];
      fetch(url(k)).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) {
        blobs[k] = b;
        if (keep(k, last ? Math.round(last[0] * (n - 1)) : 0)) decode(k);
      }).catch(function () {}).then(next);
      if (at > 1 && at < 5) next();              // the first one alone, then a few at a time
    })();
  }
  function size() {
    var w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
    if (w === W && h === H && d === D) return;
    W = w; H = h; D = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); shown = -1;
    if (last) paint();
  }
  var key = '';
  function paint() {
    var at = Math.round(last[0] * (n - 1)), i, best = -1;
    for (i = 0; i < n; i++) {
      if (keep(i, at)) decode(i);
      else if (maps[i] && Math.abs(i - at) > AHEAD + 4) { maps[i].close && maps[i].close(); maps[i] = null; }
      if (maps[i] && (best < 0 || Math.abs(i - at) < Math.abs(best - at))) best = i;
    }
    if (best < 0) return;
    var k = best + '|' + last.slice(1).join() + '|' + cv.width;
    if (k === key && shown === best) return;     // nothing changed: leave the canvas alone
    key = k; shown = best;
    var m = maps[best], h = H * last[3], w = h * m.width / m.height;
    if (last[3] >= 1 && w < W) { h *= W / w; w = W; }   // a screen wider than the picture: fill it
    g.clearRect(0, 0, cv.width, cv.height);
    g.imageSmoothingQuality = 'high';
    g.drawImage(m, (last[1] - w / 2) * D, (last[2] - h / 2) * D, w * D, h * D);
  }
  return { load: load, size: size, draw: function (v, cx, cy, s) { last = [v, cx, cy, s]; paint(); } };
};

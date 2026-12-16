/* print-maker.js: "make your own!" on the dot print on about.html.
   hover (or tap) my print: a pill fades in on the paper. click it: the bio on the left swaps for the maker's controls,
   and your print is made right on my paper (window.AboutPrint, js/about-scan.js), from the camera or an uploaded photo.
   "reset to my picture" puts my print and the bio back.
   camera: a live dot mirror; "take it" counts 3-2-1, flashes, and prints row by row. upload: prints row by row straight away.
   the background is taken out with MediaPipe selfie segmentation (cdn.jsdelivr.net) when it loads; without it, it still works.
   everything stays in the browser: nothing is uploaded. the camera stops whenever the maker closes or the page is hidden. */
(function () {
  var GW = 63, GH = 94, N = GW * GH;
  var art = document.querySelector('.art .paper'), pill = document.getElementById('make-own');
  var maker = document.getElementById('maker'), hero = document.querySelector('.about-hero');
  if (!art || !pill || !maker || !window.AboutPrint) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. the prompt ---------- */
  var hideT = 0;
  function showPill(ms) { clearTimeout(hideT); pill.classList.add('on'); if (ms) hideT = setTimeout(hidePill, ms); }
  function hidePill() { if (pill.matches(':hover') || document.activeElement === pill) return; pill.classList.remove('on'); }
  art.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') showPill(); });
  art.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') showPill(3500); });
  // phones: a tap on the print shows it for a while
  art.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') showPill(5000); });
  pill.addEventListener('pointerleave', function () { showPill(2500); });
  pill.addEventListener('focus', function () { showPill(); });
  pill.addEventListener('blur', function () { showPill(2500); });

  /* ---------- the maker's pieces ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var video = $('pm-video'), flash = $('pm-flash'), count = $('pm-count'), status = $('pm-status');
  var bCam = $('pm-camera'), bUp = $('pm-upload'), file = $('pm-file'), bTake = $('pm-take'), bCancel = $('pm-cancel');
  var bDown = $('pm-download'), bAgain = $('pm-again'), slider = $('pm-tone'), bClose = $('pm-close');
  var dots = window.AboutPrint, stream = null, mode = 'idle', liveRaf = 0, printT = 0, countT = 0;
  // the last sample: brightness and person-mask per dot, so the slider can re-tone a finished print without re-taking it
  var lum = new Float32Array(N), fg = new Float32Array(N), vals = new Uint8Array(N), haveMask = false;

  // which buttons show in which state
  function state(m) {
    mode = m;
    maker.setAttribute('data-mode', m);
    bCam.hidden = bUp.hidden = !(m === 'idle' || m === 'error');
    bTake.hidden = bCancel.hidden = m !== 'camera';
    bDown.hidden = bAgain.hidden = m !== 'printed';
    dots.live(m === 'camera' || m === 'counting' || m === 'printing');   // hover and click only on a finished print
  }

  /* ---------- background removal: MediaPipe selfie segmentation, loaded when the maker first opens ---------- */
  var seg = null, segBusy = false, segMask = null, segTried = false, segFailed = false;
  function loadSeg() {
    if (segTried) return; segTried = true;
    var base = 'https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1/';
    var s = document.createElement('script'); s.src = base + 'selfie_segmentation.js'; s.crossOrigin = 'anonymous';
    var giveUp = setTimeout(function () { if (!seg) segFailed = true; }, 12000);
    s.onload = function () {
      try {
        var m = new window.SelfieSegmentation({ locateFile: function (f) { return base + f; } });
        m.setOptions({ modelSelection: 1, selfieMode: false });
        m.onResults(function (r) { segMask = r.segmentationMask; });
        // warm it up; if it can't start, carry on without it
        m.initialize().then(function () { clearTimeout(giveUp); seg = m; }).catch(function () { segFailed = true; });
      } catch (e) { segFailed = true; }
    };
    s.onerror = function () { segFailed = true; };
    document.head.appendChild(s);
  }
  function segment(src) {
    if (!seg || segBusy) return Promise.resolve();
    segBusy = true;
    return seg.send({ image: src }).catch(function () {}).then(function () { segBusy = false; });
  }

  /* ---------- sampling a picture into 63 x 94 dots ---------- */
  var sc = document.createElement('canvas'); sc.width = GW * 4; sc.height = GH * 4;      // a 4x pass first, for smoother brightness
  var sx = sc.getContext('2d', { willReadFrequently: true });
  var tc = document.createElement('canvas'); tc.width = GW; tc.height = GH;
  var tx = tc.getContext('2d', { willReadFrequently: true });
  // the crop: fill the grid's 63:94 shape, centred across, a little above centre (faces sit high)
  function crop(w, h) {
    var a = GW / GH, cw, ch;
    if (w / h > a) { ch = h; cw = h * a; } else { cw = w; ch = w / a; }
    return { x: (w - cw) / 2, y: Math.max(0, Math.min(h - ch, (h - ch) * .4)), w: cw, h: ch };
  }
  function grab(ctx, c, src, r, mirror) {
    ctx.save(); ctx.clearRect(0, 0, c.width, c.height);
    if (mirror) { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(src, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height); ctx.restore();
  }
  function sample(src, w, h, mirror, mask) {
    var r = crop(w, h);
    grab(sx, sc, src, r, mirror);
    tx.imageSmoothingQuality = 'high'; tx.clearRect(0, 0, GW, GH); tx.drawImage(sc, 0, 0, GW, GH);
    var d = tx.getImageData(0, 0, GW, GH).data, i;
    for (i = 0; i < N; i++) lum[i] = (d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114) / 255;
    haveMask = false;
    if (mask) {
      // the mask is the same size as the picture: crop it the same way. confidence is in alpha (or red, if alpha is flat)
      var k = mask.width / w;  // the mask may come back at a different size than the picture
      grab(sx, sc, mask, { x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k }, mirror);
      tx.clearRect(0, 0, GW, GH); tx.drawImage(sc, 0, 0, GW, GH);
      var m = tx.getImageData(0, 0, GW, GH).data, flat = true;
      for (i = 0; i < N; i++) if (m[i * 4 + 3] < 250) { flat = false; break; }
      for (i = 0; i < N; i++) fg[i] = (flat ? m[i * 4] : m[i * 4 + 3]) / 255;
      haveMask = true;
    }
    tone();
  }
  // brightness -> dot size, with auto levels over the person (or the whole picture without a mask), then the lighter/darker slider
  function tone() {
    var s = +slider.value, list = [], i;
    for (i = 0; i < N; i++) if (!haveMask || fg[i] > .5) list.push(lum[i]);
    if (list.length < 30) for (list = [], i = 0; i < N; i++) list.push(lum[i]);
    list.sort(function (a, b) { return a - b; });
    var lo = list[Math.floor(list.length * .04)], hi = list[Math.floor(list.length * .97)], span = Math.max(.08, hi - lo);
    for (i = 0; i < N; i++) {
      var dk = 1 - (lum[i] - lo) / span;                  // 0 = lightest, 1 = darkest
      dk = Math.max(0, Math.min(1, dk));
      dk = Math.pow(dk, 1.15 - s * .6) + .08 + s * .12;    // darker overall than before; slider: right = darker, left = lighter
      // every part of the picture gets at least a small dot (like my print: a solid block of dots), the darkest the biggest
      var v = Math.round(2 + Math.max(0, Math.min(1, dk)) * 7);
      if (s < -.6 && dk < .05) v = 0;                      // far left on the slider: the lightest bits go blank
      // the background isn't bare white paper: a soft, even layer of small dots (like the grey backdrop in my print),
      // with a little of the real background's light and dark in it. it fades in at the edge of the person
      if (haveMask && fg[i] < .5) {
        var bg = 2.6 + (1 - lum[i]) * 1.4 + s * .8;        // about 3-4 on the 0-9 scale
        v = Math.round(Math.max(2, Math.min(4.5, bg)) * (1 - fg[i]) + v * fg[i]);
        if (s < -.85) v = 0;                               // all the way to lighter: blank paper behind you
      }
      vals[i] = v;
    }
  }

  /* ---------- opening and resetting ---------- */
  var open = false;
  function openMaker() {
    if (open) return; open = true; pill.classList.remove('on');
    hero.classList.add('making'); maker.hidden = false;
    state('idle'); say(''); loadSeg();
    bCam.focus({ preventScroll: true });
  }
  function closeMaker() {
    if (!open) return; open = false;
    stopAll(); state('idle'); say('');
    dots.set(dots.mine); dots.live(false);                // my print back
    hero.classList.remove('making'); maker.hidden = true;
    pill.focus({ preventScroll: true }); showPill(3000);
  }
  pill.addEventListener('click', openMaker);
  bClose.addEventListener('click', closeMaker);

  /* ---------- camera ---------- */
  function stopCamera() {
    cancelAnimationFrame(liveRaf); liveRaf = 0;
    if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    video.srcObject = null;
  }
  function stopAll() {
    stopCamera(); clearInterval(printT); clearInterval(countT);
    count.textContent = ''; count.classList.remove('on');
  }
  function say(t) { status.textContent = t || ''; }
  bCam.addEventListener('click', function () {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { say("This browser can't use the camera. Try uploading a photo."); return; }
    say('');
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 1280 } }, audio: false }).then(function (s) {
      if (!open) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = s; video.srcObject = s; video.play().catch(function () {});
      segMask = null; state('camera'); bTake.focus({ preventScroll: true });
      (function live() {
        liveRaf = requestAnimationFrame(live);
        if (video.readyState < 2 || !video.videoWidth) return;
        segment(video);
        // the live mirror: flipped like a mirror, the mask only once it matches this camera
        sample(video, video.videoWidth, video.videoHeight, true, segMask && segMask.width ? segMask : null);
        dots.set(vals);
      })();
    }).catch(function () { say("The camera didn't open. You can upload a photo instead."); state('idle'); });
  });
  bCancel.addEventListener('click', function () { stopAll(); dots.set(dots.mine); state('idle'); });

  // take it: 3-2-1, flash, freeze that frame, print it
  bTake.addEventListener('click', function () {
    if (mode !== 'camera') return;
    state('counting');
    var n = 3; count.textContent = n; count.classList.add('on');
    countT = setInterval(function () {
      n--;
      if (n > 0) { count.textContent = n; count.classList.remove('tick'); void count.offsetWidth; count.classList.add('tick'); return; }
      clearInterval(countT); count.textContent = ''; count.classList.remove('on');
      flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
      var w = video.videoWidth, h = video.videoHeight;
      var f = document.createElement('canvas'); f.width = w; f.height = h; f.getContext('2d').drawImage(video, 0, 0, w, h);
      var m = segMask && segMask.width ? segMask : null;
      stopCamera();
      sample(f, w, h, true, m);
      printRows();
    }, 1000);
  });

  /* ---------- upload ---------- */
  bUp.addEventListener('click', function () { file.click(); });
  file.addEventListener('change', function () {
    var fl = file.files && file.files[0]; file.value = '';
    if (!fl || !/^image\//.test(fl.type)) { if (fl) say("That doesn't look like a photo."); return; }
    say(''); state('printing');
    var url = URL.createObjectURL(fl), im = new Image();
    im.onload = function () {
      var w = im.naturalWidth, h = im.naturalHeight;
      // big phone photos: scale down first (faster, and the mask model wants a normal size)
      var k = Math.min(1, 1280 / Math.max(w, h)), c = document.createElement('canvas');
      c.width = Math.round(w * k); c.height = Math.round(h * k);
      // on white, so a cut-out (transparent) photo reads as paper, not black
      var cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      segMask = null;
      var go = function () { sample(c, c.width, c.height, false, segMask && segMask.width ? segMask : null); printRows(); };
      // wait briefly for the segmentation model if it's still loading; never block on it
      var tries = 0;
      (function wait() {
        if (seg) { segment(c).then(go); return; }
        if (!segFailed && tries++ < 40) { setTimeout(wait, 100); return; }
        go();
      })();
    };
    im.onerror = function () { URL.revokeObjectURL(url); say("Couldn't read that photo."); state('idle'); };
    im.src = url;
  });

  /* ---------- printing, row by row ---------- */
  function printRows() {
    state('printing');
    var snap = new Uint8Array(vals), r = 0;
    if (reduce) { dots.set(snap); state('printed'); return; }
    dots.set(snap, 0);
    clearInterval(printT);
    printT = setInterval(function () {
      r += 2; dots.set(snap, r);
      if (r >= GH) { clearInterval(printT); dots.set(snap); state('printed'); bDown.focus({ preventScroll: true }); }
    }, 34);
  }
  bAgain.addEventListener('click', function () { stopAll(); dots.set(dots.mine); state('idle'); bCam.focus({ preventScroll: true }); });

  // the slider re-tones: live in camera mode (next frame), instantly on a finished print
  slider.addEventListener('input', function () { if (mode === 'printed') { tone(); dots.set(new Uint8Array(vals)); } });

  /* ---------- download: the paper with the dots, as my-print.png ---------- */
  var paperImg = new Image(); paperImg.src = 'images/about/about-scan-paper.png';
  bDown.addEventListener('click', function () {
    var make = function () {
      var W = paperImg.naturalWidth || 896, H = paperImg.naturalHeight || 1200, c = document.createElement('canvas');
      c.width = W; c.height = H; var x = c.getContext('2d');
      x.drawImage(paperImg, 0, 0, W, H);
      var cell = (W * (627 / 896)) / GW, ox = W * (161 / 896), oy = H * (125.5 / 1200);
      x.fillStyle = '#1d1b22';
      for (var i = 0; i < N; i++) {
        var v = vals[i]; if (v < 2) continue;
        var r = cell * .5 * Math.sqrt(v / 9) * .8; x.fillRect(ox + (i % GW + .5) * cell - r, oy + (Math.floor(i / GW) + .5) * cell - r, r * 2, r * 2);
      }
      c.toBlob(function (b) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-print.png';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }, 'image/png');
    };
    paperImg.complete ? make() : (paperImg.onload = make);
  });

  // never leave the camera on in the background
  document.addEventListener('visibilitychange', function () { if (document.hidden && stream) { stopAll(); dots.set(dots.mine); state('idle'); } });
  addEventListener('pagehide', stopAll);

  // for testing
  window.PrintMaker = { open: openMaker, close: closeMaker, mode: function () { return mode; }, vals: vals, seg: function () { return !!seg; } };
})();

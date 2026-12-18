/* reel.js: the homepage "selected projects" reel (css/reel.css, data in js/work.js REEL).
   - the dark sheet slides up over the hero (the hero stays put, shrinks a little and dims)
   - it pins, and a curved wall of project cards turns as you scroll; the one in front is named underneath
   - clicking a card flies it into the case view (title, lines, stats/rows if given, the case-study link,
     prev/next); Esc, the x, or the dimmed edge closes it and the card flies back into the wall
   reduced motion: no pinning or turning, a plain swipeable row, and the case view without the flight. */
(function () {
  var sec = document.querySelector('section.reel');
  var P = sec ? (window[sec.getAttribute('data-src') || 'REEL'] || []) : [];   // data-src="REEL_ALL" on the build page
  if (!sec || !P.length) return;
  var REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // touch screens: the wall is swiped sideways and has nothing to do with the page's scroll (no long pinned stretch, no
  // scroll snapping back). Anything with a mouse or trackpad keeps turning it by scrolling.
  var SWIPE = !REDUCE && matchMedia('(hover: none) and (pointer: coarse)').matches;
  if (SWIPE) sec.classList.add('swipe');
  var N = P.length;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var smooth = function (a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  var hero = document.getElementById('hero');
  var pic = hero && sec.id === 'selected' ? document.getElementById('portrait') : null;
  var track = sec.querySelector('.reel-track');
  var stage = sec.querySelector('.reel-stage');
  var ring = sec.querySelector('.reel-ring');
  var now = sec.querySelector('.reel-now');
  var ticks = sec.querySelector('.reel-ticks');
  var nav = document.querySelector('nav.site-nav');

  // ---- cards
  var SP = { fly: 170, settle: 750, step: 820 };   // spread timings: each page's fly-in, the pause on the stack, each carousel step
  // one piece of a card's media: a picture, a looping clip, a slow scroll down a column of screens, or a document's pages spread out
  // a shelf: the papers stand as books among a few plain spines. One (or each in turn, for 'all') slides its neighbours aside
  // and turns to show its cover, then turns back. The 3D is CSS (css/reel.css); the titles and venues come from window.PUBS
  // each book is a little different, like a real shelf: widths, heights, spine layouts, a few leaning, a dot on top of some
  // (st: a = title small at the top, venue at the foot; b = title big down the whole spine; c = title in a band near the top)
  var SHELF = [{ h: 60, w: 5, c: '#E58FA0', lean: -7, band: 1 }, { p: 0, h: 76, w: 8.5, c: '#1E2B5C', ink: '#B8F84A', st: 'a', lean: -1.5 },
               { h: 55, w: 3.2, c: '#E4002B', dot: 1 }, { p: 1, h: 66, w: 10.5, c: '#FF5A1F', ink: '#fff', st: 'b', dot: 1 },
               { h: 71, w: 4.6, c: '#D9D5CC', band: 1, lean: 2 }, { p: 2, h: 72, w: 7.5, c: '#F7A8C8', ink: '#1A1A1A', st: 'c', lean: 3 },
               { h: 57, w: 4.2, c: '#F2A33A', lean: 9 }];
  function shelfHtml(m) {
    var pubs = window.PUBS || [], all = m.shelf === 'all';
    return '<span class="m scene run shelf' + (all ? ' all' : '') + '" data-ms="' + (m.ms || 6000) + '" role="img" aria-label="' + esc(m.label || '') + '"><span class="shf-row">' + SHELF.map(function (b, i) {
      var pub = b.p != null ? pubs[b.p] : null, st = '--i:' + i + ';--h:' + b.h + ';--s:' + b.w + ';--c:' + b.c + ';--lean:' + (b.lean || 0) + 'deg';
      if (!pub) return '<span class="bk plain' + (b.band ? ' band' : '') + (b.dot ? ' dot' : '') + '" style="' + st + '"><span class="box"><span class="sp"></span></span></span>';
      var on = all || pub.title === m.shelf, parts = String(pub.venue).split(' · ');
      return '<span class="bk paper st-' + b.st + (on ? ' turn' : '') + (b.dot ? ' dot' : '') + '" style="' + st + ';--k:' + b.p + ';--ink:' + b.ink + '"><span class="box">' +
        '<span class="sp"><b>' + esc(pub.title) + '</b><i>' + esc(parts[0]) + '</i></span>' +
        '<span class="cv"><i>' + esc(parts[0]) + '</i><b>' + esc(pub.title) + '</b>' + (parts[1] ? '<em>' + esc(parts[1]) + '</em>' : '') + '</span></span></span>';
    }).join('') + '</span></span>';
  }
  function mediaHtml(m, k, all) {
    var a = (k ? '' : ' on') + '" data-ms="' + (m.ms || 2200) + '"' + (m.bg ? ' style="background:' + esc(m.bg) + '"' : '');
    // a clip only loops when it's the card's only piece; in a sequence it holds its last frame, so it never jumps back to
    // its start just before the next piece comes in. `until` (seconds) stops it there and holds that frame
    if (m.v) return '<video class="m' + a + ' src="' + esc(m.v) + '" muted' + (all && all.length > 1 ? '' : ' loop') + ' playsinline preload="auto"' + (m.until ? ' data-until="' + m.until + '"' : '') + (m.label ? ' aria-label="' + esc(m.label) + '"' : '') + (m.fit ? ' data-fit="' + m.fit + '"' : '') + '></video>';
    if (m.scroll) return '<span class="m scroll' + a + '><span class="col">' + m.scroll.map(function (s) { return '<img src="' + esc(s) + '" alt="" decoding="async">'; }).join('') + '</span></span>';
    // pages: two slides from a deck, one above the other, still (the card crossfades to the next pair)
    // a paper: its first page, standing on the card like a sheet laid down
    // an instagram post: the picture in a post's frame (the account row above, the icons below) on the feed's grey
    if (m.insta) return '<span class="m insta' + a + '><span class="ig"><span class="ig-top"><i class="ig-av"></i><b>mybird</b><i class="ig-dots">•••</i></span><img src="' + esc(m.insta) + '" alt="" loading="lazy" decoding="async"><span class="ig-bar">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M20 11.5a8 8 0 1 1-3.3-6.5 8 8 0 0 1 3.3 6.5zM20 20l-2.2-3.3"/></svg><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M21 4 10 13M21 4l-6.5 16-3.5-7-7-3.5z"/></svg><i class="ig-sp"></i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M6 4h12v16l-6-4.5L6 20z"/></svg>' + '</span></span></span>';
    if (m.paper) return '<span class="m paper' + a + '><img src="' + esc(m.paper) + '" alt="" loading="lazy" decoding="async"></span>';
    if (m.pages) return '<span class="m pages' + a + '>' + m.pages.map(function (s) { return '<img src="' + esc(s) + '" alt="" decoding="async">'; }).join('') + '</span>';
    if (m.spread) return '<span class="m spread' + a.replace('data-ms="' + (m.ms || 2200) + '"', 'data-ms="' + spreadMs(m.spread.length) + '"') + '>' + m.spread.map(function (s) { return '<img src="' + esc(s) + '" alt="" decoding="async">'; }).join('') + '</span>';
    // a scene: a short animated piece of a product's interface, built live in HTML/CSS (js/scenes.js) so it stays sharp and smooth
    if (m.shelf) return shelfHtml(m).replace('class="m scene', 'class="m' + (k ? '' : ' on') + ' scene');
    if (m.scene) return '<span class="m scene run scene-' + esc(m.scene) + a + (m.from ? ' data-from="' + m.from + '"' : '') + ' role="img" aria-label="' + esc(m.label || '') + '">' + ((window.SCENES && window.SCENES[m.scene]) || '') + '</span>';
    // a deck: the apps turning on a carousel, each playing its own screen recording when it comes to the front
    if (m.deck) return '<span class="m deck' + a + '>' + m.deck.map(function (d, j) {
      return '<span class="dk' + (d.wide ? ' wide' : '') + '" data-p="' + (j ? (j === m.deck.length - 1 ? 'l' : j === 1 ? 'r' : 'b') : 'f') + '" data-name="' + esc(d.name) + '"><video src="' + esc(d.v) + '" poster="' + esc(d.poster) + '"' + (d.label ? ' aria-label="' + esc(d.label) + '"' : '') + ' muted playsinline preload="metadata"></video></span>';
    }).join('') + '<i class="dk-name">' + esc(m.deck[0].name) + '</i></span>';
    if (m.tiles) return '<span class="m tiles' + a + '>' + m.tiles.map(function (t, j) {
      return '<span class="tile" style="--j:' + j + ';background:' + esc(t.bg || '#fff') + '">' + (t.img
        ? '<img src="' + esc(t.img) + '" alt="' + esc(t.label || '') + '" decoding="async">'
        : '<b style="color:' + esc(t.ink) + '">' + esc(t.word) + '<em style="color:' + esc(t.acc) + '">' + esc(t.mark) + '</em></b>') + '</span>';
    }).join('') + '</span>';
    return '<img class="m' + a + ' src="' + esc(m.img) + '" alt="" loading="lazy" decoding="async"' + (m.fit ? ' data-fit="' + m.fit + '"' : '') + '>';
  }
  function cardHtml(p) {
    if (p.card) return '<span class="pcard" style="--c:' + p.colour + '"><img class="designed" src="' + esc(p.card) + '" alt="" decoding="async"></span>';
    var media = p.media || (p.gallery && p.gallery.map(function (g) { return { img: g }; }));
    if (!p.image && !media) return '<span class="pcard type" style="--c:' + p.colour + '"><span class="grid"></span>' + (p.venue ? '<span class="k">' + esc(p.venue) + '</span>' : '') + '<span class="big">' + esc(p.name) + '</span></span>';
    return '<span class="pcard" style="--c:' + p.colour + '"><span class="strip"><b>' + esc(p.name) + '</b></span>' +
      (media && media.length
        ? '<span class="pic gal' + (media.length === 1 ? ' one' : '') + (p.slide ? ' slide' : '') + '">' + media.map(mediaHtml).join('') + '</span>' +
          // a carousel card: the dots under it, one per piece, the current one filled (like instagram's)
          (p.slide ? '<span class="cdots" aria-hidden="true">' + media.map(function (m, k) { return '<i' + (k ? '' : ' class="on"') + '></i>'; }).join('') + '</span>' : '')
        : '<span class="pic' + (p.fit === 'phone' ? ' phone' : p.fit === 'wide' ? ' wide' : '') + '"><img src="' + esc(p.image) + '" alt="" loading="lazy" decoding="async"></span>') +
      '</span>';
  }
  ring.innerHTML = P.map(function (p, i) {
    return '<button class="rc" type="button" data-i="' + i + '" aria-label="' + esc(p.name) + ', ' + esc(p.kicker) + ': open">' + cardHtml(p) + '</button>';
  }).join('');
  var cards = [].slice.call(ring.children);
  ticks.innerHTML = P.map(function (p, i) { return '<button type="button" aria-label="' + esc(p.name) + '" data-i="' + i + '"></button>'; }).join('');
  var tickBtns = [].slice.call(ticks.children);

  // a name too long for its card's side strip scrolls along it instead of being cut off
  function fitStrips(root) {
    root.querySelectorAll('.pcard .strip').forEach(function (st) {
      var b = st.querySelector('b'), name = b.getAttribute('data-name') || b.textContent;
      b.setAttribute('data-name', name);
      // only re-measure when the strip's size (or the name) actually changed: rebuilding restarts the scroll, which shows as a jump
      var key = st.clientWidth + 'x' + st.clientHeight + ':' + name;
      if (st._fit === key) return;
      st._fit = key;
      st.classList.remove('marq'); b.textContent = name;
      if (b.scrollHeight > st.clientHeight * .93) {
        st.classList.add('marq');
        b.innerHTML = '<i>' + esc(name) + '&nbsp;·&nbsp;</i><i aria-hidden="true">' + esc(name) + '&nbsp;·&nbsp;</i>';
      }
    });
  }
  function fitAll() { fitStrips(ring); if (openI >= 0) fitStrips(big); }
  // once the fonts are in, measure everything afresh (a name measured in the fallback font has the wrong length)
  var refit = function () { document.querySelectorAll('.pcard .strip').forEach(function (st) { st._fit = ''; }); fitAll(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit); else setTimeout(refit, 300);
  var ft; addEventListener('resize', function () { clearTimeout(ft); ft = setTimeout(fitAll, 200); });
  // each gallery picture is backed by its own corner colour, so photos on grey or white fill the card without a visible box
  var tone = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function backIt(im) {
    if (im.style.background) return;   // an item with its own backdrop keeps it
    var vid = im.tagName === 'VIDEO';
    var go = function () { try { tone.canvas.width = tone.canvas.height = 1; tone.clearRect(0, 0, 1, 1); tone.drawImage(im, 0, 0, 4, 4, 0, 0, 1, 1); var d = tone.getImageData(0, 0, 1, 1).data; if (d[3] > 200) im.style.backgroundColor = 'rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ')'; } catch (e) {} };
    if (vid ? im.readyState >= 2 : (im.complete && im.naturalWidth)) go(); else im.addEventListener(vid ? 'loadeddata' : 'load', go, { once: true });
  }
  function backAll(root) { root.querySelectorAll('.pic.gal > img, .pic.gal > video').forEach(backIt); }
  backAll(ring);
  // a card with a gallery steps through its pieces, each staying up for its own time (a clip for its length, a scroll for its pan)
  // only what can be seen moves: a card's showing piece plays when the wall has come to rest on that card (or it's open in
  // the case view); everything else is paused. Many clips decoding at once is what made the wall stutter.
  function live(el) {
    if (big && big.contains(el)) return openI >= 0;
    if (openI >= 0) return false;
    var c = el.closest('.rc'); if (!c || c.style.visibility === 'hidden') return false;
    return Math.abs(parseFloat(c.style.getPropertyValue('--a')) || 0) < 6 && Math.abs(cur - Math.round(cur)) < .04 && sec.getBoundingClientRect().bottom > 0 && sec.getBoundingClientRect().top < innerHeight;
  }
  function manage() {
    document.querySelectorAll('.pcard .pic.gal > video.m, .pcard .pic.gal > .scene, .pcard .pic.gal > .deck').forEach(function (el) {
      var go = el.classList.contains('on') && live(el);
      if (el.classList.contains('deck')) { deck(el, go); return; }
      if (el.tagName === 'VIDEO') { var u = +el.getAttribute('data-until'); if (go && el.paused && !(u && el.currentTime >= u - .06) && !el.ended) el.play().catch(function () {}); else if (!go && !el.paused) el.pause(); }
      // a scene off the front shows its finished frame, and plays from the start when it comes to the front
      // (a scene that has just left the front keeps running while it fades out, then rests: stopping it at once would
      // flash its finished frame on top of the next piece)
      else if (!go) {
        if (el.classList.contains('on')) el.classList.remove('run');
        else if (el.classList.contains('run') && !el._off) el._off = setTimeout(function () { el._off = 0; if (!el.classList.contains('on')) el.classList.remove('run'); }, 700);
      } else if (!el.classList.contains('run')) show(el);
    });
  }
  // the deck: the apps stand round a ring and it turns, smoothly, one app at a time. the one at the front plays its
  // screen recording; the others ride round behind it, smaller and dimmer. it only turns while its card is at the front
  // (the first turn comes soon, so it's clear it moves); away from the front it goes back to the first app, still.
  function deck(el, go) {
    var items = [].slice.call(el.querySelectorAll('.dk')), n = items.length, STEP = 360 / n;
    // where each phone sits for a ring angle a (0 = the front, in the middle): sideways along the ring, smaller and
    // dimmer as it goes round the back, turned a little to face the way it's travelling
    var put = function (a) {
      el._a = a;
      items.forEach(function (d, j) {
        var t = (j * STEP - a) * Math.PI / 180, sn = Math.sin(t), cs = Math.cos(t), depth = (cs + 1) / 2;
        d.style.transition = 'none';
        d.style.left = (50 + sn * 27) + '%';
        d.style.transform = 'translate(-50%,-50%) perspective(900px) rotateY(' + (-sn * 28).toFixed(2) + 'deg) scale(' + (.66 + .34 * depth).toFixed(4) + ')';
        d.style.zIndex = Math.round(depth * 10);
        d.style.filter = 'brightness(' + (.72 + .28 * depth).toFixed(3) + ')';
        d.style.opacity = (.35 + .65 * Math.min(1, depth * 1.6)).toFixed(3);
      });
    };
    var frontOf = function (k) { return items[((k % n) + n) % n]; };
    var mark = function (k) { items.forEach(function (d, j) { var r = ((j - k) % n + n) % n; d.setAttribute('data-p', r === 0 ? 'f' : r === 1 ? 'r' : r === n - 1 ? 'l' : 'b'); }); };
    var play = function (k) {
      var f = frontOf(k);
      items.forEach(function (d) { var v = d.firstChild; if (d === f) { try { v.currentTime = 0; } catch (e) {} v.play().catch(function () {}); } else v.pause(); });
      el.querySelector('.dk-name').textContent = f.getAttribute('data-name');
    };
    // turn from app k-1 to app k: about a second, easing in and out
    var turn = function (k) {
      var from = el._a || 0, to = k * STEP, t0 = null, tok = el._tok = (el._tok || 0) + 1, MS = 1100;
      var ease = function (u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
      var fr = function (now) {
        if (el._tok !== tok) return;
        if (t0 === null) t0 = now;
        var u = Math.min(1, (now - t0) / MS);
        put(from + (to - from) * ease(u));
        if (u < .55 && u + 16 / MS >= .55) { mark(k); el.querySelector('.dk-name').textContent = frontOf(k).getAttribute('data-name'); }
        if (u < 1) requestAnimationFrame(fr); else { mark(k); play(k); }
      };
      requestAnimationFrame(fr);
    };
    if (el._a === undefined) put(0);
    if (go && !el._k) {
      el._k = 1; el._i = 0; el._tok = (el._tok || 0) + 1; put(0); mark(0); play(0);
      // the first app gets a short turn at the front (so you see straight away that it turns), the rest stay for their
      // clip (2.8s to 5s), then the ring turns
      var next = function (first) {
        var v = frontOf(el._i).firstChild, ms = first ? 1600 : Math.max(2800, Math.min(5000, (v.duration || 4) * 1000));
        el._t = setTimeout(function () { el._i++; turn(el._i); el._t = setTimeout(function () { next(false); }, 1100); }, ms);
      };
      next(true);
    } else if (!go && el._k) {
      el._k = 0; clearTimeout(el._t); el._tok = (el._tok || 0) + 1; el._i = 0; put(0); mark(0);
      items.forEach(function (d) { d.firstChild.pause(); try { d.firstChild.currentTime = 0; } catch (e) {} });
      el.querySelector('.dk-name').textContent = items[0].getAttribute('data-name');
    }
  }
  // a clip with data-until pauses on that moment and holds it (checked every video frame, so it never shows past it)
  function hold(v) {
    var u = +v.getAttribute('data-until'); if (!u || v._held) return;
    v._held = 1;
    var chk = function (now, md) { if ((md ? md.mediaTime : v.currentTime) >= u - .02) { v.pause(); } else if (!v.paused) v.requestVideoFrameCallback(chk); };
    var go = function () { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(chk); else { var t = setInterval(function () { if (v.paused) clearInterval(t); else if (v.currentTime >= u - .06) { v.pause(); clearInterval(t); } }, 30); } };
    v.addEventListener('play', go); if (!v.paused) go();
  }
  // a piece leaving the front: a clip stops where it is (no running on, no jumping back to its start while it fades out),
  // and once it has faded away it's quietly put back to its first frame, ready for next time
  function leave(el) {
    if (el.tagName !== 'VIDEO') return;
    el.pause();
    clearTimeout(el._rw);
    el._rw = setTimeout(function () { if (!el.classList.contains('on')) { try { if (el.currentTime > .01) el.currentTime = 0; } catch (e) {} } }, 900);
  }
  function show(el) {
    if (el.tagName === 'VIDEO') { hold(el); clearTimeout(el._rw); try { if (el.currentTime > .01) el.currentTime = 0; } catch (e) {} if (live(el)) el.play().catch(function () {}); }
    if (el.classList && el.classList.contains('scene')) {
      clearTimeout(el._off); el._off = 0;
      el.classList.remove('run'); void el.offsetWidth; el.classList.add('run');
      // a scene can start partway into its timeline (data-from, seconds): the part before is played by a clip ahead of it
      var from = +el.getAttribute('data-from') || 0;
      // (only its own animations: the piece's fade-in is a transition and has to run at its normal pace)
      if (from && el.getAnimations) el.getAnimations({ subtree: true }).forEach(function (an) { if (window.CSSTransition && an instanceof CSSTransition) return; try { an.currentTime = (an.currentTime || 0) + from * 1000; } catch (e) {} });
    }
    var col = el.querySelector && el.querySelector('.col');
    if (col) { col.style.animation = 'none'; void col.offsetWidth; col.style.animation = ''; }
    if (el.classList && el.classList.contains('spread')) spread(el);
  }
  // a spread: a document's pages fly in one after another and land in a loose stack, then fan out into a vertical carousel
  // that rolls through them, the page in the middle full size and the ones above and below smaller and dimmer
  function spreadMs(n) { return n * SP.fly + SP.settle + (n - 1) * SP.step + 1100; }
  function spread(el) {
    var pg = [].slice.call(el.children), n = pg.length, tok = (el._tok || 0) + 1;
    el._tok = tok;
    var later = function (ms, f) { setTimeout(function () { if (el._tok === tok) f(); }, ms); };
    pg.forEach(function (im) { im.style.transition = 'none'; im.style.transform = ''; im.style.opacity = ''; im.style.zIndex = ''; });
    void el.offsetWidth;
    pg.forEach(function (im, i) {
      im.style.transition = '';
      later(150 + i * SP.fly, function () {
        im.style.zIndex = i + 1;
        im.style.transform = 'translate(' + ((i * 53) % 7 - 3) + '%, calc(-50% - ' + i * 3 + '%)) rotate(' + ((i * 37) % 9 - 4) + 'deg)';
      });
    });
    var roll = function (c) {
      pg.forEach(function (im, i) {
        var d = i - c, ad = Math.abs(d);
        im.style.zIndex = 50 - ad;
        im.style.opacity = ad > 2 ? 0 : (ad ? .5 : 1);
        im.style.transform = 'translate(0, calc(-50% + ' + d * 104 + '%)) scale(' + (ad ? .82 : 1) + ')';
      });
    };
    for (var c = 0; c < n; c++) later(n * SP.fly + SP.settle + c * SP.step, roll.bind(null, c));
  }
  // a carousel card (.slide): every piece but the incoming one is put, without moving, where it belongs (the old one is
  // about to slide out to the left; the rest wait off to the right), and the dots follow
  function slide(g, from, to) {
    if (!g.classList.contains('slide')) return;
    var kids = [].slice.call(g.children);
    kids.forEach(function (c) { if (c !== from) { c.style.transition = 'none'; c.classList.remove('out'); } });
    void g.offsetWidth;
    kids.forEach(function (c) { if (c !== from) c.style.transition = ''; });
    from.classList.add('out');
    var d = g.parentNode.querySelector('.cdots'), i = kids.indexOf(to);
    if (d) [].forEach.call(d.children, function (e, k) { e.classList.toggle('on', k === i); });
  }
  setInterval(function () {
    if (document.hidden) return;
    manage();
    var t = Date.now();
    document.querySelectorAll('.pcard .pic.gal').forEach(function (g) {
      var on = g.querySelector('.m.on') || g.firstElementChild;
      // a gallery waits until the wall rests on its card, then starts from its first piece. While it waits it rests on its
      // first piece, or on its last if that is a scene (a scene at rest shows its finished frame)
      var first = g.firstElementChild, last = g.lastElementChild;
      // the backdrop takes the incoming piece's colour, so the dip between two pieces is that colour, not a flash of white
      var tint = function (to) { var c = getComputedStyle(to).backgroundColor; if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') g.style.backgroundColor = c; };
      var swap = function (to) { if (to !== on) { slide(g, on, to); on.classList.remove('on'); leave(on); tint(to); to.classList.add('on'); on = to; } };
      if (!live(on)) { g._t = 0; swap(last.classList.contains('scene') ? last : first); return; }
      // the first piece comes in at once (no crossfade), so the finished frame it was resting on never shows through it
      if (!g._t) { g.classList.add('cut'); swap(first); show(first); requestAnimationFrame(function () { requestAnimationFrame(function () { g.classList.remove('cut'); }); }); g._t = t + +(first.getAttribute('data-ms') || 2200); return; }
      if (t < g._t) return;
      var nx = g.classList.contains('one') ? on : (on.nextElementSibling || g.firstElementChild);
      if (nx !== on) { slide(g, on, nx); on.classList.remove('on'); leave(on); tint(nx); nx.classList.add('on'); show(nx); }
      g._t = t + +(nx.getAttribute('data-ms') || 2200);
    });
  }, 200);

  // ---- what's in front
  // every title is built once and stacked in the same spot; switching just crossfades them (no rebuilding, no flicker)
  now.innerHTML = P.map(function (p, i) {
    return '<div class="swap" style="--c:' + p.colour + '" aria-hidden="true"><p class="n"><b>' + pad(i + 1) + '</b> / ' + pad(N) + '</p><h3><i></i>' + esc(p.name) + '</h3><p>' + esc(p.sub || p.kicker) + '</p></div>';
  }).join('');
  var swaps = [].slice.call(now.children);
  var shown = -1;
  function name(i) {
    if (i === shown) return;
    var prev = shown;
    shown = i;
    sec.style.setProperty('--c', P[i].colour);
    swaps.forEach(function (el, k) {
      el.classList.toggle('on', k === i);
      el.classList.toggle('up', k !== i && (prev < 0 ? false : k < i));   // the old one leaves upward when moving on, downward when going back
      el.setAttribute('aria-hidden', k === i ? 'false' : 'true');
    });
    tickBtns.forEach(function (b, k) { b.classList.toggle('on', k === i); });
  }

  // ---- geometry (measured on resize only)
  var G = {};
  function measure() {
    var vw = innerWidth, vh = stage.clientHeight || innerHeight;
    var mob = vw < 761;
    var cw = mob ? Math.min(vw * .74, vh * .5) : Math.min(vw * .27, vh * .52, 440);
    var R = cw * (mob ? 1.7 : 2.15);   // a tight radius: the wall visibly bends away on both sides
    G = { vh: vh, cw: cw, R: R, step: 2 * Math.asin(Math.min(.95, cw * .54 / R)) * 180 / Math.PI,
          navH: nav ? nav.offsetHeight : 64 };
    var per = +(sec.getAttribute('data-per') || 40);   // scroll length per card, in vh
    G.hide = SWIPE && mob ? 62 : 112;   // past this angle a card can't be seen: it isn't drawn at all
    sec.style.setProperty('--reel-len', SWIPE ? '100svh' : (100 + N * (mob ? per * .85 : per)) + 'vh');
    sec.style.setProperty('--nav-h', G.navH + 'px');
    ring.style.setProperty('--R', R + 'px');
    ring.style.setProperty('--cw', cw + 'px');
    G.trackTop = track.getBoundingClientRect().top + scrollY;
    G.trackLen = track.offsetHeight - vh;
    if (pic) rail();
    // a hero taller than the screen sticks by its bottom edge, so all of it is still seen
    if (hero) sec.parentNode.style.setProperty('--hero-top', Math.min(0, innerHeight - hero.offsetHeight) + 'px');
  }

  // ---- scroll
  var cur = 0, target = 0, running = false, nudge = 0;
  var goal = 0, vel = 0, seen = 1, lastT = 0, onTurn = null;   // swipe: the card it's heading for, its speed, how far the sheet has arrived
  function wanted() {
    if (SWIPE) return goal;
    var p = G.trackLen > 0 ? clamp((scrollY - G.trackTop) / G.trackLen, 0, 1) : 0;
    return clamp((p - .04) / .92, 0, 1) * (N - 1);
  }
  var lastQ = -1, dim = hero && hero.querySelector('.hero-dim');
  if (hero && window.CSS && CSS.registerProperty) ['--q', '--hero-q'].forEach(function (n) { try { CSS.registerProperty({ name: n, syntax: '<number>', inherits: false, initialValue: '0' }); } catch (e) {} });
  // the portrait is pinned by css inside a rail (index.html .portrait-rail). the rail's length decides when it lets go:
  // when the sheet's edge has covered it up to just under the glasses. measured on load and resize, never while scrolling
  function rail() {
    var box = pic && pic.parentNode, r = box && box.parentNode, art = pic && pic.querySelector('svg,img');
    if (!art || !r.classList.contains('portrait-rail')) return;
    var b = box.getBoundingClientRect(), a = art.getBoundingClientRect(), h = b.height, H = hero.offsetHeight;
    if (!a.height) return;
    var free = H - (a.top - b.top + a.height * .54), top = Math.max(0, H - h);
    r.style.setProperty('--rail-top', top + 'px');
    r.style.setProperty('--rail', Math.max(h, h + free - top) + 'px');
  }
  if (pic) {
    new MutationObserver(rail).observe(pic, { childList: true, attributes: true, attributeFilter: ['style'] });
    addEventListener('load', rail); rail();
  }
  function apply() {
    var secTop = sec.getBoundingClientRect().top;
    var vh = innerHeight;
    // the hero underneath: shrink and dim as the sheet covers it
    var q = clamp(1 - secTop / vh, 0, 1);
    if (hero && q !== lastQ) {
      lastQ = q;
      // set only on the few things that use it: on <body> it made the browser restyle the whole page on every scroll
      [hero, dim].forEach(function (el) { if (el) el.style.setProperty('--q', q.toFixed(3)); });
      [sec.parentNode, nav, document.querySelector('.nav-bg')].forEach(function (el) { if (el) el.style.setProperty('--hero-q', q.toFixed(3)); });
    }
    // the wall swings in as the sheet arrives
    seen = smooth(.15, 1, q);
    turnCards();
    // the nav goes dark over the sheet
    var r = sec.getBoundingClientRect();
    document.body.classList.toggle('reel-dark', r.top <= G.navH * .6 && r.bottom > G.navH);
    // the nav takes the hero's blue while the hero is what's under it
    if (hero) document.body.classList.toggle('on-hero', r.top > G.navH * .6 && hero.getBoundingClientRect().bottom > G.navH);
  }
  // only the wall itself, so a swipe doesn't re-measure the whole page on every frame
  function turnCards() {
    var e = seen;
    var f = cur - (1 - e) * 2.2 + nudge;   // nudge: the little turn-and-back the build page gives on arrival
    ring.style.setProperty('--spin', '0deg');
    for (var i = 0; i < N; i++) {
      var a = (i - f) * G.step, aa = Math.abs(a);
      var c = cards[i];
      if (aa > G.hide) { if (c.style.visibility !== 'hidden') c.style.visibility = 'hidden'; continue; }
      if (c.style.visibility) c.style.visibility = '';
      c.style.setProperty('--a', a.toFixed(2) + 'deg');
      c.style.setProperty('--d', Math.min(.78, Math.pow(aa / 100, 1.3) * .9 + (1 - e) * .4).toFixed(3));
      c.style.zIndex = String(200 - Math.round(aa));
    }
    // switch the title only once the next card is clearly in front, so it can't flip back and forth at the halfway point
    if (shown < 0 || Math.abs(cur - shown) > (SWIPE ? .54 : .62)) name(clamp(Math.round(cur), 0, N - 1));
    if (onTurn) onTurn();
    pull();
  }
  // swipe: exactly under the finger while it's down; let go and a spring (no overshoot) carries its speed to the next card
  function swipeTick(t) {
    var dt = Math.min(.034, Math.max(.001, (t - (lastT || t - 16)) / 1000)); lastT = t;
    if (drag && drag.live) { cur = drag.pos; turnCards(); running = false; return; }
    var K = 13, d = cur - goal, b = vel + K * d, ex = Math.exp(-K * dt);
    cur = goal + (d + b * dt) * ex; vel = (vel - K * b * dt) * ex;
    if (Math.abs(cur - goal) < .0015 && Math.abs(vel) < .02) { cur = goal; vel = 0; running = false; lastT = 0; }
    turnCards();
    if (running) requestAnimationFrame(swipeTick);
  }
  var drag = null;
  // a short pull is enough to turn the wall (NUDGE of a card: about a quarter on phones, a sixth when scrolling); less than that and it goes back. the arrow on that side fills up
  // as you pull, and when it's full, letting go turns to the next card
  var NUDGE = SWIPE ? .26 : .17, rest = 0, going = false, pullEls = null;
  function past(w, from) { var d = w - from, n = Math.abs(d) < 1 ? NUDGE : .35; return clamp(Math.abs(d) < NUDGE ? from : d > 0 ? Math.ceil(w - n) : Math.floor(w + n), 0, N - 1); }
  function pull() {
    if (!pullEls) return;
    var d = SWIPE ? (drag && drag.live ? cur - Math.round(drag.from) : 0) : going ? 0 : wanted() - rest;
    var p = clamp(Math.abs(d) / NUDGE, 0, 1); if (p < .06) p = 0;
    pullEls.forEach(function (el, k) { var v = (k ? d > 0 : d < 0) ? p : 0; el.style.setProperty('--pull', v.toFixed(2)); el.classList.toggle('full', v === 1); });
  }
  function tick() {
    target = wanted();
    var gap = target - cur;
    cur = Math.abs(gap) < .002 ? target : cur + gap * .16;
    apply();
    if (cur !== target) requestAnimationFrame(tick); else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(SWIPE ? swipeTick : tick); } }
  function scrollToCard(i, instant) {
    if (SWIPE) { goal = i; if (instant) { cur = i; vel = 0; } kick(); return; }
    var y = G.trackTop + (.04 + .92 * (i / (N - 1))) * G.trackLen;
    scrollTo({ top: y, behavior: instant ? 'instant' : 'smooth' });
  }

  if (!REDUCE) {
    if (SWIPE) {
      var due = false;
      addEventListener('scroll', function () { if (!due) { due = true; requestAnimationFrame(function () { due = false; apply(); }); } }, { passive: true });
    } else addEventListener('scroll', kick, { passive: true });
    var rt;
    addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); cur = target = wanted(); apply(); }, 120); });
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); if (SWIPE) apply(); else kick(); }).observe(document.body);
    measure();
    // built.html#ui-ux (or any group's slug) starts on that group's first card
    var fromHash = function () { var h = location.hash.slice(1); for (var k = 0; k < N; k++) if (P[k].slug && P[k].slug === h) return k; return -1; };
    if (fromHash() >= 0) scrollToCard(fromHash(), true);
    addEventListener('hashchange', function () { var k = fromHash(); if (k >= 0) scrollToCard(k); });
    cur = target = wanted();
    apply();
    // keyboard: focusing a card turns it to the front
    cards.forEach(function (c, i) { c.addEventListener('focus', function () { if (Math.round(cur) !== i) scrollToCard(i); }); });
  } else {
    name(0);
    cards.forEach(function (c, i) { c.addEventListener('focus', function () { name(i); }); c.addEventListener('pointerenter', function () { name(i); }); });
  }
  tickBtns.forEach(function (b, i) { b.addEventListener('click', function () { if (!scrubbed) scrollToCard(i); }); });
  // press on the ticks and drag sideways to scrub through the cards
  var scrubbing = false, scrubbed = false, scrubAt = -1;
  function tickAt(x) {
    var best = 0, bd = 1e9;
    tickBtns.forEach(function (b, k) { var r = b.getBoundingClientRect(), d = Math.abs(x - (r.left + r.width / 2)); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  function scrubTo(x) {
    var i = tickAt(x);
    if (i === scrubAt) return;
    scrubAt = i;
    tickBtns.forEach(function (b, k) { b.classList.toggle('hot', k === i); });
    if (REDUCE) { name(i); cards[i].scrollIntoView({ inline: 'center', block: 'nearest' }); }
    else scrollToCard(i, true);   // jump the scroll; the wall's own easing makes the turn smooth
  }
  ticks.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    scrubbing = true; scrubbed = false; scrubAt = -1;
    ticks.setPointerCapture(e.pointerId);
    ticks.classList.add('scrub');
    e.preventDefault();
    scrubTo(e.clientX);
  });
  ticks.addEventListener('pointermove', function (e) {
    if (!scrubbing) return;
    scrubbed = true;
    scrubTo(e.clientX);
  });
  function endScrub() {
    if (!scrubbing) return;
    scrubbing = false;
    ticks.classList.remove('scrub');
    tickBtns.forEach(function (b) { b.classList.remove('hot'); });
    setTimeout(function () { scrubbed = false; }, 0);
  }
  ticks.addEventListener('pointerup', endScrub);
  ticks.addEventListener('pointercancel', endScrub);

  // ---- turning it like a carousel, not only by scrolling down
  // a sideways swipe, a drag on the wall and the arrow keys/buttons all turn it. They move the page's scroll, so the
  // ticks, the title and the scroll position never disagree. When scrolling stops, it settles on the nearest card.
  if (!REDUCE) {
    var inWall = function () { var r = sec.getBoundingClientRect(); return r.top <= 2 && r.bottom >= innerHeight - 2; };
    var perCard = function () { return .92 * G.trackLen / (N - 1); };   // scroll distance from one card to the next
    var near = function () { return clamp(Math.round(wanted()), 0, N - 1); };
    // (not called step: that name is the case view's prev/next further down, and a var here would overwrite it)
    var turn = function (d) { scrollToCard(clamp(near() + d, 0, N - 1)); };

    // the arrows at the sides
    var arrows = document.createElement('div');
    arrows.className = 'reel-arrows';
    arrows.innerHTML = '<button type="button" class="reel-arrow prev" aria-label="previous project"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<button type="button" class="reel-arrow next" aria-label="next project"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>';
    stage.appendChild(arrows);
    var prevB = arrows.querySelector('.prev'), nextB = arrows.querySelector('.next');
    pullEls = [prevB, nextB];
    prevB.addEventListener('click', function () { turn(-1); });
    nextB.addEventListener('click', function () { turn(1); });
    var ends = function () { var k = SWIPE ? goal : Math.round(cur); prevB.disabled = k <= 0; nextB.disabled = k >= N - 1; };
    if (SWIPE) onTurn = ends; else addEventListener('scroll', ends, { passive: true });
    ends();

    // a sideways swipe on a trackpad (or shift + wheel)
    stage.addEventListener('wheel', function (e) {
      if (openI >= 0 || !inWall()) return;
      var dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
      if (Math.abs(dx) > Math.abs(e.deltaY) || (e.shiftKey && dx)) { e.preventDefault(); scrollBy(0, dx * 1.2); }
    }, { passive: false });

    // drag the wall sideways with the mouse or a finger (vertical finger moves still scroll the page)
    var dragged = false;
    stage.addEventListener('pointerdown', function (e) {
      if (e.button || openI >= 0 || e.target.closest('.reel-ticks, .reel-arrows')) return;
      if (SWIPE && drag) return;   // a second finger: not ours
      drag = { x: e.clientX, y: e.clientY, top: scrollY, id: e.pointerId, live: false, vx: 0, lx: e.clientX, lt: performance.now() };
      dragged = false;
    });
    addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.live) {
        if (Math.abs(dx) < 8) return;
        if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }   // a vertical move: leave it to the page
        drag.live = true; dragged = true; sec.classList.add('dragging');
        if (SWIPE) { drag.x = drag.lx = e.clientX; drag.from = drag.pos = cur; drag.lt = performance.now(); }   // start from where it is, with no jump
        try { stage.setPointerCapture(e.pointerId); } catch (x) {}
      }
      var now = performance.now(), dt = Math.max(1, now - drag.lt);
      drag.vx = drag.vx * .7 + ((e.clientX - drag.lx) / dt) * .3; drag.lx = e.clientX; drag.lt = now;
      if (SWIPE) {
        var at = drag.from - (e.clientX - drag.x) / (G.cw * 1.02);
        drag.pos = at < 0 ? at * .3 : at > N - 1 ? N - 1 + (at - N + 1) * .3 : at;   // past the ends it resists
        kick(); return;
      }
      // one card's width of drag turns the wall by one card
      scrollTo({ top: drag.top - dx / (G.cw * 1.05) * perCard(), behavior: 'instant' });
    });
    var endDrag = function () {
      if (!drag) return;
      var d = drag; drag = null; sec.classList.remove('dragging');
      if (!d.live) return;
      if (SWIPE) {
        // a flick goes on to the next card in that direction, however short; a slow drag only has to pass NUDGE
        var v = performance.now() - d.lt > 90 ? 0 : -d.vx, flick = Math.abs(v) > .25;
        goal = clamp(flick ? (v > 0 ? Math.floor(cur) + 1 : Math.ceil(cur) - 1) : past(cur, Math.round(d.from)), 0, N - 1);
        vel = clamp(v * 1000 / G.cw, -9, 9); lastT = 0; running = false; kick(); return;
      }
      // a flick carries on to the next card in that direction
      var k = wanted() - clamp(d.vx * 1.6, -1.4, 1.4);
      rest = past(k, rest); going = true; scrollToCard(rest);
    };
    addEventListener('pointerup', endDrag);
    addEventListener('pointercancel', endDrag);
    // once a swipe is sideways the page holds still under it
    if (SWIPE) stage.addEventListener('touchmove', function (e) { if (drag && drag.live && e.cancelable) e.preventDefault(); }, { passive: false });
    // a drag is not a click: don't open the card it ended on
    ring.addEventListener('click', function (e) { if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; } }, true);

    // ← and → turn it while it's on screen
    addEventListener('keydown', function (e) {
      if (openI >= 0 || !inWall() || e.altKey || e.metaKey || e.ctrlKey || /input|textarea|select/i.test((e.target.tagName || ''))) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); }
    });

    // when the scrolling stops, carry on to the next card in the direction it was going (or back, if it barely moved)
    var st;
    if (!SWIPE) ['wheel', 'pointerdown', 'keydown'].forEach(function (n) { addEventListener(n, function () { going = false; }, { passive: true }); });
    if (!SWIPE) addEventListener('scroll', function () {
      clearTimeout(st);
      if (!inWall()) { rest = near(); going = false; }
      st = setTimeout(function () {
        if (drag || scrubbing || openI >= 0 || !inWall()) return;
        var w = wanted(), k = going ? rest : past(w, rest);
        rest = k; going = Math.abs(w - k) > .03;
        if (going) scrollToCard(k);
        pull();
      }, 130);
    }, { passive: true });

    // the build page gives the wall a small turn and back on arrival, so it's clear it moves sideways
    if (sec.classList.contains('flat')) {
      setTimeout(function () {
        if (drag || cur > .3 || openI >= 0) return;
        var t0 = performance.now(), D = 1300;
        (function go(t) {
          var u = Math.min(1, (t - t0) / D);
          nudge = Math.sin(u * Math.PI) * .42 * (1 - u * .3);
          apply();
          if (u < 1) requestAnimationFrame(go); else { nudge = 0; apply(); }
        })(t0);
      }, 900);
    }
  }

  // ---- the case view
  var box = document.createElement('div');
  box.className = 'case';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 'case-title');
  box.innerHTML =
    '<div class="case-bg"></div>' +
    '<div class="case-panel">' +
      '<button class="case-btn case-x" type="button" aria-label="close">✕</button>' +
      '<div class="case-art"><div class="rc-big"></div></div>' +
      '<div class="case-info">' +
        '<p class="case-k"><i></i><span></span></p>' +
        '<h2 id="case-title"></h2>' +
        '<p class="case-sub"></p>' +
        '<p class="case-text"></p>' +
        '<div class="case-extra"></div>' +
        '<div class="case-foot"><a class="case-go" href="#"></a><div class="case-nav">' +
          '<button class="case-btn" type="button" data-d="-1" aria-label="previous project">←</button>' +
          '<button class="case-btn" type="button" data-d="1" aria-label="next project">→</button></div></div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(box);
  var big = box.querySelector('.rc-big'), panel = box.querySelector('.case-panel');
  var openI = -1, opener = null, busy = false;

  function fill(i) { fillCard(i); fillInfo(i); }
  function fillCard(i) {
    big.innerHTML = cardHtml(P[i]);
    big.querySelectorAll('img').forEach(function (im) { im.loading = 'eager'; });
    fitStrips(big); backAll(big);
  }
  function fillInfo(i) {
    var p = P[i];
    box.style.setProperty('--c', p.colour);
    box.querySelector('.case-k span').textContent = 'case ' + pad(i + 1) + ' / ' + pad(N) + ' · ' + p.kicker;
    box.querySelector('h2').textContent = p.name;
    box.querySelector('.case-sub').textContent = p.sub || '';
    box.querySelector('.case-text').textContent = p.text || '';
    var x = '';
    if (p.points && p.points.length) x += '<ul class="case-points">' + p.points.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>';
    if (p.stats && p.stats.length) x += '<div class="case-stats">' + p.stats.map(function (s) { return '<div><b>' + esc(s.v) + '</b><span>' + esc(s.k) + '</span></div>'; }).join('') + '</div>';
    if (p.rows && p.rows.length) x += '<dl class="case-rows">' + p.rows.map(function (r) {
      var name = r[2] ? '<a href="' + esc(r[2]) + '" target="_blank" rel="noopener">' + esc(r[0]) + '</a>' : esc(r[0]);
      return '<div' + (r[2] ? ' class="link"' : '') + '><dt>' + name + '</dt><dd>' + esc(r[1]) + '</dd></div>';
    }).join('') + '</dl>';
    box.querySelector('.case-extra').innerHTML = x;
    var go = box.querySelector('.case-go');
    go.hidden = !p.href;
    go.href = p.href || '#';
    if (/^https?:/.test(p.href || '')) { go.target = '_blank'; go.rel = 'noopener'; } else { go.removeAttribute('target'); go.removeAttribute('rel'); }
    go.textContent = p.cta || 'full case study';
    // a case study that isn't ready: the button stays, greyed, saying so
    go.classList.toggle('soon', !!p.soon);
    if (p.soon) { go.hidden = false; go.removeAttribute('href'); go.removeAttribute('target'); go.setAttribute('aria-disabled', 'true'); go.textContent = 'coming soon'; }
    else go.removeAttribute('aria-disabled');
  }

  // ---- the picture card wobbles: a springy 3D tilt that settles into place (the text beside it stays still)
  var art = box.querySelector('.case-art');
  var FINE = matchMedia('(pointer: fine)').matches;
  var W = { rx: 0, ry: 0, rz: 0, s: 1, vrx: 0, vry: 0, vrz: 0, vs: 0, trx: 0, try_: 0, trz: 0, ts: 1, run: false, hold: 0, last: 0 };
  function wobbleDraw() { art.style.transform = 'perspective(1300px) rotateX(' + W.rx.toFixed(2) + 'deg) rotateY(' + W.ry.toFixed(2) + 'deg) rotateZ(' + W.rz.toFixed(2) + 'deg) scale(' + W.s.toFixed(4) + ')'; }
  function wobbleFrame(t) {
    var dt = Math.min(.05, (t - (W.last || t)) / 1000); W.last = t;
    if (t < W.hold) { wobbleDraw(); requestAnimationFrame(wobbleFrame); return; }
    var K = 170, C = 10.5, n = 4, h = dt / n, k;
    for (k = 0; k < n; k++) {
      W.vrx += (-K * (W.rx - W.trx) - C * W.vrx) * h; W.rx += W.vrx * h;
      W.vry += (-K * (W.ry - W.try_) - C * W.vry) * h; W.ry += W.vry * h;
      W.vrz += (-K * (W.rz - W.trz) - C * W.vrz) * h; W.rz += W.vrz * h;
      W.vs += (-K * 1.4 * (W.s - W.ts) - C * W.vs) * h; W.s += W.vs * h;
    }
    wobbleDraw();
    var still = Math.abs(W.rx - W.trx) + Math.abs(W.ry - W.try_) + Math.abs(W.rz - W.trz) + Math.abs(W.s - W.ts) * 50 < .02 &&
      Math.abs(W.vrx) + Math.abs(W.vry) + Math.abs(W.vrz) + Math.abs(W.vs) * 50 < .05;
    if (still && !W.trx && !W.try_ && !W.trz && W.ts === 1) { art.style.transform = ''; W.run = false; return; }
    if (still) { W.run = false; return; }
    requestAnimationFrame(wobbleFrame);
  }
  function wobbleGo() { if (REDUCE) return; wobbleDraw(); if (W.run) return; W.run = true; W.last = 0; requestAnimationFrame(wobbleFrame); }
  function wobbleReset() { W.rx = W.ry = W.rz = W.vrx = W.vry = W.vrz = W.vs = W.trx = W.try_ = W.trz = 0; W.s = W.ts = 1; W.hold = 0; art.style.transform = ''; }
  // leans toward the pointer while it's over the card itself (not the text beside it), and springs back flat when it leaves
  big.addEventListener('pointermove', function (e) {
    if (!FINE || REDUCE || openI < 0 || busy) return;
    var r = big.getBoundingClientRect(); if (!r.width) return;
    var x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
    var y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
    W.try_ = x * 8; W.trx = -y * 6; wobbleGo();
  });
  big.addEventListener('pointerleave', function () { W.trx = W.try_ = 0; wobbleGo(); });

  // FLIP: animate `el` from rect `from` to where it is now
  function flyFrom(el, from, ms) {
    var to = el.getBoundingClientRect();
    if (!from || !to.width) return Promise.resolve();
    var dx = from.left - to.left, dy = from.top - to.top, s = from.width / to.width;
    return el.animate([
      { transformOrigin: '0 0', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')' },
      { transformOrigin: '0 0', transform: 'none' }
    ], { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished.catch(function () {});
  }
  function flyTo(el, to, ms) {
    var from = el.getBoundingClientRect();
    if (!to || !from.width) return Promise.resolve();
    var dx = to.left - from.left, dy = to.top - from.top, s = to.width / from.width;
    return el.animate([
      { transformOrigin: '0 0', transform: 'none' },
      { transformOrigin: '0 0', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')' }
    ], { duration: ms, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished.catch(function () {});
  }

  function open(i, el) {
    if (busy || openI >= 0) return;
    busy = true; openI = i; opener = el;
    fill(i);
    var from = el.getBoundingClientRect();
    box.classList.add('open');
    el.style.visibility = 'hidden';
    void box.offsetWidth;
    big.style.setProperty('--w', big.offsetWidth + 'px');
    fitStrips(big);   // now it has a size, check whether its name needs to scroll
    box.classList.add('show');
    var done = REDUCE ? Promise.resolve() : flyFrom(big, from, 700);
    if (!REDUCE) {
      // it flies in turned and tipped, then springs flat and wobbles into place
      wobbleReset(); W.ry = 24; W.rx = -9; W.rz = -3; W.s = .97; W.vry = -40;
      W.hold = performance.now() + 330; wobbleGo();
    }
    done.then(function () { busy = false; box.querySelector('.case-x').focus({ preventScroll: true }); });
  }

  function close() {
    if (busy || openI < 0) return;
    busy = true;
    var i = openI, el = cards[i];
    // bring that card to the front of the wall underneath, then fly back into it
    if (!REDUCE) { scrollToCard(i, true); cur = target = wanted(); apply(); }
    if (opener && opener !== el) opener.style.visibility = '';
    el.style.visibility = 'hidden';
    W.run = false; wobbleReset();
    var to = el.getBoundingClientRect();
    box.classList.remove('show');
    var done = REDUCE ? Promise.resolve() : flyTo(big, to, 520);
    done.then(function () {
      box.classList.remove('open');
      big.getAnimations().forEach(function (a) { a.cancel(); });
      el.style.visibility = '';
      openI = -1; busy = false;
      el.focus({ preventScroll: true });
    });
  }

  // prev / next: the cards swipe across (the old one out, the new one in) and the text swaps in step
  function step(d) {
    if (busy || openI < 0) return;
    busy = true;
    var ms0 = REDUCE ? 1 : 560;
    var i = (openI + d + N) % N;
    if (opener) opener.style.visibility = '';
    opener = cards[i];
    opener.style.visibility = 'hidden';
    openI = i;
    var info = box.querySelector('.case-info');
    if (!REDUCE) { W.hold = performance.now() + ms0 * .62; W.vry += 150 * d; W.vrz += 26 * d; W.vs -= .25; wobbleGo(); }
    var oldHtml = big.innerHTML;
    fillCard(i);
    var incoming = big.firstElementChild;
    big.insertAdjacentHTML('beforeend', oldHtml);
    var outgoing = big.lastElementChild;
    outgoing.classList.add('out');
    art.classList.add('stepping');
    var ease = 'cubic-bezier(.65,0,.25,1)', ms = REDUCE ? 1 : 560;
    var a1 = outgoing.animate([{ transform: 'none' }, { transform: 'translateX(' + (-118 * d) + '%) rotate(' + (-4 * d) + 'deg)' }], { duration: ms, easing: ease, fill: 'forwards' });
    incoming.animate([{ transform: 'translateX(' + (118 * d) + '%) rotate(' + (4 * d) + 'deg)' }, { transform: 'none' }], { duration: ms, easing: ease });
    // the text slides out and back in the same direction, at the same time
    info.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(' + (-28 * d) + 'px)' }], { duration: REDUCE ? 1 : 200, easing: 'ease-in', fill: 'forwards' }).finished.then(function () {
      fillInfo(i);
      info.getAnimations().forEach(function (an) { an.cancel(); });
      info.animate([{ opacity: 0, transform: 'translateX(' + (28 * d) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: REDUCE ? 1 : 360, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
    a1.finished.then(function () {
      outgoing.remove();
      art.classList.remove('stepping');
      busy = false;
    });
  }

  // no page scrolling under the case view (hiding the scrollbar instead would unpin the wall)
  function block(e) {
    var pn = e.target.closest && e.target.closest('.case-panel');
    if (pn && pn.scrollHeight > pn.clientHeight + 1) return;   // the phone layout scrolls inside the panel
    e.preventDefault();
  }
  box.addEventListener('wheel', block, { passive: false });
  box.addEventListener('touchmove', block, { passive: false });
  addEventListener('keydown', function (e) {
    if (openI >= 0 && /^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| )$/.test(e.key) && !/^(A|BUTTON)$/.test(e.target.tagName)) e.preventDefault();
  });

  cards.forEach(function (c, i) { c.addEventListener('click', function () { open(i, c); }); });
  box.querySelector('.case-x').addEventListener('click', close);
  box.querySelector('.case-bg').addEventListener('click', close);
  panel.addEventListener('click', function (e) { if (e.target === panel) close(); });
  box.querySelectorAll('.case-nav .case-btn').forEach(function (b) { b.addEventListener('click', function () { step(+b.dataset.d); }); });
  addEventListener('keydown', function (e) {
    if (openI < 0) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'Tab') {   // keep focus inside the case view
      var f = [].slice.call(box.querySelectorAll('button,a[href]'));
      var k = f.indexOf(document.activeElement);
      if (e.shiftKey && k <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && k === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });

  window.Reel = { open: function (i) { open(i, cards[i]); }, close: close, toCard: scrollToCard };
})();

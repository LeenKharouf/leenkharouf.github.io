// card scenes: short looping pieces of a product's interface, built in HTML/SVG and animated in CSS (css/scenes.css).
// js/reel.js puts SCENES[name] inside a card for a media item { scene: name }. Everything is sized from the card
// (container units), centred, and runs on one timeline per scene (--T) that loops. Load before js/reel.js.
(function () {
  var S = window.SCENES = {};
  function d(s, more) { return ' style="--d:' + s + 's' + (more ? ';' + more : '') + '"'; }
  function r2(n) { return Math.round(n * 100) / 100; }

  // ---------------- otto: the model being built, then the result (otto's own logo intro plays before it, as a clip)
  var THINK = '<svg class="o-think" viewBox="-8 -8 116 120" aria-hidden="true">' +
    '<circle cx="50" cy="46" r="35.25" class="o-faint"/>' +
    '<circle cx="50" cy="46" r="35.25" class="o-arc" stroke-dasharray="62 160"/>' +
    '<circle cx="56" cy="41" r="8.5" class="o-fill"/>' +
    '<circle cx="27" cy="99.28" r="3.32" class="o-fill o-dot"/><circle cx="43" cy="99.28" r="3.32" class="o-fill o-dot"/><circle cx="59" cy="99.28" r="3.32" class="o-fill o-dot"/>' +
    '</svg>';
  var steps = ['Data preparation', 'Model training', 'Evaluation', 'Documentation'].map(function (t, i) {
    var a = 4.9 + i * 1.15, b = a + 1;
    return '<li style="--a:' + r2(a) + 's;--b:' + r2(b) + 's;--c:' + r2(b + .15) + 's"><svg viewBox="-3 -3 30 30" aria-hidden="true">' +
      '<circle class="o-ring" cx="12" cy="12" r="10.5"/><circle class="o-done" cx="12" cy="12" r="11.7"/>' +
      '<path class="o-tick" pathLength="1" d="M7.2 12.4l3.3 3.3 6.4-6.6"/></svg><span>' + t + '</span></li>';
  }).join('');
  var FOUND = '<svg class="o-found" viewBox="-8 -8 116 120" aria-hidden="true">' +
    '<circle class="o-halo pp" cx="50" cy="46" r="43"' + d(10.25) + '/>' +
    '<circle cx="50" cy="46" r="35.25" class="o-line"/>' +
    '<circle cx="46" cy="49" r="12" class="o-fill pp"' + d(10.05) + '/>' +
    '<path class="dr o-smile" pathLength="1" d="M32.99 98.38q17.01 8.63 34.02 0"' + d(10.35) + '/>' +
    '</svg>';
  var dots = '';
  for (var i = 0; i < 100; i++) dots += i < 9 ? '<i class="on"' + d(r2(11 + i * .07)) + '></i>' : '<i></i>';
  S.otto = '<div class="L lb">' + THINK + '<ol class="o-steps">' + steps + '</ol></div>' +
    '<div class="L lc poster">' + FOUND +
      '<p class="o-big in"' + d(10.2) + '><b' + d(10.3) + '></b><span>of every 100 patients</span></p>' +
      '<div class="o-dots in"' + d(10.6) + '>' + dots + '</div>' +
      '<p class="o-tri in"' + d(11.9) + '><span>TRIPOD</span>21 of 22 met</p>' +
    '</div>';

  // ---------------- fertai (after fertai's own logo pour, a clip): a run down the homepage to log in, the login, a patient's timeline, embryos compared
  var LETTERS = [
    ['translate(399 349) scale(0.36 -0.36)', 'M121.5 0V535.25Q121.5 592.5 146.875 637.125Q172.25 681.75 218.125 707.625Q264 733.5 325.5 733.5Q372.5 733.5 406.625 717.75Q440.75 702 468.25 673.5L384.75 590Q374 601 360.75 607.125Q347.5 613.25 328 613.25Q292.25 613.25 272.625 593.625Q253 574 253 538.25V0ZM10.25 368V483H395.5V368Z'],
    ['translate(550 349) scale(0.36 -0.36) translate(0 10.281) scale(1 0.97917)', 'M288.75 -10.5Q213.25 -10.5 153.875 22.0Q94.5 54.5 60.25 111.875Q26 169.25 26 241.5Q26 313.5 59.625 370.375Q93.25 427.25 151.125 460.375Q209 493.5 280.25 493.5Q349.75 493.5 403.125 462.375Q456.5 431.25 487.0 376.75Q517.5 322.25 517.5 252.5Q517.5 239.75 516.0 226.25Q514.5 212.75 511 196L104.5 195.25V292.75L450 293.5L396.5 253.25Q395 296.25 381.375 325.125Q367.75 354 342.375 369.25Q317 384.5 279.75 384.5Q240.75 384.5 212.0 367.25Q183.25 350 167.625 318.625Q152 287.25 152 243.5Q152 199.5 168.625 167.125Q185.25 134.75 216.0 117.375Q246.75 100 288 100Q324.5 100 354.75 112.625Q385 125.25 407 150.25L484 72.75Q448.5 31.5 398.0 10.5Q347.5 -10.5 288.75 -10.5Z'],
    ['translate(736.5 349) scale(0.36 -0.36)', 'M57.5 0V483H189V0ZM189 266.75 137.75 301.25Q147.25 389.5 190.24846625766872 441.25Q233.24693251533742 493 313.75 493Q349.25 493 377.125 481.25Q405 469.5 427.5 444L346 349.5Q334.5 362 319.09722222222223 367.875Q303.69444444444446 373.75 283.5 373.75Q241.5 373.75 215.25 347.562893081761Q189 321.37578616352204 189 266.75Z'],
    ['translate(906.4 349) scale(0.36 -0.36)', 'M128.5 0V683.5H260V0ZM16 368V483H372.5V368Z'],
    ['translate(1041.2 349) scale(0.36 -0.36) translate(0 9.801) scale(1 0.98012)', 'M259.5 -10Q193.5 -10 140.875 23.0Q88.25 56 57.875 112.75Q27.5 169.5 27.5 240.75Q27.5 312.75 57.875 369.625Q88.25 426.5 140.875 459.75Q193.5 493 259.5 493Q311.5 493 352.5 471.75Q393.5 450.5 418.375 413.25Q443.25 376 445 328.5V154.5Q443.25 107 418.75 69.75Q394.25 32.5 352.875 11.25Q311.5 -10 259.5 -10ZM284 111Q339 111 372.75 147.625Q406.5 184.25 406.5 241.5Q406.5 280 391.25 309.375Q376 338.75 348.5 355.375Q321 372 284.25 372Q248.25 372 220.75 355.375Q193.25 338.75 177.375 309.25Q161.5 279.75 161.5 241.5Q161.5 203.25 177.25 173.75Q193 144.25 220.625 127.625Q248.25 111 284 111ZM399.75 0V129.75L420.75 247.5L399.75 364.25V483H530V0Z'],
    ['translate(1248.4 349) scale(0.36 -0.36)', 'M57.5 0V483H189V0Z']
  ];
  var BLOB = 'M75,110 C120,60 250,62 320,75 C390,90 420,150 450,215 C480,280 480,330 455,370 C420,425 340,475 265,478 C200,480 140,440 90,400 C40,360 18,310 22,250 C26,190 45,145 75,110 Z';
  var DOT = 'M270,285 C290,270 330,272 345,275 C365,280 375,300 390,322 C405,345 395,370 370,385 C345,402 325,410 300,395 C270,380 250,370 250,335 C250,305 255,295 270,285 Z';
  var RIM = 'M105,85 C150,40 260,32 330,45 C400,58 440,110 470,170 C500,230 515,280 500,330 C485,380 420,420 360,440 C300,460 240,445 190,410 C130,370 65,330 55,270 C45,210 70,130 105,85 Z';
  // the lockup; t0 set = it builds itself from that moment, otherwise it just sits there
  function lockup(cls, t0, lettersOnly) {
    var an = t0 != null;
    var mark = lettersOnly ? '' : '<g transform="translate(-12.73 66.4) scale(0.5911)">' +
      '<path' + (an ? ' class="pp"' + d(t0) : '') + ' d="' + BLOB + '" fill="#5A78C8"/>' +
      '<path' + (an ? ' class="pp"' + d(r2(t0 + .4)) : '') + ' d="' + DOT + '" fill="#FFB547"/>' +
      '<path' + (an ? ' class="dr" pathLength="1"' + d(r2(t0 + .15)) : '') + ' d="' + RIM + '" fill="none" stroke="#1E2A6E" stroke-width="16" stroke-linejoin="round"/></g>';
    var lt = LETTERS.map(function (L, j) {
      return '<g' + (an ? ' class="rise"' + d(r2(t0 + .6 + j * .07)) : '') + '><path transform="' + L[0] + '" d="' + L[1] + '" fill="#1E2A6E"/></g>';
    }).join('');
    var vb = lettersOnly ? '380 70 950 290' : '-24 64 1366 300';
    return '<svg class="' + cls + '" viewBox="' + vb + '" aria-hidden="true">' + mark + lt +
      '<circle' + (an ? ' class="drop"' + d(r2(t0 + 1.15)) : '') + ' cx="1292.9" cy="120" r="26.5" fill="#1E2A6E"/></svg>';
  }
  function typed(str, t0, step) {
    return str.split('').map(function (c, j) { return '<i' + d(r2(t0 + j * step)) + '>' + c + '</i>'; }).join('');
  }
  var homeRows = ['E1', 'E2', 'E3', 'E4', 'E5'].map(function (e) {
    return '<li><i></i><b>' + e + '</b><span>Not graded</span><span>Pending</span></li>';
  }).join('');
  var rankRows = ['E1', 'E2', 'E3', 'E4'].map(function (e) { return '<li><i></i><b>' + e + '</b></li>'; }).join('');

  // Patient Demo 4's timeline, from the prototype (hpi of each key milestone: t2, t4, t8, tM, tB, tEB)
  var TL = [
    ['D-1', 'Hatched blastocyst', [26.1, 37.6, 54.9, 86.5, 106.4, 115], 1],
    ['D-2', 'Expanded blastocyst', [26.8, 38.8, 56.9, 87.3, 106.4, 117], 2],
    ['D-3', 'Blastocyst', [27.4, 39.6, 58.3, 90.2, 109.8], 3],
    ['D-4', 'Blastocyst', [24.9, 35.8, 50.5, 76.5, 92.2], 4]
  ];
  var rows = TL.map(function (r, j) {
    var t0 = 12.25 + j * .22, last = r[2][r[2].length - 1], grow = 1.6;
    return '<li><div class="f-rl"><b>' + r[0] + '</b><span>' + r[1] + '</span><em class="in"' + d(14.7 + j * .08) + '>' + r[3] + '</em></div>' +
      '<div class="f-track"><s class="grow"' + d(r2(t0), 'width:' + r2(last / 120 * 100) + '%') + '></s>' +
      r[2].map(function (h) { return '<u class="pp"' + d(r2(t0 + h / last * grow), 'left:' + r2(h / 120 * 100) + '%') + '></u>'; }).join('') +
      '</div></li>';
  }).join('');
  // three embryos from one cycle, side by side, played through their time-lapse together (synthetic frames, 22 to a strip)
  var EMB = [['D-1', 'Hatched blastocyst', 21, 1], ['D-2', 'Expanded blastocyst', 19, 2], ['D-3', 'Blastocyst', 16, 3]];
  var embs = EMB.map(function (e, j) {
    return '<figure class="in"' + d(r2(15.95 + j * .1)) + '><b>' + e[0] + '</b><span class="f-well"><i class="scrub"' + d(16.5, '--kn:' + e[2]) + '></i></span>' +
      '<figcaption>' + e[1] + '</figcaption><em class="pp' + (e[3] === 1 ? ' top' : '') + '"' + d(r2(19 + j * .08)) + '>' + e[3] + '</em></figure>';
  }).join('');

  S.fertai =
    '<div class="L fb"><div class="f-bar">' + lockup('f-mini') + '<span class="f-pill">Log in</span></div>' +
      '<div class="f-page">' +
        '<section class="f-hero">' + lockup('f-word', null, true) + '<p>A second pair of eyes<br>for your embryology lab.</p></section>' +
        '<section class="f-sec"><h4>Your assessment</h4><p>Gardner grades and PGT-A results come from you. FertAI uses them as evidence and never predicts them.</p><ul class="f-rows">' + homeRows + '</ul></section>' +
        '<section class="f-sec f-dark"><h4>The ranking</h4><p>With your grades and PGT-A results in, FertAI ranks the cohort and explains why.</p><ul class="f-ranks">' + rankRows + '</ul></section>' +
      '</div></div>' +
    '<div class="L fc">' + lockup('f-mini') +
      '<div class="f-card"><h5>Log in</h5><p>Use your lab account.</p>' +
        '<label>Email</label><span class="f-field f1">' + typed('demo@fertai.lab', 8.15, .065) + '<q></q></span>' +
        '<label>Password<small>Forgot password?</small></label><span class="f-field f2">' + typed('••••••', 9.45, .1) + '<q></q></span>' +
        '<span class="f-btn">Log in</span></div>' +
      '<p class="f-foot">Research prototype. Decision support only.</p></div>' +
    '<div class="L fd"><div class="f-tl">' +
      '<header class="in"' + d(11.75) + '><h5>Patient Demo 4</h5><p>Cycle 3 · closed on day 7, 168 hpi</p></header>' +
      '<div class="f-axis in"' + d(11.95) + '>' + [0, 24, 48, 72, 96, 120].map(function (h) { return '<span style="left:' + r2(h / 120 * 100) + '%">' + h + '</span>'; }).join('') + '</div>' +
      '<ol class="f-rowsT">' + rows + '</ol></div></div>' +
    '<div class="L fe poster"><div class="f-cmp">' +
      '<h5 class="in"' + d(15.75) + '>Compare D-1, D-2 and D-3</h5>' +
      '<div class="f-time in"' + d(15.85) + '><span>Time, all embryos</span><b' + d(16.5) + '></b>' +
        '<span class="f-bar2"><s class="fill"' + d(16.5) + '></s><span class="f-thumb slide"' + d(16.5) + '><i></i></span></span></div>' +
      '<div class="f-embs">' + embs + '</div>' +
    '</div></div>';

  // ---------------- mybird: the website's hero exactly as it plays on mybird.com (the headline rises line by line, the squid
  // surfaces asleep, wakes and looks up, then bobs); scroll down to the mission count (2,000 kg, mybird.com/mission); then the
  // brand book flipping like a real book, the company profile dealt onto the table slide by slide, and three posts in a carousel
  var EYE = function (x) { return '<g class="mb-eye"><g class="mb-open"><circle class="mb-w" cx="' + x + '" cy="56" r="2.8"/><circle class="mb-p" cx="' + x + '" cy="56" r="1.4"/></g>' +
    '<path class="mb-lid" d="M' + (x - 2.6) + ',55.4 Q' + x + ',58.4 ' + (x + 2.6) + ',55.4"/></g>'; };
  var SQUID = '<svg class="mb-squid" viewBox="0 0 48 122" aria-hidden="true">' +
    '<g class="mb-b"><path d="M10,8L0,0l13,12-3-4Z"/><path d="M38,8L48,0l-13,12,3-4Z"/><path d="M13,6c-4,24-2,42,2,48h18c4-6,6-24,2-48-4-4-18-4-22,0Z"/><ellipse cx="24" cy="56" rx="12" ry="7"/></g>' +
    EYE(17) + EYE(31) +
    '<g class="mb-t"><path class="k" d="M15,62c-2.67,8-2.67,15.33,0,22,2.67,4,2,8-2,12"/><path class="k" d="M20,63c-2,8.67-2,16.33,0,23,2,4,1.67,8.67-1,14"/><path class="k" d="M24,63c.67,10,1.67,18.33,3,25,1.33,4,.67,8.67-2,14"/><path class="k" d="M28,63c2,8.67,2,16.33,0,23-2,4-1.67,8.67,1,14"/><path class="k" d="M33,62c2.67,8,2.67,15.33,0,22-2.67,4-2,8,2,12"/><path d="M18,63c-6.67,12.67-9.33,25.67-8,39,2.67,5.33,3.33,10,2,14"/><path d="M30,63c6.67,12.67,9.33,25.67,8,39-2.67,5.33-3.33,10-2,14"/></g>' +
    '<g class="mb-b"><ellipse cx="12" cy="118" rx="2.5" ry="4"/><ellipse cx="36" cy="118" rx="2.5" ry="4"/></g></svg>';
  function strip(n) { var s = ''; for (var i = 0; i < n; i++) s += '<b>' + (i % 10) + '</b>'; return s; }
  var COUNT = '<span class="mb-num" aria-hidden="true">' +
    '<i class="mb-dg" style="--k:2"><span>' + strip(3) + '</span></i><em>,</em>' +
    '<i class="mb-dg" style="--k:10"><span>' + strip(11) + '</span></i>' +
    '<i class="mb-dg" style="--k:20"><span>' + strip(21) + '</span></i>' +
    '<i class="mb-dg" style="--k:30"><span>' + strip(31) + '</span></i>' +
    '<small>kg</small></span>';
  var RIDGE = '<svg class="mb-ridge" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12L6 9L10 5L15 11L19 8L24 13L29 9L33 3L37 10L42 7L47 12L51 4L55 9L60 6L64 11L69 8L74 12L79 9L84 13L88 10L93 12L97 9L100 11V30H0Z"/></svg>';
  var IMG = function (n) { return "url('images/mybird-brand/" + n + ".webp')"; };
  // the brand book: four spreads; each leaf is the right half of one spread on the front and the left half of the next on the back
  var BOOK = ['catalogue-01', 'catalogue-04', 'catalogue-10', 'catalogue-19'];
  var book = '<div class="mb-book"><i class="mb-pg l" style="background-image:' + IMG(BOOK[0]) + '"></i><i class="mb-pg r" style="background-image:' + IMG(BOOK[3]) + '"></i>';
  for (var k = 1; k <= 3; k++) book += '<div class="mb-leaf" style="--k:' + (k - 1) + ';--z0:' + (10 - k) + ';--z1:' + (20 + k) + '"><i class="fr" style="background-image:' + IMG(BOOK[k - 1]) + '"></i><i class="bk" style="background-image:' + IMG(BOOK[k]) + '"></i></div>';
  book += '<i class="mb-spine"></i></div>';
  // the company profile: five slides dealt onto the table, from alternate sides, each landing a little askew
  var DEAL = [['profile-01', -1, -3.5, -5], ['profile-02', 1, 3, 4], ['profile-03', -1, -2, -3], ['profile-10', 1, 4, 5], ['profile-14', -1, -1, 0]];
  var deck = DEAL.map(function (d, i) { return '<i class="mb-slide" style="--k:' + i + ';--side:' + d[1] + ';--r:' + d[2] + 'deg;--y:' + d[3] + 'cqh;background-image:' + IMG(d[0]) + '"></i>'; }).join('');
  var posts = ['post-below-surface', 'post-cleanup-dive', 'post-coasters'].map(function (n) { return '<img src="images/mybird-brand/' + n + '.webp" alt="" loading="lazy" decoding="async">'; }).join('');
  S.mybird =
    '<div class="mb-L mb-site"><div class="mb-col">' +
      '<div class="mb-blk mb-hero"><img class="mb-nav" src="images/mybird-brand/site-nav.webp" alt="" decoding="async">' +
        '<p class="mb-h"><span class="l1">the products</span><span class="l2">you buy can</span><span class="l3">do more.</span></p>' +
        '<p class="mb-lead">Sustainable everyday products<br>for businesses across the UAE.</p>' +
        '<div class="mb-sqp"><div class="mb-sqs"><div class="mb-sqb">' + SQUID + '</div></div></div></div>' +
      '<div class="mb-blk mb-mission">' + RIDGE + '<p class="mb-kick">below the surface™</p>' + COUNT + '<p class="mb-sub">of marine waste removed from UAE waters so far</p></div>' +
    '</div></div>' +
    '<div class="mb-L mb-bookL">' + book + '</div>' +
    '<div class="mb-L mb-deckL">' + deck + '</div>' +
    '<div class="mb-L mb-rowL"><div class="mb-row">' + posts + '</div><p class="mb-dots"><i></i><i></i><i></i><b></b></p></div>' +
    '<i class="mb-veil"></i>';
})();

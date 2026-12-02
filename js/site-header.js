/* site-header.js: the one header used on every page.
   To rename a menu item or change where it goes, edit SITE_NAV below. Nothing else needs to change.

   Use it by putting this as the first thing inside <body> (adjust the ../ for pages in a subfolder):
     <script src="js/site-header.js"></script>
   Links are worked out from where this file lives, so the same file works from any folder. */
(function () {
  var SITE_NAV = {
    name: 'leen kharouf',
    home: 'index_6.html',
    links: [
      { label: 'built',    href: 'built.html',    also: ['ECG/', 'LunarLander/', 'Parallax/', 'built/', 'tiny-apps.html', 'projects.html'] },
      { label: 'handmade', href: 'handmade.html', also: ['cups.html', 'art-new.html', 'art.html'] },
      { label: 'about',    href: 'about.html' }
    ]
  };

  var me = document.currentScript;
  var root = new URL('../', me.src);                 // this file is in /js/, so the site root is one up
  var url = function (p) { return new URL(p, root).href; };
  var here = location.href.split('#')[0].split('?')[0];
  var path = here.slice(root.href.length);           // e.g. "ECG/index.html"

  var css = document.createElement('style');
  css.textContent = [
    'nav.site-nav{position:fixed;top:0;left:0;right:0;z-index:500;display:flex;flex-wrap:nowrap;align-items:center;justify-content:flex-start;',
    '  gap:2.4rem;row-gap:0;margin:0;padding:1.1rem 2.5rem;height:auto;width:auto;border:0;box-shadow:none;background:transparent;',
    '  pointer-events:none;transition:background-color .2s;font-family:"Raleway",sans-serif;box-sizing:border-box;line-height:1.5;}',
    'nav.site-nav *{line-height:1.5;box-sizing:border-box;}',
    'nav.site-nav>*{pointer-events:auto;}',
    'nav.site-nav .nav-name{font-family:"Raleway",sans-serif;font-weight:700;font-size:1.1rem;letter-spacing:.01em;color:#2A1F1A;text-decoration:none;white-space:nowrap;}',
    'nav.site-nav .nav-links{display:flex;flex-wrap:nowrap;gap:2rem;list-style:none;margin:0;padding:0;}',
    'nav.site-nav .nav-links li{margin:0;padding:0;}',
    'nav.site-nav .nav-links a{font-family:"DM Mono",monospace;font-size:1rem;letter-spacing:.1em;color:rgba(42,31,26,.7);text-decoration:none;white-space:nowrap;',
    '  border-bottom:1.5px solid transparent;padding-bottom:1px;}',
    'nav.site-nav .nav-links a[aria-current]{border-bottom-color:currentColor;}',
    'nav.site-nav .nav-links a:focus-visible,nav.site-nav .nav-name:focus-visible{outline:2px solid #1A6FBF;outline-offset:3px;}',
    '@media(max-width:600px){',
    '  nav.site-nav{padding:.95rem 1rem;gap:1rem;}',
    '  nav.site-nav .nav-name{font-size:1rem;}',
    '  nav.site-nav .nav-links{gap:.85rem;}',
    '  nav.site-nav .nav-links a{font-size:.82rem;letter-spacing:.05em;}',
    '}'
  ].join('\n');
  document.head.appendChild(css);

  var isCurrent = function (l) {
    if (path === l.href) return true;
    return (l.also || []).some(function (p) { return p.slice(-1) === '/' ? path.indexOf(p) === 0 : path === p; });
  };
  var html = '<nav class="site-nav" aria-label="main">' +
    '<a class="nav-name" href="' + url(SITE_NAV.home) + '">' + SITE_NAV.name + '</a>' +
    '<ul class="nav-links">' + SITE_NAV.links.map(function (l) {
      return '<li><a href="' + url(l.href) + '"' + (isCurrent(l) ? ' aria-current="page"' : '') + '>' + l.label + '</a></li>';
    }).join('') + '</ul></nav>';
  me.insertAdjacentHTML('beforebegin', html);
  var nav = me.previousElementSibling;

  // once the page is scrolled, the header gets a solid background in the colour of whatever is behind it
  var raf = 0;
  function solid(el) {
    for (; el && el !== document.documentElement; el = el.parentElement) {
      var c = getComputedStyle(el).backgroundColor, m = /rgba?\(([^)]+)\)/.exec(c);
      if (m) { var v = m[1].split(',').map(parseFloat); if (v.length < 4 || v[3] > 0.5) return 'rgb(' + v.slice(0, 3).join(',') + ')'; }
    }
    return getComputedStyle(document.body).backgroundColor;
  }
  function paint() {
    raf = 0;
    if (window.scrollY < 2) { nav.style.backgroundColor = ''; return; }
    var y = nav.getBoundingClientRect().bottom + 1;
    var under = (document.elementsFromPoint(4, y) || []).filter(function (e) { return !nav.contains(e) && !/^cursor-/.test(e.id); })[0];
    nav.style.backgroundColor = solid(under);
  }
  var go = function () { if (!raf) raf = requestAnimationFrame(paint); };
  window.addEventListener('scroll', go, { passive: true });
  window.addEventListener('resize', go);
  window.addEventListener('load', go);
  // when the background has finished fading in, let nav-contrast re-check the text colour against it
  nav.addEventListener('transitionend', function () { window.dispatchEvent(new Event('resize')); });

  // the text colour flips to stay readable over dark or light sections
  if (!document.querySelector('script[src*="nav-contrast"]')) {
    var s = document.createElement('script');
    s.src = url('js/nav-contrast.js');
    document.head.appendChild(s);
  }
})();

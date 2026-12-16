/* wood.js: what's on the wood page (wood.html), in order.

   each entry is one section:
     name      the section's title
     line      optional: one line under the title
     sub       optional: a smaller second line of the title
     cutout    optional: the piece alone with no background, shown in the page's hero
               { base: 'images/craft/name', widths: [...], width, height, alt }, as .webp and .png
     stages    the steps, background removed, on a small carousel with arrows.
               each: { base, widths, width, height, alt, cap }   cap = the step's name, shown beside it
     people    cut-outs stood side by side at the bottom of the page (big: true for the large one)

   web sizes live in images/craft/ as <base>-<width>.webp and .png (made from craft-photos/). */
(function () {
  var P = function (name, widths, w, h) { return { base: 'images/craft/' + name, widths: widths, width: w, height: h }; };
  var big = function (name) { return P(name, [600, 1050, 1600], 3072, 4080); };
  var old = function (name) { return P(name, [602, 1054, 1656], 1807, 2400); };
  var put = function (ph, o) { for (var k in o) ph[k] = o[k]; return ph; };

  // a cut-out (background removed, white sticker edge): images/craft/<name>-<width>.webp/.png, made from craft-photos/
  var C = function (name, w, h, o) { return put({ base: 'images/craft/' + name, widths: [Math.round(w / 2), w], width: w, height: h }, o); };

  window.WOOD = [
    {
      name: 'stool',
      line: 'I upcycled scrap wood pieces to make the legs, and got the top from the ikea as‑is section: it used to be a tray. I cut the scrap pieces, sanded them to give them texture, smoothed them out, drilled them together, then stained them.',
      // the whole of wood-stool-standing, legs and all, uncropped (craft-photos/stool-cutout-full.png), with a white sticker edge
      cutout: { base: 'images/craft/stool-cutout-full', widths: [480, 856], width: 856, height: 1876,
                alt: 'leen standing on the stool she carved: black loafers on a red painted seat, three carved wooden legs' },
      // the finished stool stands big in the middle (the last stage), the steps before it smaller on either side
      layout: 'centre',
      stages: [
        C('cut-stool-legs-base', 525, 1300, { cap: 'legs and base', alt: 'four carved wooden legs under the cross-shaped base' }),
        C('cut-stool-legs-assembled', 1013, 1300, { cap: 'legs assembled', alt: 'the stool frame: the cross base with its four round carved legs' }),
        // the finished stool on its own (craft-photos/PXL_20261023_184812369.jpg, cut out: craft-photos/stool-button-cutout.png)
        C('cut-stool-button', 1482, 2025,  { cap: 'finished', alt: 'the finished stool: a red button-shaped seat on four carved wooden legs' })
      ]
    },
    // the truck, off the page for now:
    // {
    //   name: 'truck',
    //   stages: [
    //     C('cut-chisel-peels', 1253, 1300, { cap: 'chisel peels', alt: 'curls of wood peeled off with a chisel, lying on the carved wood' }),
    //     C('cut-truck-wheels', 765, 1196, { cap: 'wheels, painted', alt: 'two round wooden wheels painted white' })
    //   ]
    // },
    {
      name: 'thanks for visiting the workshop',
      sub: '(more coming soon!)',
      // me, cut out, cut off at the bottom where the page ends
      people: [
        C('cut-respirator', 1168, 1716, { alt: 'in safety glasses and a pink respirator, giving a thumbs up', big: true })
      ]
    }
  ];

  // <picture> markup for a cut-out (webp, png fallback)
  window.woodCut = function (p, sizes, cls) {
    var set = function (ext) { return p.widths.map(function (w) { return p.base + '-' + w + '.' + ext + ' ' + w + 'w'; }).join(', '); };
    var esc = function (s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    return '<picture><source type="image/webp" srcset="' + set('webp') + '" sizes="' + sizes + '"><img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + p.base + '-' + p.widths[p.widths.length - 1] + '.png" srcset="' + set('png') + '" sizes="' + sizes + '" width="' + p.width + '" height="' + p.height + '" loading="lazy" decoding="async" alt="' + esc(p.alt) + '"></picture>';
  };

  // put a piece's main image in `el`: the cut-out when the piece has one, otherwise the photo
  window.woodShow = function (el, piece, sizes, opts) {
    var c = piece.cutout;
    if (!c) { el.innerHTML = woodPic(piece.main, sizes, opts); return; }
    var set = function (ext) { return c.widths.map(function (w) { return c.base + '-' + w + '.' + ext + ' ' + w + 'w'; }).join(', '); };
    // never shown bigger than the file itself, so it stays sharp
    var sz = '(max-width: 767px) 80vw, ' + Math.round(c.width / 2) + 'px';
    el.innerHTML = '<picture><source type="image/webp" srcset="' + set('webp') + '" sizes="' + sz + '"><img src="' + c.base + '-' + c.widths[c.widths.length - 1] + '.png" srcset="' + set('png') + '" sizes="' + sz + '" width="' + c.width + '" height="' + c.height + '" style="max-width:' + Math.round(c.width / 2) + 'px"' + (opts && opts.eager ? '' : ' loading="lazy"') + ' decoding="async" alt="' + (c.alt || piece.name).replace(/"/g, '&quot;') + '"></picture>';
    el.classList.add('cutout');
  };

  // <picture> markup for one photo. `root` is how to get from the page to the site root ('' or '../').
  window.woodPic = function (p, sizes, opts) {
    opts = opts || {};
    var root = opts.root || '';
    var set = function (ext) { return p.widths.map(function (w) { return root + p.base + '-' + w + '.' + ext + ' ' + w + 'w'; }).join(', '); };
    var mid = p.widths.filter(function (w) { return w >= 1000; })[0] || p.widths[p.widths.length - 1];
    var esc = function (s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    return '<picture><source type="image/webp" srcset="' + set('webp') + '" sizes="' + sizes + '">' +
      '<img src="' + root + p.base + '-' + mid + '.jpg" srcset="' + set('jpg') + '" sizes="' + sizes + '" width="' + p.width + '" height="' + p.height + '"' +
      (opts.eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async" alt="' + esc(p.alt) + '"></picture>';
  };
})();

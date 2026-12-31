/* wood.js: what's on the wood page (wood.html), in order.

   each entry is one section:
     name      the section's title
     line      optional: one line under the title
     sub       optional: a smaller second line of the title
     cutout    optional: the piece alone with no background, shown in the page's hero
               { base: 'images/craft/name', widths: [...], width, height, alt }, as .webp and .png
     photo     optional: one photo shown big beside the title, with the steps in a row under it
     stages    the steps, background removed, on a small carousel with arrows.
               each: { base, widths, width, height, alt, cap }   cap = the step's name, shown beside it
     text      optional: paragraphs under the title
     shots     photos: the first shown big, all of them as thumbnails under it to pick from
     feature   a poster beside the words, a wide photo underneath: { poster, group }   group.cap = its caption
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
      name: 'truck',
      // the description, one paragraph each
      text: [
        'In Jordan the gas truck plays Für Elise. It drives slowly through the neighbourhood with a little speaker on the roof, and that’s how you know to grab your empty cylinder and go down. If you’re not from there and you hear music coming down the street, you think, oh, ice cream van.',
        'This is the back half of one of those trucks, made in pine and parked against a wall like it’s driving into it. The body is stained and the cage on top is painted, like a lot of the trucks there (the number plate, 04-1810, is the date the song was released). The top part is a wood with strong lines in it, and when I carved into it the lines turned into these contours I really liked. I was going to paint it all opaque, but after seeing how the wood reacted I wanted to keep it visible.',
        'A truck is not necessarily a beautiful thing, but people have made it one. Somebody took the time to paint it and decorate it, and now you notice it on the street. It’s a fun object with a little story behind it.'
      ],
      // photos: one big, the rest as thumbnails under it. images/craft/truck-<n>-<width>.webp/.jpg, from craft-photos/truck-<n>.jpg
      shots: [
        put(big('truck-2'), { alt: 'the truck from behind on an orange chair, white arabic lettering and a number plate on the tailgate' }),
        put(big('truck-3'), { alt: 'close up of the painted cage: pale blue leaf branches and blue and yellow diamonds on purple wood' }),
        put(big('truck-5'), { alt: 'the carved tail light, orange, white and red, above a black wooden wheel, with the cylinders behind' }),
        put(big('truck-6'), { alt: 'the corner of the tailgate up close: the carved tail light and the white arabic lettering' }),
        put(big('truck-7'), { alt: 'the side of the cage: a wavy blue border with dots, a row of yellow diamonds and two leaf branches' }),
        put(big('truck-8'), { alt: 'the hand painted white number plate under the arabic lettering' }),
        put(big('truck-4'), { alt: 'the tail light up close, the grain of the pine showing as contour lines through the orange stain' }),
        put(big('truck-1'), { alt: 'the back half of a wooden gas truck parked against a wall: an orange stained body, a purple painted cage on top and three green gas cylinders in the back' }),
        // making it, at the workshop
        put(P('truck-10', [600, 1050, 1600], 1706, 2560), { alt: 'the truck side on, on a workshop table, the cage leaves still plain blue before the fine lines went in' }),
        put(P('truck-9', [600, 1050, 1600], 2560, 1706), { alt: 'leen in a bandana and safety glasses, leaning in close to paint the yellow diamonds on the cage' }),
        put(P('truck-12', [600, 1050, 1248], 1248, 831), { alt: 'leen smiling as she leans in to the truck at the workshop, in a bandana and safety glasses' }),
        put(P('truck-11', [600, 1050, 1248], 1248, 831), { alt: 'leen giving a thumbs up next to the truck at the workshop, paint pen in hand' })
      ]
    },
    {
      name: 'stool',
      line: 'I upcycled scrap wood pieces to make the legs, and got the top from the ikea as‑is section: it used to be a tray. I cut the scrap pieces, sanded them to give them texture, smoothed them out, drilled them together, then stained them.',
      // the whole of wood-stool-standing, legs and all, uncropped (craft-photos/stool-cutout-full.png), with a white sticker edge
      cutout: { base: 'images/craft/stool-cutout-full', widths: [480, 856], width: 856, height: 1876,
                alt: 'leen standing on the stool she carved: black loafers on a red painted seat, three carved wooden legs' },
      // the finished stool in the room, big beside the words (craft-photos/stool-photo.jpg, no location data)
      photo: put(big('stool-photo'), { alt: 'the finished stool on a wooden floor: a red button-shaped seat with four holes, on four hand-carved pine legs' }),
      // the finished stool stands big in the middle (the last stage), the steps before it smaller on either side
      layout: 'centre',
      stages: [
        C('cut-stool-legs-base', 525, 1300, { cap: 'legs and base', alt: 'four carved wooden legs under the cross-shaped base' }),
        C('cut-stool-legs-assembled', 1013, 1300, { cap: 'legs assembled', alt: 'the stool frame: the cross base with its four round carved legs' }),
        // the finished stool on its own (craft-photos/PXL_20261023_184812369.jpg, cut out: craft-photos/stool-button-cutout.png)
        C('cut-stool-button', 1482, 2025,  { cap: 'finished', alt: 'the finished stool: a red button-shaped seat on four carved wooden legs' })
      ]
    },
    {
      name: 'contemporary makers',
      line: 'Selected for contemporary makers, a Guggenheim Abu Dhabi programme, Fall 2026.',
      // the programme's poster on the left, the words beside it, the cohort photo underneath
      // images/craft/makers-poster-<width> and makers-cohort-<width> (.webp/.jpg), no metadata
      feature: {
        poster: put(P('makers-poster', [400, 800], 800, 1115), { alt: 'contemporary makers poster' }),
        group: put(P('makers-cohort', [800, 1400, 2200], 8540, 5693), { alt: 'the contemporary makers cohort at guggenheim abu dhabi', cap: 'contemporary makers, cohort 03' })
      }
    },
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

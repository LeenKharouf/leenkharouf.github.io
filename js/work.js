/* work.js: the projects shown in the "selected projects" folder on the homepage and the list on the build page.
   edit here; nothing else needs to change.

   SELECTED (homepage), one entry per name, in order:
     name      the big name on the left
     colour    the name, the dot by "01 / 04" and its links take this colour when it's active
     line      one line of text (leave '' for none)
     link      { text, href } (leave out for none)
     previews  phone screen stills, shown frameless and slightly fanned (optional)
     pubs      publications: [{ title, venue, url }]; a row with no url shows no "read ↗"

   BUILD (build page): groups of items. each group has a heading and a colour every item in it uses.
     items: { name, line, href, image (optional preview), phone: true for a phone screen still, venue/url for papers }
   paths are from the site root. */
(function () {
  const PUBS = [
    { title: 'MedAraBench', venue: 'ICLR 2026 · second author', about: 'A large benchmark of Arabic medical multiple-choice questions, across 19 specialties and five difficulty levels, for testing how well language models answer them.', url: 'https://openreview.net/forum?id=1BXojAgNrg', page: 'images/papers/medarabench-p1-1100.webp' },
    { title: 'MedArabiQ', venue: 'MLHC 2025 · third author', about: 'A benchmark of seven Arabic medical tasks, from multiple-choice to patient-doctor questions, for testing language models on medicine in Arabic.', url: 'https://arxiv.org/abs/2505.03427', page: 'images/papers/medarabiq-p1-1100.webp' },
    { title: 'AraHealthQA 2025', venue: 'ArabicNLP 2025 at EMNLP · co-author', about: 'A shared task on answering health questions in Arabic, with two tracks: mental health, and medicine more broadly.', url: 'https://arxiv.org/abs/2508.20047', page: 'images/papers/arahealthqa-p1-1100.webp' }
  ];

  window.PUBS = PUBS;   // the bookshelf on the publication cards (js/reel.js) reads the titles and venues from here

  window.SELECTED = [
    { name: 'tiny apps', colour: '#D9532B',
      previews: ['media/tiny-apps/vroom-1.jpg', 'media/tiny-apps/spendr-3.jpg', 'media/tiny-apps/tutr-1.jpg'],
      line: 'Four apps I made for myself: one for driving, one for money, one for tutoring and one for work.',
      link: { text: 'see all four', href: 'tiny-apps.html' } },
    { name: 'ui / ux', colour: '#1A6FBF',
      line: 'Otto, fertai and mybird.',
      link: { text: 'see the work', href: 'built.html#ui-ux' } },
    { name: 'publications', colour: '#2F9467', pubs: PUBS },
    { name: 'ecg circuit', colour: '#7A52B3',
      line: 'A pcb I designed and built.',
      link: { text: 'have a look', href: 'ECG/index.html' } }
  ];

  // extra detail for single projects, used by the build page reel (matched by name)
  const DETAIL = [
    { name: 'vroom', kicker: 'tiny apps', colour: '#FF5A1F', image: 'media/tiny-apps/vroom-1.jpg', fit: 'phone',
      sub: 'a one-tap launcher for my car',
      text: "A one-tap launcher for the car, so I'm not scrolling through apps while I'm about to drive.",
      href: 'tiny-apps.html#vroom', cta: 'see vroom' },
    { name: 'mybird platform', kicker: 'ui / ux', colour: '#2D7CFF',
      sub: 'a b2b marketplace, designed and built end to end',
      text: 'A B2B marketplace where businesses across the UAE order sustainable everyday products, and every order funds marine waste removal.',
      href: 'built/mybird-platform.html', cta: 'full case study' },
    { name: 'spendr', kicker: 'tiny apps', colour: '#16C47F', image: 'media/tiny-apps/spendr-3.jpg', fit: 'phone',
      sub: 'a spending tracker with one budget and one savings goal',
      text: 'A spending tracker built around one monthly budget and one savings goal.',
      href: 'tiny-apps.html#spendr', cta: 'see spendr' },
    { name: 'MedAraBench', kicker: 'publications', colour: '#B8F84A', venue: 'ICLR 2026',
      sub: 'ICLR 2026 · second author',
      text: PUBS[0].about,
      href: 'built.html#publications', cta: 'see publications' },
    { name: 'ecg circuit', kicker: 'engineering', colour: '#9B5CFF', image: 'images/ecg/pcbprev-1224.jpg', fit: 'cover',
      sub: 'a circuit board that reads a heartbeat, designed and built from scratch',
      text: 'I designed and built a circuit board that reads an ecg, from the schematic to the physical board.',
      href: 'ECG/index.html', cta: 'full case study' },
    { name: 'tutr', kicker: 'tiny apps', colour: '#FFC21A', image: 'media/tiny-apps/tutr-1.jpg', fit: 'phone',
      sub: 'an app for my tutoring: students, sessions and payments',
      text: 'Everything for my tutoring in one place: students, sessions and getting paid.',
      href: 'tiny-apps.html#tutr', cta: 'see tutr' },
    { name: 'lunar lander', kicker: 'experiments', colour: '#00C2D1', image: 'images/img/lunarlander-1400.jpg', fit: 'cover',
      sub: 'an ai that learns to land a spacecraft',
      text: 'I trained an ai agent to land a spacecraft in a simulation, using deep q-learning.',
      href: 'LunarLander/index.html', cta: 'full case study' },
    { name: 'workr', kicker: 'tiny apps', colour: '#FF3D7F', image: 'media/tiny-apps/workr-1.jpg', fit: 'cover',
      sub: 'a task app that helps me start on time',
      text: 'My desktop task app, built to help me start on time and keep going.',
      href: 'tiny-apps.html#workr', cta: 'see workr' },
    { name: 'fall detection', kicker: 'engineering', colour: '#7C6CFF', image: 'img/m5stack.png', fit: 'cover',
      sub: 'a small device that notices when someone falls',
      text: 'A fall detector built with an m5stack and a motion sensor. It notices a sudden change in orientation and sends an alert.',
      href: 'built/fall-detection.html', cta: 'full case study' },
    { name: 'parallax', kicker: 'experiments', colour: '#FF8A3D', image: 'images/img/parallax-800.jpg', fit: 'cover',
      sub: 'a painting in depth layers',
      text: 'An illustration painted in procreate, split into depth layers and brought to life in the browser.',
      href: 'Parallax/parallax.html', cta: 'full case study' }
  ];

  /* REEL: the curved wall of project cards and the case view that opens when you click one.
     window.REEL is the homepage (a few grouped cards); window.REEL_ALL is the build page (every project,
     made from BUILD below plus DETAIL above).
       name, kicker (small line over the title), colour, href, cta (button text; no href = no button)
       card     your designed card image (4:5, about 1200x1500). until there is one, a stand-in card is
                built from `image` (fit: 'phone' for a phone screen still, 'cover' to fill) or, with no image, type
       sub      the bold line under the title in the case view
       text     the paragraph in the case view
       stats    [{ v: '18M', k: 'film views' }] (two read best); leave out for none
       rows     [['role', 'design, build']]; leave out for none
     only put in things that are true: anything left out just doesn't show. */
  window.REEL = [
    { name: 'tiny apps', kicker: 'four apps', colour: '#FF5A1F', image: 'media/tiny-apps/vroom-1.jpg', fit: 'phone',
      // the three phone apps side by side as phones, each playing its own screen recording when it comes round to the front
      media: [{ ms: 600000, deck: [
        { name: 'vroom', label: 'vroom, a one-tap launcher for the car', v: 'media/tiny-apps/vroom-1.mp4', poster: 'media/tiny-apps/vroom-1.jpg' },
        { name: 'spendr', label: 'spendr, a spending tracker', v: 'media/tiny-apps/spendr-1.mp4', poster: 'media/tiny-apps/spendr-1.jpg' },
        { name: 'tutr', label: 'tutr, an app for tutoring sessions and payments', v: 'media/tiny-apps/tutr-1.mp4', poster: 'media/tiny-apps/tutr-1.jpg' }] }],
      sub: 'four apps i made for myself and use every day',
      text: 'Four apps I made for myself: one for driving, one for money, one for tutoring and one for work.',
      rows: [['apps', 'vroom, spendr, tutr, workr']],
      href: 'tiny-apps.html', cta: 'see all four' },
    { name: 'parallax', kicker: 'experiments', colour: '#FF8A3D', image: 'images/img/parallax-800.jpg', fit: 'cover',
      sub: 'one of my paintings, split into layers you can move through',
      text: 'An illustration painted in procreate, split into depth layers and brought to life in the browser.',
      href: 'Parallax/parallax.html', cta: 'see it move' },
    { name: 'ui / ux & brand', kicker: 'ui / ux', colour: '#2D7CFF',
      sub: 'otto, fertai and mybird',
      text: 'Otto, fertai and mybird. I designed and built the mybird platform on my own.',
      rows: [['projects', 'otto, fertai, mybird platform, mybird brand']],
      href: 'built.html#ui-ux', cta: 'see the work' },
    { name: 'publications', kicker: 'research', colour: '#B8F84A', venue: 'ICLR 2026 · MLHC 2025 · ArabicNLP 2025',
      sub: 'papers on arabic medical ai',
      text: 'Three papers on Arabic medical question answering: two benchmarks for testing language models, and a shared task.',
      rows: PUBS.map(p => [p.title, p.venue, p.url]),   // each paper's name links to it
      media: [{ shelf: 'all', ms: 9000, label: 'a shelf of books: MedAraBench, MedArabiQ and AraHealthQA 2025 each turn in turn to show their cover' }],
      href: 'built.html#publications', cta: 'see publications' },
    { name: 'all work', kicker: 'everything', colour: '#F4F2EE', venue: 'tiny apps · ui / ux · publications · engineering · experiments',
      sub: 'every project in one place',
      text: 'Every project in one place: tiny apps, ui / ux, publications, engineering and experiments.',
      href: 'built.html', cta: 'see all work' }
  ];

  window.BUILD = [
    { group: 'tiny apps', slug: 'tiny-apps', colour: '#D9532B', items: [
      { name: 'vroom', line: "A one-tap launcher for the car, so I'm not scrolling through apps while I'm about to drive.", href: 'tiny-apps.html#vroom', image: 'media/tiny-apps/vroom-1.jpg', phone: true },
      { name: 'spendr', line: 'A spending tracker built around one monthly budget and one savings goal.', href: 'tiny-apps.html#spendr', image: 'media/tiny-apps/spendr-3.jpg', phone: true },
      { name: 'tutr', line: 'Everything for my tutoring in one place: students, sessions and getting paid.', href: 'tiny-apps.html#tutr', image: 'media/tiny-apps/tutr-1.jpg', phone: true },
      { name: 'workr', line: 'My desktop task app, built to help me start on time and keep going.', href: 'tiny-apps.html#workr', image: 'media/tiny-apps/workr-1.jpg', wide: true }
    ] },
    { group: 'ui / ux', slug: 'ui-ux', colour: '#1A6FBF', items: [
      { name: 'mybird brand', slide: true, kicker: 'ux / ui & branding', sub: 'the brand, packaging, print and social', line: 'The mybird brand: the website, the catalogue, the company profile, the creatures and the merch they live on.', href: 'https://mybird.com',
        points: ['the brand guidelines',
                 'the creatures, and the merch they go on: tees, hoodies, jackets and patches',
                 'the website, mybird.com',
                 'the product catalogue and the company profile'],
        image: 'images/mybird-brand/squid-tee-beach.webp',
        media: [{ v: 'images/mybird-brand/site-hero-mission-2.webm', ms: 5800, fit: 'cover', bg: '#3676BB', label: 'mybird.com, recorded as it plays: the hero, the squid surfacing, then the page turns over to the mission count, 2,000 kg of marine waste removed from UAE waters so far' },
                { img: 'images/mybird-brand/squid-tee-beach.webp', fit: 'cover', label: 'the squid tee, worn on the beach' },
                ...[['cover', 'single-use'], ['hot-cups', 'coasters'], ['creatures', 'lets-talk']].map(pr => ({ pages: pr.map(n => 'images/mybird-brand/cat26-' + n + '.webp'), ms: 2600, label: 'the product catalogue' })),
                // the merch and the gift box, then the instagram posts (shown as posts), then the rest of the merch
                ...['squid-tee-navy', 'gift-box'].map(n => ({ img: 'images/mybird-brand/' + n + '.webp' })),
                ...['post-coasters', 'post-below-surface', 'post-cleanup-dive'].map(n => ({ insta: 'images/mybird-brand/' + n + '.webp', ms: 2400, bg: '#FAFAFA' })),
                ...['jacket', 'employee-merch'].map(n => ({ img: 'images/mybird-brand/' + n + '.webp' }))] },
      { name: 'otto', kicker: 'ux / ui', sub: 'a clinical automl tool for a university lab', soon: true, line: 'A clinical AI lab system that builds clinical prediction models from a plain-language request, then checks its own write-up against the reporting standard. I did the brand, the landing page and the app prototype.', href: 'built/otto.html',
        points: ['the brand: the mark, its two cuts, six animated states, the palette and type',
                 'the landing page and its intro, where the word folds into the mark',
                 'a clickable prototype of the app: studies, datasets, the chat and the live run',
                 'the demo film'],
        media: [{ v: 'images/otto/intro.webm', until: 1.98, label: 'otto logo animation: the word folds into the mark', ms: 2500, bg: '#fff', fit: 'cover' },   // stops on the mark, before the landing page
                { scene: 'otto', from: 4.1, ms: 10900, label: 'otto: the model being built stage by stage, then the result' }] },
      { name: 'fertai', kicker: 'ux / ui', sub: 'an ai ivf platform for a university lab', soon: true, line: 'A clickable prototype of fertai, a decision-support tool for IVF embryologists, made at the NYUAD clinical AI lab. I designed and built the front end, the brand and the motion.', href: 'built/fertai.html',
        points: ['the whole front end of the prototype: the embryologist tool, and the homepage with 3D embryo scenes in three.js',
                 'the brand: the logo, the brand book, the product overview and report covers',
                 'the motion: the liquid hero where the drop swallows the word, the logo pour, the login ring and the loader',
                 'tested, documented and handed over to the backend developer'],
        media: [{ v: 'images/fertai/pour-m.webm', label: 'fertai logo animation: the logo pours in', ms: 3200, bg: '#EEF1F2', fit: 'cover' },
                { v: 'images/fertai/login-m.webm', label: 'fertai: logging in, the email spins into the loader, then the dashboard', ms: 6300, bg: '#EEF1F2', fit: 'cover' },
                { scene: 'fertai', from: 11.55, ms: 8200, label: 'fertai: a patient timeline, then three embryos compared side by side' }] },
      { name: 'mybird platform', kicker: 'engineering', soon: true, line: 'A B2B marketplace where businesses across the UAE order sustainable everyday products, and every order funds marine waste removal.', href: 'built/mybird-platform.html' }
    ] },
    { group: 'publications', slug: 'publications', colour: '#2F9467', items: PUBS.map(p => ({ name: p.title, venue: p.venue, url: p.url, line: p.about, media: [{ paper: p.page, ms: 6000, label: p.title + ', ' + p.venue + ': the first page of the paper' }] })) },
    // the last section, in purple: the experiments, then ecg, fall detection and lunar lander at the very end.
    // embedded messenger is left out for now (its demo link needs permission); built/embedded-messenger.html is still there
    { group: 'engineering', slug: 'engineering', colour: '#7A3FD6', items: [
      { name: 'parallax', line: 'An illustration painted in procreate, split into depth layers and brought to life in the browser.', href: 'Parallax/parallax.html', image: 'images/img/parallax-800.jpg' },
      { name: '3d self-avoiding walk', sub: 'a 3d maze in unity', line: 'A 3d self-avoiding walk in Unity, set up like a maze.', href: 'https://carnation-eyeliner-5f1.notion.site/Self-avoiding-walk-3D-77c576d10d5e4682a9a81cc86a502660', image: 'img/3dWalk.jpeg' },
      { name: 'game of life', sub: 'the game of life, in colour', line: "Conway's game of life, but each cell inherits a blended colour from its neighbours.", href: 'built/game-of-life.html', image: 'images/img/gameoflife-1400.jpg' },
      { name: "the emperor's new clothes", sub: 'an interactive twine story', line: "An interactive retelling of the emperor's new clothes, built in Twine.", href: 'built/emperors-new-clothes.html', image: 'images/img/emperor-1400.jpg' },
      { name: 'ecg circuit', line: 'I designed and built a circuit board that reads an ecg, from the schematic to the physical board.', href: 'ECG/index.html', image: 'images/ecg/pcbprev-1224.jpg' },
      { name: 'fall detection', line: 'A fall detector built with an m5stack and a motion sensor. It notices a sudden change in orientation and sends an alert.', href: 'built/fall-detection.html', image: 'img/m5stack.png' },
      { name: 'lunar lander', line: 'I trained an ai agent to land a spacecraft in a simulation, using deep q-learning.', href: 'LunarLander/index.html', image: 'images/img/lunarlander-1400.jpg' }
    ] }
  ];

  // the build page reel: every project in BUILD, in a brighter version of its group colour, plus any DETAIL
  const VIVID = { 'tiny-apps': '#FF5A1F', 'ui-ux': '#2D7CFF', publications: '#B8F84A', engineering: '#9B5CFF' };
  const byName = {}; DETAIL.forEach(d => { byName[d.name.toLowerCase()] = d; });
  window.REEL_ALL = [];
  window.BUILD.forEach(g => g.items.forEach(it => {
    const d = byName[it.name.toLowerCase()] || {};
    const paper = it.venue !== undefined;
    window.REEL_ALL.push({
      name: it.name, kicker: it.kicker || g.group, slug: g.slug, colour: VIVID[g.slug] || g.colour,
      image: it.image, gallery: it.gallery, media: it.media, slide: it.slide, points: it.points, soon: it.soon, fit: it.phone ? 'phone' : it.wide ? 'wide' : 'cover', venue: paper ? it.venue : undefined,
      sub: d.sub || it.sub || (paper ? it.venue : ''), text: d.text || it.line || '', rows: d.rows, stats: d.stats, card: d.card,
      href: paper ? (it.url || '') : it.href, cta: paper ? 'read the paper' : (d.cta || (/mybird\.com/.test(it.href || '') ? 'visit mybird.com' : 'have a look'))
    });
  }));
})();

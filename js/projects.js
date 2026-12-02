/* projects.js: every project on the built page and the homepage, in one place.

   title   the name on the card
   line    one sentence under the title
   tags    any of: products, engineering, research, experiments (a project shows under each of its tags)
   image   path from the site root (leave '' for a plain coloured card)
   url     path from the site root, or a full https:// link
   size    'big' (large card) or 'small' (one line in the compact list)
   draft   true = hidden everywhere (built page, homepage) until you set it to false
   home    a number puts it in the homepage index, in that order
   year    shown on the right of its homepage row (status shows instead, if it has one)
   preview hover preview on the homepage: { video: '…mp4', image: '…jpg' } (image is used for reduced motion too)
   onBuilt false = only in the homepage index, not on the built page (the four tiny apps, which live on tiny-apps.html)
   status  optional small label on the card, e.g. 'in progress'
   fit     optional 'contain' to show the whole image (no crop), on the colour in bg
   phones  optional list of phone screen stills: shown whole, side by side, slightly overlapping (instead of image)

   Projects left out on purpose (their files are still there): flight reservation system,
   cache simulator, lego design project, spanish dossier. */
window.PROJECTS = [
  // ---- big ----
  { title: 'mybird platform', line: 'designed and built end to end. sole engineer.',
    tags: ['products', 'engineering'], image: '', url: 'built/mybird-platform.html',
    size: 'big', draft: true, home: 1, status: 'in progress', year: '' },
  { title: 'mybird brand', line: '',
    tags: ['products'], image: '', url: 'built/mybird-brand.html',
    size: 'big', draft: true },
  { title: 'tiny apps', line: 'Small apps I built for my own day-to-day: driving, money, tutoring and work.',
    tags: ['products', 'engineering'], image: 'media/tiny-apps/vroom-1.jpg', url: 'tiny-apps.html',
    phones: ['media/tiny-apps/vroom-1.jpg', 'media/tiny-apps/spendr-1.jpg', 'media/tiny-apps/tutr-1.jpg'],
    size: 'big', draft: false },
  { title: 'ecg circuit', line: 'Designed and fabricated a PCB-based electrocardiogram circuit: schematic, layout, and physical board.',
    tags: ['engineering'], image: 'images/ecg/pcbprev-1224.jpg', url: 'ECG/index.html',
    fit: 'contain', bg: '#3C6A27',
    size: 'big', draft: false, home: 9, year: '2024', preview: { image: 'images/ecg/pcbprev-800.jpg' } },
  { title: 'research', line: '',
    tags: ['research'], image: '', url: 'built/research.html',
    size: 'big', draft: true, home: 5, year: '' },
  { title: 'otto', line: '',
    tags: ['products'], image: '', url: 'built/otto.html',
    size: 'big', draft: true, home: 3, year: '' },
  { title: 'fertai', line: '',
    tags: ['products'], image: '', url: 'built/fertai.html',
    size: 'big', draft: true, home: 4, year: '' },

  // ---- the four tiny apps: rows in the homepage index only (they live on tiny-apps.html) ----
  // year: fill in when you like; until then the row shows no year
  { title: 'vroom', line: "A one-tap launcher for the car, so I'm not scrolling through apps while I'm about to drive.",
    tags: ['products'], url: 'tiny-apps.html#vroom', onBuilt: false, draft: false, home: 2, year: '',
    preview: { video: 'media/tiny-apps/vroom-1.mp4', image: 'media/tiny-apps/vroom-1.jpg' } },
  { title: 'spendr', line: 'A spending tracker built around one monthly budget and one savings goal.',
    tags: ['products'], url: 'tiny-apps.html#spendr', onBuilt: false, draft: false, home: 6, year: '',
    preview: { video: 'media/tiny-apps/spendr-1.mp4', image: 'media/tiny-apps/spendr-1.jpg' } },
  { title: 'tutr', line: 'Everything for my tutoring in one place: students, sessions and getting paid.',
    tags: ['products'], url: 'tiny-apps.html#tutr', onBuilt: false, draft: false, home: 7, year: '',
    preview: { video: 'media/tiny-apps/tutr-1.mp4', image: 'media/tiny-apps/tutr-1.jpg' } },
  { title: 'workr', line: 'My desktop task app, built to help me start on time and keep going.',
    tags: ['products'], url: 'tiny-apps.html#workr', onBuilt: false, draft: false, home: 8, year: '',
    preview: { video: 'media/tiny-apps/workr-1.mp4', image: 'media/tiny-apps/workr-1.jpg' } },

  // ---- small ----
  { title: 'lunar lander', line: 'Trained a RL agent to land a spacecraft using Deep Q-Learning.',
    tags: ['experiments'], image: 'images/img/lunarlander-400.jpg', url: 'LunarLander/index.html',
    size: 'small', draft: false },
  { title: 'fall detection', line: 'Embedded fall detection using an M5Stack and IMU sensor.',
    tags: ['engineering'], image: 'img/m5stack.png', url: 'built/fall-detection.html',
    size: 'small', draft: false },
  { title: 'embedded messenger', line: 'Arduino-based two-way messaging device using serial communication.',
    tags: ['engineering'], image: 'img/embedded.png', url: 'built/embedded-messenger.html',
    size: 'small', draft: false },
  { title: 'parallax', line: 'An illustration painted in Procreate, split into depth layers and brought to life in the browser.',
    tags: ['experiments'], image: 'images/img/parallax-400.jpg', url: 'Parallax/parallax.html',
    size: 'small', draft: false },
  { title: '3d self-avoiding walk', line: '3D simulation of a self-avoiding random walk in Unity.',
    tags: ['experiments'], image: 'img/3dWalk.jpeg', url: 'built/self-avoiding-walk.html',
    size: 'small', draft: false },
  { title: 'game of life', line: "Conway's Game of Life, but each cell inherits a blended colour from its neighbours.",
    tags: ['experiments'], image: 'images/img/gameoflife-400.jpg', url: 'built/game-of-life.html',
    size: 'small', draft: false },
  { title: "the emperor's new clothes", line: 'An interactive retelling of the classic fairy tale, built in Twine.',
    tags: ['experiments'], image: 'images/img/emperor-400.jpg', url: 'built/emperors-new-clothes.html',
    size: 'small', draft: false }
];

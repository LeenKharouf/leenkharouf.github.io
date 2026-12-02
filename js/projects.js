/* projects.js: every project on the built page and the homepage, in one place.

   title   the name on the card
   line    one sentence under the title
   tags    any of: products, engineering, research, experiments (a project shows under each of its tags)
   image   path from the site root (leave '' for a plain coloured card)
   url     path from the site root, or a full https:// link
   size    'big' (large card) or 'small' (one line in the compact list)
   draft   true = hidden everywhere (built page, homepage) until you set it to false
   home    a number puts it in "selected" on the homepage, in that order (big projects only)
   status  optional small label on the card, e.g. 'in progress'
   fit     optional 'contain' to show the whole image (no crop), on the colour in bg
   phones  optional list of phone screenshots: shown whole, side by side as phones (instead of image)

   Projects left out on purpose (their files are still there): flight reservation system,
   cache simulator, lego design project, spanish dossier. */
window.PROJECTS = [
  // ---- big ----
  { title: 'mybird platform', line: 'designed and built end to end. sole engineer.',
    tags: ['products', 'engineering'], image: '', url: 'built/mybird-platform.html',
    size: 'big', draft: true, home: 1, status: 'in progress' },
  { title: 'mybird brand', line: '',
    tags: ['products'], image: '', url: 'built/mybird-brand.html',
    size: 'big', draft: true, home: 2 },
  { title: 'tiny apps', line: 'Small apps I built for my own day-to-day: driving, money, tutoring and work.',
    tags: ['products', 'engineering'], image: 'media/tiny-apps/vroom-1.jpg', url: 'tiny-apps.html',
    phones: ['media/tiny-apps/vroom-1.jpg', 'media/tiny-apps/spendr-1.jpg', 'media/tiny-apps/tutr-1.jpg'],
    size: 'big', draft: false, home: 3 },
  { title: 'ecg circuit', line: 'Designed and fabricated a PCB-based electrocardiogram circuit: schematic, layout, and physical board.',
    tags: ['engineering'], image: 'images/ecg/pcbprev-1224.jpg', url: 'ECG/index.html',
    fit: 'contain', bg: '#3C6A27',
    size: 'big', draft: false, home: 4 },
  { title: 'research', line: '',
    tags: ['research'], image: '', url: 'built/research.html',
    size: 'big', draft: true },
  { title: 'otto', line: '',
    tags: ['products'], image: '', url: 'built/otto.html',
    size: 'big', draft: true },
  { title: 'fertai', line: '',
    tags: ['products'], image: '', url: 'built/fertai.html',
    size: 'big', draft: true },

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

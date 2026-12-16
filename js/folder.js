/* folder.js: the names-on-the-left, info-on-the-right folder (css/folder.css), data from js/work.js.
   hovering a name, focusing it, or clicking/tapping it makes it active; the first is active on load.
   no scroll-driven switching. on phones (under 760px) a tap also scrolls the info into view. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MOB = matchMedia('(max-width: 760px)');
  const pad = n => String(n).padStart(2, '0');

  function pubsHtml(pubs) {
    return '<ul class="pubs">' + pubs.map(p => '<li>' + (p.url
      ? '<a class="row" href="' + esc(p.url) + '" target="_blank" rel="noopener"><b>' + esc(p.title) + '</b><span>' + esc(p.venue) + '</span><i>read</i></a>'
      : '<div class="row"><b>' + esc(p.title) + '</b><span>' + esc(p.venue) + '</span></div>') + '</li>').join('') + '</ul>';
  }

  // entries: [{ name, colour, group?, groupHtml? }]; body(i) returns the info html under the "01 / 04" line; n(i) that line's text
  // (pass no n for no line). groupHtml replaces the typed group label (the build page's hand-drawn words)
  function folder(root, entries, body, n) {
    const tabs = root.querySelector('.tabs'), card = root.querySelector('.fold-card');
    const uid = root.id || 'folder';
    let html = '', lastGroup = null;
    entries.forEach((e, i) => {
      if (e.group && e.group !== lastGroup) {
        html += '<p class="tab-group' + (e.groupHtml ? ' drawn' : '') + '" style="--c:' + e.colour + '" aria-hidden="true">' + (e.groupHtml || esc(e.group)) + '</p>';
        lastGroup = e.group;
      }
      html += '<button class="tab" type="button" role="tab" id="' + uid + '-t' + i + '" aria-controls="' + uid + '-card" aria-selected="false" style="--c:' + e.colour + '" data-i="' + i + '">' + esc(e.name) + '</button>';
    });
    tabs.innerHTML = html;
    card.id = uid + '-card';
    const btns = [...tabs.querySelectorAll('.tab')];
    let cur = -1;
    const inner = i => (n ? '<div class="n"><i></i>' + esc(n(i)) + '</div>' : '') + body(i);
    function show(i) {
      if (i === cur) return; cur = i;
      btns.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
      card.style.setProperty('--c', entries[i].colour);
      card.setAttribute('aria-labelledby', btns[i].id);
      card.innerHTML = '<div class="fade">' + inner(i) + '</div>';
    }
    // the info area keeps the height of its tallest entry, so switching never changes the page's length
    // (otherwise the names could slide under the cursor and switch again)
    function fixHeight() {
      card.style.minHeight = '';
      let max = 0;
      for (let i = 0; i < entries.length; i++) { card.innerHTML = '<div>' + inner(i) + '</div>'; max = Math.max(max, card.offsetHeight); }
      card.style.minHeight = max + 'px';
      const was = cur; cur = -1; if (was >= 0) { show(was); card.firstChild.classList.remove('fade'); }
    }
    let rt = 0;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fixHeight, 150); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fixHeight);
    fixHeight();
    tabs.addEventListener('mouseover', e => { if (MOB.matches) return; const b = e.target.closest('.tab'); if (b) show(+b.dataset.i); });
    tabs.addEventListener('focusin', e => { const b = e.target.closest('.tab'); if (b) show(+b.dataset.i); });
    tabs.addEventListener('click', e => {
      const b = e.target.closest('.tab'); if (!b) return;
      show(+b.dataset.i);
      if (MOB.matches) card.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'nearest' });
    });
    // arrow keys move between names (one tab stop for the whole list)
    tabs.addEventListener('keydown', e => {
      const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return; e.preventDefault(); btns[(cur + d + btns.length) % btns.length].focus();
    });
    return { show, count: btns.length };
  }

  // homepage: the four selected projects
  window.mountSelected = function (root) {
    const P = window.SELECTED || [];
    if (!P.length) { root.hidden = true; return; }
    folder(root, P.map(p => ({ name: p.name, colour: p.colour })), i => {
      const p = P[i];
      const shots = p.previews && p.previews.length ? '<div class="shots">' + p.previews.map((s, k) => '<img src="' + esc(s) + '" alt="" loading="lazy" decoding="async" style="--k:' + k + '">').join('') + '</div>' : '';
      if (p.pubs) return shots + pubsHtml(p.pubs);
      return shots + (p.line ? '<p>' + esc(p.line) + '</p>' : '') + (p.link ? '<a class="go" href="' + esc(p.link.href) + '">' + esc(p.link.text) + '</a>' : '');
    }, i => pad(i + 1) + ' / ' + pad(P.length)).show(0);
  };

  // build page: every project, grouped
  window.mountBuild = function (root) {
    const flat = [];
    (window.BUILD || []).forEach(g => g.items.forEach((it, k) => flat.push({ it, g, k })));
    // the hand-drawn group words (js/hand-words.js) where there is one; the svg's own label is dropped, the list is aria-hidden
    const W = window.HAND_WORDS || {};
    const drawn = g => W[g.slug] ? W[g.slug].svg.replace(/^<svg /, '<svg style="height:' + W[g.slug].h + 'px" focusable="false" ').replace(/ role="img"| aria-label="[^"]*"/g, '') : null;
    const f = folder(root, flat.map(x => ({ name: x.it.name, colour: x.g.colour, group: x.g.group, groupHtml: drawn(x.g) })), i => {
      const { it } = flat[i];
      if (it.venue !== undefined) return pubsHtml([{ title: it.name, venue: it.venue, url: it.url }]);
      const pic = it.image ? '<img class="pic' + (it.phone ? ' phone' : '') + '" src="' + esc(it.image) + '" alt="" loading="lazy" decoding="async">' : '';
      return pic + (it.line ? '<p>' + esc(it.line) + '</p>' : '') + (it.href ? '<a class="go" href="' + esc(it.href) + '">have a look</a>' : '');
    });
    // built.html#ui-ux (or any group's slug) opens on that group's first project
    const fromHash = () => { const gi = flat.findIndex(x => x.g.slug === location.hash.slice(1)); return gi >= 0 ? gi : -1; };
    f.show(Math.max(0, fromHash()));
    addEventListener('hashchange', () => { const gi = fromHash(); if (gi >= 0) f.show(gi); });
  };
})();

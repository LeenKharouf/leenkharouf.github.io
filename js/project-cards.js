/* project-cards.js: draws project cards from window.PROJECTS (js/projects.js). drafts are never shown. */
(function () {
  var ROOT = new URL('../', document.currentScript.src);
  var href = function (p) { return /^https?:/.test(p) ? p : new URL(p, ROOT).href; };
  var esc = function (s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ext = function (p) { return /^https?:/.test(p) ? ' target="_blank" rel="noopener"' : ''; };
  var tags = function (p) {
    return '<ul class="tags">' + (p.status ? '<li class="tag t-status">' + esc(p.status) + '</li>' : '') +
      p.tags.map(function (t) { return '<li class="tag t-' + esc(t) + '">' + esc(t) + '</li>'; }).join('') + '</ul>';
  };
  var live = function () { return (window.PROJECTS || []).filter(function (p) { return !p.draft; }); };
  var onBuilt = function () { return live().filter(function (p) { return p.onBuilt !== false; }); };

  function card(p) {
    var img = p.phones
      ? '<div class="card-img phones">' + p.phones.map(function (src) { return '<img src="' + href(src) + '" alt="" loading="lazy" decoding="async">'; }).join('') + '</div>'
      : p.image
      ? '<div class="card-img' + (p.fit === 'contain' ? ' contain' : '') + '"' + (p.bg ? ' style="background:' + esc(p.bg) + '"' : '') + '><img src="' + href(p.image) + '" alt="" loading="lazy" decoding="async"></div>'
      : '<div class="card-img blank" aria-hidden="true">' + esc(p.title) + '</div>';
    return '<a class="card" href="' + href(p.url) + '"' + ext(p.url) + ' data-tags="' + esc(p.tags.join(' ')) + '">' + img +
      '<div class="card-body"><h3 class="card-title">' + esc(p.title) + '</h3>' +
      (p.line ? '<p class="card-line">' + esc(p.line) + '</p>' : '') + tags(p) + '</div></a>';
  }
  function row(p) {
    return '<li class="row" data-tags="' + esc(p.tags.join(' ')) + '"><a href="' + href(p.url) + '"' + ext(p.url) + '>' +
      '<span class="row-thumb">' + (p.image ? '<img src="' + href(p.image) + '" alt="" loading="lazy" decoding="async">' : '') + '</span>' +
      '<span class="row-text"><span class="row-title">' + esc(p.title) + '</span>' +
      (p.line ? '<span class="row-line">' + esc(p.line) + '</span>' : '') + '</span>' + tags(p) + '</a></li>';
  }

  window.renderProjects = {
    big: function (el) { el.innerHTML = onBuilt().filter(function (p) { return p.size === 'big'; }).map(card).join(''); },
    small: function (el) { el.innerHTML = onBuilt().filter(function (p) { return p.size !== 'big'; }).map(row).join(''); },
    home: function (el) {
      el.innerHTML = live().filter(function (p) { return p.home; })
        .sort(function (a, b) { return a.home - b.home; }).map(card).join('');
    }
  };
})();

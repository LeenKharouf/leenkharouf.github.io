/* vroom-embed.js: sizes the vroom NFC demo (demos/vroom-nfc) wherever it's embedded.
   mark the frame with data-vroom. the demo runs the full width of the window and is never taller than the
   screen minus the header: we tell it how much room there is, it crops its drawing to fit and tells us its height. */
(function () {
  function frames() { return [].slice.call(document.querySelectorAll('iframe[data-vroom]')); }
  function room() {
    var nav = document.querySelector('nav.site-nav');
    var vh = Math.min(window.innerHeight, document.documentElement.clientHeight || window.innerHeight);
    return Math.floor(vh - (nav ? nav.getBoundingClientRect().height : 0));
  }
  function tell(f) { try { f.contentWindow.postMessage({ vroomMax: room() }, '*'); } catch (e) {} }
  addEventListener('message', function (e) {
    frames().forEach(function (f) {
      if (e.source !== f.contentWindow || !e.data) return;
      if (e.data.vroomHeight) f.style.height = Math.min(e.data.vroomHeight, room()) + 'px';
      if (e.data.vroomAsk) tell(f);
    });
  });
  var t = 0;
  addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { frames().forEach(tell); }, 120); });
  function init() { frames().forEach(function (f) { f.addEventListener('load', function () { tell(f); }); tell(f); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

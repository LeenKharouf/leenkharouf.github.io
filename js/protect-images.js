// Stops casual saving of images and videos: no right-click menu and no dragging on them.
// Only images and videos: links and text elsewhere still right-click normally.
(() => {
  const onImage = e => e.target instanceof Element && e.target.closest('img, picture, video, .no-save');
  document.addEventListener('contextmenu', e => { if (onImage(e)) e.preventDefault(); });
  document.addEventListener('dragstart', e => { if (onImage(e)) e.preventDefault(); });
})();

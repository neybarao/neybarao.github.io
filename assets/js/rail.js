/* Arrows and mouse drag for the screen rails. Touch, trackpad and arrow keys scroll natively. */
document.querySelectorAll('.rail').forEach(function (rail) {
  var track = rail.querySelector('.rail__track');
  var nav = rail.querySelector('.rail__nav');
  var btns = nav.querySelectorAll('button');
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  function update() {
    var max = track.scrollWidth - track.clientWidth;
    nav.hidden = max < 8;
    track.classList.toggle('can-drag', max >= 8);
    btns[0].disabled = track.scrollLeft < 8;
    btns[1].disabled = track.scrollLeft > max - 8;
  }
  nav.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var figs = track.children;
    var step = figs.length > 1 ? figs[1].offsetLeft - figs[0].offsetLeft : track.clientWidth;
    var n = Math.max(1, Math.floor(track.clientWidth / step) - 1);
    track.scrollBy({ left: step * n * Number(b.dataset.rail), behavior: calm.matches ? 'auto' : 'smooth' });
  });
  var x0 = null, s0 = 0;
  track.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !track.classList.contains('can-drag')) return;
    x0 = e.clientX; s0 = track.scrollLeft;
    track.setPointerCapture(e.pointerId);
  });
  track.addEventListener('pointermove', function (e) {
    if (x0 === null) return;
    if (Math.abs(e.clientX - x0) > 3) track.classList.add('is-drag');
    track.scrollLeft = s0 - (e.clientX - x0);
  });
  function end() { x0 = null; track.classList.remove('is-drag'); }
  track.addEventListener('pointerup', end);
  track.addEventListener('pointercancel', end);
  track.addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
});

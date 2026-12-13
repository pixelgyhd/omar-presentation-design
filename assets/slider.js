/* Designs slider: native horizontal scroll (momentum on a phone, no page
   overflow), arrows and keys on a desktop, slow autoplay that stops for good
   the first time anyone touches it. Clicking a slide still opens the lightbox. */
(function () {
  var root = document.querySelector('[data-slider]');
  if (!root) return;
  var cards = [].slice.call(root.querySelectorAll('.dcard'));
  if (!cards.length) return;

  var posEl = document.querySelector('[data-dpos]');
  var fillEl = document.querySelector('[data-dfill]');
  var prevBtn = document.querySelector('[data-dprev]');
  var nextBtn = document.querySelector('[data-dnext]');

  var reduce = false;
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function posOf(i) { return cards[i].offsetLeft - cards[0].offsetLeft; }
  function maxScroll() { return Math.max(0, root.scrollWidth - root.clientWidth); }

  function nearest() {
    var x = root.scrollLeft, best = 0, bd = Infinity;
    for (var i = 0; i < cards.length; i++) {
      var d = Math.abs(posOf(i) - x);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  function go(n) {
    if (n < 0) n = cards.length - 1;
    if (n > cards.length - 1) n = 0;
    var left = Math.min(posOf(n), maxScroll());
    if (reduce) root.scrollLeft = left;
    else root.scrollTo({ left: left, behavior: 'smooth' });
  }

  /* depth: cards to the right of the active one recede, darken and shrink */
  var touched = [];
  function depth(i) {
    if (reduce) return;
    var w = cards[0].offsetWidth || 1;
    var base = cards[0].offsetLeft;
    var x = root.scrollLeft;
    var keep = [];
    for (var j = i - 1; j <= i + 4; j++) {
      if (j < 0 || j >= cards.length) continue;
      var c = cards[j];
      var k = (c.offsetLeft - base - x) / w;
      if (k < -0.6) continue;
      var m = Math.max(0, Math.min(k, 1.6));
      c.style.setProperty('--ry', (-m * 3.2).toFixed(2) + 'deg');
      c.style.setProperty('--sc', (1 - m * 0.035).toFixed(3));
      c.style.setProperty('--tz', (-m * 36).toFixed(1) + 'px');
      c.style.setProperty('--sh', (m * 0.26).toFixed(3));
      keep.push(j);
    }
    for (var q = 0; q < touched.length; q++) {
      if (keep.indexOf(touched[q]) === -1) {
        var o = cards[touched[q]];
        o.style.removeProperty('--ry'); o.style.removeProperty('--sc');
        o.style.removeProperty('--tz'); o.style.removeProperty('--sh');
      }
    }
    touched = keep;
  }

  var raf = 0;
  function paint() {
    raf = 0;
    var i = nearest();
    if (posEl) posEl.innerHTML = '<b>' + pad(i + 1) + '</b> / ' + pad(cards.length);
    if (fillEl) {
      var m = maxScroll();
      fillEl.style.width = (m > 0 ? (root.scrollLeft / m) * 100 : 100) + '%';
    }
    depth(i);
  }
  function queue() { if (!raf) raf = requestAnimationFrame(paint); }

  root.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);

  /* ---- autoplay ---- */
  var timer = null, inView = false, stopped = false;
  function tick() {
    if (document.hidden) return;
    go(nearest() + 1);
  }
  function start() {
    if (reduce || stopped || !inView || timer) return;
    timer = setInterval(tick, 6000);
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function halt() { stopped = true; stop(); }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        inView = e.isIntersecting && e.intersectionRatio >= 0.4;
        if (inView) start(); else stop();
      });
    }, { threshold: [0, 0.4, 0.75] }).observe(root);
  } else { inView = true; start(); }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });

  /* ---- desktop drag ---- */
  var down = false, sx = 0, sl = 0, moved = 0, suppress = false;
  root.addEventListener('pointerdown', function (e) {
    halt();
    if (e.pointerType !== 'mouse') return;
    down = true; sx = e.clientX; sl = root.scrollLeft; moved = 0;
    root.classList.add('dragging');
  });
  window.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - sx;
    if (Math.abs(dx) > moved) moved = Math.abs(dx);
    root.scrollLeft = sl - dx;
  });
  window.addEventListener('pointerup', function () {
    if (!down) return;
    down = false;
    root.classList.remove('dragging');
    if (moved > 6) {
      suppress = true;
      setTimeout(function () { suppress = false; }, 80);
    }
    var i = nearest();
    if (moved > Math.max(40, cards[i].offsetWidth * 0.18)) {
      /* a decisive drag carries on to the next slide, a small one falls back */
      var dir = (root.scrollLeft - sl) > 0 ? 1 : -1;
      go(i + dir);
    } else {
      go(i);
    }
  });
  window.addEventListener('pointercancel', function () {
    if (!down) return;
    down = false;
    root.classList.remove('dragging');
    go(nearest());
  });

  /* a drag must not turn into a click that opens the lightbox */
  root.addEventListener('click', function (e) {
    if (suppress) { e.preventDefault(); e.stopPropagation(); suppress = false; }
  }, true);

  root.addEventListener('touchstart', halt, { passive: true });
  root.addEventListener('wheel', halt, { passive: true });
  root.addEventListener('mouseenter', function () { if (timer) stop(); });

  root.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); halt(); go(nearest() + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); halt(); go(nearest() - 1); }
  });

  if (prevBtn) prevBtn.addEventListener('click', function () { halt(); go(nearest() - 1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { halt(); go(nearest() + 1); });

  paint();
  window.addEventListener('load', paint);
})();

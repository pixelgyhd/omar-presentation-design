/* Slide lightbox: click any .dcard in a designs grid to open it full size.
   No dependencies, keyboard and touch aware, and the page still works with it off. */
(function () {
  var cards = [].slice.call(document.querySelectorAll('.dcard'));
  if (!cards.length) return;

  var items = cards.map(function (c) {
    var img = c.querySelector('img');
    var num = c.querySelector('.dnum');
    var name = c.querySelector('.dname');
    return {
      src: img ? (img.getAttribute('data-full') || img.getAttribute('src')) : '',
      alt: img ? (img.getAttribute('alt') || '') : '',
      num: num ? num.textContent.replace(/\s+/g, ' ').trim() : '',
      name: name ? name.textContent.replace(/\s+/g, ' ').trim() : ''
    };
  });
  var total = items.length;
  var i = 0, lastFocus = null, lb = null, imgEl, numEl, nameEl, ofEl, fullEl, stage, closeBtn, prevBtn, nextBtn;

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function build() {
    lb = document.createElement('div');
    lb.className = 'lb';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Slide viewer');
    lb.innerHTML =
      '<div class="lbbar">' +
        '<span class="lbnum" aria-hidden="true"></span>' +
        '<span class="lbname"></span>' +
        '<span class="lbof" aria-hidden="true"></span>' +
        '<span class="lbsp"></span>' +
        '<a class="lbfull" target="_blank" rel="noopener">Full size</a>' +
        '<button class="lbx" type="button" aria-label="Close">' +
          '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1l12 12M13 1L1 13"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="lbstage">' +
        '<button class="lbnav prev" type="button" aria-label="Previous slide">' +
          '<svg viewBox="0 0 12 20" aria-hidden="true"><path d="M10 1L2 10l8 9"/></svg>' +
        '</button>' +
        '<img class="lbimg" alt="">' +
        '<button class="lbnav next" type="button" aria-label="Next slide">' +
          '<svg viewBox="0 0 12 20" aria-hidden="true"><path d="M2 1l8 9-8 9"/></svg>' +
        '</button>' +
      '</div>';
    document.body.appendChild(lb);
    imgEl = lb.querySelector('.lbimg');
    numEl = lb.querySelector('.lbnum');
    nameEl = lb.querySelector('.lbname');
    ofEl = lb.querySelector('.lbof');
    fullEl = lb.querySelector('.lbfull');
    stage = lb.querySelector('.lbstage');
    closeBtn = lb.querySelector('.lbx');
    prevBtn = lb.querySelector('.lbnav.prev');
    nextBtn = lb.querySelector('.lbnav.next');

    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', function () { go(i - 1); });
    nextBtn.addEventListener('click', function () { go(i + 1); });
    stage.addEventListener('click', function (e) { if (e.target === stage) close(); });
    imgEl.addEventListener('click', function (e) { e.stopPropagation(); });

    var x0 = null, y0 = null;
    stage.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { x0 = null; return; }
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var t = e.changedTouches[0];
      var dx = t.clientX - x0, dy = t.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4) go(i + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  function render() {
    var it = items[i];
    imgEl.setAttribute('src', it.src);
    imgEl.setAttribute('alt', it.alt);
    numEl.textContent = it.num || pad(i + 1);
    nameEl.textContent = it.name;
    ofEl.textContent = '/ ' + pad(total);
    fullEl.setAttribute('href', it.src);
    prevBtn.style.visibility = total > 1 ? '' : 'hidden';
    nextBtn.style.visibility = total > 1 ? '' : 'hidden';
    [i - 1, i + 1].forEach(function (j) {
      var n = (j + total) % total;
      if (n !== i && items[n].src) { var p = new Image(); p.src = items[n].src; }
    });
  }

  var scrollY = 0;
  function lock() {
    scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
    var sw = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.overflow = 'hidden';
    document.body.classList.add('lb-open');
    if (sw > 0) document.body.style.paddingRight = sw + 'px';
  }
  function unlock() {
    document.documentElement.style.overflow = '';
    document.body.classList.remove('lb-open');
    document.body.style.paddingRight = '';
    window.scrollTo(0, scrollY);
  }

  function go(n) {
    i = (n % total + total) % total;
    render();
  }

  function open(n) {
    if (!lb) build();
    i = (n % total + total) % total;
    lastFocus = document.activeElement;
    render();
    lock();
    lb.classList.add('on');
    void lb.offsetWidth;
    lb.classList.add('in');
    closeBtn.focus({ preventScroll: true });
  }

  function close() {
    if (!lb || !lb.classList.contains('on')) return;
    lb.classList.remove('in');
    var done = function () {
      lb.classList.remove('on');
      imgEl.removeAttribute('src');
      unlock();
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    };
    var reduce = false;
    try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (reduce) done(); else setTimeout(done, 220);
  }

  cards.forEach(function (c, n) {
    c.addEventListener('click', function (e) { e.preventDefault(); open(n); });
  });

  document.addEventListener('keydown', function (e) {
    if (!lb || !lb.classList.contains('on')) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(total - 1); }
    else if (e.key === 'Tab') {
      var f = [closeBtn, fullEl, prevBtn, nextBtn];
      var k = f.indexOf(document.activeElement);
      e.preventDefault();
      var nx = (k + (e.shiftKey ? -1 : 1) + f.length) % f.length;
      f[nx].focus();
    }
  });
})();

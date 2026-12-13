(function () {

  /* ---------- header backdrop on scroll ---------- */
  var head = document.querySelector('header');
  if (head) {
    var ticking = false;
    var syncHead = function () {
      ticking = false;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      if (y > 24) head.classList.add('scrolled'); else head.classList.remove('scrolled');
    };
    var queueHead = function () {
      if (!ticking) { ticking = true; (window.requestAnimationFrame || function (f) { setTimeout(f, 16); })(syncHead); }
    };
    syncHead();
    window.addEventListener('scroll', queueHead, { passive: true });
    window.addEventListener('resize', queueHead);
    window.addEventListener('load', syncHead);
  }

  var videos = [].slice.call(document.querySelectorAll('video'));
  if (!videos.length) return;
  var reduce = false;
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* data-autoplay="desktop" keeps a video still on phones until it is tapped */
  function narrow() {
    try { return matchMedia('(max-width: 720px)').matches; } catch (e) { return false; }
  }
  function allowAuto(v) {
    return !(v && v.getAttribute('data-autoplay') === 'desktop' && narrow());
  }

  function fmt(t) {
    if (!isFinite(t) || t < 0) return '0:00';
    var m = Math.floor(t / 60), s = Math.floor(t % 60);
    if (s === 60) { m++; s = 0; }
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function onlyPlaying(v) {
    videos.forEach(function (o) { if (o !== v && !o.paused) o.pause(); });
  }

  /* ---------- home page cards ---------- */
  var cards = videos.filter(function (v) { return v.hasAttribute('data-card'); });
  if (cards.length) {
    var ratios = new Map();
    var cardIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        ratios.set(e.target, e.isIntersecting ? e.intersectionRatio : 0);
      });
      var best = null, bestR = 0;
      cards.forEach(function (v) {
        var r = ratios.get(v) || 0;
        if (r > bestR) { bestR = r; best = v; }
      });
      cards.forEach(function (v) {
        if (v === best && bestR >= 0.35 && !reduce && allowAuto(v)) {
          if (v.paused) { onlyPlaying(v); var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        } else if (!v.paused) {
          v.pause();
        }
      });
    }, { threshold: [0, 0.35, 0.6, 0.9] });
    cards.forEach(function (v) {
      cardIO.observe(v);
      var label = v.parentNode ? v.parentNode.querySelector('.vd') : null;
      function stamp() { if (label && isFinite(v.duration)) label.textContent = fmt(v.duration); }
      v.addEventListener('loadedmetadata', stamp);
      if (v.readyState >= 1) stamp();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) cards.forEach(function (v) { v.pause(); });
    });
  }

  /* ---------- work page player ---------- */
  var pv = document.getElementById('deckvideo');
  if (!pv) return;
  var player = pv.closest('.player') || pv.parentNode;
  var btnPlay = document.getElementById('vpp');
  var btnSnd = document.getElementById('vsnd');
  var btnFs = document.getElementById('vfs');
  var prog = document.getElementById('vprog');
  var fill = document.getElementById('vfill');
  var cur = document.getElementById('vcur');
  var tot = document.getElementById('vtot');

  /* ---------- playback states: loading and failure must be visible ---------- */
  var errEl = player ? player.querySelector('.verr') : null;
  var ERR = 'The video did not load. Tap play to try again.';
  function setLoading(on) {
    if (player) player.classList.toggle('is-loading', !!on);
    if (btnPlay) btnPlay.setAttribute('aria-busy', on ? 'true' : 'false');
  }
  function clearError() {
    if (player) player.classList.remove('is-error');
    if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
  }
  function showError(msg) {
    setLoading(false);
    if (player) player.classList.add('is-error');
    if (errEl) { errEl.textContent = msg || ERR; errEl.hidden = false; }
  }
  function retry() {
    clearError();
    setLoading(true);
    var s = pv.getAttribute('data-retry-src');
    if (s && !pv.getAttribute('src')) pv.setAttribute('src', s);
    try { pv.load(); } catch (e) {}
  }

  function paint() {
    var d = isFinite(pv.duration) ? pv.duration : 0;
    if (fill) fill.style.width = d ? (pv.currentTime / d * 100) + '%' : '0%';
    if (cur) cur.textContent = fmt(pv.currentTime);
    if (tot) tot.textContent = d ? fmt(d) : (pv.getAttribute('data-duration') || fmt(d));
    if (prog) {
      prog.setAttribute('aria-valuemax', String(Math.round(d)));
      prog.setAttribute('aria-valuenow', String(Math.round(pv.currentTime)));
      prog.setAttribute('aria-valuetext', fmt(pv.currentTime) + ' of ' + fmt(d));
    }
    if (player) player.classList.toggle('is-playing', !pv.paused);
    if (btnPlay) btnPlay.setAttribute('aria-label', pv.paused ? 'Play' : 'Pause');
  }
  var userPaused = false;
  var sndLabel = null;
  function toggle() {
    if (pv.paused) {
      userPaused = false;
      onlyPlaying(pv);
      /* a deliberate tap may start with sound; autoplay never does */
      if (pv.hasAttribute('data-sound-on-play') && pv.muted) { pv.muted = false; if (sndLabel) sndLabel(); }
      if (!pv.getAttribute('src')) retry(); else { clearError(); setLoading(true); }
      var p = pv.play();
      if (p && p.catch) p.catch(function () { showError(ERR); });
    } else {
      userPaused = true;
      pv.pause();
      setLoading(false);
    }
  }
  function seekTo(clientX) {
    if (!prog || !isFinite(pv.duration)) return;
    var r = prog.getBoundingClientRect();
    var pct = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    pv.currentTime = pct * pv.duration;
    paint();
  }

  if (btnPlay) btnPlay.addEventListener('click', toggle);
  pv.addEventListener('click', toggle);
  pv.addEventListener('play', paint);
  pv.addEventListener('pause', paint);
  pv.addEventListener('timeupdate', paint);
  pv.addEventListener('loadedmetadata', paint);
  pv.addEventListener('ended', paint);
  pv.addEventListener('playing', function () { setLoading(false); clearError(); });
  pv.addEventListener('canplay', function () { if (pv.paused) setLoading(false); });
  pv.addEventListener('seeked', function () { if (pv.paused) setLoading(false); });
  pv.addEventListener('waiting', function () { setLoading(true); });
  pv.addEventListener('stalled', function () { if (!pv.paused) setLoading(true); });
  pv.addEventListener('error', function () {
    var s = pv.getAttribute('src') || pv.currentSrc;
    if (s) pv.setAttribute('data-retry-src', s);
    showError(ERR);
    /* drop the dead source so the poster stays clean instead of a broken-media glyph */
    if (pv.getAttribute('src')) { pv.removeAttribute('src'); try { pv.load(); } catch (e) {} }
  });
  pv.addEventListener('ended', function () { setLoading(false); });
  paint();

  if (btnSnd) {
    sndLabel = function () {
      btnSnd.textContent = pv.muted ? 'Sound on' : 'Mute';
      btnSnd.classList.toggle('on', !pv.muted);
    };
    btnSnd.addEventListener('click', function () { pv.muted = !pv.muted; sndLabel(); });
    sndLabel();
  }

  if (prog) {
    prog.addEventListener('pointerdown', function (e) {
      seekTo(e.clientX);
      try { prog.setPointerCapture(e.pointerId); } catch (err) {}
      var move = function (ev) { seekTo(ev.clientX); };
      var up = function () {
        prog.removeEventListener('pointermove', move);
        prog.removeEventListener('pointerup', up);
        prog.removeEventListener('pointercancel', up);
      };
      prog.addEventListener('pointermove', move);
      prog.addEventListener('pointerup', up);
      prog.addEventListener('pointercancel', up);
    });
    prog.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { pv.currentTime = Math.min(pv.duration || 0, pv.currentTime + 5); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { pv.currentTime = Math.max(0, pv.currentTime - 5); e.preventDefault(); }
    });
  }

  if (btnFs) {
    btnFs.addEventListener('click', function () {
      var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      if (fsEl) {
        (document.exitFullscreen || document.webkitExitFullscreen || function () {}).call(document);
      } else if (player.requestFullscreen) {
        var r = player.requestFullscreen();
        if (r && r.catch) r.catch(function () {});
      } else if (player.webkitRequestFullscreen) {
        player.webkitRequestFullscreen();
      } else if (pv.webkitEnterFullscreen) {
        pv.webkitEnterFullscreen();
      }
    });
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting && e.intersectionRatio >= 0.5) {
        if (pv.paused && !reduce && !userPaused && allowAuto(pv)) { onlyPlaying(pv); setLoading(true); var p = pv.play(); if (p && p.catch) p.catch(function () { setLoading(false); }); }
      } else {
        if (!pv.paused) pv.pause();
        setLoading(false);
        userPaused = false;
      }
    });
  }, { threshold: [0, 0.5, 0.75] });
  io.observe(pv);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && !pv.paused) pv.pause();
  });
})();

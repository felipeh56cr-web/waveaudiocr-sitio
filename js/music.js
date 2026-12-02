/* WAVE AUDIO — reproductor global de música de fondo
   Una sola instancia de <audio> para todo el sitio. Expone window.WaveMusic:
     play() · pause() · toggle() · setVolume(0–1) · setMuted(bool) · duck() · unduck()
   La pista y el volumen inicial se configuran en js/media.js (WAVE.music). */
(function () {
  'use strict';
  if (window.WaveMusic) return;                       // nunca dos instancias

  var cfg = (window.WAVE && window.WAVE.music) || {};
  var root = document.getElementById('music');
  if (!root || !cfg.src || !window.Audio) { if (root) root.hidden = true; return; }

  var KEY = 'wave.music';
  var FADE_IN = 900, FADE_OUT = 350;
  var btnToggle = root.querySelector('.music__toggle');
  var btnMore = root.querySelector('.music__more');
  var btnMute = root.querySelector('.music__mute');
  var range = /** @type {HTMLInputElement} */ (root.querySelector('.music__range'));
  var label = root.querySelector('.music__label');

  /* ---------- Preferencias guardadas ---------- */
  var pref = { wantsPlay: true, volume: typeof cfg.volume === 'number' ? cfg.volume : 0.45, muted: false };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (typeof saved.wantsPlay === 'boolean') pref.wantsPlay = saved.wantsPlay;
      if (typeof saved.volume === 'number' && saved.volume >= 0 && saved.volume <= 1) pref.volume = saved.volume;
      if (typeof saved.muted === 'boolean') pref.muted = saved.muted;
    }
  } catch (e) { /* almacenamiento bloqueado: se usan los valores por defecto */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch (e) {} }

  /* ---------- Audio (instancia única) ---------- */
  var audio = new Audio();
  audio.preload = 'none';
  audio.loop = true;
  audio.src = cfg.src;
  audio.volume = 0;
  audio.muted = pref.muted;

  // iOS no permite cambiar el volumen por código: ahí solo se ofrece silenciar.
  var volumeSettable = (function () { var t = new Audio(); t.volume = 0.5; return t.volume === 0.5; })();
  if (!volumeSettable) root.classList.add('music--no-volume');

  // Fundidos con temporizador (no con requestAnimationFrame) para que también
  // terminen cuando la pestaña no se está pintando.
  var fadeTimer = 0;
  function cancelFade() { window.clearInterval(fadeTimer); fadeTimer = 0; }
  function fadeTo(target, ms, done) {
    cancelFade();
    if (!volumeSettable || ms <= 0) { audio.volume = target; if (done) done(); return; }
    var from = audio.volume, t0 = Date.now();
    fadeTimer = window.setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / ms);
      audio.volume = Math.max(0, Math.min(1, from + (target - from) * k));
      if (k >= 1) { cancelFade(); if (done) done(); }
    }, 30);
  }

  /* ---------- Estado e interfaz ---------- */
  var ducked = false;        // un video con sonido está sonando
  var waiting = false;       // el navegador bloqueó el inicio automático
  var failed = false;
  var starting = false;

  var T = function (es) { return window.WaveI18n ? window.WaveI18n.t(es) : es; };
  if (window.WaveI18n) window.WaveI18n.onChange(function () { render(); });

  function render() {
    var playing = !audio.paused && !ducked;
    root.dataset.state = failed ? 'error' : waiting ? 'waiting' : playing ? 'playing' : 'paused';
    root.classList.toggle('is-muted', pref.muted);
    btnToggle.setAttribute('aria-label', T(playing ? 'Pausar música' : 'Reproducir música'));
    btnMute.setAttribute('aria-label', T(pref.muted ? 'Activar sonido' : 'Silenciar'));
    btnMute.setAttribute('aria-pressed', String(pref.muted));
    label.textContent = T(waiting ? 'Activar música' : playing ? (pref.muted ? 'En silencio' : 'Sonando') : 'Música');
    range.value = String(Math.round(pref.volume * 100));
    range.style.setProperty('--fill', range.value + '%');
    range.setAttribute('aria-valuetext', range.value + ' %');
  }

  function start() {
    if (failed || starting || ducked || document.hidden) return Promise.resolve(false);
    if (!audio.paused) return Promise.resolve(true);
    starting = true;
    audio.volume = volumeSettable ? 0 : pref.volume;
    var p;
    try { p = audio.play(); } catch (err) { p = Promise.reject(err); }
    if (!p || !p.then) p = Promise.resolve();
    return p.then(function () {
      starting = false; waiting = false;
      fadeTo(pref.volume, FADE_IN);
      announce();
      render();
      return true;
    }).catch(function (err) {
      starting = false;
      if (err && err.name === 'NotAllowedError') { waiting = true; armUnlock(); }   // autoplay bloqueado
      else if (err && err.name !== 'AbortError') { fail(); }
      render();
      return false;
    });
  }
  function stop() {
    if (audio.paused) { render(); return; }
    fadeTo(0, FADE_OUT, function () { audio.pause(); render(); });
  }
  function fail() { failed = true; waiting = false; root.hidden = true; }
  audio.addEventListener('error', fail);
  audio.addEventListener('pause', render);
  audio.addEventListener('playing', render);

  /* ---------- Inicio con la primera interacción si el autoplay está bloqueado ---------- */
  var unlockArmed = false;
  var UNLOCK_EVENTS = ['pointerdown', 'keydown', 'touchend'];
  function onFirstGesture(e) {
    if (e.type === 'keydown' && (e.key === 'Tab' || e.key === 'Shift' || e.key === 'Escape')) return;
    disarmUnlock();
    if (root.contains(e.target)) return;              // el propio reproductor decide
    if (pref.wantsPlay) start();
  }
  function armUnlock() {
    if (unlockArmed) return; unlockArmed = true;
    UNLOCK_EVENTS.forEach(function (ev) { document.addEventListener(ev, onFirstGesture, { capture: true, passive: true }); });
  }
  function disarmUnlock() {
    unlockArmed = false;
    UNLOCK_EVENTS.forEach(function (ev) { document.removeEventListener(ev, onFirstGesture, { capture: true }); });
  }

  /* ---------- Una sola pestaña sonando a la vez ---------- */
  var channel = null, tabId = String(Math.random()).slice(2);
  try { channel = new BroadcastChannel('wave-music'); } catch (e) {}
  function announce() { if (channel) channel.postMessage({ playing: tabId }); }
  if (channel) channel.onmessage = function (e) {
    if (e.data && e.data.playing && e.data.playing !== tabId && !audio.paused) { cancelFade(); audio.pause(); render(); }
  };

  /* ---------- API pública ---------- */
  var api = {
    play: function () { pref.wantsPlay = true; save(); waiting = false; disarmUnlock(); return start(); },
    pause: function () { pref.wantsPlay = false; save(); waiting = false; disarmUnlock(); stop(); },
    toggle: function () { if (!audio.paused) api.pause(); else api.play(); },
    setVolume: function (v) {
      pref.volume = Math.max(0, Math.min(1, v));
      if (pref.volume > 0 && pref.muted) { pref.muted = false; audio.muted = false; }
      save();
      if (!audio.paused && !ducked) { cancelFade(); audio.volume = pref.volume; }
      render();
    },
    setMuted: function (m) { pref.muted = !!m; audio.muted = pref.muted; save(); render(); },
    /* Cede el sonido a un video y lo recupera después */
    duck: function () { if (ducked) return; ducked = true; stop(); render(); },
    unduck: function () { if (!ducked) return; ducked = false; if (pref.wantsPlay && !waiting) start(); render(); },
    get playing() { return !audio.paused; }
  };
  window.WaveMusic = api;

  /* ---------- Controles ---------- */
  btnToggle.addEventListener('click', function () { api.toggle(); });
  btnMute.addEventListener('click', function () { api.setMuted(!pref.muted); });
  range.addEventListener('input', function () { api.setVolume(Number(range.value) / 100); });
  btnMore.addEventListener('click', function () {
    var open = !root.classList.contains('is-open');
    root.classList.toggle('is-open', open);
    btnMore.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('pointerdown', function (e) {
    if (!root.contains(/** @type {Node} */ (e.target)) && root.classList.contains('is-open')) {
      root.classList.remove('is-open'); btnMore.setAttribute('aria-expanded', 'false');
    }
  });

  /* Al salir de la pestaña (p. ej. al abrir WhatsApp) se pausa; al volver, continúa */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (!audio.paused) { cancelFade(); audio.pause(); } }
    else if (pref.wantsPlay && !waiting && !ducked) start();
  });

  /* ---------- Arranque ---------- */
  root.hidden = false;
  render();
  var saveData = navigator.connection && navigator.connection.saveData;
  if (pref.wantsPlay && !saveData) start();           // si el navegador lo bloquea, espera el primer gesto
})();

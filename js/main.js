/* WAVE AUDIO — interacciones del sitio (sin dependencias) */
(function () {
  'use strict';

  /** @typedef {HTMLButtonElement & { _name?: string }} GearButton  botón "Agregar a la cotización" */
  /** @typedef {HTMLButtonElement & { _item?: any, _video?: HTMLVideoElement, _label?: HTMLElement }} GalleryButton  elemento de la galería */

  var CONFIG = window.WAVE || { whatsapp: '50670134029', gallery: [] };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // Idioma (js/i18n.js): T('texto en español') devuelve el texto en el idioma elegido.
  var I18N = window.WaveI18n || { t: function (s) { return s; }, onChange: function () {}, locale: function () { return 'es-CR'; } };
  var T = I18N.t;

  function waUrl(text) {
    var base = 'https://wa.me/' + CONFIG.whatsapp;
    return text ? base + '?text=' + encodeURIComponent(text) : base;
  }

  /* ---------- Enlaces de WhatsApp con mensaje inicial ---------- */
  function applyWaLinks() { $$('[data-wa]').forEach(function (a) { a.href = waUrl(a.getAttribute('data-wa')); }); }
  applyWaLinks();
  I18N.onChange(applyWaLinks);

  /* ---------- Equipo elegido para la cotización ----------
     El visitante agrega equipo desde el catálogo y aparece en el formulario.
     Se recuerda en su navegador mientras arma la solicitud. */
  var Picked = (function () {
    var KEY = 'wave.quote.items';
    var known = (CONFIG.equipment || []).map(function (e) { return e.name; });
    var names = [];
    try { names = (JSON.parse(localStorage.getItem(KEY) || '[]') || []).filter(function (n) { return known.indexOf(n) >= 0; }); } catch (e) { names = []; }
    var fns = [];
    function save() { try { localStorage.setItem(KEY, JSON.stringify(names)); } catch (e) {} fns.forEach(function (fn) { fn(); }); }
    return {
      list: function () { return names.slice(); },
      has: function (n) { return names.indexOf(n) >= 0; },
      toggle: function (n) { if (this.has(n)) names = names.filter(function (x) { return x !== n; }); else names.push(n); save(); },
      remove: function (n) { names = names.filter(function (x) { return x !== n; }); save(); },
      clear: function () { names = []; save(); },
      onChange: function (fn) { fns.push(fn); }
    };
  })();

  /* ---------- Navegación ---------- */
  var nav = $('#nav');
  var waFloat = $('.wa-float');
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle('is-solid', y > 40);
    waFloat.classList.toggle('is-visible', y > 360);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var menu = $('#menu');
  var toggle = $('#navToggle');
  var menuLabel = function () { toggle.setAttribute('aria-label', T(toggle.getAttribute('aria-expanded') === 'true' ? 'Cerrar menú' : 'Abrir menú')); };
  menuLabel();
  I18N.onChange(menuLabel);
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', T(open ? 'Cerrar menú' : 'Abrir menú'));
    nav.classList.toggle('menu-open', open);
    document.body.classList.toggle('is-locked', open);
    if (open) {
      menu.hidden = false;
      void menu.offsetWidth;            // fuerza el reflow para que la transición corra
      menu.classList.add('is-open');
    } else {
      menu.classList.remove('is-open');
      window.setTimeout(function () { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 300);
    }
  }
  toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
  });
  window.matchMedia('(min-width: 901px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });

  /* Sección activa en el menú */
  var navLinks = $$('.nav__links a');
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (l) { l.classList.toggle('is-current', l.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { spy.observe(s); });
  }

  /* ---------- Aparición al desplazarse ---------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var revealIO = new IntersectionObserver(function (entries) {
      var shown = 0;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        /** @type {HTMLElement} */ (en.target).style.setProperty('--d', Math.min(shown++, 5) * 80 + 'ms');
        en.target.classList.add('is-in');
        revealIO.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { revealIO.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Video de portada ---------- */
  var heroVideo = $('#heroVideo');
  var heroPause = $('#heroPause');
  var saveData = navigator.connection && navigator.connection.saveData;
  var userPaused = false;
  var heroCfg = CONFIG.hero || {};
  var heroPortrait = window.matchMedia('(orientation: portrait) and (max-width: 900px)').matches;
  var heroPick = (heroPortrait && heroCfg.portrait) || heroCfg.landscape || null;
  if (heroVideo && heroPick) {
    heroVideo.setAttribute('data-src', heroPick.src);
    if (heroPick.poster) {
      heroVideo.poster = heroPick.poster;
      heroVideo.parentNode.style.backgroundImage = 'url("' + heroPick.poster + '")';
    }
  }
  if (heroVideo && !reduceMotion && !saveData) {
    var heroSpeed = typeof CONFIG.heroSpeed === 'number' ? CONFIG.heroSpeed : 0.6;
    var applySpeed = function () { heroVideo.defaultPlaybackRate = heroSpeed; heroVideo.playbackRate = heroSpeed; };
    heroVideo.addEventListener('loadedmetadata', applySpeed);
    heroVideo.addEventListener('play', applySpeed);
    heroVideo.src = heroVideo.getAttribute('data-src');
    applySpeed();
    heroVideo.addEventListener('playing', function () { heroVideo.classList.add('is-playing'); heroPause.hidden = false; });
    var tryPlay = function () { var p = heroVideo.play(); if (p && p.catch) p.catch(function () {}); };
    tryPlay();
    var pauseLabel = function () { heroPause.textContent = T(userPaused ? 'Reproducir video' : 'Pausar video'); };
    pauseLabel();
    I18N.onChange(pauseLabel);
    heroPause.addEventListener('click', function () {
      userPaused = !userPaused;
      if (userPaused) heroVideo.pause(); else tryPlay();
      pauseLabel();
      heroPause.setAttribute('aria-pressed', String(userPaused));
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        if (userPaused) return;
        if (entries[0].isIntersecting) tryPlay(); else heroVideo.pause();
      }, { threshold: 0.05 }).observe(heroVideo);
    }
  }

  /* ---------- Ondas de sonido (canvas) ---------- */
  (function wave() {
    var canvas = $('#heroWave');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var w = 0, h = 0, dpr = 1, raf = 0, visible = true;
    var lines = [
      { amp: 0.20, freq: 1.4, speed: 0.00042, alpha: 0.55, width: 1.2 },
      { amp: 0.30, freq: 0.9, speed: -0.00030, alpha: 0.26, width: 1 },
      { amp: 0.14, freq: 2.3, speed: 0.00060, alpha: 0.16, width: 1 }
    ];
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    }
    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      var mid = h * 0.55, step = Math.max(4, w / 180);
      lines.forEach(function (l) {
        ctx.beginPath();
        for (var x = 0; x <= w + step; x += step) {
          var k = x / w;
          var env = Math.sin(Math.PI * k);                       // se apaga hacia los bordes
          var y = mid + Math.sin(k * Math.PI * 2 * l.freq + t * l.speed * 6) * h * l.amp * env
                      + Math.sin(k * Math.PI * 7 + t * l.speed * 11) * h * 0.04 * env;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(205, 228, 255,' + l.alpha + ')';
        ctx.lineWidth = l.width;
        ctx.stroke();
      });
    }
    function loop(t) { draw(t); raf = requestAnimationFrame(loop); }
    function start() { if (!raf && visible && !reduceMotion && !document.hidden) raf = requestAnimationFrame(loop); }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) start(); else stop(); }).observe(canvas);
    }
    resize(); start();
  })();

  /* ---------- Luz que sigue el cursor en servicios ---------- */
  if (canHover) {
    $$('.svc__item').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ---------- Nuestro equipo ---------- */
  (function () {
    var grid = $('#gearGrid'), filters = $('#gearFilters');
    var items = CONFIG.equipment || [];
    if (!grid || !items.length) { var sec = $('#equipo'); if (sec) sec.hidden = true; return; }
    var CATS = { todo: 'Todo', sonido: 'Sonido', iluminacion: 'Iluminación', dj: 'DJ', pantallas: 'Pantallas', efectos: 'Efectos', estructura: 'Estructura' };
    var current = 'todo';
    var cards = [], more = null;

    // Se arma de nuevo al cambiar de idioma (conserva el filtro elegido).
    function build() {
      grid.textContent = ''; filters.textContent = '';
      filters.setAttribute('aria-label', T('Filtrar equipo por categoría'));
      cards = items.map(function (it) {
        var name = T(it.name), type = T(it.type);
        var li = document.createElement('li');
        li.className = 'gear__item';
        li.dataset.cat = it.cat;
        li.hidden = !(current === 'todo' || it.cat === current);
        var fig = document.createElement('figure');
        fig.className = 'gear__media';
        var img = document.createElement('img');
        img.src = 'assets/img/equipo/' + it.img + '.jpg';
        img.alt = name + ' — ' + type;
        img.width = 800; img.height = 800;
        img.loading = 'lazy'; img.decoding = 'async';
        fig.appendChild(img);
        var body = document.createElement('div');
        body.className = 'gear__body';
        var cat = document.createElement('p'); cat.className = 'gear__cat'; cat.textContent = T(CATS[it.cat] || it.cat);
        var h = document.createElement('h3'); h.className = 'gear__name'; h.textContent = name;
        var ty = document.createElement('p'); ty.className = 'gear__type'; ty.textContent = type;
        var desc = document.createElement('p'); desc.className = 'gear__desc'; desc.textContent = T(it.desc);
        var add = /** @type {GearButton} */ (document.createElement('button'));
        add.type = 'button';
        add.className = 'gear__add';
        add._name = it.name;                                // nombre original (español): clave de la cotización
        add.addEventListener('click', function () { Picked.toggle(it.name); });
        // Consulta directa por WhatsApp sobre este equipo
        var ask = document.createElement('a');
        ask.className = 'gear__ask';
        ask.href = waUrl(T('Hola WAVE AUDIO, quiero información sobre el equipo:') + ' ' + name + ' (' + type + ').');
        ask.target = '_blank'; ask.rel = 'noopener';
        ask.textContent = T('Consultar');
        ask.setAttribute('aria-label', T('Consultar por WhatsApp sobre') + ' ' + name);
        var actions = document.createElement('div');
        actions.className = 'gear__actions';
        actions.append(add, ask);
        body.append(cat, h, ty, desc, actions);
        li.append(fig, body);
        grid.appendChild(li);
        return li;
      });
      var used = Object.keys(CATS).filter(function (k) { return k === 'todo' || items.some(function (it) { return it.cat === k; }); });
      var buttons = used.map(function (k) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'gear__filter' + (k === current ? ' is-on' : '');
        b.setAttribute('aria-pressed', String(k === current));
        var n = k === 'todo' ? items.length : items.filter(function (it) { return it.cat === k; }).length;
        b.textContent = T(CATS[k]);
        var c = document.createElement('span'); c.className = 'gear__count'; c.textContent = n; b.appendChild(c);
        b.addEventListener('click', function () {
          current = k;
          buttons.forEach(function (x) { var on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
          cards.forEach(function (li) { li.hidden = !(k === 'todo' || li.dataset.cat === k); });
          fitMore();
        });
        filters.appendChild(b);
        return b;
      });

      // Tarjeta de cierre: ocupa el espacio libre de la última fila (o la fila entera si no sobra nada).
      more = document.createElement('li');
      more.className = 'gear__more';
      var logo = document.createElement('img');
      logo.src = 'assets/brand/logo-wave-audio.png';
      logo.alt = 'WAVE AUDIO';
      logo.width = 1620; logo.height = 705;
      logo.loading = 'lazy'; logo.decoding = 'async';
      var txt = document.createElement('div');
      txt.className = 'gear__more-text';
      var t1 = document.createElement('p'); t1.className = 'gear__more-title'; t1.textContent = T('¿Necesita equipo para su evento?');
      var t2 = document.createElement('p'); t2.className = 'gear__more-sub'; t2.textContent = T('Lo armamos a la medida: alquiler solo o con montaje y técnico.');
      txt.append(t1, t2);
      cta = document.createElement('a');
      cta.className = 'btn btn--solid';
      more.append(logo, txt, cta);
      grid.appendChild(more);
      syncPicked();
      fitMore();
    }

    // Estado de "Agregar a la cotización" en cada tarjeta y botón de cierre
    var cta = null;
    function syncPicked() {
      $$('.gear__add', grid).forEach(function (/** @type {GearButton} */ b) {
        var on = Picked.has(b._name);
        b.setAttribute('aria-pressed', String(on));
        b.textContent = T(on ? 'En mi cotización' : 'A mi cotización');
        // el nombre accesible empieza con el texto visible del botón (lectores de pantalla y control por voz)
        b.setAttribute('aria-label', b.textContent + ': ' + T(b._name));
      });
      if (!cta) return;
      var n = Picked.list().length;
      cta.textContent = '';
      if (n) {
        cta.href = '#cotizar'; cta.removeAttribute('target'); cta.removeAttribute('rel');
        cta.appendChild(document.createTextNode(T('Ver mi cotización')));
        var badge = document.createElement('span'); badge.className = 'gear__more-count'; badge.textContent = String(n);
        cta.appendChild(badge);
      } else {
        cta.href = waUrl(T('Hola WAVE AUDIO, quiero cotizar alquiler de equipo para mi evento.'));
        cta.target = '_blank'; cta.rel = 'noopener';
        cta.textContent = T('Cotizar alquiler');
      }
    }
    Picked.onChange(syncPicked);

    function fitMore() {
      if (!more) return;
      var cols = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length || 1;
      var visible = cards.filter(function (li) { return !li.hidden; }).length;
      var rest = visible % cols;
      var span = rest === 0 ? cols : cols - rest;
      more.style.gridColumn = 'span ' + span;
      more.classList.toggle('is-wide', span >= 2);
    }
    build();
    I18N.onChange(build);
    window.addEventListener('resize', fitMore);
  })();

  /* ---------- Galería + visor ---------- */
  var gallery = $('#gallery');
  var items = CONFIG.gallery || [];
  var lightbox = $('#lightbox');
  var stage = $('#lightboxStage');
  var caption = $('#lightboxCaption');
  var current = 0;
  var opener = null;

  // Mantiene la reproducción dentro del tramo [start, end] del video
  function clip(video, item) {
    var start = item.start || 0;
    video.addEventListener('loadedmetadata', function () { if (start) video.currentTime = start; });
    video.addEventListener('timeupdate', function () {
      if (item.end && video.currentTime >= item.end) video.currentTime = start;
      else if (video.currentTime < start - 0.3) video.currentTime = start;
    });
    video.addEventListener('ended', function () { video.currentTime = start; var p = video.play(); if (p && p.catch) p.catch(function () {}); });
  }

  var autoPreview = !reduceMotion && !(navigator.connection && navigator.connection.saveData) && 'IntersectionObserver' in window;
  var previewIO = autoPreview ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var btn = /** @type {GalleryButton} */ (en.target), v = btn._video;
      if (en.isIntersecting && !document.body.classList.contains('is-locked')) {
        if (!v) {
          v = btn._video = document.createElement('video');
          v.muted = true; v.playsInline = true; v.preload = 'auto'; v.loop = !btn._item.end;
          v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
          clip(v, btn._item);
          v.addEventListener('playing', function () { btn.classList.add('is-previewing'); });
          v.src = btn._item.src;
          btn.insertBefore(v, btn.firstChild.nextSibling);
        }
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      } else if (v) { v.pause(); }
    });
  }, { threshold: 0.3 }) : null;

  items.forEach(function (item, i) {
    var btn = /** @type {GalleryButton} */ (document.createElement('button'));
    btn.type = 'button';
    btn.className = 'gallery__item reveal' + (item.size ? ' gallery__item--' + item.size : '');
    btn._item = item;

    var img = document.createElement('img');
    img.src = item.type === 'video' ? item.poster : item.src;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    btn.appendChild(img);

    if (item.type === 'video') {
      var play = document.createElement('span');
      play.className = 'gallery__play';
      btn.appendChild(play);
      if (previewIO) previewIO.observe(btn);        // se reproduce en silencio al entrar en pantalla
    }
    if (item.label) {
      var label = document.createElement('span');
      label.className = 'gallery__label';
      btn.appendChild(label);
      btn._label = label;
    }
    galleryText(btn);
    btn.addEventListener('click', function () { openLightbox(i, btn); });
    gallery.appendChild(btn);
    if (typeof revealIO !== 'undefined') revealIO.observe(btn); else btn.classList.add('is-in');
  });

  // Textos de cada miniatura de la galería (se repiten al cambiar de idioma)
  function galleryText(btn) {
    var item = btn._item;
    btn.setAttribute('aria-label', T(item.type === 'video' ? 'Ver video' : 'Ampliar') + ': ' + T(item.alt));
    if (btn._label) btn._label.textContent = T(item.label);
  }
  I18N.onChange(function () {
    $$('.gallery__item').forEach(galleryText);
    if (lightbox.open) caption.textContent = T(items[current].alt) + '  ·  ' + (current + 1) + ' / ' + items.length;
  });

  function render() {
    var item = items[current];
    stage.textContent = '';
    var el;
    if (item.type === 'video') {
      el = document.createElement('video');
      el.src = item.src; el.poster = item.poster || '';
      el.muted = true; el.controls = true; el.autoplay = true; el.playsInline = true; el.loop = !item.end;
      clip(el, item);
      el.setAttribute('aria-label', T(item.alt));
    } else {
      el = document.createElement('img');
      el.src = item.src; el.alt = T(item.alt);
    }
    stage.appendChild(el);
    // Los videos abren sin sonido para no pisar la música; si el visitante
    // activa el audio del video, la música cede y vuelve al silenciarlo o pausarlo.
    if (window.WaveMusic) {
      window.WaveMusic.unduck();
      if (item.type === 'video') {
        var syncMusic = function () {
          if (!el.isConnected) return;
          if (!el.muted && el.volume > 0 && !el.paused) window.WaveMusic.duck(); else window.WaveMusic.unduck();
        };
        ['volumechange', 'play', 'pause'].forEach(function (ev) { el.addEventListener(ev, syncMusic); });
      }
    }
    caption.textContent = T(item.alt) + '  ·  ' + (current + 1) + ' / ' + items.length;
  }
  function openLightbox(i, from) {
    current = i; opener = from || null;
    $$('.gallery__item').forEach(function (b) { if (b._video) b._video.pause(); });
    render();
    if (lightbox.showModal) lightbox.showModal(); else lightbox.setAttribute('open', '');
    document.body.classList.add('is-locked');
  }
  function closeLightbox() { if (lightbox.close) lightbox.close(); else { lightbox.removeAttribute('open'); onLightboxClose(); } }
  function onLightboxClose() {
    stage.textContent = '';                         // detiene cualquier video
    document.body.classList.remove('is-locked');
    if (window.WaveMusic) window.WaveMusic.unduck();
    $$('.gallery__item').forEach(function (b) {
      if (!b._video) return;
      var r = b.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) { var p = b._video.play(); if (p && p.catch) p.catch(function () {}); }
    });
    if (opener) opener.focus();
  }
  function go(dir) { current = (current + dir + items.length) % items.length; render(); }

  lightbox.addEventListener('close', onLightboxClose);
  $('#lbClose').addEventListener('click', closeLightbox);
  $('#lbPrev').addEventListener('click', function () { go(-1); });
  $('#lbNext').addEventListener('click', function () { go(1); });
  lightbox.addEventListener('click', function (e) { if (e.target === lightbox || e.target === stage) closeLightbox(); });
  lightbox.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  });
  var touchX = null;
  stage.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX; touchX = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  });

  /* ---------- Formulario de cotización → WhatsApp ----------
     Resumen en vivo de lo que se va a enviar, equipo elegido del catálogo y
     mensaje ordenado por secciones. Todo en el idioma elegido (js/i18n.js). */
  var form = $('#quoteForm');
  var status = $('#formStatus');
  var fecha = $('#f-fecha');
  var today = new Date();
  fecha.min = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');

  var val = function (n) { var el = form.elements[n]; return el ? String(el.value || '').trim() : ''; };
  // Para un grupo de opciones (tipo de evento) el aviso va en el grupo, no en cada botón.
  function fieldTarget(name) { var el = form.elements[name]; return el && !el.tagName ? $('#g-' + name) : el; }

  function setError(name, msg) {
    var target = fieldTarget(name);
    var box = $('#e-' + name);
    if (msg) {
      target.setAttribute('aria-invalid', 'true');
      target.setAttribute('aria-describedby', 'e-' + name);
      box.textContent = msg; box.hidden = false;
    } else {
      target.removeAttribute('aria-invalid');
      target.removeAttribute('aria-describedby');
      box.hidden = true; box.textContent = '';
    }
    return !msg;
  }
  var rules = {
    tipo: function (v) { return v ? '' : T('Seleccione el tipo de evento.'); },
    nombre: function (v) { return v ? '' : T('Escriba su nombre.'); },
    telefono: function (v) { return v.replace(/\D/g, '').length >= 8 ? '' : T('Escriba un teléfono válido, por ejemplo 8888-8888.'); },
    correo: function (v) { return !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : T('Revise el correo: falta algo, por ejemplo nombre@correo.com.'); }
  };
  Object.keys(rules).forEach(function (name) {
    var el = form.elements[name];
    if (el.tagName) {
      el.addEventListener('blur', function () {
        if (this.value.trim() || this.getAttribute('aria-invalid')) setError(name, rules[name](this.value.trim()));
      });
    } else {
      $('#g-' + name).addEventListener('change', function () { setError(name, rules[name](val(name))); });
    }
  });

  function formatDate(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    var s = new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(I18N.locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function formatTime(hhmm) {
    if (!/^\d{2}:\d{2}$/.test(hhmm)) return '';
    var p = hhmm.split(':');
    return new Date(2000, 0, 1, +p[0], +p[1]).toLocaleTimeString(I18N.locale(), { hour: 'numeric', minute: '2-digit' });
  }

  // Datos de la solicitud, agrupados como llegan por WhatsApp.
  function collect() {
    var servicios = $$('input[name="servicios"]:checked', form).map(function (c) { return c.value; });
    var equipo = Picked.list().map(function (n) { return T(n); });
    return [
      { title: T('Evento'), rows: [
        [T('Tipo de evento'), val('tipo')],
        [T('Fecha'), formatDate(val('fecha'))],
        [T('Hora de inicio'), formatTime(val('hora'))],
        [T('Invitados'), val('invitados')],
        [T('Ubicación'), val('ubicacion')],
        [T('Espacio'), val('espacio')]
      ] },
      { title: T('Servicios'), list: servicios },
      { title: T('Equipo del catálogo'), list: equipo },
      { title: T('Contacto'), rows: [
        [T('Nombre'), val('nombre')],
        [T('WhatsApp o teléfono'), val('telefono')],
        [T('Correo'), val('correo')]
      ] },
      { title: T('Detalles'), text: val('detalle') }
    ];
  }

  function buildMessage() {
    var out = ['*' + T('Solicitud de cotización') + ' — WAVE AUDIO*'];
    collect().forEach(function (sec) {
      var lines = [];
      if (sec.rows) sec.rows.forEach(function (r) { if (r[1]) lines.push(r[0] + ': ' + r[1]); });
      if (sec.list) sec.list.forEach(function (x) { lines.push('• ' + x); });
      if (sec.text) lines.push(sec.text);
      if (lines.length) out.push('', '*' + sec.title.toUpperCase() + '*', lines.join('\n'));
    });
    return out.join('\n');
  }

  /* Resumen en vivo */
  var sumList = $('#summaryList'), sumEmpty = $('#summaryEmpty'), sumState = $('#summaryState');
  function renderSummary() {
    sumList.textContent = '';
    var any = false;
    collect().forEach(function (sec) {
      var value = sec.rows ? null : sec.list ? sec.list.join(', ') : sec.text;
      var rows = sec.rows ? sec.rows : [[sec.title, value]];
      rows.forEach(function (r) {
        if (!r[1]) return;
        any = true;
        var dt = document.createElement('dt'); dt.textContent = r[0];
        var dd = document.createElement('dd'); dd.textContent = r[1].length > 160 ? r[1].slice(0, 157) + '…' : r[1];
        sumList.append(dt, dd);
      });
    });
    sumEmpty.hidden = any;
    var missing = [];
    if (rules.tipo(val('tipo'))) missing.push(T('Tipo de evento'));
    if (rules.nombre(val('nombre'))) missing.push(T('Nombre'));
    if (rules.telefono(val('telefono'))) missing.push(T('WhatsApp o teléfono'));
    sumState.classList.toggle('is-ready', !missing.length);
    sumState.textContent = missing.length ? T('Falta:') + ' ' + missing.join(', ') : T('Lista para enviar');
  }

  /* Equipo elegido en el catálogo */
  var pickedList = $('#pickedList'), pickedEmpty = $('#pickedEmpty');
  function renderPicked() {
    var names = Picked.list();
    pickedList.textContent = '';
    names.forEach(function (n) {
      var li = document.createElement('li');
      li.appendChild(document.createTextNode(T(n)));
      var x = document.createElement('button');
      x.type = 'button'; x.textContent = '×';
      x.setAttribute('aria-label', T('Quitar de la cotización') + ': ' + T(n));
      x.addEventListener('click', function () { Picked.remove(n); });
      li.appendChild(x);
      pickedList.appendChild(li);
    });
    pickedEmpty.hidden = names.length > 0;
  }
  Picked.onChange(function () { renderPicked(); renderSummary(); });

  form.addEventListener('input', renderSummary);
  form.addEventListener('change', renderSummary);
  renderPicked();
  renderSummary();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstBad = null;
    Object.keys(rules).forEach(function (name) {
      var ok = setError(name, rules[name](val(name)));
      if (!ok && !firstBad) firstBad = name;
    });
    if (firstBad) {
      status.textContent = '';
      var el = form.elements[firstBad];
      (el.tagName ? el : el[0]).focus();
      return;
    }

    var message = buildMessage();
    var url = waUrl(message);
    window.open(url, '_blank', 'noopener');
    showDone(url, message);
  });

  // Después de armar la solicitud: la página no puede saber si WhatsApp se abrió ni si el cliente
  // presionó enviar, así que no dice "¡Listo!": indica el último paso y ofrece copiar el mensaje.
  function showDone(url, message) {
    status.textContent = '';
    var icon = document.createElement('span'); icon.className = 'qdone__icon qdone__icon--step'; icon.setAttribute('aria-hidden', 'true'); icon.textContent = '→';
    var box = document.createElement('div');
    var t1 = document.createElement('p'); t1.className = 'qdone__title'; t1.textContent = T('Último paso: envíe el mensaje en WhatsApp');
    var t2 = document.createElement('p'); t2.className = 'qdone__text'; t2.textContent = T('Abrimos WhatsApp con su solicitud ya escrita. Presione enviar allí: hasta entonces no nos llega nada.');
    var actions = document.createElement('div'); actions.className = 'qdone__actions';
    var again = document.createElement('a'); again.href = url; again.target = '_blank'; again.rel = 'noopener'; again.textContent = T('¿No se abrió? Abrir WhatsApp');
    var copy = document.createElement('button'); copy.type = 'button'; copy.textContent = T('Copiar el mensaje');
    copy.addEventListener('click', function () {
      var done = function () { copy.textContent = T('Mensaje copiado'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(message).then(done, function () { window.prompt(T('Copie el mensaje:'), message); });
      else window.prompt(T('Copie el mensaje:'), message);
    });
    var edit = document.createElement('button'); edit.type = 'button'; edit.textContent = T('Editar la solicitud');
    edit.addEventListener('click', function () { status.textContent = ''; form.elements.tipo[0].focus(); });
    actions.append(again, copy, edit);
    box.append(t1, t2, actions);
    status.append(icon, box);
  }

  // Al cambiar de idioma: el resumen, el equipo y los avisos se escriben de nuevo en el idioma nuevo.
  I18N.onChange(function () {
    Object.keys(rules).forEach(function (n) { setError(n, ''); });
    status.textContent = '';
    renderPicked();
    renderSummary();
  });

  /* ---------- Año del copyright ---------- */
  $('#year').textContent = String(new Date().getFullYear());
})();

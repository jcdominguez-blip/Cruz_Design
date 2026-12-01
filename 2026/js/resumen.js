/**
 * RESUMEN 2026 — CRUZ ESTUDIO
 * Loader de entrada (isotipo), revelado por líneas (estilo Obys), carrusel
 * circular 3D del índice, scroll suave (Lenis del sitio), videos diferidos,
 * folios del PDF y medición.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isPdf = /[?&]pdf\b/.test(location.search);
  var topbar = document.getElementById('topbar');
  var BAR = function () { return topbar ? topbar.offsetHeight : 0; };

  /* ── Medición (gtag del sitio). ?c=<contacto> identifica a quién se envió el link ── */
  var contacto = new URLSearchParams(location.search).get('c') || '(directo)';
  function track(name, params) {
    try {
      if (typeof gtag === 'function') gtag('event', name, Object.assign({ contacto: contacto, pieza: 'resumen_2026' }, params || {}));
    } catch (e) { /* sin medición no se rompe nada */ }
  }
  track('resumen_open');

  /* ═════════ Idioma (ES/EN) ═════════ */
  // Usa la misma preferencia que todo el sitio (localStorage 'cruz-lang',
  // motor /java/i18n.js). El texto fuente está en español; en inglés se
  // reemplaza con js/resumen-i18n.js ANTES de dividir líneas y armar el carrusel.
  var lang = (function () {
    try { if (window.CruzI18n) return window.CruzI18n.get(); return localStorage.getItem('cruz-lang') || 'es'; } catch (e) { return 'es'; }
  })();
  if (lang !== 'en') lang = 'es';
  var UI = (window.RESUMEN_UI || {})[lang] || { drag: 'Arrastrar', spinning: 'Girando', open: 'Ver caso', pick: 'Traer', case: 'Caso', page: 'Pág.', brand: 'Cruz Estudio', review: 'Resumen 2026' };

  var T_SEL = '.cover-eyebrow, .cover-meta, .cover-title .li, .cover-lead p, .btn, .btn-util, .tb-links a, .tb-pdf, .sec-label, .h2, .letter-right p, .cc-hint, .cc-caption p, .idx-row span, .case-meta span, .h3, .case-thesis p, .case-scope li, .ct-row h4, .ct-row p, .m-note > p, .m-note li, .case-live, .closing-title, .closing-copy p, .print-contact p';
  var T_ATTR = ['alt', 'aria-label', 'data-sec', 'data-scope'];
  function translatePage() {
    if (lang !== 'en' || !window.RESUMEN_EN) return;
    var D = window.RESUMEN_EN;
    var norm = function (x) { return x.replace(/\s+/g, ' ').trim(); };
    document.querySelectorAll(T_SEL).forEach(function (el) {
      var v = D[norm(el.innerHTML)];
      if (v != null) el.innerHTML = v;
    });
    document.querySelectorAll('[alt],[aria-label],[data-sec],[data-scope]').forEach(function (el) {
      T_ATTR.forEach(function (a) { var o = el.getAttribute(a); if (o && D[o] != null) el.setAttribute(a, D[o]); });
    });
    if (D.__title) document.title = D.__title;
    var md = document.querySelector('meta[name="description"]');
    if (md && D.__desc) md.setAttribute('content', D.__desc);
    // PDF en inglés y mensajes prearmados en inglés
    document.querySelectorAll('a[href$="Resumen-2026-Cruz-Estudio.pdf"]').forEach(function (a) {
      a.setAttribute('href', 'Resumen-2026-Cruz-Estudio-EN.pdf');
    });
    var wa = 'https://wa.me/5491161105751?text=' + encodeURIComponent('Hi Cruz Estudio, I saw your 2026 Review and would like to talk about a project for 2027.');
    document.querySelectorAll('a[href^="https://wa.me/5491161105751?text="]').forEach(function (a) { a.setAttribute('href', wa); });
    document.querySelectorAll('a[href^="mailto:estudiocruzdesign@gmail.com?subject="]').forEach(function (a) {
      a.setAttribute('href', 'mailto:estudiocruzdesign@gmail.com?subject=' + encodeURIComponent('Quick meeting — 2026 Review') + '&body=' + encodeURIComponent('Hi Cruz Estudio, I would like to book a 15-minute call. Suggested times: '));
    });
  }
  translatePage();

  /* ═════════ Scroll suave ═════════ */
  var lenis = null;
  function initLenis() {
    if (reduce || isPdf || typeof Lenis === 'undefined') return;
    var s = document.createElement('style');
    s.textContent = 'html.lenis,html.lenis body{height:auto}.lenis.lenis-smooth{scroll-behavior:auto!important}.lenis.lenis-stopped{overflow:hidden}';
    document.head.appendChild(s);
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
  }

  function goTo(hash) {
    var el = document.querySelector(hash);
    if (!el) return;
    var off = hash === '#inicio' ? 0 : -BAR() + 1;
    if (lenis) lenis.scrollTo(el, { offset: off, duration: 1.4 });
    else window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + off, behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', hash);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2 || a.classList.contains('cc-card')) return;
    e.preventDefault();
    goTo(a.getAttribute('href'));
  });

  /* ═════════ Revelado por líneas (máscara + subida escalonada) ═════════ */
  // Divide el texto en líneas reales midiendo offsetTop, conservando
  // <strong>/<em>/<br>. Cada línea queda en .ln (máscara) > .ln-i (sube).
  function splitLines(el) {
    if (el.__orig == null) el.__orig = el.innerHTML;
    var tmp = document.createElement('div');
    tmp.innerHTML = el.__orig;

    var tokens = [], space = false;
    (function walk(node, wraps) {
      Array.prototype.forEach.call(node.childNodes, function (c) {
        if (c.nodeType === 3) {
          (c.textContent.match(/\s+|\S+/g) || []).forEach(function (w) {
            if (/^\s/.test(w)) { space = true; return; }
            // glue: la palabra va pegada a la anterior (puntuación tras </strong>, etc.)
            tokens.push({ w: w, wraps: wraps, glue: !space && tokens.length > 0 && !tokens[tokens.length - 1].br });
            space = false;
          });
        } else if (c.nodeName === 'BR') {
          tokens.push({ br: true }); space = false;
        } else if (c.nodeType === 1) {
          walk(c, wraps.concat(c.cloneNode(false)));
        }
      });
    })(tmp, []);

    function build(t) {
      var n = document.createElement('span');
      n.className = 'w';
      n.textContent = t.w;
      t.span = n;
      for (var i = t.wraps.length - 1; i >= 0; i--) { var w = t.wraps[i].cloneNode(false); w.appendChild(n); n = w; }
      return n;
    }

    el.innerHTML = '';
    tokens.forEach(function (t, k) {
      if (t.br) { el.appendChild(document.createElement('br')); return; }
      if (k > 0 && !t.glue && !tokens[k - 1].br) el.appendChild(document.createTextNode(' '));
      el.appendChild(build(t));
    });

    var lines = [], cur = [], top = null, brNext = false;
    tokens.forEach(function (t) {
      if (t.br) { if (cur.length) lines.push(cur); cur = []; top = null; brNext = true; return; }
      var y = t.span.offsetTop;
      if (top !== null && Math.abs(y - top) > 4) { lines.push(cur); cur = []; }
      if (!cur.length) { top = y; cur.br = brNext; brNext = false; }
      cur.push(t);
    });
    if (cur.length) lines.push(cur);

    el.innerHTML = '';
    lines.forEach(function (line, i) {
      var mask = document.createElement('span'); mask.className = line.br ? 'ln ln-br' : 'ln';
      var inner = document.createElement('span'); inner.className = 'ln-i';
      inner.style.setProperty('--i', i);
      line.forEach(function (t, k) {
        if (k > 0 && !t.glue) inner.appendChild(document.createTextNode(' '));
        inner.appendChild(build(t));
      });
      mask.appendChild(inner);
      el.appendChild(mask);
      el.appendChild(document.createTextNode(' ')); // permite reacomodar en impresión
    });
    el.classList.add('is-split');
  }

  var lineEls = [];
  function prepareLines() {
    lineEls = Array.prototype.slice.call(document.querySelectorAll('[data-lines]'));
    lineEls.forEach(function (el) { splitLines(el); el.__w = el.clientWidth; });
    // Re-dividir si cambia el ancho real (resize, barra de scroll, fuentes)
    var pending = [], rt;
    function flush() { pending.forEach(function (el) { if (el.clientWidth !== el.__w) { splitLines(el); el.__w = el.clientWidth; } }); pending = []; }
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function (entries) {
        entries.forEach(function (en) { if (pending.indexOf(en.target) < 0) pending.push(en.target); });
        clearTimeout(rt); rt = setTimeout(flush, 120);
      });
      lineEls.forEach(function (el) { ro.observe(el); });
    } else {
      addEventListener('resize', function () { pending = lineEls.slice(); clearTimeout(rt); rt = setTimeout(flush, 200); });
    }
  }

  function startReveal() {
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-lines], .rv, .cc'));
    if (!('IntersectionObserver' in window) || reduce || isPdf) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        // también lo que quedó arriba (saltos por ancla o scroll muy rápido)
        if (!en.isIntersecting && en.boundingClientRect.top > 0) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });
    // Escalonado entre hermanos que entran juntos (titular → bajada → párrafos)
    items.forEach(function (el) {
      var p = el.parentElement, sibs = p ? Array.prototype.filter.call(p.children, function (c) { return c.matches('[data-lines], .rv'); }) : [];
      var k = sibs.indexOf(el);
      if (k > 0) el.style.setProperty('--d', Math.min(k, 5) * 90 + 'ms');
      if (el.classList.contains('rv') && k > 0) el.style.transitionDelay = Math.min(k, 5) * 0.07 + 's';
      io.observe(el);
    });
    // Red de seguridad: nada queda oculto
    setTimeout(function () { items.forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('is-in'); }); }, 4000);
  }

  /* ═════════ Loader de entrada (isotipo) ═════════ */
  function runLoader(done) {
    var ld = document.getElementById('loader');
    var seen = false;
    try { seen = sessionStorage.getItem('cruz-2026-loader') === '1'; } catch (e) {}
    if (!ld || reduce || isPdf || seen) {
      root.classList.add('no-loader');
      if (ld) ld.classList.add('is-done');
      done();
      return;
    }
    try { sessionStorage.setItem('cruz-2026-loader', '1'); } catch (e) {}
    root.classList.add('is-loading');
    if (lenis) lenis.stop();

    var imgs = Array.prototype.slice.call(ld.querySelectorAll('.ld-img'));
    // Precarga de las miniaturas que aparecen dentro del isotipo
    var ready = Promise.all(imgs.map(function (im) {
      return new Promise(function (res) { var i = new Image(); i.onload = i.onerror = res; i.src = im.getAttribute('href'); });
    }));
    var maxWait = new Promise(function (res) { setTimeout(res, 2600); });

    var T = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    requestAnimationFrame(function () { ld.classList.add('is-draw'); });

    T(1300)
      .then(function () { ld.classList.add('is-fill'); return Promise.race([ready, maxWait]); })
      .then(function () { return T(250); })
      .then(function () {
        // Secuencia de proyectos dentro del isotipo
        return imgs.reduce(function (p, im, i) {
          return p.then(function () {
            if (i > 0) imgs[i - 1].classList.remove('is-on');
            im.classList.add('is-on');
            return T(i === imgs.length - 1 ? 380 : 115);
          });
        }, Promise.resolve());
      })
      .then(function () {
        ld.classList.add('is-out');
        root.classList.remove('is-loading');
        if (lenis) lenis.start();
        setTimeout(done, 280);
        return T(1150);
      })
      .then(function () { ld.classList.add('is-done'); });
  }

  /* ═════════ Carrusel circular 3D del índice ═════════ */
  // Anillo de piezas en 3D. Arrastre 1:1 (mover el ancho de una card gira
  // una card), lanzamiento con imán al caso más cercano, giro con trackpad
  // horizontal, cursor propio que indica la acción y autoplay en reposo.
  function initCarousel() {
    var wrap = document.querySelector('[data-carousel]');
    if (!wrap) return;
    var stage = wrap.querySelector('.cc-stage');
    var ring = wrap.querySelector('.cc-ring');
    var cards = Array.prototype.slice.call(ring.querySelectorAll('.cc-card'));
    var cap = wrap.querySelector('.cc-caption');
    var fNum = cap.querySelector('[data-cc-num]'), fName = cap.querySelector('[data-cc-name]');
    var fSec = cap.querySelector('[data-cc-sec]'), fScope = cap.querySelector('[data-cc-scope]');
    var quick = Array.prototype.slice.call(cap.querySelectorAll('.cc-quick a'));
    var N = cards.length, STEP = 360 / N;
    var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

    var rot = 0, target = 0, R = 0, degPerPx = 0.2, tilt = -5, tiltT = -5;
    var dragging = false, moved = 0, lastX = 0, vel = 0, hover = false, visible = false;
    var front = -1, lastInteract = 0, hoverCard = -1;

    /* Cursor propio */
    var cur = null, curIn = null, cx = 0, cy = 0, tx = 0, ty = 0;
    if (fine) {
      cur = document.createElement('div');
      cur.className = 'cc-cursor';
      cur.setAttribute('aria-hidden', 'true');
      cur.innerHTML = '<span class="cc-cursor-in mono"><span data-cc-label>' + UI.drag + '</span></span>';
      document.body.appendChild(cur);
      curIn = cur.querySelector('.cc-cursor-in');
      stage.classList.add('has-cursor');
    }
    function cursorLabel() {
      if (!cur) return;
      var label = UI.drag, state = '';
      if (dragging && moved > 6) { label = UI.spinning; state = 'is-drag'; }
      else if (hoverCard > -1 && hoverCard === front) { label = UI.open; state = 'is-open'; }
      else if (hoverCard > -1) { label = UI.pick; state = 'is-pick'; }
      cur.querySelector('[data-cc-label]').textContent = label;
      curIn.className = 'cc-cursor-in mono ' + state + (hover ? ' is-on' : '');
    }

    function layout() {
      var w = cards[0].offsetWidth || 300;
      var gap = w * 0.1;
      R = (w + gap) / (2 * Math.tan(Math.PI / N));
      degPerPx = STEP / (w + gap);
      cards.forEach(function (c, i) { c.__a = i * STEP; });
    }

    function norm(a) { return ((a + 180) % 360 + 360) % 360 - 180; }

    function render() {
      ring.style.transform = 'translateZ(' + (-R) + 'px) rotateX(' + tilt.toFixed(2) + 'deg) rotateY(' + rot + 'deg)';
      var best = 0, bestAbs = 999;
      cards.forEach(function (c, i) {
        var rel = norm(c.__a + rot);
        var depth = Math.cos(rel * Math.PI / 180);
        c.style.transform = 'rotateY(' + c.__a + 'deg) translateZ(' + R + 'px)';
        c.style.opacity = (0.16 + 0.84 * Math.pow((depth + 1) / 2, 1.7)).toFixed(3);
        if (Math.abs(rel) < bestAbs) { bestAbs = Math.abs(rel); best = i; }
      });
      if (best !== front) setFront(best);
    }

    function setFront(i) {
      if (front > -1) cards[front].classList.remove('is-front');
      front = i;
      var c = cards[i];
      c.classList.add('is-front');
      quick.forEach(function (q, k) { q.classList.toggle('is-active', k === i); });
      cap.classList.add('is-swap');
      clearTimeout(cap.__t);
      cap.__t = setTimeout(function () {
        fNum.textContent = c.dataset.n + '/10';
        fName.textContent = c.dataset.name;
        fSec.textContent = c.dataset.sec;
        fScope.textContent = c.dataset.scope;
        cap.classList.remove('is-swap');
      }, 160);
      cursorLabel();
    }

    function snapTo(angle) { target = Math.round(angle / STEP) * STEP; }
    function goToCard(i) {
      target = rot + norm(-i * STEP - rot);
      lastInteract = performance.now();
    }

    /* Arrastre */
    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      dragging = true; moved = 0; lastX = e.clientX; vel = 0;
      stage.classList.add('is-drag');
      lastInteract = performance.now();
    });
    addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (hover) {
        var r = stage.getBoundingClientRect();
        tiltT = -5 + ((e.clientY - r.top) / r.height - 0.5) * 7;   // el anillo acompaña al cursor
      }
      if (!dragging) return;
      var dx = e.clientX - lastX;
      lastX = e.clientX; moved += Math.abs(dx);
      var d = dx * degPerPx;
      rot += d; target = rot;
      vel = vel * 0.6 + d * 0.4;                                   // velocidad suavizada
      lastInteract = performance.now();
      if (moved > 6) cursorLabel();
    });
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove('is-drag');
      snapTo(rot + Math.max(-2 * STEP, Math.min(2 * STEP, vel * 9)));                                     // lanzamiento: proyecta y se imanta
      vel = 0;
      lastInteract = performance.now();
      cursorLabel();
    }
    addEventListener('pointerup', endDrag);
    addEventListener('pointercancel', endDrag);

    /* Trackpad / rueda horizontal */
    var wheelT;
    stage.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;        // el scroll vertical sigue siendo de la página
      e.preventDefault();
      rot -= e.deltaX * degPerPx * 0.9; target = rot;
      lastInteract = performance.now();
      clearTimeout(wheelT);
      wheelT = setTimeout(function () { snapTo(rot); }, 140);
    }, { passive: false });

    stage.addEventListener('pointerenter', function () { hover = true; cursorLabel(); });
    stage.addEventListener('pointerleave', function () { hover = false; hoverCard = -1; tiltT = -5; cursorLabel(); });

    cards.forEach(function (c, i) {
      c.addEventListener('pointerenter', function () { hoverCard = i; cursorLabel(); });
      c.addEventListener('pointerleave', function () { if (hoverCard === i) hoverCard = -1; cursorLabel(); });
      c.addEventListener('click', function (e) {
        e.preventDefault();
        if (moved > 6) return;
        if (i === front && Math.abs(norm(c.__a + rot)) < STEP / 2) {
          track('resumen_cta', { cta: 'carrusel_' + c.dataset.n });
          goTo(c.getAttribute('href'));
        } else {
          goToCard(i);
        }
      });
      c.addEventListener('focus', function () { goToCard(i); });
    });
    quick.forEach(function (q, i) { q.addEventListener('mouseenter', function () { goToCard(i); }); });
    stage.setAttribute('tabindex', '0');
    stage.setAttribute('aria-label', UI.carousel || 'Carrusel de proyectos. Usá las flechas para recorrer.');
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { goToCard((front + 1) % N); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { goToCard((front - 1 + N) % N); e.preventDefault(); }
      if (e.key === 'Enter') { goTo(cards[front].getAttribute('href')); }
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { threshold: 0.15 }).observe(stage);
    }

    var lastAuto = performance.now();
    function tick(now) {
      if (!dragging) {
        rot += (target - rot) * 0.09;
        if (Math.abs(target - rot) < 0.01) rot = target;
        if (!reduce && visible && !hover && now - lastInteract > 4200 && now - lastAuto > 3600) {
          lastAuto = now; goToCard((front + 1) % N); lastInteract = now - 4200;
        }
      }
      tilt += (tiltT - tilt) * 0.06;
      if (cur) {
        cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22;
        cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      }
      if (visible || hover) render();
      requestAnimationFrame(tick);
    }
    layout(); render();
    addEventListener('resize', function () { layout(); render(); });
    requestAnimationFrame(tick);
  }

  /* ═════════ Videos: se cargan y reproducen solo en pantalla ═════════ */
  function initVideos() {
    var vids = document.querySelectorAll('video[data-src]');
    if (!('IntersectionObserver' in window)) {
      vids.forEach(function (v) { v.src = v.dataset.src; if (!reduce) v.play().catch(function () {}); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) {
          if (!v.src) { v.src = v.dataset.src; v.load(); }
          if (!reduce) v.play().catch(function () {});
        } else if (!v.paused) {
          v.pause();
        }
      });
    }, { rootMargin: '200px 0px', threshold: 0.01 });
    vids.forEach(function (v) { io.observe(v); });
  }

  /* ═════════ Barra: borde y contador de caso ═════════ */
  function initBar() {
    var counter = document.querySelector('[data-counter]');
    var ticking = false;
    function update() { ticking = false; topbar.classList.toggle('is-scrolled', scrollY > 8); }
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();

    if (!('IntersectionObserver' in window)) return;
    var seen = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var c = en.target;
        if (c.classList.contains('case')) {
          if (counter) counter.textContent = c.dataset.case;
          if (!seen[c.id]) { seen[c.id] = 1; track('resumen_case_view', { caso: c.dataset.case + ' ' + c.dataset.name }); }
        } else if (counter) {
          counter.textContent = c.id === 'charla' ? '10' : '00';
          if (c.id === 'charla' && !seen.charla) { seen.charla = 1; track('resumen_reach_end'); }
        }
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    document.querySelectorAll('.case, .cover, .letter, .index, .closing').forEach(function (s) { io.observe(s); });
  }

  /* ═════════ PDF: folios editoriales para la versión impresa ═════════ */
  // Los botones descargan el PDF pre-renderizado (Resumen-2026-Cruz-Estudio.pdf).
  // El @media print queda como respaldo si alguien imprime con Cmd/Ctrl+P.
  function addFolios() {
    document.querySelectorAll('.page, .case-open, .case-body, .case-extra').forEach(function (p, i) {
      if (p.querySelector(':scope > .folio')) return;
      var c = p.closest('.case');
      var left = c ? UI.case + ' ' + c.dataset.case + '<i></i>' + c.dataset.name : UI.brand + '<i></i>' + UI.review;
      var f = document.createElement('div');
      f.className = 'folio';
      f.setAttribute('aria-hidden', 'true');
      f.innerHTML = '<span>' + left + '</span><span>cruzestudio.com.ar/2026<i></i>' + UI.page + ' ' + String(i + 1).padStart(2, '0') + '</span>';
      p.appendChild(f);
    });
  }
  function eagerImages() {
    Array.prototype.forEach.call(document.images, function (im) { if (im.loading === 'lazy') im.loading = 'eager'; });
  }
  function allIn() { document.querySelectorAll('[data-lines], .rv, .cc, .cover-title').forEach(function (el) { el.classList.add('is-in'); }); }
  addEventListener('beforeprint', function () { eagerImages(); allIn(); });

  /* ═════════ CTA ═════════ */
  document.querySelectorAll('[data-cta]').forEach(function (a) {
    a.addEventListener('click', function () { track(a.dataset.cta.indexOf('pdf') === 0 ? 'resumen_pdf' : 'resumen_cta', { cta: a.dataset.cta }); });
  });

  /* ═════════ Arranque ═════════ */
  function init() {
    initLenis();
    initVideos();
    initBar();
    addFolios();
    if (isPdf) { eagerImages(); }

    var fonts = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve();
    var loaderDone = new Promise(function (res) { runLoader(res); });

    fonts.then(function () {
      prepareLines();
      initCarousel();
      return loaderDone;
    }).then(function () {
      var title = document.querySelector('.cover-title');
      if (title) title.classList.add('is-in');
      startReveal();
      if (isPdf) allIn();
      if (location.hash && location.hash.length > 1) setTimeout(function () { goTo(location.hash); }, 120);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

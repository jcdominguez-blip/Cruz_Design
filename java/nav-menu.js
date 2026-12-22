/**
 * CRUZ ESTUDIO ® — Menú de navegación moderno (top-right), en todas las páginas.
 * 100% CSS-driven: el JS solo togglea la clase .is-open; la animación orquestada
 * (fondo que se despliega + links en stagger + cierre más rápido = "easeReverse")
 * vive en el CSS con transition-delay. Sin dependencia de GSAP, así funciona en
 * cualquier página, cargue o no la librería.
 * Además marca el link de la página actual (aria-current + .is-current).
 */
(function () {
  'use strict';

  function init() {
    const toggle  = document.getElementById('navToggle');
    const overlay = document.getElementById('navOverlay');
    if (!toggle || !overlay) return;

    const links = overlay.querySelectorAll('.nav-overlay-links a');
    let open = false;

    function setOpen(state) {
      open = state;
      toggle.classList.toggle('is-open', state);
      overlay.classList.toggle('is-open', state);
      document.body.classList.toggle('nav-open', state);
      toggle.setAttribute('aria-expanded', String(state));
      overlay.setAttribute('aria-hidden', String(!state));
    }

    toggle.addEventListener('click', () => setOpen(!open));
    links.forEach(a => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) setOpen(false); });

    // Página actual. Las fichas de caso pertenecen a "Proyectos".
    const clean = p => (p || '').replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop().replace(/\.html$/, '').toLowerCase();
    let here = clean(location.pathname);
    if (document.querySelector('.pg-case, a.next-project')) here = 'trabajos';
    let current = null;
    links.forEach(a => {
      if (here && clean(a.getAttribute('href')) === here) {
        current = a;
        a.classList.add('is-current');
        a.setAttribute('aria-current', 'page');
      }
    });

    marker(overlay, links, current);
  }

  /* ── Key visual chico: señala dónde estamos ─────────────────────────────
     Uno solo, al final de la palabra de la página actual. Al señalar otro link
     viaja hasta él y las franjas se corren según la velocidad; al salir vuelve.
     Con el cursor encima, las franjas se apartan. Nunca se deforma. */
  function marker(overlay, links, current) {
    const inner = overlay.querySelector('.nav-overlay-inner');
    if (!inner) return;
    const N = 7, VIS = 0.62;                       // círculo visible / cuadro de la imagen
    const kv = document.createElement('div');
    kv.className = 'nav-kv';
    kv.setAttribute('aria-hidden', 'true');
    const strips = [];
    for (let i = 0; i < N; i++) {
      const el = document.createElement('i');
      kv.appendChild(el);
      strips.push({ el, x: 0, o: 0 });
    }
    inner.appendChild(kv);

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let D = 0, x = 0, y = 0, tx = 0, ty = 0, vx = 0, vy = 0, on = false, placed = false, hover = null, raf = 0, t0 = 0;
    const mouse = { x: -1e4, y: -1e4 };

    function layout() {
      const fs = parseFloat(getComputedStyle(links[0]).fontSize);
      const d = Math.round(fs * 0.34 / VIS);
      if (d === D) return;
      D = d;
      kv.style.width = kv.style.height = D + 'px';
      strips.forEach((s, i) => {
        const top = Math.round(i * D / N), next = Math.round((i + 1) * D / N);
        s.el.style.cssText += ';top:' + top + 'px;height:' + (next - top + (i < N - 1 ? 1 : 0)) + 'px;background-size:' +
          D + 'px ' + D + 'px;background-position:0 ' + (-top) + 'px';
      });
    }
    // Final de la palabra (sin contar la animación de entrada del link)
    function aim(a) {
      const w = a.querySelector('.nol-txt') || a;
      let l = 0, t = 0;
      for (let e = w; e && e !== inner; e = e.offsetParent) { l += e.offsetLeft; t += e.offsetTop; }
      const max = inner.clientWidth - D * (0.5 + VIS / 2) - 12;      // nunca se corta contra el borde
      tx = Math.min(l + w.offsetWidth + D * 0.34 - D * (1 - VIS) / 2, max);
      ty = t + w.offsetHeight / 2 - D / 2;
    }
    function frame(now) {
      const goal = hover || current;
      if (goal) aim(goal);
      on = !!goal && overlay.classList.contains('is-open') && now - t0 > 380;
      if (goal && !placed) { x = tx; y = ty; placed = true; }
      const px = x, py = y;
      x += (tx - x) * 0.13; y += (ty - y) * 0.13;
      vx = x - px; vy = y - py;
      const r = inner.getBoundingClientRect();
      const mx = mouse.x - r.left - x - D / 2, my = mouse.y - r.top - y;
      strips.forEach((s, i) => {
        const dir = i % 2 ? 1 : -1;
        const near = Math.exp(-Math.pow((my - (i + 0.5) * D / N) / (D * 0.3), 2)) * Math.max(0, 1 - Math.abs(mx) / (D * 0.75));
        const goalX = on ? dir * Math.min(Math.abs(vy) + Math.abs(vx) * 0.4, 26) * D * 0.022 - Math.sign(mx || 1) * near * D * 0.42 : dir * D * 1.3;
        const k = 0.12 + ((i * 3) % N) * 0.012;
        s.x += (goalX - s.x) * k;
        s.o += ((on ? 1 : 0) - s.o) * 0.16;
        s.el.style.transform = 'translate3d(' + s.x.toFixed(2) + 'px,0,0)';
        s.el.style.opacity = s.o.toFixed(3);
      });
      kv.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)';
      const open = overlay.classList.contains('is-open');
      raf = open || strips[0].o > 0.01 ? requestAnimationFrame(frame) : 0;
      if (!raf) placed = false;
    }
    function start() {
      layout();
      if (still) {
        kv.style.opacity = current ? 1 : 0;
        if (current) { aim(current); kv.style.transform = 'translate(' + tx + 'px,' + ty + 'px)'; }
        return;
      }
      t0 = performance.now();
      strips.forEach((s, i) => { if (!raf) { s.x = (i % 2 ? 1 : -1) * D * 1.3; s.o = 0; } });
      if (!raf) raf = requestAnimationFrame(frame);
    }
    new MutationObserver(() => { if (overlay.classList.contains('is-open')) start(); else hover = null; })
      .observe(overlay, { attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', () => { if (overlay.classList.contains('is-open')) layout(); });
    if (still) return;
    overlay.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; } });
    links.forEach(a => {
      a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = a; });
      a.addEventListener('pointerleave', () => { if (hover === a) hover = null; });
      a.addEventListener('focus', () => { if (a.matches(':focus-visible')) hover = a; });
      a.addEventListener('blur', () => { if (hover === a) hover = null; });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

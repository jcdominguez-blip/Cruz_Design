/* ============================================================================
   MOTION FX — reveal de secciones al scrollear.
   · Da el "ingreso dinámico" a cada sección del home sin pisar los reveals
     internos ya existentes (line-reveal, scroll-reveal, split, data-rh): se
     aplica al CONTENEDOR de cada sección, así el fondo Silk/grano queda quieto
     y solo el contenido entra.
   · Usa Motion One (motion.dev) si está; si no, cae a IntersectionObserver +
     Web Animations API. Respeta prefers-reduced-motion.
   · Failsafe: nada queda invisible si algo falla.
   ========================================================================== */
(() => {
  'use strict';

  const PRM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Contenedores de sección a revelar (los que no tienen ya un reveal fuerte propio).
  const SELECTOR = [
    '.trusted-by',
    '.sva-container',
    '.faq-inner',
    '.contact-wrapper',
    '[data-fx-reveal]'
  ].join(', ');

  const EASE = [0.16, 1, 0.3, 1];
  const DUR = 0.95;

  function targets() {
    return Array.from(document.querySelectorAll(SELECTOR));
  }

  function reset(el) {
    el.style.opacity = '';
    el.style.transform = '';
    el.style.willChange = '';
  }

  function prime(el) {
    el.style.willChange = 'transform, opacity';
    el.style.opacity = '0';
    el.style.transform = 'translateY(44px)';
  }

  function revealMotion(els, Motion) {
    const { inView, animate } = Motion;
    els.forEach(el => {
      prime(el);
      let done = false;
      inView(el, () => {
        if (done) return;
        done = true;
        animate(el,
          { opacity: [0, 1], transform: ['translateY(44px)', 'translateY(0px)'] },
          { duration: DUR, easing: EASE }
        ).finished.then(() => reset(el)).catch(() => reset(el));
      }, { margin: '0px 0px -12% 0px' });
    });
  }

  function revealFallback(els) {
    if (!('IntersectionObserver' in window)) { els.forEach(reset); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        io.unobserve(el);
        if (el.animate) {
          const a = el.animate(
            [{ opacity: 0, transform: 'translateY(44px)' }, { opacity: 1, transform: 'translateY(0)' }],
            { duration: DUR * 1000, easing: 'cubic-bezier(0.16,1,0.3,1)', fill: 'forwards' }
          );
          a.onfinish = () => reset(el);
          a.oncancel = () => reset(el);
        } else { reset(el); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
    els.forEach(el => { prime(el); io.observe(el); });
  }

  function init() {
    const els = targets();
    if (!els.length) return;

    if (PRM) { els.forEach(reset); return; }

    const Motion = window.Motion;
    if (Motion && typeof Motion.inView === 'function' && typeof Motion.animate === 'function') {
      revealMotion(els, Motion);
    } else {
      revealFallback(els);
    }

    // Red de seguridad: a los 4.5s cualquier target aún invisible se fuerza visible.
    setTimeout(() => els.forEach(el => {
      if (getComputedStyle(el).opacity === '0') reset(el);
    }), 4500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

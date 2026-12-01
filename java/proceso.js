/**
 * ============================================================
 *  CRUZ ESTUDIO ® — Proceso de trabajo (secuencia pinneada, estilo Bertch)
 *  · La sección se FIJA (pin con GSAP ScrollTrigger) y, al scrollear, avanza
 *    paso a paso: el menú de la izquierda resalta el ítem siguiente y el
 *    contenido de la derecha cambia con un text-reveal (máscara) por paso.
 *  · Los pasos se superponen (position:absolute); solo el activo lleva .is-on.
 *  · Mobile (≤900px): sin pin → pasos apilados con reveal por IntersectionObserver.
 *  · Sin GSAP o reduced-motion: todo visible, sin pin.
 * ============================================================
 */
(function () {
  'use strict';

  function init() {
    var flow = document.querySelector('[data-proc-flow]');
    if (!flow) return;

    var steps = Array.prototype.slice.call(flow.querySelectorAll('[data-proc-step]'));
    var idxItems = Array.prototype.slice.call(flow.querySelectorAll('.pidx-item'));
    if (!steps.length) return;

    // Pinneamos TODO el bloque (título + menú + contenido), como el Bertch Timeline.
    var progressBar = document.querySelector('.proc-progress i');   // pda.archi: línea scaleX 0→1 con el pin
    var pinEl = flow.closest('.proceso-inner') || flow;

    var N = steps.length;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hasGsap = window.gsap && window.ScrollTrigger;

    function setActive(n) {
      if (n < 1) n = 1; if (n > N) n = N;
      steps.forEach(function (s) { s.classList.toggle('is-on', +s.getAttribute('data-idx') === n); });
      idxItems.forEach(function (it) {
        var i = +it.getAttribute('data-idx');
        it.classList.toggle('is-active', i === n);
        it.classList.toggle('is-past', i < n);
      });
    }

    if (!hasGsap || reduce) {
      // Fallback: mostrar todos los pasos (apilados por CSS mobile / sin animación).
      steps.forEach(function (s) { s.classList.add('is-on'); });
      idxItems.forEach(function (it) { it.classList.add('is-active'); });
      return;
    }

    try { if (window.gsap.registerPlugin) window.gsap.registerPlugin(window.ScrollTrigger); } catch (e) {}

    var mm = window.gsap.matchMedia();

    // ── Desktop: pin de la sección + avance por scroll ──
    mm.add('(min-width: 901px)', function () {
      setActive(1);
      var st = window.ScrollTrigger.create({
        trigger: pinEl,
        pin: pinEl,
        start: 'center center',
        end: '+=' + (N * Math.round(window.innerHeight * 0.9)),
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: function (self) {
          if (progressBar) progressBar.style.transform = 'scaleX(' + self.progress.toFixed(4) + ')';

          setActive(Math.floor(self.progress * N) + 1);
        }
      });
      return function () { st.kill(); };
    });

    // ── Mobile: sin pin, reveal por paso con IntersectionObserver ──
    mm.add('(max-width: 900px)', function () {
      var io = null;
      if ('IntersectionObserver' in window) {
        io = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) { e.target.classList.add('is-on'); io.unobserve(e.target); }
          });
        }, { rootMargin: '0px 0px -12% 0px', threshold: 0.1 });
        steps.forEach(function (s) { io.observe(s); });
      } else {
        steps.forEach(function (s) { s.classList.add('is-on'); });
      }
      // Failsafe: nada queda oculto más de 4s.
      var t = setTimeout(function () { steps.forEach(function (s) { s.classList.add('is-on'); }); }, 4000);
      return function () { if (io) io.disconnect(); clearTimeout(t); };
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

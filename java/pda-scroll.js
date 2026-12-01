/* ============================================================================
   PDA SCROLL — reveals de texto y componentes de la home, replicando pda.archi.
   Medido cuadro a cuadro en https://pda.archi/ (registro de estilos por frame
   mientras se recorre la página):

   · TEXTO  · cada línea sube de translateY(110%) a 0 (máscara por línea),
              1.2s expo.out, disparada una vez cuando entra al ~92% del viewport.
   · RÓTULOS· "pills": translate(0,150%) scale(0) → 0 / 1, expo.out 1.2s.
   · COMPON.· (formulario, ítems) suben con fundido, escalonados, expo.out.
   · FOOTER · el contenido entra desde -20% de su alto y se asienta en 0,
              atado al scroll mientras el footer entra.

   Otros efectos del mismo sistema viven donde ya estaba su lógica:
     featured-work.js (intro full-bleed → card + parallax ±10%),
     studio-scroll.js (salida: se hunde 0→80% con fundido),
     proceso.js (línea de progreso), smooth-scroll.js (Lenis lerp 0.1).
   Sin GSAP o con reduced-motion: todo visible y estático.
   ============================================================================ */
(function () {
    'use strict';

    var LINE_SEL = [
        '[data-split]:not(.sva-name)',
        '.faq-title',
        '.sva-sub',
        '.faq-sub',
        '.proceso-lead'
    ].join(', ');
    var EASE = 'expo.out';
    var DUR = 1.2;

    function boot() {
        var gsap = window.gsap;
        if (!gsap || !window.ScrollTrigger) return;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        gsap.registerPlugin(ScrollTrigger);
        var hasSplit = !!window.SplitText;
        if (hasSplit) gsap.registerPlugin(SplitText);

        // 1) Texto por líneas.
        document.fonts.ready.then(function () {
            document.querySelectorAll(LINE_SEL).forEach(function (el) {
                var st = { trigger: el, start: 'top 92%', once: true };
                if (!hasSplit) {
                    gsap.from(el, { yPercent: 40, autoAlpha: 0, duration: DUR, ease: EASE, scrollTrigger: st });
                    return;
                }
                SplitText.create(el, {
                    type: 'lines', mask: 'lines', autoSplit: true,
                    onSplit: function (self) {
                        return gsap.from(self.lines, {
                            yPercent: 110, duration: DUR, stagger: 0.08, ease: EASE, scrollTrigger: st
                        });
                    }
                });
            });
            ScrollTrigger.refresh();
        });

        // 2) Rótulos de las cards de proyecto ("pills").
        document.querySelectorAll('#featured-works .pw-item').forEach(function (item) {
            var pills = item.querySelectorAll('.pw-cat > span');
            if (!pills.length) return;
            gsap.fromTo(pills, { yPercent: 150, scale: 0, autoAlpha: 0 }, {
                yPercent: 0, scale: 1, autoAlpha: 1, duration: DUR, ease: EASE, stagger: 0.06, delay: 0.25,
                scrollTrigger: { trigger: item, start: 'top 85%', once: true }
            });
        });

        // 3) Componentes escalonados (formulario de contacto, etc.).
        document.querySelectorAll('[data-rise-stagger]').forEach(function (wrap) {
            var items = [].slice.call(wrap.querySelectorAll('[data-rise-item]'));
            if (!items.length) return;
            // Los [data-magnetic] mueven x/y con el cursor: un tween de "y" acá lo
            // pisaría (overwrite) y el botón quedaría oculto → a ellos solo fundido.
            var plain = items.filter(function (el) { return !el.hasAttribute('data-magnetic'); });
            var magnetic = items.filter(function (el) { return el.hasAttribute('data-magnetic'); });
            var st = { trigger: wrap, start: 'top 85%', once: true };
            if (plain.length) gsap.from(plain, { y: 40, autoAlpha: 0, duration: DUR, ease: EASE, stagger: 0.06, scrollTrigger: st });
            if (magnetic.length) gsap.from(magnetic, { autoAlpha: 0, duration: DUR, ease: EASE, delay: plain.length * 0.06, scrollTrigger: Object.assign({}, st) });
        });

        // 4) Footer: entra desde -20% de su alto (como el último bloque de pda).
        var footer = document.querySelector('.footer-global');
        if (footer) {
            gsap.fromTo(footer.children, { y: function () { return -0.2 * footer.offsetHeight; } }, {
                y: 0, ease: 'none',
                scrollTrigger: { trigger: footer, start: 'top bottom', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true }
            });
        }

        window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();

/* ============================================================================
   CASO v2 — motion de la plantilla de caso (GSAP 3.13 + ScrollTrigger + SplitText).
   · Tesis: líneas que suben (SplitText, mask por línea).
   · Media principal: de "dentro de márgenes" a full-bleed, atada al scroll.
   · Filas de texto y figuras de la galería: entrada escalonada al aparecer.
   Si GSAP no carga o hay reduced-motion, todo queda visible y estático.
   ============================================================================ */
(function () {
    'use strict';
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Videos: reproducir solo en pantalla (ahorra batería/CPU).
    function initVideos() {
        var vids = document.querySelectorAll('.cv-page video[data-autoplay]');
        if (!('IntersectionObserver' in window)) {
            vids.forEach(function (v) { v.play().catch(function () {}); });
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) e.target.play().catch(function () {});
                else e.target.pause();
            });
        }, { threshold: 0.15 });
        vids.forEach(function (v) { io.observe(v); });
    }

    function initMotion() {
        var gsap = window.gsap;
        if (!gsap || !window.ScrollTrigger || reduce) return;
        gsap.registerPlugin(ScrollTrigger);
        if (window.SplitText) gsap.registerPlugin(SplitText);

        var ease = 'power3.out';

        // 1) Tesis: líneas con máscara.
        var h1 = document.querySelector('.cv-thesis h1');
        if (h1 && window.SplitText) {
            document.fonts.ready.then(function () {
                SplitText.create(h1, {
                    type: 'lines', mask: 'lines', autoSplit: true,
                    onSplit: function (self) {
                        return gsap.from(self.lines, { yPercent: 110, duration: 1.1, stagger: 0.09, ease: 'expo.out', delay: 0.15 });
                    }
                });
            });
        }
        gsap.from('.cv-thesis .cv-eyebrow, .cv-thesis .cv-lead, .cv-meta > div', {
            y: 18, autoAlpha: 0, duration: 0.9, stagger: 0.06, ease: ease, delay: 0.35
        });

        // 2) Media principal → full-bleed con el scroll.
        var hero = document.querySelector('.cv-hero-media');
        if (hero) {
            // Mismo valor que --cv-margin: clamp(20px, 5vw, 96px), resuelto a px.
            var m = function () { return Math.round(Math.min(96, Math.max(20, innerWidth * 0.05))) + 'px'; };
            gsap.fromTo(hero,
                { clipPath: function () { return 'inset(0px ' + m() + ' 0px ' + m() + ' round 6px)'; } },
                { clipPath: 'inset(0px 0px 0px 0px round 0px)', ease: 'none',
                  scrollTrigger: { trigger: hero, start: 'top 85%', end: 'top 10%', scrub: 0.6, invalidateOnRefresh: true } });
            var inner = hero.querySelector('img, video');
            if (inner) {
                gsap.fromTo(inner, { scale: 1.12 }, { scale: 1, ease: 'none',
                    scrollTrigger: { trigger: hero, start: 'top bottom', end: 'bottom top', scrub: true } });
            }
        }

        // 3) Filas de texto + galería.
        ScrollTrigger.batch('.cv-row', {
            start: 'top 85%', once: true,
            onEnter: function (els) {
                gsap.from(els, { y: 40, autoAlpha: 0, duration: 1, stagger: 0.12, ease: ease });
            }
        });
        ScrollTrigger.batch('.cv-fig, .cv-live', {
            start: 'top 90%', once: true,
            onEnter: function (els) {
                gsap.from(els, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.2, stagger: 0.1, ease: 'expo.out' });
            }
        });

        // Las imágenes lazy cambian la altura → recalcular al cargar.
        window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    }

    function boot() { initVideos(); initMotion(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();

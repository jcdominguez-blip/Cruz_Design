/* ============================================================================
   CASE MOTION — animaciones de revelado de TODAS las fichas de caso
   (sistema Trenes Argentinos Cargas · proyecto-grid.css).
   GSAP 3.13 + ScrollTrigger + SplitText.

   · Hero: el display-title sube línea por línea (máscara) + tagline.
   · Titulares de sección (.pg-h): letra por letra desde la máscara de cada
     palabra (mismo gesto que el resto de la web). Cita: por líneas.
   · Cuerpo, listas, ficha y epígrafes: suben con fundido, escalonados.
   · Figuras (pares, anchas, ilustraciones): llegan cortadas en franjas que
     encastran, como el key visual, y la imagen se asienta (scale 1.12 → 1).
   · Bandas full-bleed: arrancan dentro de los márgenes y se expanden a todo el
     ancho atadas al scroll (+ parallax suave de la imagen).
   Sin GSAP o con reduced-motion: todo visible y estático.
   ============================================================================ */
(function () {
    'use strict';
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    function boot() {
        var gsap = window.gsap;
        var root = document.querySelector('.pg-case');
        if (!gsap || !window.ScrollTrigger || !root || reduce) return;
        gsap.registerPlugin(ScrollTrigger);
        var hasSplit = !!window.SplitText;
        if (hasSplit) gsap.registerPlugin(SplitText);

        var EXPO = 'expo.out';
        var margin = function () { return Math.round(Math.min(96, Math.max(20, innerWidth * 0.05))); };

        // Líneas con máscara (titulares). Si no hay SplitText, sube el bloque entero.
        function lines(el, vars) {
            if (!hasSplit) return gsap.from(el, Object.assign({ y: 40, autoAlpha: 0, duration: 1, ease: EXPO }, vars));
            return SplitText.create(el, {
                type: 'lines', mask: 'lines', linesClass: 'spl', autoSplit: true,
                onSplit: function (self) {
                    return gsap.from(self.lines, Object.assign({ yPercent: 110, duration: 1.15, stagger: 0.08, ease: EXPO }, vars));
                }
            });
        }

        // Letra por letra (titulares de sección)
        function chars(el, vars) {
            if (!hasSplit) return lines(el, vars);
            return SplitText.create(el, {
                type: 'words,chars', mask: 'words', wordsClass: 'spw', autoSplit: true,
                onSplit: function (self) {
                    return gsap.from(self.chars, Object.assign({ yPercent: 130, duration: 1.5, stagger: 0.016, ease: EXPO }, vars));
                }
            });
        }

        // Imagen cortada en franjas: cada una entra desde un lado y encastra.
        var B = 7;
        function bands(p) {
            if (p >= 1) return 'none';
            var right = [], left = [];
            for (var i = 0; i < B; i++) {
                var t = Math.max(0, Math.min(1, (p - i * 0.06) / (1 - 0.06 * (B - 1))));
                var gap = 100 * Math.pow(1 - t, 4);
                var y0 = (i * 100 / B).toFixed(3) + '%', y1 = ((i + 1) * 100 / B).toFixed(3) + '%';
                var x1 = (i % 2 ? 100 - gap : 100).toFixed(2) + '%', x0 = (i % 2 ? 0 : gap).toFixed(2) + '%';
                right.push(x1 + ' ' + y0, x1 + ' ' + y1);
                left.unshift(x0 + ' ' + y1, x0 + ' ' + y0);
            }
            return 'polygon(' + right.concat(left).join(',') + ')';
        }

        // 0) Hero: la imagen contra-desplaza mientras la página cae (medido en
        //    pda.archi: translate(0, 20%) scale(1.1) → 0, misma curva y duración
        //    que la transición). Arranca ya, sin esperar fuentes.
        var PDA = window.cruzPdaEase || 'expo.out';
        var PDA_S = ((window.CRUZ_PDA && window.CRUZ_PDA.ms) || 1908) / 1000;
        var heroMedia = root.querySelector('.gretel-hero .hero-visual > img, .gretel-hero .hero-visual > video, .gretel-hero .hero-visual .vimeo-wrapper');
        // En pda el contenedor del hero compensa con -20%; acá no hay contenedor
        // extra, así que se escala un poco más para que nunca quede un hueco arriba.
        if (heroMedia) gsap.fromTo(heroMedia, { yPercent: 14, scale: 1.3 }, { yPercent: 0, scale: 1, duration: PDA_S, ease: PDA, clearProps: 'transform' });

        document.fonts.ready.then(function () {
            // 1) Hero: titular por líneas (110% → 0) y tagline, como en pda.
            var title = root.querySelector('.gretel-hero .display-title');
            if (title) lines(title, { duration: 1.5, stagger: 0.1, ease: 'expo.out', delay: 0.05 });
            var tag = root.querySelector('.gretel-hero .hero-tagline');
            if (tag) gsap.from(tag, { yPercent: 100, autoAlpha: 0, duration: 1.4, ease: 'expo.out', delay: 0.35 });

            // 2) Titulares de sección + cita
            root.querySelectorAll('.pg-h, .pg-quote blockquote').forEach(function (h) {
                (h.matches('.pg-h') ? chars : lines)(h, { scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
            });
        });

        // 3) Texto, listas, ficha, epígrafes
        ScrollTrigger.batch(root.querySelectorAll('.pg-body, .pg-list li, .pg-meta > div, .pg-band-cap, .pg-cap'), {
            start: 'top 90%', once: true,
            onEnter: function (els) {
                gsap.from(els, { y: 28, autoAlpha: 0, duration: 1, stagger: 0.08, ease: 'power3.out', overwrite: true });
            }
        });

        // 3b) Cifras: suben escalonadas y el número cuenta desde 0.
        var stats = root.querySelectorAll('.pg-stat');
        if (stats.length) {
            ScrollTrigger.batch(stats, {
                start: 'top 88%', once: true,
                onEnter: function (els) {
                    gsap.from(els, { y: 40, autoAlpha: 0, duration: 1.1, stagger: 0.12, ease: 'power3.out' });
                    els.forEach(function (st, i) {
                        var n = st.querySelector('.pg-stat-n[data-count]');
                        if (!n) return;
                        var end = +n.getAttribute('data-count'), suf = n.getAttribute('data-suffix') || '';
                        var o = { v: 0 };
                        gsap.to(o, { v: end, duration: 1.6, delay: i * 0.12, ease: 'expo.out',
                            onUpdate: function () { n.textContent = Math.round(o.v) + suf; } });
                    });
                }
            });
        }

        // 4) Figuras: franjas que encastran + imagen que se asienta
        ScrollTrigger.batch(root.querySelectorAll('.pg-fig, .pg-illus'), {
            start: 'top 88%', once: true,
            onEnter: function (els) {
                els.forEach(function (fig, i) {
                    var o = { p: 0 };
                    gsap.to(o, { p: 1, duration: 1.5, delay: i * 0.14, ease: 'none',
                        onUpdate: function () { fig.style.clipPath = bands(o.p); },
                        onComplete: function () { fig.style.clipPath = ''; } });
                    var m = fig.querySelector('img, video');
                    if (m) gsap.fromTo(m, { scale: 1.12 }, { scale: 1, duration: 1.6, delay: i * 0.12, ease: EXPO, clearProps: 'transform' });
                });
            }
        });
        // Estado inicial sin parpadeo para las figuras que todavía no entraron.
        root.querySelectorAll('.pg-fig, .pg-illus').forEach(function (f) {
            if (f.getBoundingClientRect().top > innerHeight * 0.88) f.style.clipPath = bands(0);
        });

        // 5) Bandas full-bleed: de márgenes a todo el ancho con el scroll
        root.querySelectorAll('.pg-band').forEach(function (band) {
            gsap.fromTo(band,
                { clipPath: function () { var m = margin(); return 'inset(0px ' + m + 'px 0px ' + m + 'px round 28px)'; } },
                { clipPath: 'inset(0px 0px 0px 0px round 0px)', ease: 'none',
                  scrollTrigger: { trigger: band, start: 'top 90%', end: 'top 15%', scrub: 0.6, invalidateOnRefresh: true } });
            var m = band.querySelector('img, video');
            if (m) gsap.fromTo(m, { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1.12, ease: 'none',
                scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: true } });
        });

        window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();

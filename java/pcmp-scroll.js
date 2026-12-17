/* ============================================================================
   PCMP SCROLL — reveals y fondo dinámico de la home, replicando pcmp.jp.
   Medido cuadro a cuadro en https://pcmp.jp/ (registro de estilos por frame):

   · FONDO   · un solo color de fondo compartido que hace tween (≈0.8s, salida
               rápida) entre secciones: cambia cuando la sección siguiente cruza
               el 60% del viewport (y vuelve al subir).
   · TITULAR · palabra por palabra dentro de una máscara:
               opacity 0 · translate(0,115%) · rotateX(-15deg) · skewY(7deg)
               (origen 0 0) → natural. Rápido al principio, cola larga (~1.2s).
   · LÍNEAS  · bajadas/párrafos línea por línea: igual pero desde 125%.
   · LETRAS  · rótulos chicos (mono-tag) letra por letra, mismo gesto.
   · COMPON. · opacity 0 · translateY(40px) → 0 (cards, ítems de formulario).
   · NAV     · se esconde al bajar (translateY -150%) y vuelve al subir.
   Sin GSAP o con reduced-motion: todo visible y estático.
   ============================================================================ */
(function () {
    'use strict';

    // Curva medida (palabras de titular): 58% a 100ms, 93% a 300ms, cola ~1.2s.
    var PTS = [[0, 0], [0.027, 0.254], [0.082, 0.58], [0.136, 0.765], [0.189, 0.87], [0.243, 0.932],
        [0.298, 0.966], [0.352, 0.984], [0.405, 0.9934], [0.46, 0.9974], [0.512, 0.9991],
        [0.567, 0.99971], [0.62, 0.99995], [1, 1]];
    function pcmpEase(t) {
        for (var i = 1; i < PTS.length; i++) {
            if (t <= PTS[i][0]) {
                var a = PTS[i - 1], b = PTS[i];
                return a[1] + (b[1] - a[1]) * ((t - a[0]) / (b[0] - a[0]));
            }
        }
        return 1;
    }
    var DUR = 1.24;
    var FROM = { rotationX: -15, skewY: 7, transformOrigin: '0% 0%' };   // + yPercent por tipo; la opacidad va en un tween aparte (más corto)

    var DARK = [26, 25, 23];      // #1A1917
    var LIGHT = [255, 255, 255];  // #FFFFFF

    function boot() {
        var gsap = window.gsap;
        if (!gsap || !window.ScrollTrigger) return;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        gsap.registerPlugin(ScrollTrigger);
        var hasSplit = !!window.SplitText;
        if (hasSplit) gsap.registerPlugin(SplitText);
        initBackground(gsap);   // lee los colores originales ANTES de activar pcmp-on
        document.documentElement.classList.add('pcmp-on');
        // El Silk global recalcula sus zonas claras con las reglas de este modo.
        window.dispatchEvent(new Event('resize'));
        initNav(gsap);

        document.fonts.ready.then(function () {
            // 1) Titulares: palabra por palabra.
            document.querySelectorAll('.section-display-title, .trusted-title, .faq-title').forEach(function (el) {
                reveal(el, 'words', 115, 0.035);
            });
            // 2) Bajadas: línea por línea.
            document.querySelectorAll('.sva-sub, .faq-sub, .proceso-lead, .contact-section .mono-label').forEach(function (el) {
                reveal(el, 'lines', 125, 0.1);
            });
            // 3) Rótulos chicos: letra por letra.
            document.querySelectorAll('.site-content-wrapper .mono-tag:not([data-rise-item])').forEach(function (el) {
                reveal(el, 'chars', 115, 0.012);
            });
            ScrollTrigger.refresh();
        });

        // 4) Componentes: suben 40px con fundido, escalonados.
        document.querySelectorAll('[data-rise-stagger]').forEach(function (wrap) {
            var items = [].slice.call(wrap.querySelectorAll('[data-rise-item]'));
            if (!items.length) return;
            // Los [data-magnetic] mueven x/y con el cursor → a ellos solo fundido.
            var plain = items.filter(function (el) { return !el.hasAttribute('data-magnetic'); });
            var mag = items.filter(function (el) { return el.hasAttribute('data-magnetic'); });
            var st = { trigger: wrap, start: 'top 85%', once: true };
            if (plain.length) gsap.from(plain, { y: 40, autoAlpha: 0, duration: 1, ease: 'power3.out', stagger: 0.08, scrollTrigger: st });
            if (mag.length) gsap.from(mag, { autoAlpha: 0, duration: 1, ease: 'power3.out', delay: plain.length * 0.08, scrollTrigger: Object.assign({}, st) });
        });

        function reveal(el, type, from, stagger) {
            var st = { trigger: el, start: 'top 85%', once: true };
            if (!hasSplit) {
                gsap.from(el, { y: 40, autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: st });
                return;
            }
            SplitText.create(el, {
                type: type === 'chars' ? 'words,chars' : type,
                mask: type === 'chars' ? 'words' : type,
                autoSplit: true,
                onSplit: function (self) {
                    var targets = self[type];
                    var vars = Object.assign({}, FROM, { yPercent: from });
                    var tl = gsap.timeline({ scrollTrigger: st });
                    tl.from(targets, Object.assign({}, vars, { duration: DUR, ease: pcmpEase, stagger: stagger }), 0)
                      .from(targets, { autoAlpha: 0, duration: 0.5, ease: 'power2.out', stagger: stagger }, 0);
                    return tl;
                }
            });
        }
    }

    /* ── Fondo dinámico ───────────────────────────────────────────────────── */
    function initBackground(gsap) {
        var root = document.documentElement;
        var sections = [].slice.call(document.querySelectorAll('.site-content-wrapper > section[data-theme]'));
        if (!sections.length) return;
        var color = { r: DARK[0], g: DARK[1], b: DARK[2] };
        var paint = function () {
            root.style.setProperty('--cruz-bg', Math.round(color.r) + ' ' + Math.round(color.g) + ' ' + Math.round(color.b));
        };
        // Color propio de cada sección = su fondo original (crema, gris cálido,
        // tinta…). Si es transparente (secciones con Silk/video), va por su tema.
        var own = new Map();
        sections.forEach(function (sec) {
            var m = getComputedStyle(sec).backgroundColor.match(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/);
            if (m && (m[4] === undefined || parseFloat(m[4]) > 0.5)) own.set(sec, [+m[1], +m[2], +m[3]]);
        });
        var themeColor = function (sec) {
            if (!sec) return DARK;
            return own.get(sec) || (sec.getAttribute('data-theme') === 'light' ? LIGHT : DARK);
        };
        // Tono del fondo (claro/oscuro) → html.pcmp-bg-dark: lo usan los
        // elementos que deben invertirse para mantener contraste (ej. logos).
        var setTone = function (c) {
            var lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
            root.classList.toggle('pcmp-bg-dark', lum < 0.5);
        };
        var tweenTo = function (c) {
            setTone(c);
            gsap.to(color, { r: c[0], g: c[1], b: c[2], duration: 0.8, ease: 'expo.out', overwrite: true, onUpdate: paint });
        };
        // Sección activa (la que manda el color) → enciende su Silk propio.
        var setActive = function (sec) {
            sections.forEach(function (s) { s.classList.toggle('is-bg-active', s === sec); });
        };
        // Estado inicial (por si se entra a mitad de página).
        var active = sections[0];
        sections.forEach(function (s) { if (s.getBoundingClientRect().top <= innerHeight * 0.6) active = s; });
        var c0 = themeColor(active); color.r = c0[0]; color.g = c0[1]; color.b = c0[2]; paint(); setTone(c0);
        setActive(active);

        sections.forEach(function (sec, i) {
            if (i === 0) return;
            ScrollTrigger.create({
                trigger: sec, start: 'top 60%',
                onEnter: function () { tweenTo(themeColor(sec)); setActive(sec); },
                onLeaveBack: function () { tweenTo(themeColor(sections[i - 1])); setActive(sections[i - 1]); }
            });
        });
    }

    /* ── Nav: se esconde al bajar, vuelve al subir ────────────────────────── */
    function initNav(gsap) {
        var nav = document.querySelector('.navbar-brand.navbar-modern');
        if (!nav) return;
        var hidden = false;
        ScrollTrigger.create({
            start: 0, end: 'max',
            onUpdate: function (self) {
                if (document.body.classList.contains('menu-open')) return;
                var shouldHide = self.direction === 1 && self.scroll() > innerHeight * 0.5;
                if (shouldHide !== hidden) {
                    hidden = shouldHide;
                    gsap.to(nav, { yPercent: hidden ? -150 : 0, duration: 0.6, ease: 'power3.out', overwrite: true });
                }
            }
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();

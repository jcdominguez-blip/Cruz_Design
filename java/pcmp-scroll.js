/* ============================================================================
   PCMP SCROLL — reveals y fondo dinámico de la home, replicando pcmp.jp.
   Medido cuadro a cuadro en https://pcmp.jp/ (registro de estilos por frame):

   · FONDO   · un solo color de fondo compartido que hace tween (≈0.8s, salida
               rápida) entre secciones: cambia cuando la sección siguiente cruza
               el 60% del viewport (y vuelve al subir).
   · TITULAR · letra por letra: cada una sube desde abajo de la máscara de su
               palabra, derecha (sin giro ni fundido), con salida rápida y
               cola larga.
   · LÍNEAS  · bajadas/párrafos línea por línea, mismo gesto.
   · COMPON. · opacity 0 · translateY(40px) → 0 (cards, ítems de formulario).
   · NAV     · se esconde al bajar (translateY -150%) y vuelve al subir.
   Sin GSAP o con reduced-motion: todo visible y estático.
   ============================================================================ */
(function () {
    'use strict';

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

        // Servicios, proceso, FAQ y contacto los anima section-motion.js (atados al scroll).
        var OWN = window.cruzSectionMotion ? '#services, #proceso, #faq, #contact' : null;
        var mine = function (el) { return !OWN || !el.closest(OWN); };

        document.fonts.ready.then(function () {
            // 1) Titulares: letra por letra.
            document.querySelectorAll('.section-display-title, .trusted-title, .faq-title').forEach(function (el) {
                if (!mine(el)) return;
                reveal(el, 'chars', 130, 0.018, 1.5);
            });
            // 2) Bajadas: línea por línea.
            document.querySelectorAll('.sva-sub, .faq-sub, .proceso-lead, .contact-section .mono-label, .site-content-wrapper .mono-tag:not([data-rise-item])').forEach(function (el) {
                if (!mine(el)) return;
                reveal(el, 'lines', 115, 0.09, 1.4);
            });
            ScrollTrigger.refresh();
        });

        // 4) Componentes: suben 40px con fundido, escalonados.
        document.querySelectorAll('[data-rise-stagger]').forEach(function (wrap) {
            if (!mine(wrap)) return;
            var items = [].slice.call(wrap.querySelectorAll('[data-rise-item]'));
            if (!items.length) return;
            // Los [data-magnetic] mueven x/y con el cursor → a ellos solo fundido.
            var plain = items.filter(function (el) { return !el.hasAttribute('data-magnetic'); });
            var mag = items.filter(function (el) { return el.hasAttribute('data-magnetic'); });
            var st = { trigger: wrap, start: 'top 85%', once: true };
            if (plain.length) gsap.from(plain, { y: 40, autoAlpha: 0, duration: 1, ease: 'power3.out', stagger: 0.08, scrollTrigger: st });
            if (mag.length) gsap.from(mag, { autoAlpha: 0, duration: 1, ease: 'power3.out', delay: plain.length * 0.08, scrollTrigger: Object.assign({}, st) });
        });

        // En la home el fondo cambia de color al entrar cada sección: el texto
        // espera a que su sección mande (is-bg-active) para no pasar invisible.
        function whenBgActive(el, fn) {
            var sec = el.closest('.site-content-wrapper > section[data-theme]');
            if (!sec || sec.classList.contains('is-bg-active')) { fn(); return; }
            var tm, mo = new MutationObserver(function () { if (sec.classList.contains('is-bg-active')) go(); });
            function go() { mo.disconnect(); clearTimeout(tm); fn(); }
            mo.observe(sec, { attributes: true, attributeFilter: ['class'] });
            tm = setTimeout(go, 1200);
        }

        function reveal(el, type, from, stagger, dur) {
            if (!hasSplit) {
                gsap.from(el, { y: 40, autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
                return;
            }
            var played = false;
            SplitText.create(el, {
                type: type === 'chars' ? 'words,chars' : type,
                mask: type === 'chars' ? 'words' : type,
                wordsClass: 'spw', linesClass: 'spl',
                autoSplit: true,
                onSplit: function (self) {
                    if (played) return;                       // al re-cortar (cambio de ancho) ya queda visible
                    var tw = gsap.from(self[type], { yPercent: from, duration: dur, ease: 'expo.out', stagger: stagger, paused: true });
                    ScrollTrigger.create({
                        trigger: el, start: 'top 92%', once: true,
                        onEnter: function () { whenBgActive(el, function () { played = true; tw.play(); }); }
                    });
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

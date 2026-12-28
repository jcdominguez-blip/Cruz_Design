/* ==========================================================================
   HERO 2027 — "Damos forma a las ideas."
   --------------------------------------------------------------------------
   Reemplaza a hero-3d.js en la home (la esfera 3D ya no existe: sin Three.js).
     · ENTRADA  al terminar la intro (evento cruz:intro-exit) cada elemento
       entra con el mismo gesto lento de cola larga: el titular sube desde su
       máscara, la bajada llega desde la izquierda, idioma y menú bajan desde
       arriba y los reconocimientos entran desde el borde derecho.
       (El círculo lo arma intro-loader.js, en franjas desde los costados.)
     · SALIDA   atada al scroll: el titular se va hacia la derecha, la bajada
       cae, y cada franja del círculo sale por su lado de la pantalla: el
       círculo se desarma sin deformarse y nunca queda cortado por la sección
       que sube.
     · ESTADO   body.hero-cream / data-nav-force mientras manda el hero;
       body.hero-covered cuando ya quedó atrás.
   Con "reducir movimiento" o sin GSAP: todo visible, sin animación.
   ========================================================================== */
(function () {
    'use strict';

    var body = document.body, root = document.documentElement;
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var text = document.getElementById('hero-text');
    var spacer = document.getElementById('spacer');
    if (!text || !spacer) return;

    var line = text.querySelectorAll('.hs-inner');
    var lead = text.querySelector('.hero-lead');
    var actions = document.querySelector('.navbar-modern .nav-actions');
    var ribbons = document.querySelectorAll('.award-ribbon');
    var revealed = false;

    /* ── Entrada ──────────────────────────────────────────────────────────── */
    function show() {
        body.classList.add('hero-cream');
        text.classList.add('is-in');
    }

    function reveal(instant) {
        if (revealed) return;
        revealed = true;
        show();
        updateCovered();
        var gsap = window.gsap;
        if (!gsap) return;
        if (instant) { exitOnScroll(); return; }

        gsap.set(ribbons, { transition: 'none' });
        gsap.timeline({ defaults: { ease: 'power4.out' }, onComplete: function () {
            gsap.set(ribbons, { clearProps: 'transform,opacity,transition' });
            if (actions) gsap.set(actions, { clearProps: 'transform,opacity' });
        } })
            .from(line, { yPercent: 118, duration: 2.6, stagger: 0.12 }, 0.1)
            .from(lead, { x: -100, autoAlpha: 0, duration: 2.6 }, 0.6)
            .from(actions, { y: -40, autoAlpha: 0, duration: 2 }, 0.8)
            .from(ribbons, { x: 70, autoAlpha: 0, duration: 2, stagger: 0.14 }, 1);
        exitOnScroll();
    }

    /* ── Salida con el scroll ─────────────────────────────────────────────── */
    function exitOnScroll() {
        var gsap = window.gsap;
        if (reduce || !gsap || !window.ScrollTrigger) return;
        gsap.registerPlugin(ScrollTrigger);
        var h1 = text.querySelector('h1');
        // Se mueven los contenedores (h1, p) y no los que anima la entrada.
        gsap.timeline({ scrollTrigger: { trigger: spacer, start: 'top top', end: 'bottom 30%', scrub: 0.5 } })
            .to(h1, { x: function () { return innerWidth * 0.22; }, ease: 'power2.in', duration: 1 }, 0)
            .to(h1, { opacity: 0, ease: 'power2.in', duration: 0.5 }, 0.5)
            .to(text.querySelector('.hero-lead-wrap'), { y: 120, opacity: 0, ease: 'power2.in', duration: 0.5 }, 0);

        // El círculo: xPercent para la salida (intro-loader usa x para "respirar").
        var box = document.getElementById('hero-kv');
        var arm = function () {
            var strips = box ? box.querySelectorAll('.kv-strip') : [];
            if (!strips.length) return false;
            var rows = strips[strips.length - 1]._row;
            var r = box.getBoundingClientRect();
            var L = -(r.right + 40) / r.width * 100, R = (innerWidth - r.left + 40) / r.width * 100;
            gsap.to(strips, {
                xPercent: function (i, s) { return s._row % 2 ? R : L; },
                ease: 'power2.in', duration: 0.75,
                stagger: function (i, s) { return (1 - s._row / rows) * 0.25; },          // sale primero la de abajo
                scrollTrigger: { trigger: spacer, start: 'top top', end: 'bottom 45%', scrub: 0.4 }
            });
            return true;
        };
        if (!arm()) {
            var n = 0, t = setInterval(function () { if (arm() || ++n > 60) clearInterval(t); }, 100);
        }
    }

    /* ── ¿El hero sigue en pantalla? ──────────────────────────────────────── */
    function updateCovered() {
        var on = spacer.getBoundingClientRect().bottom > 0;
        body.classList.toggle('hero-covered', !on);
        if (!revealed) return;
        // En el hero (blanco) la navbar va en tinta; después decide nav-contrast.js.
        var force = spacer.getBoundingClientRect().bottom > innerHeight * 0.12;
        if (force) body.setAttribute('data-nav-force', 'light');
        else body.removeAttribute('data-nav-force');
    }
    addEventListener('scroll', updateCovered, { passive: true });
    addEventListener('resize', updateCovered, { passive: true });
    updateCovered();

    /* ── Arranque ─────────────────────────────────────────────────────────── */
    var loader = document.getElementById('loader');
    if (reduce || !loader || root.classList.contains('skip-loader')) { reveal(true); return; }
    var go = function () { window.scrollTo(0, 0); reveal(false); };
    addEventListener('cruz:intro-exit', go, { once: true });
    setTimeout(function () { if (!revealed) go(); }, 9000);      // respaldo
})();

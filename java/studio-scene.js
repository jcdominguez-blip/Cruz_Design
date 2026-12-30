/* ==========================================================================
   STUDIO SCENE — del video al key visual, en un solo plano fijo
   --------------------------------------------------------------------------
     1. ENTRA     El video sube y crece hasta ocupar toda la pantalla.
     2. SE ACHICA Con el scroll se cierra hasta ser un círculo chico, arriba y
                  al centro, sobre blanco.
     3. SE CORTA  Las franjas del key visual entran desde los costados y toman
                  el lugar de ese círculo.
     4. FRASE     Suben las cinco líneas, una por una.
   El círculo es interactivo: las franjas se corren según el cursor (cerca,
   más; lejos, menos) y vuelven solas. Un click lo desarma y lo vuelve a armar.
   Nunca se deforma: solo se desplazan franjas.
   Sin GSAP o con "reducir movimiento": video y frase quedan en dos bloques.
   ========================================================================== */
(function () {
    'use strict';

    var section = document.getElementById('studio-intro');
    if (!section) return;
    var stage = section.querySelector('.studio-stage');
    var box = section.querySelector('.studio-video-container');
    var video = section.querySelector('video');
    var orb = section.querySelector('.mf-kv');
    var lines = section.querySelectorAll('.mf-in');
    var VIS = 0.62;                                  // círculo visible / cuadro de la imagen
    var N = 11, strips = [], D = 0;
    var SRC = '/img/kv/kv-circulo-800.webp';

    function buildOrb() {
        D = orb.offsetWidth;
        orb.innerHTML = '';
        strips = [];
        for (var i = 0; i < N; i++) {
            // Bordes enteros + 2 px de solapamiento: sin líneas finas en las uniones.
            var top = Math.round(i * D / N), next = Math.round((i + 1) * D / N);
            var s = document.createElement('span');
            s.className = 'kv-strip';
            s.style.cssText = 'top:' + top + 'px;height:' + (next - top + (i < N - 1 ? 2 : 0)) + 'px;' +
                'background-image:url(' + SRC + ');background-size:' + D + 'px ' + D + 'px;background-position:0 ' + (-top) + 'px';
            orb.appendChild(s);
            strips.push(s);
        }
    }
    buildOrb();

    // Pantalla más alta que ancha → video vertical; si no, horizontal. Se baja uno
    // solo, y si se gira el celular se cambia sin perder el momento del video.
    if (video && video.hasAttribute('data-video-h')) {
        var tall = matchMedia('(max-aspect-ratio: 1/1)');
        var pick = function () {
            var k = tall.matches ? 'v' : 'h', t = video.currentTime, on = !video.paused;
            video.poster = video.getAttribute('data-poster-' + k);
            video.src = video.getAttribute('data-video-' + k);
            if (t) video.addEventListener('loadedmetadata', function () { video.currentTime = t; }, { once: true });
            if (on) { var p = video.play(); if (p) p.catch(function () {}); }
        };
        pick();
        if (tall.addEventListener) tall.addEventListener('change', pick);
    }

    // El video solo corre cuando se ve: la primera vez se ve desde el principio.
    if (video && 'IntersectionObserver' in window) {
        var seen = false;
        var sync = function () {
            if (seen) { var p = video.play(); if (p) p.catch(function () {}); }
            else video.pause();
        };
        new IntersectionObserver(function (e) {
            seen = e[e.length - 1].isIntersecting;           // con scroll rápido llegan varias: vale la última
            sync();
        }, { rootMargin: '-2% 0px' }).observe(stage);
        document.addEventListener('visibilitychange', function () { if (!document.hidden && seen) sync(); });
    }

    var gsap = window.gsap;
    if (!gsap || !window.ScrollTrigger || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    section.classList.add('is-scene');
    buildOrb();

    /* ── Geometría: el recorte del video es siempre un rectángulo con radio ── */
    var st = { enter: 0, shrink: 0 };
    var mix = function (a, b, t) { return a + (b - a) * t; };
    var W, H, C;
    function measure() {
        W = stage.clientWidth; H = stage.clientHeight;
        var o = orb.getBoundingClientRect(), s = stage.getBoundingClientRect();
        C = { x: o.left - s.left + o.width / 2, y: o.top - s.top + o.height / 2, d: orb.offsetWidth * VIS };
    }
    function draw() {
        var w, h, cx = W / 2, cy = H / 2, r = mix(28, 0, st.enter), k = st.shrink;
        if (k <= 0) {                                              // crece al entrar
            w = mix(W * 0.46, W, st.enter); h = mix(H * 0.5, H, st.enter);
            cy = mix(H * 0.32, H / 2, st.enter);
        } else {                                                   // se cierra hasta el círculo
            var a = Math.min(1, k / 0.55), b = Math.max(0, (k - 0.35) / 0.65);
            var side = mix(Math.min(W, H) * 0.62, C.d, b);         // primero se hace cuadrado, después chico
            w = mix(W, side, a); h = mix(H, side, a);
            cx = mix(W / 2, C.x, k); cy = mix(H / 2, C.y, b);
            r = Math.min(w, h) / 2 * a;
        }
        var t = cy - h / 2, l = cx - w / 2;
        box.style.clipPath = 'inset(' + t.toFixed(1) + 'px ' + (W - l - w).toFixed(1) + 'px ' + (H - t - h).toFixed(1) + 'px ' +
            l.toFixed(1) + 'px round ' + r.toFixed(1) + 'px)';
        var sc = Math.max(w / W, h / H) * mix(1.12, 1.02, k > 0 ? 1 : st.enter);
        video.style.transform = 'translate(' + (cx - W / 2).toFixed(1) + 'px,' + (cy - H / 2).toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')';
    }
    measure(); draw();

    gsap.to(st, {
        enter: 1, ease: 'power1.inOut', onUpdate: draw,
        scrollTrigger: { trigger: section, start: 'top bottom', end: 'top top', scrub: true }
    });

    var small = matchMedia('(max-width: 760px)').matches;
    var side = function (i) { return (i % 2 ? 1 : -1) * 130; };
    gsap.set(orb, { autoAlpha: 0 });
    /* Hero y frase NUNCA a la vez: una sola clase (body.scene-on), que sale de la
       posición real del scroll y no de las animaciones, apaga uno y prende la otra
       en el mismo cuadro (css/home-2027.css). */
    function gate(s) { document.body.classList.toggle('scene-on', s.scroll() >= s.start); }
    var tl = gsap.timeline({
        scrollTrigger: {
            trigger: section, start: 'top top', end: small ? '+=190%' : '+=240%',
            pin: stage, scrub: 0.5, anticipatePin: small ? 1 : 0, invalidateOnRefresh: true,
            onToggle: function (s) { stage.classList.toggle('is-live', s.isActive); gate(s); },
            onUpdate: gate, onRefresh: gate,
            // Volver al hero de golpe: la escena se rebobina entera en el acto (sin
            // el retraso del scrub), así la frase no queda a medio irse sobre el hero.
            onLeaveBack: function (s) {
                var tw = s.getTween && s.getTween();
                if (tw) tw.progress(1);
                tl.progress(0); st.shrink = 0; draw(); gate(s);
            }
        }
    });
    tl.to(st, { shrink: 1, duration: 1, ease: 'power2.inOut', onUpdate: draw }, 0.12)
        .set(orb, { autoAlpha: 1 }, 0.94)
        .fromTo(strips, { xPercent: side, opacity: 0 },
            { xPercent: 0, opacity: 1, duration: 0.42, ease: 'power3.out', stagger: { each: 0.018, from: 'edges' } }, 0.94)
        .to(box, { autoAlpha: 0, duration: 0.16, ease: 'none' }, 1.16)
        .from(lines, { yPercent: 118, duration: 0.5, ease: 'power3.out', stagger: 0.13 }, 1.02)
        .to({}, { duration: 0.35 });

    ScrollTrigger.addEventListener('refreshInit', function () {
        if (Math.abs(orb.offsetWidth - D) > 1) {
            D = orb.offsetWidth;
            strips.forEach(function (s, i) {
                var top = Math.round(i * D / N), next = Math.round((i + 1) * D / N);
                s.style.top = top + 'px'; s.style.height = (next - top + (i < N - 1 ? 2 : 0)) + 'px';
                s.style.backgroundSize = D + 'px ' + D + 'px'; s.style.backgroundPosition = '0 ' + (-top) + 'px';
            });
        }
    });
    ScrollTrigger.addEventListener('refresh', function () { measure(); draw(); });

    /* ── Interacción ──────────────────────────────────────────────────────── */
    var to = strips.map(function (s, i) { return gsap.quickTo(s, 'x', { duration: 0.9 + (i % 3) * 0.12, ease: 'power3.out' }); });
    var busy = false;
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
        stage.addEventListener('pointermove', function (e) {
            if (busy || st.shrink < 0.99) return;
            var r = orb.getBoundingClientRect(), cx = r.left + r.width / 2;
            var dx = e.clientX - cx, reach = innerWidth * 0.5;
            var pull = Math.max(0, 1 - Math.abs(dx) / reach);
            strips.forEach(function (s, i) {
                var y = r.top + (i + 0.5) * r.height / N;
                var near = Math.exp(-Math.pow((e.clientY - y) / (r.height * 0.42), 2));     // franja a la altura del cursor
                var wave = (i % 2 ? 1 : -1) * 0.05;
                to[i]((near * dx * 0.55 + wave * r.width * near * 3) * pull);
            });
        });
        stage.addEventListener('pointerleave', function () { to.forEach(function (f) { f(0); }); });
    }
    orb.addEventListener('click', function () {
        if (busy || st.shrink < 0.99) return;
        busy = true;
        gsap.timeline({ onComplete: function () { busy = false; } })
            .to(strips, { x: function (i) { return (i % 2 ? 1 : -1) * innerWidth * 0.62; }, duration: 0.75, ease: 'power3.in', stagger: 0.02 })
            .set(strips, { x: function (i) { return (i % 2 ? -1 : 1) * innerWidth * 0.62; } })
            .to(strips, { x: 0, duration: 1.2, ease: 'expo.out', stagger: { each: 0.025, from: 'center' } });
    });
})();

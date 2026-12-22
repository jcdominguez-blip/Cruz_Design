/* ==========================================================================
   METODO SCENE — los 4 pasos de Metodología en un solo plano fijo
   --------------------------------------------------------------------------
   Referencias: "MotionPath Waypoints" y "Pinned panels" (demos.gsap.com).
   La sección se fija y el scroll recorre los pasos. Un único key visual cruza
   la pantalla en curva, de un punto al siguiente, y CUENTA el método:
     01 Diagnóstico      las franjas están sueltas, desordenadas
     02 Estrategia       empiezan a alinearse
     03 Identidad        encastran: el círculo queda entero
     04 Implementación   crece y sale por el borde de la pantalla
   El texto va siempre del lado libre. El círculo nunca se deforma (franjas que
   se desplazan + escala uniforme) y entra y sale por los costados mientras la
   escena está fija: jamás queda cortado por la sección que viene.
   Con el cursor cerca, las franjas se apartan.
   Sin GSAP o con "reducir movimiento": queda la lista de pasos de siempre.
   Carga: antes de metodologia.js y kv-depth.js (les cede esta sección).
   Estilos: css/metodo-2027.css
   ========================================================================== */
(function () {
    'use strict';

    var section = document.querySelector('.mtd-process');
    var list = section && section.querySelector('.mtd-steps');
    var gsap = window.gsap;
    if (!list || !gsap || !window.ScrollTrigger || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    var steps = [].slice.call(list.querySelectorAll('.mtd-step'));
    list.removeAttribute('data-timeline');
    steps.forEach(function (s) { s.removeAttribute('data-reveal'); });
    section.classList.add('is-scene');

    /* ── Key visual en franjas ── */
    var N = 13, VIS = 0.62, SRC = '/img/kv/kv-circulo' + (innerWidth <= 768 ? '-800' : '') + '.webp';
    var orb = document.createElement('div');
    orb.className = 'mtd-orb';
    orb.setAttribute('aria-hidden', 'true');
    var strips = [];
    for (var i = 0; i < N; i++) {
        var el = document.createElement('span');
        orb.appendChild(el);
        strips.push({ el: el, x: 0, m: 0, mt: 0 });      // x: centro (fracción del ancho) · m: empuje del cursor
    }
    section.insertBefore(orb, section.firstChild);

    var W, H, D, small, P;
    function measure() {
        W = section.clientWidth; H = section.clientHeight;
        small = W <= 900 || W / H < 1;
        // Centro (fracción de pantalla), diámetro visible y desorden (en diámetros) por paso
        P = small ? [
            { x: 0.80, y: 0.27, d: Math.min(W * 0.92, H * 0.44), s: 0.62 },
            { x: 0.20, y: 0.24, d: Math.min(W * 0.80, H * 0.40), s: 0.24 },
            { x: 0.62, y: 0.27, d: Math.min(W * 0.84, H * 0.42), s: 0 },
            { x: 0.12, y: 0.16, d: Math.min(W * 1.35, H * 0.62), s: 0 }
        ] : [
            { x: 0.84, y: 0.50, d: H * 0.74, s: 0.46 },
            { x: 0.22, y: 0.52, d: H * 0.66, s: 0.22 },
            { x: 0.76, y: 0.50, d: H * 0.84, s: 0 },
            { x: 0.01, y: 0.56, d: H * 1.36, s: 0 }
        ];
        D = Math.round(P[3].d / VIS);                      // se dibuja al tamaño mayor: siempre nítido
        orb.style.width = orb.style.height = D + 'px';
        orb.style.marginLeft = orb.style.marginTop = -D / 2 + 'px';
        strips.forEach(function (s, i) {
            var top = Math.round(i * D / N), next = Math.round((i + 1) * D / N);
            s.el.style.cssText = 'top:' + top + 'px;height:' + (next - top + (i < N - 1 ? 3 : 0)) + 'px;background-image:url(' + SRC +
                ');background-size:' + D + 'px ' + D + 'px;background-position:0 ' + (-top) + 'px';
        });
    }
    measure();

    // Desorden fijo por franja (−1…1): siempre la misma composición
    var MESS = [-0.35, 0.8, -0.95, 0.3, -0.55, 1, -0.2, 0.6, -0.85, 0.45, -1, 0.25, -0.5];
    var target = function (k) { return function (i) { return P[k].x + MESS[i] * P[k].s * P[k].d / W; }; };
    var outside = function (k) { return function (i) { var h = P[k].d * 0.9 / W; return i % 2 && k === 0 ? 1 + h : -h; }; };   // al final salen todas por la izquierda: no cruzan el texto

    var o = { y: 0, d: 0 };
    function draw() {
        var sc = o.d / VIS / D;
        orb.style.transform = 'translate3d(0,' + (o.y * H).toFixed(1) + 'px,0) scale(' + sc.toFixed(4) + ')';
        strips.forEach(function (s) {
            s.el.style.transform = 'translate3d(' + ((s.x * W + s.m) / sc).toFixed(1) + 'px,0,0)';
        });
    }

    /* ── Textos: letras (título) y palabras (bajada) en máscara ── */
    function split(el, byChar) {
        var out = [], text = el.textContent.replace(/\s+/g, ' ').trim();
        if (byChar) el.setAttribute('aria-label', text);
        el.textContent = '';
        text.split(' ').forEach(function (w, k) {
            if (k) el.appendChild(document.createTextNode(' '));
            var m = document.createElement('span'); m.className = 'mtd-w';
            if (byChar) m.setAttribute('aria-hidden', 'true');
            (byChar ? Array.from(w) : [w]).forEach(function (c) {
                var s = document.createElement('span'); s.textContent = c;
                m.appendChild(s); out.push(s);
            });
            el.appendChild(m);
        });
        return out;
    }
    var T = steps.map(function (s) {
        return {
            box: s,
            num: split(s.querySelector('.mtd-step-num'), true),
            title: split(s.querySelector('.mtd-step-title'), true),
            desc: split(s.querySelector('.mtd-step-desc'), false),
            tags: [].slice.call(s.querySelectorAll('.mtd-tags li'))
        };
    });

    /* ── Línea de tiempo ── */
    var tl;
    function textIn(t, at) {
        tl.set(t.box, { visibility: 'visible' }, at)
            .fromTo(t.num, { yPercent: 125 }, { yPercent: 0, duration: 0.4, ease: 'power3.out', stagger: 0.06 }, at)
            .fromTo(t.title, { yPercent: 125 }, { yPercent: 0, duration: 0.4, ease: 'power3.out', stagger: { amount: 0.3 } }, at + 0.05)
            .fromTo(t.desc, { yPercent: 125 }, { yPercent: 0, duration: 0.3, ease: 'power3.out', stagger: { amount: 0.25 } }, at + 0.22)
            .fromTo(t.tags, { y: 44, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: 'power3.out', stagger: 0.07 }, at + 0.4);
    }
    function textOut(t, at) {
        tl.to(t.num, { yPercent: -125, duration: 0.3, ease: 'power2.in', stagger: 0.04, immediateRender: false }, at)
            .to(t.title, { yPercent: -125, duration: 0.3, ease: 'power2.in', stagger: { amount: 0.16 } }, at)
            .to(t.desc, { yPercent: -125, duration: 0.24, ease: 'power2.in', stagger: { amount: 0.12 } }, at + 0.05)
            .to(t.tags, { y: -30, opacity: 0, duration: 0.2, ease: 'power2.in', stagger: 0.03 }, at + 0.05)
            .set(t.box, { visibility: 'hidden' }, at + 0.5);
    }
    function build() {
        if (tl) { tl.scrollTrigger.kill(); tl.kill(); }
        o.y = P[0].y; o.d = P[0].d;
        strips.forEach(function (s, i) { s.x = outside(0)(i); });
        tl = gsap.timeline({
            onUpdate: draw,
            scrollTrigger: {
                trigger: section, start: 'top top', end: small ? '+=420%' : '+=480%',
                pin: true, scrub: 0.6, anticipatePin: small ? 1 : 0
            }
        });
        // 01 — llegan sueltas desde los dos costados
        tl.to(strips, { x: target(0), duration: 0.8, ease: 'power3.out', stagger: 0.025 }, 0);
        textIn(T[0], 0.42);
        // 01→02→03→04 — cruza en curva: sube o baja en el camino, y las franjas en cascada
        [1, 2, 3].forEach(function (k) {
            var at = 1.35 + (k - 1) * 1.7, dir = k % 2 ? -1 : 1, mid = (P[k - 1].y + P[k].y) / 2 + dir * (small ? 0.05 : 0.17);
            textOut(T[k - 1], at);
            tl.to(strips, { x: target(k), duration: 0.85, ease: 'power2.inOut', stagger: { each: 0.022, from: dir < 0 ? 'start' : 'end' } }, at + 0.05)
                .to(o, { y: mid, duration: 0.55, ease: 'sine.out' }, at + 0.05)
                .to(o, { y: P[k].y, duration: 0.55, ease: 'sine.in' }, at + 0.6)
                .to(o, { d: P[k].d, duration: 1.1, ease: 'power1.inOut' }, at + 0.05);
            textIn(T[k], at + 0.62);
        });
        // Final — el círculo se desarma y sale por el costado antes de soltar la escena
        tl.to(strips, { x: outside(3), duration: 0.6, ease: 'power2.in', stagger: 0.018 }, 6.75);
        draw();
    }
    build();

    // Cambio de tamaño: se vuelve a medir y a armar (en el celular, solo si cambia el ancho)
    var rt = 0, w0 = innerWidth, h0 = innerHeight;
    addEventListener('resize', function () {
        clearTimeout(rt);
        rt = setTimeout(function () {
            if (innerWidth === w0 && (small || innerHeight === h0)) return;
            w0 = innerWidth; h0 = innerHeight;
            tl.scrollTrigger.kill(true); tl.pause(0).kill(); tl = null;
            gsap.set(steps, { clearProps: 'visibility' });
            measure(); build(); ScrollTrigger.refresh();
        }, 250);
    });

    /* ── Interacción ── */
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
        var raf = 0;
        var settle = function () {
            var busy = false;
            strips.forEach(function (s, i) {
                s.m += (s.mt - s.m) * (0.09 + (i % 3) * 0.02);
                if (Math.abs(s.mt - s.m) > 0.2) busy = true;
            });
            draw();
            raf = busy ? requestAnimationFrame(settle) : 0;
        };
        section.addEventListener('pointermove', function (e) {
            var r = section.getBoundingClientRect(), y0 = o.y * H - o.d / VIS / 2, full = o.d / VIS;
            strips.forEach(function (s, i) {
                var dx = e.clientX - r.left - s.x * W, y = r.top + y0 + (i + 0.5) * full / N;
                var pull = Math.max(0, 1 - Math.abs(dx) / (o.d * 0.8));
                s.mt = -Math.sign(dx || 1) * pull * Math.exp(-Math.pow((e.clientY - y) / (full * 0.13), 2)) * o.d * 0.24;
            });
            if (!raf) raf = requestAnimationFrame(settle);
        });
        section.addEventListener('pointerleave', function () {
            strips.forEach(function (s) { s.mt = 0; });
            if (!raf) raf = requestAnimationFrame(settle);
        });
    }
})();

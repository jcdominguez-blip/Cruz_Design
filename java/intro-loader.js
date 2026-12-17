/* ==========================================================================
   INTRO DS 2027 — key visual en franjas → blanco → logo → titular
   --------------------------------------------------------------------------
   Reemplaza al loader del contador. Secuencia (≈4 s, solo la primera visita
   de la sesión; se puede saltear con click / scroll / tecla):
     1. ARMADO   El círculo del key visual entra en franjas horizontales desde
                 los costados (alternadas) y se completa en el centro.
     2. CORTES   Bloques de franjas se desplazan en X (como la referencia):
                 el círculo NUNCA se deforma, solo se corta y se desplaza.
     3. SALIDA   Las franjas salen hacia los lados y la pantalla queda blanca.
     4. LOGO     Reveal del logo (máscara de abajo hacia arriba) y salida.
     5. HERO     Se oculta el loader y hero-3d.js revela titular + bajada.
   Contrato con el resto del sitio (igual que el loader anterior):
     · loader.js llama a window.cruzIntroExit(done) cuando "termina la carga";
       acá esperamos a que la secuencia termine antes de llamar a done().
     · Al terminar se emite 'cruz:intro-exit' (hero-3d.js lo escucha).
   ========================================================================== */
(function () {
    'use strict';

    const loader = document.getElementById('loader');
    const stage  = document.getElementById('kv-stage');
    const logo   = document.getElementById('kv-logo');
    const root   = document.documentElement;

    const KV_SRC = window.innerWidth <= 768 ? '/img/kv/kv-circulo-800.webp' : '/img/kv/kv-circulo.webp';
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let finished = false, pendingDone = null, exited = false;

    function finish() {
        if (finished) return;
        finished = true;
        if (loader) loader.classList.add('hidden');
        window.dispatchEvent(new Event('cruz:intro-exit'));
        heroKV(false);
        // La interfaz (nav, badges, WhatsApp) entra junto con el titular.
        setTimeout(() => root.classList.remove('is-intro'), 450);
        if (pendingDone) { const d = pendingDone; pendingDone = null; d(); }
    }

    window.cruzIntroExit = function (done) {
        if (exited) { if (typeof done === 'function') done(); return; }
        exited = true;
        // Sesión ya vista / sin loader: salir de una.
        if (!loader || !stage || root.classList.contains('skip-loader')) {
            if (loader) loader.classList.add('hidden');
            root.classList.remove('is-intro');
            heroKV(true);
            if (typeof done === 'function') done();
            return;
        }
        if (finished) { if (typeof done === 'function') done(); return; }
        pendingDone = typeof done === 'function' ? done : null;
    };

    if (!loader || !stage) return;


    // Arma N franjas horizontales que, juntas, componen el círculo completo.
    // Cada franja muestra su tajada de la MISMA imagen a escala 1:1 → el
    // círculo nunca se deforma: solo se corta y se desplaza en X.
    function makeStrips(container, D, N) {
        const h = D / N;
        container.style.width = container.style.height = D + 'px';
        container.innerHTML = '';
        const strips = [];
        for (let i = 0; i < N; i++) {
            const s = document.createElement('div');
            s.className = 'kv-strip';
            s.style.top = (i * h) + 'px';
            s.style.height = (h + 1) + 'px';               // +1px: sin costuras
            s.style.backgroundImage = `url("${KV_SRC}")`;
            s.style.backgroundSize = `${D}px ${D}px`;
            s.style.backgroundPosition = `0 ${-i * h}px`;
            container.appendChild(s);
            strips.push(s);
        }
        return strips;
    }

    function build() {
        const vw = window.innerWidth, vh = window.innerHeight;
        const D = Math.round(Math.min(vw * (vw <= 768 ? 1.25 : 0.86), vh * 1.08));
        const N = vw <= 768 ? 16 : 22;          // cantidad de franjas (cortes)
        return { strips: makeStrips(stage, D, N), D, N };
    }

    function run() {
        const gsap = window.gsap;
        if (!gsap) { finish(); return; }
        const { strips, D, N } = build();
        const vw = window.innerWidth;
        const off = vw * 0.5 + D * 0.6;                     // fuera de cuadro
        const dir = i => (i % 2 ? 1 : -1);

        // Bloques para el gesto de "cortes" (arriba / medio / abajo).
        const third = Math.round(N / 3);
        const blocks = [strips.slice(0, third), strips.slice(third, N - third), strips.slice(N - third)];

        gsap.set(strips, { x: (i) => dir(i) * (off + (i % 3) * 40) });
        gsap.set(logo, { autoAlpha: 1 });
        gsap.set(logo.querySelector('img'), { yPercent: 115 });

        const tl = gsap.timeline({ onComplete: finish });
        if (reduce) {
            tl.set(strips, { x: 0 }).to(stage, { autoAlpha: 0, duration: 0.4 }, 0.6)
              .to(logo.querySelector('img'), { yPercent: 0, duration: 0.4 }, 0.8)
              .to(logo, { autoAlpha: 0, duration: 0.3 }, 1.6);
            return;
        }

        // 1) ARMADO — entran alternadas, desde el centro hacia los bordes.
        tl.to(strips, {
            x: 0, duration: 1.05, ease: 'expo.out',
            stagger: { each: 0.03, from: 'center' }
        }, 0.1);

        // 2) CORTES — tres bloques se desplazan distinto (como la referencia).
        tl.to(blocks[0], { x: -D * 0.16, duration: 0.55, ease: 'power3.inOut' }, 1.25)
          .to(blocks[1], { x:  D * 0.10, duration: 0.55, ease: 'power3.inOut' }, 1.32)
          .to(blocks[2], { x: -D * 0.05, duration: 0.55, ease: 'power3.inOut' }, 1.39);

        // 3) SALIDA — cada bloque se va hacia su lado, franja por franja.
        tl.to(strips, {
            x: (i) => {
                const b = i < third ? -1 : (i < N - third ? 1 : -1);
                return b * (off + D * 0.4);
            },
            duration: 0.75, ease: 'expo.in',
            stagger: { each: 0.018, from: 'edges' }
        }, 2.0);

        // 4) LOGO — reveal con máscara, pausa y salida hacia arriba.
        tl.to(logo.querySelector('img'), { yPercent: 0, duration: 0.85, ease: 'expo.out' }, 3.0)
          .to(logo.querySelector('img'), { yPercent: -115, duration: 0.55, ease: 'expo.in' }, 4.05);

        // Saltear: cualquier interacción acelera lo que falta.
        const SKIP = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
        const skip = () => { tl.timeScale(4); SKIP.forEach(ev => window.removeEventListener(ev, skip)); };
        SKIP.forEach(ev => window.addEventListener(ev, skip, { passive: true }));
    }


    /* ── KEY VISUAL DEL HERO ────────────────────────────────────────────
       Toma el lugar de la esfera wireframe. Entra en franjas junto con el
       titular y después "respira" con cortes suaves cada tanto (solo
       desplazamientos en X; el círculo no se deforma). */
    let heroKVStarted = false;
    function heroKV(instant) {
        const box = document.getElementById('hero-kv');
        const gsap = window.gsap;
        if (!box || heroKVStarted) return;
        heroKVStarted = true;
        const vw = window.innerWidth, vh = window.innerHeight;
        const narrow = vw <= 1100;                       // mismo corte que ds-2027.css
        const D = Math.round(narrow ? Math.min(vw * 0.58, vh * 0.32) : Math.min(vw * 0.42, vh * 0.84));
        const N = narrow ? 12 : 16;
        const strips = makeStrips(box, D, N);
        box.classList.add('is-ready');
        if (!gsap) return;
        if (reduce || instant) { gsap.set(strips, { x: 0 }); if (!reduce) breathe(); return; }
        const off = vw * 0.6;
        gsap.set(strips, { x: (i) => (i % 2 ? 1 : -1) * off });
        gsap.to(strips, { x: 0, duration: 1.2, ease: 'expo.out', stagger: { each: 0.035, from: 'center' }, delay: 0.25,
                          onComplete: breathe });

        function breathe() {
            const third = Math.round(N / 3);
            const loop = gsap.timeline({ repeat: -1, repeatDelay: 3.2, delay: 2.5 });
            loop.to(strips.slice(0, third),        { x: -D * 0.12, duration: 0.7, ease: 'power3.inOut' }, 0)
                .to(strips.slice(third, N - third), { x:  D * 0.08, duration: 0.7, ease: 'power3.inOut' }, 0.06)
                .to(strips.slice(N - third),        { x: -D * 0.04, duration: 0.7, ease: 'power3.inOut' }, 0.12)
                .to(strips, { x: 0, duration: 0.9, ease: 'expo.inOut', stagger: { each: 0.02, from: 'edges' } }, 1.6);
            // Pausa cuando el hero queda tapado por el contenido.
            const obs = new MutationObserver(() => {
                document.body.classList.contains('hero-covered') ? loop.pause() : loop.resume();
            });
            obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        }
    }

    function start() {
        if (root.classList.contains('skip-loader')) return;   // cruzIntroExit resuelve
        // Arranca cuando la imagen del key visual está lista (máx. 1,5 s).
        const img = new Image();
        let go = false;
        const launch = () => { if (go) return; go = true; run(); };
        img.onload = img.onerror = launch;
        img.src = KV_SRC;
        setTimeout(launch, 1500);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();

/* ==========================================================================
   INTRO DS 2027 — key visual → franjas apiladas → blanco → marca → navbar
   --------------------------------------------------------------------------
   Reemplaza al loader del contador. Secuencia (≈4,5 s, solo la primera
   visita de la sesión; click / scroll / tecla la aceleran):
     1. ARMADO     Un círculo chico, centrado, se arma por franjas.
     2. APILADO    Cada franja horizontal de la pantalla muestra un círculo de
                   distinto tamaño (escala UNIFORME: el círculo nunca se
                   deforma) → composición ordenada de cortes.
     3. SALIDA     Las franjas salen hacia los costados (alternadas, en orden
                   de arriba hacia abajo) y queda el blanco.
     4. MARCA      Reveal sutil de la marca gráfica, chica, en el centro.
     5. NAVBAR     La marca viaja y se achica hasta el logo del navbar
                   mientras entran el titular, la bajada y el KV del hero.
   Contrato con el resto del sitio (igual que el loader anterior):
     · loader.js llama a window.cruzIntroExit(done) cuando "termina la carga";
       acá esperamos a la secuencia antes de llamar a done().
     · Se emite 'cruz:intro-exit' al arrancar el paso 5 (hero-2027.js lo escucha).
   ========================================================================== */
(function () {
    'use strict';

    const loader = document.getElementById('loader');
    const stage  = document.getElementById('kv-stage');
    const logo   = document.getElementById('kv-logo');
    const root   = document.documentElement;

    const KV_SRC = window.innerWidth <= 768 ? '/img/kv/kv-circulo-800.webp' : '/img/kv/kv-circulo.webp';
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let heroStarted = false, pendingDone = null, exited = false;

    // Paso 5 (arranque): el hero toma el control. El loader blanco se funde
    // sobre el hero blanco; la marca vive fuera del loader y sigue volando.
    function startHero() {
        if (heroStarted) return;
        heroStarted = true;
        if (loader) loader.classList.add('hidden');
        root.classList.remove('is-intro');            // nav y reconocimientos entran
        window.dispatchEvent(new Event('cruz:intro-exit'));
        heroKV(false);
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
        if (heroStarted) { if (typeof done === 'function') done(); return; }
        pendingDone = typeof done === 'function' ? done : null;
    };

    /* ── Composición de franjas ──────────────────────────────────────────
       La pantalla se divide en ventanas horizontales (overflow:hidden). Cada
       ventana contiene un círculo propio. Al inicio todos los círculos tienen
       la misma geometría (chico y centrado) → se ve UN solo círculo. Después
       cada uno escala de forma uniforme y se desplaza en Y → composición
       apilada. Medidas en fracciones de U (alto útil) y de la pantalla. */
    // La imagen trae aire alrededor: el círculo visible ocupa ~62% del cuadro.
    // Los valores de abajo son el diámetro VISIBLE (× U) → se dividen por VIS.
    const VIS = 0.62;
    const LAYOUT = [
        // ventana [desde, hasta] (fracción del alto) · círculo: d visible (× U), cy (× alto), cx (× ancho) · salida
        { a: 0.00, b: 0.17, d: 0.84, cy: -0.25, cx: 0.50, out: -1 },
        { a: 0.17, b: 0.39, d: 0.56, cy:  0.43, cx: 0.50, out:  1 },
        { a: 0.39, b: 0.63, d: 0.82, cy:  0.52, cx: 0.50, out:  1 },
        { a: 0.63, b: 0.74, d: 0.50, cy:  0.50, cx: 0.50, out: -1 },
        { a: 0.74, b: 1.00, d: 1.12, cy:  1.28, cx: 0.50, out:  1 },
    ].map(L => Object.assign(L, { d: L.d / VIS }));
    const D0 = 0.46 / VIS;   // círculo inicial: ~46% del alto, centrado

    function buildStack() {
        const W = window.innerWidth, H = window.innerHeight;
        const U = Math.min(H, W * 1.6);
        stage.innerHTML = '';
        const rows = LAYOUT.map((L) => {
            const win = document.createElement('div');
            win.className = 'kv-win';
            win.style.top = (L.a * H) + 'px';
            win.style.height = Math.ceil((L.b - L.a) * H + 1) + 'px';   // +1px: sin costuras
            const c = document.createElement('div');
            c.className = 'kv-circle';
            // Se dibuja al tamaño FINAL (nítido) y arranca reducido.
            const d = L.d * U;
            c.style.width = c.style.height = d + 'px';
            c.style.left = (W / 2 - d / 2) + 'px';
            c.style.top = (H / 2 - d / 2 - L.a * H) + 'px';
            c.style.backgroundImage = `url("${KV_SRC}")`;
            win.appendChild(c);
            stage.appendChild(win);
            return {
                win, c, L,
                s0: D0 / L.d,                        // escala inicial (todos iguales en pantalla)
                y1: (L.cy - 0.5) * H,                // desplazamiento final del centro
                x1: (L.cx - 0.5) * W,
            };
        });
        return { rows, W, H };
    }

    // Lleva la marca desde el centro hasta el logo del navbar (FLIP manual).
    function flyToNav(gsap, tl, at) {
        const target = document.querySelector('.navbar-modern .logo-vectorial');
        if (!target) { tl.to(logo, { autoAlpha: 0, duration: 0.4 }, at); return; }
        tl.add(() => {
            const a = logo.getBoundingClientRect();
            const b = target.getBoundingClientRect();
            const s = b.width / a.width;
            const dx = (b.left + b.width / 2) - (a.left + a.width / 2);
            const dy = (b.top + b.height / 2) - (a.top + a.height / 2);
            gsap.to(logo, {
                x: '+=' + dx, y: '+=' + dy, scale: s,
                duration: 1.05, ease: 'expo.inOut',
                onComplete() {
                    // Aterrizó justo encima del logo real: intercambio sin salto.
                    root.classList.remove('kv-logo-flying');
                    gsap.to(logo, { autoAlpha: 0, duration: 0.25, delay: 0.05,
                                    onComplete: () => logo.remove() });
                }
            });
        }, at);
    }

    function run() {
        const gsap = window.gsap;
        if (!gsap) { startHero(); return; }

        // La marca vive fuera del loader para seguir visible cuando éste se funde.
        document.body.appendChild(logo);
        root.classList.add('kv-logo-flying');        // oculta el logo real del nav mientras vuela
        const img = logo.querySelector('img');
        gsap.set(logo, { xPercent: -50, yPercent: -50, autoAlpha: 1 });
        gsap.set(img, { yPercent: 115 });

        const tl = gsap.timeline();

        if (reduce) {
            tl.to(img, { yPercent: 0, duration: 0.4 }, 0.1);
            tl.add(startHero, 0.8);
            flyToNav(gsap, tl, 0.8);
            return;
        }

        const { rows, W } = buildStack();
        rows.forEach((r) => gsap.set(r.c, { scale: r.s0, x: 0, y: 0, transformOrigin: '50% 50%' }));
        gsap.set(rows.map(r => r.win), { autoAlpha: 0, x: (i) => (i % 2 ? 1 : -1) * 48 });

        // 1) ARMADO — el círculo chico se completa franja por franja.
        tl.to(rows.map(r => r.win), {
            autoAlpha: 1, x: 0, duration: 0.9, ease: 'expo.out',
            stagger: { each: 0.06, from: 'center' }
        }, 0.1);

        // 2) APILADO — cada círculo escala (uniforme) y se ubica en su franja.
        rows.forEach((r, i) => {
            tl.to(r.c, {
                scale: 1, x: r.x1, y: r.y1,
                duration: 1.1, ease: 'expo.inOut'
            }, 1.05 + Math.abs(i - 2) * 0.05);
        });

        // 3) SALIDA — en orden, de arriba hacia abajo, cada franja a su lado.
        tl.to(rows.map(r => r.win), {
            x: (i) => rows[i].L.out * W * 1.15,
            duration: 0.85, ease: 'power3.in',
            stagger: 0.055
        }, 2.55);

        // 4) MARCA — reveal sutil (máscara) sobre el blanco.
        tl.to(img, { yPercent: 0, duration: 0.8, ease: 'expo.out' }, 3.45);

        // 5) NAVBAR — viaja al logo del nav mientras entra el hero.
        flyToNav(gsap, tl, 4.15);
        tl.add(startHero, 4.7);          // el hero entra a mitad del vuelo

        // Saltear: cualquier interacción acelera lo que falta.
        const SKIP = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
        const skip = () => { tl.timeScale(4); SKIP.forEach(ev => window.removeEventListener(ev, skip)); };
        SKIP.forEach(ev => window.addEventListener(ev, skip, { passive: true }));
    }

    /* ── KEY VISUAL DEL HERO ────────────────────────────────────────────
       Toma el lugar de la esfera wireframe. Entra en franjas junto con el
       titular y después se corta de formas distintas: en una parte, dos,
       tres, varias o muchas franjas finas (solo desplazamientos en X: la
       silueta circular se conserva siempre). */
    function makeStrips(container, D, N) {
        container.style.width = container.style.height = D + 'px';
        container.innerHTML = '';
        const strips = [];
        for (let i = 0; i < N; i++) {
            const s = document.createElement('div');
            s.className = 'kv-strip';
            // Bordes en píxeles enteros + 2 px de solapamiento: sin líneas finas.
            const top = Math.round(i * D / N), next = Math.round((i + 1) * D / N);
            s.style.top = top + 'px';
            s.style.height = (next - top + (i < N - 1 ? 2 : 0)) + 'px';
            s.style.backgroundImage = `url("${KV_SRC}")`;
            s.style.backgroundSize = `${D}px ${D}px`;
            s.style.backgroundPosition = `0 ${-top}px`;
            container.appendChild(s);
            strips.push(s);
        }
        return strips;
    }

    let heroKVStarted = false;
    function heroKV(instant) {
        const box = document.getElementById('hero-kv');
        const gsap = window.gsap;
        if (!box || heroKVStarted) return;
        heroKVStarted = true;
        const vw = window.innerWidth, vh = window.innerHeight;
        const narrow = vw <= 1100;                       // mismo corte que ds-2027.css
        // Enorme: el círculo visible mide un poco más que el alto de la pantalla y
        // sale por el borde derecho y por abajo (posición: css/home-2027.css).
        const D = Math.round((narrow ? Math.min(vw * 1.02, vh * 0.52) : Math.min(vh * 1.03, vw * 0.62)) / VIS);
        const N = narrow ? 32 : 52;                      // franjas finas: permiten cualquier corte
        const strips = makeStrips(box, D, N);
        // Para entrar y salir las franjas viajan agrupadas en ROWS filas.
        const ROWS = narrow ? 14 : 22;
        strips.forEach((s, i) => { s._row = Math.floor(i * ROWS / N); });
        box.classList.add('is-ready');
        if (!gsap) return;
        if (reduce) { gsap.set(strips, { x: 0 }); return; }
        // Cada franja arranca FUERA de la pantalla (alternando borde izquierdo /
        // derecho) y viaja hasta su lugar: el círculo se arma desde los extremos,
        // nunca aparece de la nada detrás del titular.
        const r = box.getBoundingClientRect();
        const fromL = -r.right - 24, fromR = vw - r.left + 24;
        gsap.set(strips, { x: (i, s) => (s._row % 2 ? fromR : fromL) });
        // Sale recién cuando la imagen está lista: si no, aparecería de golpe.
        let armed = false;
        const arm = () => {
            if (armed) return;
            armed = true;
            gsap.to(strips, { x: 0, duration: 1.5, ease: 'expo.out', stagger: (i, s) => Math.abs(s._row - (ROWS - 1) / 2) * 0.04,
                              delay: instant ? 0.1 : 0.35, onComplete: breathe });
        };
        const pic = new Image();
        pic.onload = pic.onerror = arm;
        pic.src = KV_SRC;
        setTimeout(arm, 2500);

        // Los cortes: el círculo pasa por dos formas distintas y se vuelve a armar.
        // Se recorren todas en orden cambiante antes de repetir una, y cada vez
        // varían la altura de los cortes, el lado y el recorrido.
        function breathe() {
            const rnd = gsap.utils.random;
            const TOP = Math.round(N * (1 - VIS) / 2), H = N - 2 * TOP;   // franjas donde hay círculo
            const MAX = 0.072;                                           // recorrido base (× D): se sigue leyendo el círculo
            // Hacia la izquierda está el texto → recorrido corto; hacia la derecha, más largo.
            const px = (v) => v * D * (v < 0 ? 0.65 : 1.5);

            // Reparte el alto visible en partes (pesos con algo de azar) → índice de corte de cada una
            const cuts = (weights) => {
                const w = weights.map((v) => v * rnd(0.75, 1.25)), sum = w.reduce((p, c) => p + c, 0);
                let acc = 0;
                return w.map((v) => { acc += v; return TOP + Math.round(acc / sum * H); });
            };
            // Partes de arriba hacia abajo, con su desplazamiento → posición de cada franja
            const parts = (ends, shift) => {
                const out = [];
                let k = 0;
                for (let i = 0; i < N; i++) {
                    while (k < ends.length - 1 && i >= ends[k]) k++;
                    out.push({ x: px(shift[k]), k });
                }
                return out;
            };
            const zigzag = (n, d, min, max) => Array.from({ length: n }, (_, k) => (k % 2 ? 1 : -1) * d * rnd(min, max));

            const FORMS = {
                una: (d) => parts(cuts(rnd([[3, 2, 4], [4, 2, 3], [2, 3, 4], [5, 1.4, 3]])), [0, d * MAX, 0]),
                dos: (d) => parts(cuts(rnd([[1, 1], [2, 3], [3, 2]])), [-d * rnd(0.035, 0.055), d * rnd(0.035, 0.055)]),
                tres: (d) => parts(cuts(rnd([[1, 1, 1], [2, 3, 2], [3, 2, 3]])), zigzag(3, d, 0.035, 0.065)),
                varias: (d) => { const n = rnd([5, 6, 7]); return parts(cuts(Array.from({ length: n }, () => rnd(0.6, 1.8))), zigzag(n, d, 0.018, 0.062)); },
                muchas: (d) => { const n = Math.round(H * 0.72); return parts(cuts(Array.from({ length: n }, () => rnd(0.5, 1.6))), zigzag(n, d, 0.004, 0.05)); }
            };
            let bag = ['muchas', 'dos', 'varias', 'una', 'tres'], last = null, dir = 1, loop = null, first = true;
            const next = () => {
                if (!bag.length) {
                    bag = gsap.utils.shuffle(Object.keys(FORMS));
                    if (bag[0] === last) bag.push(bag.shift());
                }
                last = bag.shift();
                dir = -dir;
                return FORMS[last](dir);
            };
            const go = (tl, form, at) => {
                const n = form[N - 1].k + 1, step = Math.min(0.07, 0.36 / n);   // de arriba hacia abajo, en cascada
                tl.to(strips, { x: (i) => form[i].x, duration: 0.85, ease: 'power3.inOut', stagger: (i) => form[i].k * step }, at);
            };
            function cycle() {
                const tl = gsap.timeline({ delay: first ? 1.2 : 1.8, onComplete: cycle });
                first = false;
                go(tl, next(), 0);
                go(tl, next(), 2.5);
                tl.to(strips, { x: 0, duration: 1, ease: 'expo.inOut', stagger: { amount: 0.4, from: dir > 0 ? 'edges' : 'center' } }, 5);
                loop = tl;
                if (document.body.classList.contains('hero-covered')) tl.pause();
            }
            cycle();
            // Pausa cuando el hero queda tapado por el contenido.
            const obs = new MutationObserver(() => {
                document.body.classList.contains('hero-covered') ? loop.pause() : loop.resume();
            });
            obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        }
    }

    if (!loader || !stage || !logo) return;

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

    // Este script es "defer": GSAP y hero-2027.js cargan después. Se espera a
    // DOMContentLoaded (ya corrieron todos); si no, con la imagen en caché la intro
    // arrancaba sin GSAP y el círculo quedaba quieto.
    if (document.readyState === 'complete') start();
    else document.addEventListener('DOMContentLoaded', start, { once: true });
})();

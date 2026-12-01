/* ==========================================================================
   PAGE TRANSITION — "Curtains: Blinds" (todas las navegaciones page → page).
   --------------------------------------------------------------------------
   Réplica del ejemplo Motion+ "Curtains: Blinds" (motion.dev/examples/
   react-curtains-blinds): persianas HORIZONTALES (~60px de alto c/u) de
   color sólido que bajan como una persiana veneciana.

     SALIDA  · Cada lama crece hacia abajo desde su borde superior
               (scaleY 0→1, origin top), escalonadas de arriba hacia abajo.
               Al cerrarse la última, se navega.
     ENTRADA · La página nace cubierta (pre-cover CSS en <html>, sin flash).
               Cada lama se encoge hacia su borde inferior (scaleY 1→0,
               origin bottom), de nuevo de arriba hacia abajo → la persiana
               "pasa" hacia abajo y revela el contenido.

   Handoff entre páginas por sessionStorage (FLAG). Web Animations API, sin
   dependencias. Aplica a TODO link interno, cards con onclick y
   redirectWithAnimation(); también al "próximo proyecto".
   Reduced motion → navegación directa, sin persianas.
   ========================================================================== */
(function () {
    'use strict';

    const FLAG = 'cruz-page-transitioning';

    const COLOR = '#1D1E1C';                        // tinta institucional
    const SLAT_PX = 60;                             // alto aprox. de cada lama
    const DUR = 380;                                // ms por lama
    const STAGGER = 28;                             // ms entre lamas
    const EASE_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';   // cierre
    const EASE_IN = 'cubic-bezier(0.65, 0, 0.35, 1)';    // apertura
    const ENTRY_DELAY = 120;                        // pausa con la pantalla tapada

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    function stripCount() {
        return Math.max(8, Math.min(20, Math.round(window.innerHeight / SLAT_PX)));
    }

    /* ---- 0. Base path (root del sitio) ---- */
    const selfScript = document.currentScript ||
        document.querySelector('script[src*="page-loader.js"]');
    const BASE = selfScript
        ? selfScript.src.replace(/java\/page-loader\.js(\?.*)?$/, '')
        : (location.origin + '/');

    /* ---- 1. CSS ---- */
    const css = `
        /* Pre-cover: la página destino arranca tapada antes del primer paint */
        html.is-incoming::before {
            content: '';
            position: fixed;
            inset: 0;
            z-index: 2147483601;
            background: ${COLOR};
            pointer-events: none;
        }
        .cruz-blinds {
            position: fixed;
            inset: 0;
            z-index: 2147483600;
            display: flex;
            flex-direction: column;
            pointer-events: none;
            visibility: hidden;
        }
        .cruz-blinds.is-active { visibility: visible; pointer-events: auto; }
        .cruz-blind {
            flex: 1 0 0;
            width: 100%;
            background: ${COLOR};
            transform: scaleY(0);
            will-change: transform;
            /* solapa 1px para evitar costuras sub-pixel entre lamas */
            margin-bottom: -1px;
        }
        .cruz-blind:last-child { margin-bottom: 0; }
    `;
    const style = document.createElement('style');
    style.id = 'cruz-page-loader-style';
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);

    /* ---- 2. Overlay de persianas ---- */
    let overlay = null;
    function ensureOverlay() {
        const n = stripCount();
        if (overlay && overlay.childElementCount === n) return overlay;
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'cruz-blinds';
            overlay.setAttribute('aria-hidden', 'true');
            (document.body || document.documentElement).appendChild(overlay);
        }
        overlay.innerHTML = '';
        for (let i = 0; i < n; i++) {
            const b = document.createElement('div');
            b.className = 'cruz-blind';
            overlay.appendChild(b);
        }
        return overlay;
    }

    function blinds() { return overlay ? Array.prototype.slice.call(overlay.children) : []; }

    // Anima todas las tiras; resuelve cuando termina la última.
    function animateBlinds(from, to, origin, ease) {
        const list = blinds();
        const anims = list.map((b, i) => {
            b.style.transformOrigin = origin;
            b.style.transform = `scaleY(${from})`;
            return b.animate(
                [{ transform: `scaleY(${from})` }, { transform: `scaleY(${to})` }],
                { duration: DUR, delay: i * STAGGER, easing: ease, fill: 'both' }
            );
        });
        const total = DUR + (list.length - 1) * STAGGER;
        return new Promise((resolve) => {
            let done = false;
            const finish = () => {
                if (done) return; done = true;
                list.forEach((b) => { b.style.transform = `scaleY(${to})`; });
                resolve();
            };
            if (anims.length) anims[anims.length - 1].finished.then(finish, finish);
            setTimeout(finish, total + 200);   // failsafe
        });
    }

    /* ---- 3. THREE (vendorizado si falta) — lo usa el Silk de proyectos ---- */
    function loadScript(src) {
        return new Promise((resolve, reject) => {
            if ([...document.scripts].some(s => s.src === src)) return resolve();
            const s = document.createElement('script');
            s.src = src; s.async = true;
            s.onload = () => resolve();
            s.onerror = () => reject(new Error('No se pudo cargar ' + src));
            document.head.appendChild(s);
        });
    }
    function waitForTHREE(timeout = 6000) {
        return new Promise((resolve, reject) => {
            if (window.THREE) return resolve();
            const t0 = Date.now();
            const iv = setInterval(() => {
                if (window.THREE) { clearInterval(iv); resolve(); }
                else if (Date.now() - t0 > timeout) { clearInterval(iv); reject(new Error('THREE no disponible')); }
            }, 40);
        });
    }
    let threePromise = null;
    function ensureTHREE() {
        if (window.THREE) return Promise.resolve();
        if (threePromise) return threePromise;
        threePromise = loadScript(BASE + 'java/lib/three.min.js').then(() => waitForTHREE());
        return threePromise;
    }

    // Silk global de fondo para las páginas de proyecto (oscuras, sin #silk-content).
    function initProjectSilk() {
        if (!document.body || !document.body.classList.contains('project-page')) return;
        if (document.getElementById('silk-global')) return;
        const mount = document.createElement('div');
        mount.id = 'silk-global';
        mount.setAttribute('aria-hidden', 'true');
        document.body.insertBefore(mount, document.body.firstChild);
        ensureTHREE()
            .then(() => loadScript(BASE + 'java/silk-bg.js'))
            .then(() => { if (window.cruzCreateSilk) window.cruzCreateSilk(mount); })
            .catch(() => {});
    }

    /* ---- 4. Fase ENTRADA (síncrono, en <head>) ---- */
    let incoming = false;
    try {
        if (sessionStorage.getItem(FLAG)) {
            sessionStorage.removeItem(FLAG);
            if (!reduce) {
                incoming = true;
                document.documentElement.classList.add('is-incoming');
            }
        }
    } catch (_) {}

    /* ---- 5. Filtros de navegación ---- */
    function shouldIntercept(a, evt) {
        if (!a || !a.href) return false;
        if (evt.button !== 0 || evt.metaKey || evt.ctrlKey || evt.shiftKey || evt.altKey) return false;
        if (a.target && a.target !== '' && a.target !== '_self') return false;
        if (a.hasAttribute('download')) return false;
        if (a.hasAttribute('data-no-transition')) return false;
        const raw = a.getAttribute('href');
        if (!raw) return false;
        if (raw.startsWith('#')) return false;
        if (/^(mailto:|tel:|javascript:|sms:|whatsapp:)/i.test(raw)) return false;
        let url;
        try { url = new URL(a.href, location.href); } catch (_) { return false; }
        if (url.origin !== location.origin) return false;
        if (url.pathname === location.pathname && url.search === location.search) return false;
        return true;
    }

    let navigating = false;
    function hardNav(url) {
        try { sessionStorage.setItem(FLAG, '1'); } catch (_) {}
        window.location.href = url;
    }

    function navigate(url) {
        if (navigating) return;
        navigating = true;

        if (reduce) { window.location.href = url; return; }

        // Prefetch del destino mientras cierran las persianas
        try { fetch(url, { credentials: 'same-origin' }).catch(() => {}); } catch (_) {}

        const ov = ensureOverlay();
        ov.classList.add('is-active');
        document.documentElement.classList.add('is-leaving');
        animateBlinds(0, 1, '50% 0%', EASE_OUT).then(() => hardNav(url));
    }

    /* ---- 6. Init ---- */
    function init() {
        initProjectSilk();
        ensureTHREE().catch(() => {}); // precarga THREE en background

        if (incoming) {
            const ov = ensureOverlay();
            ov.classList.add('is-active');
            blinds().forEach((b) => { b.style.transform = 'scaleY(1)'; });
            // Las tiras ya tapan → se quita el pre-cover en el mismo frame.
            document.documentElement.classList.remove('is-incoming');
            setTimeout(() => {
                animateBlinds(1, 0, '50% 100%', EASE_IN).then(() => {
                    ov.classList.remove('is-active');
                });
            }, ENTRY_DELAY);
        }

        document.addEventListener('click', (e) => {
            const a = e.target.closest('a[href]');
            if (!shouldIntercept(a, e)) return;
            e.preventDefault();
            navigate(a.href);
        });

        function attachCardNav(el, url) {
            if (!url) return;
            el.removeAttribute('onclick');
            el.setAttribute('data-nav-href', url);
            el.style.cursor = el.style.cursor || 'pointer';
            el.addEventListener('click', (e) => {
                if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                if (e.target.closest('a[href]')) return;
                e.preventDefault();
                try { navigate(new URL(url, location.href).href); }
                catch (_) { window.location.href = url; }
            });
        }

        document.querySelectorAll('[onclick*="location.href"]').forEach(el => {
            const match = el.getAttribute('onclick').match(/location\.href\s*=\s*['"]([^'"]+)['"]/);
            if (match) attachCardNav(el, match[1]);
        });
        document.querySelectorAll('[onclick*="redirectWithAnimation"]').forEach(el => {
            attachCardNav(el, el.getAttribute('data-url'));
        });
        window.redirectWithAnimation = function (element) {
            if (!element) return;
            const url = element.getAttribute('data-url') || element.getAttribute('href');
            if (!url) return;
            try { navigate(new URL(url, location.href).href); }
            catch (_) { window.location.href = url; }
        };
        // API pública por si algún script quiere navegar con la transición.
        window.cruzNavigate = function (url) {
            try { navigate(new URL(url, location.href).href); }
            catch (_) { window.location.href = url; }
        };

        // Vuelta por bfcache: limpiar persianas y estados.
        window.addEventListener('pageshow', (e) => {
            if (!e.persisted) return;
            document.documentElement.classList.remove('is-leaving', 'is-incoming');
            try { sessionStorage.removeItem(FLAG); } catch (_) {}
            navigating = false;
            if (overlay) {
                overlay.classList.remove('is-active');
                blinds().forEach((b) => {
                    b.getAnimations().forEach((a) => a.cancel());
                    b.style.transform = 'scaleY(0)';
                });
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

/* ==========================================================================
   PAGE TRANSITION — réplica de pda.archi (/projets → /projet/*).
   --------------------------------------------------------------------------
   Medido cuadro a cuadro en pda.archi (registro de estilos por frame):
     · La página NUEVA cae desde arriba: translateY(-100%) → 0.
     · La página VIEJA se hunde a la vez: translateY(0) → 20rem (parallax).
     · Misma curva y duración para ambas: 1908 ms, curva propia (rápida al
       principio, ~83% al 25% del tiempo, cola larga) → codificada con
       linear() a partir de los puntos medidos (PDA_POINTS).
     · La barra de navegación NO se mueve (queda fija, se funde en el lugar).
     · Dentro de la página nueva (java/case-motion.js): la imagen del hero
       contra-desplaza (translateY 20% + scale 1.1 → 0) con la misma curva y
       los titulares suben línea por línea.

   1) VIEW TRANSITIONS entre documentos (Chrome/Edge 126+, Safari 18.2+).
      Sin interceptar clicks: back/forward, prefetch y bfcache intactos.
   2) FALLBACK (Firefox y otros): la página nueva cae desde arriba con WAAPI.
   Extra: speculation rules (prefetch al hover) → la nueva página está lista
   al click, así la caída arranca sin espera.
   Reduced motion → navegación directa.
   ========================================================================== */
(function () {
    'use strict';

    const FLAG = 'cruz-page-transitioning';     // fallback: la próxima página entra desde arriba
    const PFLAG = 'cruz-vt-project';            // VT: la navegación fue card → caso
    const MORPH = false;                        // elemento compartido card → hero (apagado)

    // Curva medida en pda.archi: [tiempo %, progreso].
    const PDA_POINTS = [[0, 0], [0.9, 0.0028], [3.9, 0.0427], [6.6, 0.076], [9.2, 0.1322], [11.8, 0.2241],
        [14.5, 0.3542], [17.1, 0.494], [19.7, 0.6217], [22.2, 0.7259], [24.9, 0.8091], [27.5, 0.8621],
        [30.1, 0.8947], [33, 0.9191], [36.3, 0.9428], [41.5, 0.9641], [46.7, 0.9766], [52, 0.9846],
        [57.2, 0.9897], [62.5, 0.9932], [67.7, 0.9957], [73, 0.9973], [78.2, 0.9984], [82.5, 0.9991],
        [87.8, 0.9995], [93, 0.9998], [100, 1]];
    const PDA_MS = 1908;
    const PDA_SINK = '20rem';
    const PDA_LINEAR = 'linear(' + PDA_POINTS.map(([x, y]) => y + ' ' + x + '%').join(', ') + ')';
    // La misma curva como función (para GSAP / JS): progreso lineal → progreso PDA.
    window.cruzPdaEase = function (t) {
        const x = t * 100;
        for (let i = 1; i < PDA_POINTS.length; i++) {
            const [x1, y1] = PDA_POINTS[i];
            if (x <= x1) {
                const [x0, y0] = PDA_POINTS[i - 1];
                return y0 + (y1 - y0) * ((x - x0) / (x1 - x0));
            }
        }
        return 1;
    };
    window.CRUZ_PDA = { linear: PDA_LINEAR, ms: PDA_MS };

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const VT = !reduce && ('onpagereveal' in window) &&
        typeof document.startViewTransition === 'function';
    const LINEAR_OK = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timing-function', 'linear(0, 1)');
    const EASE = LINEAR_OK ? PDA_LINEAR : 'cubic-bezier(0.16, 1, 0.3, 1)';

    /* ---- 0. Base path (root del sitio) ---- */
    const selfScript = document.currentScript ||
        document.querySelector('script[src*="page-loader.js"]');
    const BASE = selfScript
        ? selfScript.src.replace(/java\/page-loader\.js(\?.*)?$/, '')
        : (location.origin + '/');

    // Elementos que, por CSS, ya se llaman 'project-media' (heroes de caso).
    const NAMED_SEL = '.hero-visual, .projv2-hero-image, .cv-hero-media';
    // Contenedores de card de proyecto y su media.
    const CARD_SEL = '.pw-item, .project-item, .next-project, [data-vt-card], #proj-card';
    const MEDIA_SEL = '[data-vt-media] img, .pw-img, .visual-box img, .pj-media, img, video';

    /* ---- 1. CSS ---- */
    let css = `
        /* Nav legible al scrollear en fichas de proyecto (evita que el logo
           se monte sobre los titulares). */
        html.nav-solid body.project-page .navbar-brand.navbar-modern {
            background-color: rgba(255, 255, 255, 0.72) !important;
            -webkit-backdrop-filter: blur(14px) saturate(1.2) !important;
            backdrop-filter: blur(14px) saturate(1.2) !important;
            transition: background-color .4s ease;
        }
        /* Fallback: la página destino nace fuera de cuadro (arriba). */
        html.is-incoming body { transform: translateY(-100vh); }
    `;

    if (VT) css += `
        @view-transition { navigation: auto; }

        ::view-transition-group(root) { animation-duration: ${PDA_MS}ms; }
        ::view-transition-old(root),
        ::view-transition-new(root) { mix-blend-mode: normal; }
        ::view-transition-old(root) { animation: cruz-pda-sink ${PDA_MS}ms ${EASE} both; }
        ::view-transition-new(root) { animation: cruz-pda-drop ${PDA_MS}ms ${EASE} both; }
        @keyframes cruz-pda-sink { from { transform: translateY(0); } to { transform: translateY(${PDA_SINK}); } }
        @keyframes cruz-pda-drop { from { transform: translateY(-100%); } to { transform: translateY(0); } }

        /* La navegación queda quieta (como en pda): grupo propio, fundido en el lugar. */
        .navbar-brand.navbar-modern { view-transition-name: cruz-nav; }
        ::view-transition-group(cruz-nav) { animation-duration: .5s; z-index: 2; }
    ` + (MORPH ? `
        ::view-transition-group(project-media) {
            animation-duration: ${PDA_MS}ms;
            animation-timing-function: ${EASE};
        }
        ::view-transition-old(project-media),
        ::view-transition-new(project-media) {
            width: 100%; height: 100%;
            object-fit: cover;
        }
    ` : `
        /* Sin morph: el hero viaja junto con el resto de la página. */
        ${NAMED_SEL} { view-transition-name: none !important; }
    `);

    const style = document.createElement('style');
    style.id = 'cruz-page-loader-style';
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);

    /* ---- 2. Speculation rules: prefetch al hover / foco ---- */
    try {
        if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
            const sr = document.createElement('script');
            sr.type = 'speculationrules';
            sr.textContent = JSON.stringify({
                prefetch: [{
                    where: { and: [
                        { href_matches: '/*' },
                        { not: { href_matches: '/*.pdf' } },
                        { not: { selector_matches: '[data-no-transition], [target=_blank]' } }
                    ] },
                    eagerness: 'moderate'
                }]
            });
            (document.head || document.documentElement).appendChild(sr);
        }
    } catch (_) {}

    /* ---- 3. View Transitions: nombrar el media de la card clickeada ---- */
    let projectNav = false;

    function mediaFor(el) {
        const card = el && el.closest ? el.closest(CARD_SEL) : null;
        if (!card) return null;
        const list = card.querySelectorAll(MEDIA_SEL);
        for (let i = 0; i < list.length; i++) {
            const r = list[i].getBoundingClientRect();
            if (r.width > 40 && r.height > 40) return list[i];   // visible de verdad
        }
        return null;
    }

    function prepareProjectMorph(trigger) {
        if (!VT || !MORPH) return;
        const media = mediaFor(trigger);
        projectNav = !!media;
        if (!media) return;
        // Un solo 'project-media' por documento: des-nombrar los heroes.
        document.querySelectorAll(NAMED_SEL).forEach((el) => {
            if (!el.contains(media)) el.style.viewTransitionName = 'none';
        });
        media.style.viewTransitionName = 'project-media';
    }

    if (VT) {
        // Documento viejo, justo antes de la captura.
        window.addEventListener('pageswap', (e) => {
            if (!e.viewTransition) return;
            if (!projectNav) {
                document.querySelectorAll(NAMED_SEL).forEach((el) => {
                    el.style.viewTransitionName = 'none';
                });
            }
            try {
                if (projectNav) sessionStorage.setItem(PFLAG, '1');
                else sessionStorage.removeItem(PFLAG);
            } catch (_) {}
        });
        // Documento nuevo, antes del primer frame.
        window.addEventListener('pagereveal', (e) => {
            let isProject = false;
            try {
                isProject = sessionStorage.getItem(PFLAG) === '1';
                sessionStorage.removeItem(PFLAG);
            } catch (_) {}
            if (!e.viewTransition) return;
            const root = document.documentElement;
            if (isProject) root.classList.add('vt-project');
            // Si el navegador saltea la transición, que no quede un rechazo suelto.
            e.viewTransition.ready.catch(() => {});
            e.viewTransition.updateCallbackDone.catch(() => {});
            e.viewTransition.finished.finally(() => root.classList.remove('vt-project'));
        });
    }

    /* ---- 4. Fallback: fundido del <body> con Web Animations API ---- */
    function fade(el, frames, ms, easing, delay) {
        const anim = el.animate(frames, { duration: ms, delay: delay || 0, easing, fill: 'both' });
        return new Promise((resolve) => {
            let done = false;
            const fin = () => { if (!done) { done = true; resolve(); } };
            anim.finished.then(fin, fin);
            setTimeout(fin, ms + (delay || 0) + 200);   // failsafe
        });
    }

    let incoming = false;
    if (!VT && !reduce) {
        try {
            if (sessionStorage.getItem(FLAG)) {
                sessionStorage.removeItem(FLAG);
                incoming = true;
                document.documentElement.classList.add('is-incoming');
            }
        } catch (_) {}
    }

    /* ---- 5. THREE (vendorizado si falta) — lo usa el Silk de proyectos ---- */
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
        return;   // DS 2027: fondos plenos (sin Silk)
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

    /* ---- 6. Filtros de navegación ---- */
    function shouldHandle(a, evt) {
        if (!a || !a.href) return false;
        if (evt.button !== 0 || evt.metaKey || evt.ctrlKey || evt.shiftKey || evt.altKey) return false;
        if (a.target && a.target !== '' && a.target !== '_self') return false;
        if (a.hasAttribute('download')) return false;
        if (a.hasAttribute('data-no-transition')) return false;
        const raw = a.getAttribute('href');
        if (!raw || raw.startsWith('#')) return false;
        if (/^(mailto:|tel:|javascript:|sms:|whatsapp:)/i.test(raw)) return false;
        let url;
        try { url = new URL(a.href, location.href); } catch (_) { return false; }
        if (url.origin !== location.origin) return false;
        if (url.pathname === location.pathname && url.search === location.search) return false;
        if (/\.pdf$/i.test(url.pathname)) return false;
        return true;
    }

    let navigating = false;
    function navigate(url, trigger) {
        if (navigating) return;
        if (VT) {
            prepareProjectMorph(trigger);
            window.location.href = url;   // la VT la maneja el navegador
            return;
        }
        navigating = true;
        if (reduce) { window.location.href = url; return; }
        // Sin VT no hay forma de ver las dos páginas juntas: la vieja se hunde
        // un instante (mismo gesto que en pda) y la nueva cae desde arriba.
        fade(document.body, [{ transform: 'translateY(0)' }, { transform: 'translateY(6rem)', opacity: 0.6 }], 260, 'cubic-bezier(0.4, 0, 1, 1)').then(() => {
            try { sessionStorage.setItem(FLAG, '1'); } catch (_) {}
            window.location.href = url;
        });
    }

    /* ---- 7. Init ---- */
    function init() {
        initProjectSilk();
        ensureTHREE().catch(() => {}); // precarga THREE en background

        if (incoming) {
            document.documentElement.classList.remove('is-incoming');
            fade(document.body, [{ transform: 'translateY(-100vh)' }, { transform: 'translateY(0)' }], PDA_MS, EASE)
                .then(() => document.body.getAnimations().forEach((a) => a.cancel()));
        }

        // Nav sólida al scrollear (solo fichas de proyecto).
        if (document.body.classList.contains('project-page')) {
            const root = document.documentElement;
            const onScroll = () => root.classList.toggle('nav-solid', window.scrollY > 60);
            window.addEventListener('scroll', onScroll, { passive: true });
            onScroll();
        }

        document.addEventListener('click', (e) => {
            const a = e.target.closest('a[href]');
            if (!shouldHandle(a, e)) return;
            if (VT) { prepareProjectMorph(a); return; }   // navegación nativa
            e.preventDefault();
            navigate(a.href, a);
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
                try { navigate(new URL(url, location.href).href, el); }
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
            try { navigate(new URL(url, location.href).href, element); }
            catch (_) { window.location.href = url; }
        };
        // API pública por si algún script quiere navegar con la transición.
        window.cruzNavigate = function (url, trigger) {
            try { navigate(new URL(url, location.href).href, trigger); }
            catch (_) { window.location.href = url; }
        };

        // Vuelta por bfcache: limpiar estados.
        window.addEventListener('pageshow', (e) => {
            if (!e.persisted) return;
            document.documentElement.classList.remove('is-incoming', 'vt-project');
            try { sessionStorage.removeItem(FLAG); } catch (_) {}
            navigating = false;
            projectNav = false;
            document.querySelectorAll('[style*="view-transition-name"]').forEach((el) => {
                el.style.viewTransitionName = '';
            });
            document.body.getAnimations().forEach((a) => a.cancel());
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

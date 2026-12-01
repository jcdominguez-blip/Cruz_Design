/* ==========================================================================
   PAGE TRANSITION — "Fundido editorial" (ref. pda.archi).
   --------------------------------------------------------------------------
   Sutil y fluida: sin cortinas ni máscaras.
     · SALIDA  · la página actual se desvanece rápido y sube apenas.
     · ENTRADA · la nueva aparece con un fundido corto subiendo desde abajo;
                 encima corren los reveals propios de cada página (titulares
                 por línea, imágenes que se abren) → se siente continuo.

   1) VIEW TRANSITIONS nativas entre documentos (Chrome/Edge 126+, Safari 18.2+).
      Sin interceptar clicks: back/forward, prefetch y bfcache intactos.
   2) FALLBACK (Firefox y otros): el mismo fundido con Web Animations API.
      Handoff por sessionStorage (FLAG).
   Extra: speculation rules (prefetch al hover) → navegación casi instantánea.
   Reduced motion → navegación directa.

   MORPH = true reactiva el "elemento compartido" (la imagen de la card viaja
   al hero del caso). Hoy apagado a pedido: se busca la transición más sutil.
   ========================================================================== */
(function () {
    'use strict';

    const FLAG = 'cruz-page-transitioning';     // fallback: la próxima página entra oculta
    const PFLAG = 'cruz-vt-project';            // VT: la navegación fue card → caso
    const MORPH = false;
    const EASE_OUT = 'cubic-bezier(0.4, 0, 1, 1)';      // salida: acelera y se va
    const EASE_IN = 'cubic-bezier(0.22, 1, 0.36, 1)';   // entrada: llega y se asienta
    const OUT_MS = 380;
    const IN_MS = 750;
    const IN_DELAY = 140;

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const VT = !reduce && ('onpagereveal' in window) &&
        typeof document.startViewTransition === 'function';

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
            background-color: rgba(29, 30, 28, 0.72) !important;
            -webkit-backdrop-filter: blur(14px) saturate(1.2) !important;
            backdrop-filter: blur(14px) saturate(1.2) !important;
            transition: background-color .4s ease;
        }
        /* Fallback: la página destino nace oculta (sin flash) y se funde. */
        html.is-incoming body { opacity: 0; }
    `;

    if (VT) css += `
        @view-transition { navigation: auto; }

        ::view-transition-group(root) { animation-duration: ${IN_MS + IN_DELAY}ms; }
        ::view-transition-old(root) {
            animation: cruz-vt-out ${OUT_MS}ms ${EASE_OUT} both;
        }
        ::view-transition-new(root) {
            animation: cruz-vt-in ${IN_MS}ms ${IN_DELAY}ms ${EASE_IN} both;
        }
        @keyframes cruz-vt-out { to { opacity: 0; transform: translateY(-14px); } }
        @keyframes cruz-vt-in { from { opacity: 0; transform: translateY(22px); } }
    ` + (MORPH ? `
        html.vt-project::view-transition-old(root) { animation: cruz-vt-out .38s ${EASE_OUT} both; }
        ::view-transition-group(project-media) {
            animation-duration: .85s;
            animation-timing-function: ${EASE_IN};
        }
        ::view-transition-old(project-media),
        ::view-transition-new(project-media) {
            width: 100%; height: 100%;
            object-fit: cover;
            animation-duration: .85s;
            animation-timing-function: ${EASE_IN};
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
        try { fetch(url, { credentials: 'same-origin' }).catch(() => {}); } catch (_) {}
        fade(document.body, [{ opacity: 1 }, { opacity: 0 }], OUT_MS, EASE_OUT).then(() => {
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
            fade(document.body, [{ opacity: 0 }, { opacity: 1 }], IN_MS, EASE_IN, IN_DELAY)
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

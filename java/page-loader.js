/* ==========================================================================
   PAGE TRANSITION — "Signo Cruz" (propuesta-mejoras-2026).
   --------------------------------------------------------------------------
   Reemplaza a las persianas "Curtains: Blinds" (ver commit f969898).
   Un solo lenguaje, con dos niveles:

   1) VIEW TRANSITIONS nativas entre documentos (Chrome/Edge 126+, Safari 18.2+)
      · Navegación general: la página nueva se revela A TRAVÉS del signo de
        Cruz Estudio, que crece desde el centro hasta cubrir todo (máscara).
        La vieja retrocede apenas (escala + opacidad).
      · Card de proyecto → caso: la imagen de la card VIAJA y se convierte en
        el hero del caso (elemento compartido 'project-media'). Root con
        fundido corto para no competir con el morph.
      · Sin interceptar clicks: navegación nativa = back/forward, prefetch y
        bfcache funcionan como siempre.

   2) FALLBACK JS (Firefox y navegadores sin VT entre documentos)
      · Salida: un panel tinta cubre la pantalla con el mismo signo creciendo.
      · Entrada: la página nace cubierta y el signo se contrae hasta desaparecer.
      Handoff por sessionStorage (FLAG).

   Extra: speculation rules (prefetch al hover) → navegación casi instantánea.
   Reduced motion → navegación directa, sin efectos.
   ========================================================================== */
(function () {
    'use strict';

    const FLAG = 'cruz-page-transitioning';     // fallback: la próxima página entra cubierta
    const PFLAG = 'cruz-vt-project';            // VT: la navegación fue card → caso
    const COLOR = '#1D1E1C';                    // tinta institucional
    const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
    const OUT_MS = 720;
    const IN_MS = 680;

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const VT = !reduce && ('onpagereveal' in window) &&
        typeof document.startViewTransition === 'function';

    /* ---- 0. Base path (root del sitio) ---- */
    const selfScript = document.currentScript ||
        document.querySelector('script[src*="page-loader.js"]');
    const BASE = selfScript
        ? selfScript.src.replace(/java\/page-loader\.js(\?.*)?$/, '')
        : (location.origin + '/');
    const MARK = BASE + 'img/signo-cruz.svg';
    // El rombo central del signo está en (50%, 59.5%) del SVG: anclando la
    // máscara ahí, al crecer queda siempre centrado y termina cubriendo todo.
    const MASK_POS = '50% 59.5%';

    // Elementos que, por CSS, ya se llaman 'project-media' (heroes de caso).
    const NAMED_SEL = '.hero-visual, .projv2-hero-image, .cv-hero-media';
    // Contenedores de card de proyecto y su media.
    const CARD_SEL = '.pw-item, .project-item, .next-project, [data-vt-card], #proj-card';
    const MEDIA_SEL = '[data-vt-media] img, .pw-img, .visual-box img, .pj-media, img, video';

    /* ---- 1. CSS ---- */
    const maskGrow = (a, b) => `
        from { -webkit-mask-size: ${a} auto; mask-size: ${a} auto; }
        45%  { -webkit-mask-size: 150vmax auto; mask-size: 150vmax auto; }
        to   { -webkit-mask-size: ${b} auto; mask-size: ${b} auto; }`;

    let css = `
        /* Nav legible al scrollear en fichas de proyecto (evita que el logo
           se monte sobre los titulares). */
        html.nav-solid body.project-page .navbar-brand.navbar-modern {
            background-color: rgba(29, 30, 28, 0.72) !important;
            -webkit-backdrop-filter: blur(14px) saturate(1.2) !important;
            backdrop-filter: blur(14px) saturate(1.2) !important;
            transition: background-color .4s ease;
        }
        /* Fallback: pre-cover para que la página destino no "flashee". */
        html.is-incoming::before {
            content: '';
            position: fixed;
            inset: 0;
            z-index: 2147483601;
            background: ${COLOR};
            pointer-events: none;
        }
        .cruz-wipe {
            position: fixed;
            inset: 0;
            z-index: 2147483600;
            background: ${COLOR};
            pointer-events: none;
            visibility: hidden;
            -webkit-mask: url("${MARK}") ${MASK_POS} / 0 auto no-repeat;
            mask: url("${MARK}") ${MASK_POS} / 0 auto no-repeat;
        }
        .cruz-wipe.is-active { visibility: visible; pointer-events: auto; }
    `;

    if (VT) css += `
        @view-transition { navigation: auto; }

        /* Navegación general: la nueva página aparece dentro del signo. */
        ::view-transition-group(root) { animation-duration: 1.05s; }
        ::view-transition-old(root) {
            animation: cruz-vt-recede 1.05s ${EASE} both;
        }
        ::view-transition-new(root) {
            -webkit-mask: url("${MARK}") ${MASK_POS} / 0 auto no-repeat;
            mask: url("${MARK}") ${MASK_POS} / 0 auto no-repeat;
            animation: cruz-vt-mark 1.05s ${EASE} both;
        }
        @keyframes cruz-vt-mark { ${maskGrow('0vmax', '2600vmax')} }
        @keyframes cruz-vt-recede { to { transform: scale(0.94); opacity: 0.4; } }

        /* Card → caso: el protagonista es la imagen que viaja. */
        html.vt-project::view-transition-old(root) { animation: cruz-vt-fadeout .45s ease both; }
        html.vt-project::view-transition-new(root) {
            -webkit-mask: none; mask: none;
            animation: cruz-vt-fadein .6s .2s ease both;
        }
        @keyframes cruz-vt-fadeout { to { opacity: 0; } }
        @keyframes cruz-vt-fadein { from { opacity: 0; } }

        ::view-transition-group(project-media) {
            animation-duration: .85s;
            animation-timing-function: ${EASE};
        }
        ::view-transition-old(project-media),
        ::view-transition-new(project-media) {
            width: 100%; height: 100%;
            object-fit: cover;
            animation-duration: .85s;
            animation-timing-function: ${EASE};
        }
    `;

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
        if (!VT) return;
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

    /* ---- 4. Fallback: overlay con el signo ---- */
    let overlay = null;
    function ensureOverlay() {
        if (overlay) return overlay;
        overlay = document.createElement('div');
        overlay.className = 'cruz-wipe';
        overlay.setAttribute('aria-hidden', 'true');
        (document.body || document.documentElement).appendChild(overlay);
        return overlay;
    }
    function animateMask(from, to, ms) {
        const ov = ensureOverlay();
        const kf = (s) => ({ WebkitMaskSize: s + ' auto', maskSize: s + ' auto' });
        const anim = ov.animate(
            [kf(from), Object.assign(kf('150vmax'), { offset: 0.45 }), kf(to)],
            { duration: ms, easing: EASE, fill: 'both' }
        );
        return new Promise((resolve) => {
            let done = false;
            const fin = () => { if (!done) { done = true; resolve(); } };
            anim.finished.then(fin, fin);
            setTimeout(fin, ms + 200);   // failsafe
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
        ensureOverlay().classList.add('is-active');
        animateMask('0vmax', '2600vmax', OUT_MS).then(() => {
            try { sessionStorage.setItem(FLAG, '1'); } catch (_) {}
            window.location.href = url;
        });
    }

    /* ---- 7. Init ---- */
    function init() {
        initProjectSilk();
        ensureTHREE().catch(() => {}); // precarga THREE en background

        if (incoming) {
            const ov = ensureOverlay();
            ov.style.webkitMaskSize = ov.style.maskSize = '2600vmax auto';
            ov.classList.add('is-active');
            document.documentElement.classList.remove('is-incoming');
            requestAnimationFrame(() => {
                animateMask('2600vmax', '0vmax', IN_MS).then(() => ov.classList.remove('is-active'));
            });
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
            if (overlay) {
                overlay.getAnimations().forEach((a) => a.cancel());
                overlay.classList.remove('is-active');
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

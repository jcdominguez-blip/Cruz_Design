/* ==========================================================================
   TEXT REVEAL 2027 — todos los textos de las secciones entran al scrollear
   --------------------------------------------------------------------------
   Un solo gesto para todo el sitio (el mismo de los titulares de la home):
     · TITULARES (≥ 26px)  letra por letra, desde la máscara de su palabra.
     · TEXTO (p, li, …)    línea por línea dentro de una máscara.
     · RÓTULOS chicos      fundido corto con 8px de subida.
   Reglas:
     · Sin dependencias (CSS transitions + IntersectionObserver) → funciona en
       todas las páginas, tengan o no GSAP/SplitText.
     · No toca los textos que ya tienen su propio reveal (lista EXCLUDE).
     · El contenido es visible por defecto: solo se oculta si este script corre
       (html.tr-on). Con "reducir movimiento" no se anima nada.
     · En la home, el fondo compartido cambia de color al entrar cada sección:
       el texto espera a que su sección tenga el fondo correcto (is-bg-active)
       para no verse un instante blanco sobre blanco (o tinta sobre tinta).
   Estilos: css/ds-2027.css (bloque TEXT REVEAL).
   ========================================================================== */
(function () {
    'use strict';

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;

    var root = document.documentElement;

    var TARGETS = 'h1, h2, h3, h4, h5, h6, p, li, blockquote, figcaption, dt, dd, .mono-tag, .mono-label';

    // Contenedores/elementos que ya tienen animación propia o no son "texto de sección".
    var EXCLUDE = [
        'nav', '.navbar-modern', '.nav-overlay', 'footer', '.site-footer',
        '#loader', '.kv-logo', '#hero-text', '#stat-strip', '#hero-credit', '#award-ribbons', '#we-side-tag',
        '#proj-overlay', '.proj-overlay', '.lang-switch',
        // reveals existentes (home pcmp, casos, line-reveal, split-reveal, reveal-headers, scroll-text, studio)
        '[data-rh]', '[data-split]', '[data-scroll-text]', '[data-scroll-text-section]',
        '.studio-section', '.featured .pw-card', '.mtd-process.is-scene', 'html.sm-on #contact',
        '.section-display-title', '.trusted-title', '.faq-title', '.sva-sub', '.faq-sub', '.proceso-lead',
        '.contact-section .mono-label', '.site-content-wrapper .mono-tag',
        '.display-title', '.projv2-hero-title', '.pg-h', '.pg-quote', '.gretel-hero',
        // componentes con lógica propia (acordeones, pasos fijados, golden circle)
        '.about-golden-circle', '.golden-text-wrapper', '[data-golden-title]', '[data-golden-desc]', '[data-golden-label]',
        '[data-proc-flow]', '[data-sva-list]', '.faq-a', '.faq-answer', '[data-faq-item] .faq-panel',
        // controles y texto oculto
        '[data-rise-item]', '.pidx-item',
        'form', 'button', 'label', 'select', 'textarea', '.cs-modal',
        '[aria-hidden="true"]', '.visually-hidden', '.sr-only', 'noscript', 'script', 'style'
    ].join(',');

    function hasOwnText(el) {
        for (var n = el.firstChild; n; n = n.nextSibling) {
            if (n.nodeType === 3 && n.textContent.trim()) return true;
            if (n.nodeType === 1 && !n.matches(TARGETS) && n.textContent.trim()) return true;
        }
        return false;
    }

    function alreadySplit(el) {
        return !!el.querySelector('.tr-w, .word, .line, .char, .sr-word, .stw-char, [class*="lr-"]');
    }

    // Envuelve cada palabra en máscara (.tr-w) + interior animable (.tr-i),
    // conservando el markup inline (a, strong, em, br…).
    function splitWords(el, byChar) {
        var words = [];
        var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
        var texts = [], t;
        while ((t = walker.nextNode())) if (t.textContent.trim()) texts.push(t);
        texts.forEach(function (node) {
            var parts = node.textContent.split(/(\s+)/);
            var frag = document.createDocumentFragment();
            parts.forEach(function (p) {
                if (!p) return;
                if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
                var w = document.createElement('span'); w.className = 'tr-w';
                (byChar ? Array.from(p) : [p]).forEach(function (c) {
                    var i = document.createElement('span'); i.className = 'tr-i'; i.textContent = c;
                    w.appendChild(i); words.push(i);
                });
                frag.appendChild(w);
            });
            node.parentNode.replaceChild(frag, node);
        });
        return words;
    }

    // Asigna el retardo de cada palabra según su línea (y su posición en ella).
    function schedule(el, words, mode) {
        var lineTops = [], line = -1, idxInLine = 0, lastTop = null;
        words.forEach(function (w) {
            var top = w.parentNode.offsetTop;
            if (lastTop === null || Math.abs(top - lastTop) > 4) { line++; idxInLine = 0; lastTop = top; lineTops.push(top); }
            var d = mode === 'words'
                ? Math.min(line * 0.1 + idxInLine * 0.016, 1.1)
                : Math.min(line * 0.075, 0.6);
            w.style.setProperty('--d', d.toFixed(3) + 's');
            idxInLine++;
        });
    }

    // Home: espera a que la sección tenga su fondo (pcmp-scroll marca is-bg-active).
    function whenBgActive(el, fn) {
        var sec = el.closest('.site-content-wrapper > section[data-theme]');
        if (!root.classList.contains('pcmp-on') || !sec || sec.classList.contains('is-bg-active')) { fn(); return; }
        var done = false;
        var go = function () { if (done) return; done = true; mo.disconnect(); clearTimeout(tm); fn(); };
        var mo = new MutationObserver(function () { if (sec.classList.contains('is-bg-active')) go(); });
        mo.observe(sec, { attributes: true, attributeFilter: ['class'] });
        var tm = setTimeout(go, 900);   // respaldo: secciones cortas que nunca cruzan el 60%
    }

    function init() {
        var candidates = [].slice.call(document.body.querySelectorAll(TARGETS)).filter(function (el) {
            if (el.closest(EXCLUDE)) return false;
            if (el.querySelector(TARGETS)) return false;          // solo el bloque de texto más interno
            if (!hasOwnText(el) || alreadySplit(el)) return false;
            var r = el.getBoundingClientRect();
            if (!r.width || !r.height) return false;              // oculto (acordeón cerrado, etc.)
            return true;
        });
        if (!candidates.length) return;

        root.classList.add('tr-on');

        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) return;
                io.unobserve(e.target);
                var el = e.target;
                whenBgActive(el, function () {
                    requestAnimationFrame(function () { el.classList.add('tr-in'); });
                });
            });
        }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });

        var vh = window.innerHeight;
        candidates.forEach(function (el) {
            var cs = getComputedStyle(el);
            var size = parseFloat(cs.fontSize) || 16;
            var label = el.matches('.mono-tag, .mono-label') || el.matches('.sf-col-title, .m-k, .pg-kicker, .np-cue, .cs-aside-label, .all-projects-title') || !!el.querySelector('.lk-on');
            // Lo que ya está a la vista al cargar no se oculta (sin "parpadeo").
            var r = el.getBoundingClientRect();
            if (r.top < vh * 0.9 && r.bottom > 0) return;

            if (label) {
                el.classList.add('tr-fade');
            } else {
                var mode = size >= 26 ? 'words' : 'lines';
                // Letra por letra solo en titulares sin links adentro; el lector de
                // pantalla lee el texto entero (aria-label), no las letras.
                var byChar = mode === 'words' && /^H[1-6]$/.test(el.tagName) && !el.querySelector('a, button');
                if (byChar) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
                var words = splitWords(el, byChar);
                if (!words.length) return;
                if (byChar) [].forEach.call(el.children, function (c) { c.setAttribute('aria-hidden', 'true'); });
                el.classList.add('tr', 'tr-' + mode);
                schedule(el, words, mode);
            }
            io.observe(el);
        });
    }

    // Después de i18n y de los demás scripts (que pueden reescribir el texto).
    function boot() { setTimeout(init, 120); }
    if (document.readyState === 'complete') boot();
    else window.addEventListener('load', boot, { once: true });
})();

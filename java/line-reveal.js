/* ═══════════════════════════════════════════════════════════════════════════
   CRUZ ESTUDIO ® — LINE-MASK REVEAL (réplica del text-reveal de pda.archi).
   ---------------------------------------------------------------------------
   Divide cada titular en LÍNEAS reales (midiendo offsetTop), envuelve cada una
   en una máscara (overflow:clip) y las sube desde abajo (translateY 112% → 0)
   con stagger y easing expo. Sin dependencias (las páginas de proyecto no
   cargan GSAP). El CSS vive en css/proyecto-grid.css (.lr-mask / .lr-line).

   Target por defecto: titulares .pg-h y la cita .pg-quote blockquote (texto
   plano, sin markup interno). Reduced-motion: deja el texto visible sin animar.
   Re-divide en resize (los saltos de línea cambian) y tiene failsafe a 4s.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    var SELECTOR = '.display-title, .projv2-hero-title, .pg-h, .pg-quote blockquote';
    var STAGGER = 0.09;          // s entre líneas
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function splitLines(el) {
        if (el.__lrOrig == null) el.__lrOrig = el.innerHTML;

        // Respeta los <br> como saltos forzados (los titulares de hero los usan),
        // y además detecta los saltos naturales por ancho midiendo offsetTop.
        var segments = el.__lrOrig.split(/<br\s*\/?>/i).map(function (s) {
            var tmp = document.createElement('div');
            tmp.innerHTML = s;
            return (tmp.textContent || '').replace(/\s+/g, ' ').trim();
        }).filter(function (s) { return s.length; });
        if (!segments.length) return;

        // 1) Palabras inline-block (con <br> entre segmentos) para poder medir.
        el.innerHTML = '';
        var wordEls = [];
        segments.forEach(function (seg, si) {
            var words = seg.split(' ');
            words.forEach(function (w, i) {
                var s = document.createElement('span');
                s.style.display = 'inline-block';
                s.textContent = w;
                el.appendChild(s);
                wordEls.push({ span: s, seg: si });
                if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
            });
            if (si < segments.length - 1) el.appendChild(document.createElement('br'));
        });

        // 2) Agrupar por segmento + offsetTop → líneas reales.
        var lines = [], cur = [], top = null, curSeg = null;
        wordEls.forEach(function (w) {
            var t = w.span.offsetTop;
            if (top === null) { top = t; curSeg = w.seg; }
            if (w.seg !== curSeg || Math.abs(t - top) > 3) { lines.push(cur); cur = []; top = t; curSeg = w.seg; }
            cur.push(w.span.textContent);
        });
        if (cur.length) lines.push(cur);

        // 3) Reconstruir: máscara + línea, con delay escalonado.
        el.innerHTML = '';
        lines.forEach(function (lineWords, li) {
            var mask = document.createElement('span');
            mask.className = 'lr-mask';
            var line = document.createElement('span');
            line.className = 'lr-line';
            line.style.transitionDelay = (li * STAGGER) + 's';
            line.textContent = lineWords.join(' ');
            mask.appendChild(line);
            el.appendChild(mask);
        });
        el.dataset.lrReady = '1';
    }

    var didSetup = false;
    function setup() {
        if (didSetup) return;
        var els = Array.prototype.slice.call(document.querySelectorAll(SELECTOR));
        if (!els.length || reduce) return;
        didSetup = true;

        els.forEach(splitLines);

        function revealAll() { els.forEach(function (el) { el.classList.add('lr-in'); }); }

        if ('IntersectionObserver' in window) {
            var io = new IntersectionObserver(function (entries) {
                entries.forEach(function (e) {
                    if (e.isIntersecting) { e.target.classList.add('lr-in'); io.unobserve(e.target); }
                });
            }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
            els.forEach(function (el) { io.observe(el); });
        } else {
            revealAll();
        }

        // Failsafe: nada queda oculto más de 4s.
        setTimeout(revealAll, 4000);

        // Re-split en resize (cambian los saltos de línea). Conserva el estado.
        var rt;
        window.addEventListener('resize', function () {
            clearTimeout(rt);
            rt = setTimeout(function () {
                els.forEach(function (el) {
                    var was = el.classList.contains('lr-in');
                    el.classList.remove('lr-in');
                    splitLines(el);
                    if (was) { void el.offsetWidth; el.classList.add('lr-in'); }
                });
            }, 220);
        });
    }

    function start() {
        // Esperar fuentes (Geist/Typekit) para medir líneas con el tipo final.
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(setup);
            // Red de seguridad si fonts.ready tarda demasiado.
            setTimeout(function () { if (!document.querySelector('.lr-mask')) setup(); }, 1200);
        } else {
            setup();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();

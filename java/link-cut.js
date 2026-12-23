/* ==========================================================================
   LINK CUT — hover de todo link, CTA y card con el lenguaje del key visual
   --------------------------------------------------------------------------
   Al pasar el cursor, cada texto del elemento se corta en 3 franjas
   horizontales (como el círculo del KV): cada franja se desliza hacia la
   derecha, en cascada, y una copia entra desde la izquierda. Al salir,
   vuelve al revés.
     · Alcanza links y botones con texto: menú, footer, CTA, preguntas del FAQ,
       servicios, idioma… En las cards de proyectos el hover es la card entera
       (imagen o texto) y se cortan título, etiquetas y bajada, uno tras otro.
     · Textos de varias líneas: cada línea es un corte.
     · [data-cut]: el mismo efecto en textos que no son links (la frase de la home).
     · Los cortes existen solo mientras el texto se mueve (.lk-mv); quieto, es
       el texto entero: sin fragmentos sueltos ni líneas en las uniones.
     · Se arma recién en el primer hover (así no choca con los reveals ni con
       i18n); si cambia el idioma o el ancho, se vuelve a armar.
     · Solo con mouse; respeta "reducir movimiento"; las copias son aria-hidden.
   Estilos: css/ds-2027.css (bloque LINK CUT).
   ========================================================================== */
(function () {
    'use strict';

    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var SKIP = [
        '.navbar-brand > a', '.logo-vectorial', '.award-ribbon', '#award-ribbons',
        '.back-arrow-cta', '.cg-viewswitch', '.skip-link', '#loader', '.kv-logo', '#hero-credit',
        '#stat-strip', '.pj-close', '.sf-badge', '[data-no-cut]'
    ].join(',');
    var CARD = '.pw-item, .project-item, .list-row';          // el hover es la card entera
    var NO_TEXT = 'svg, img, video, picture, canvas, iframe, input, select, textarea, ' +
        '.material-symbols-outlined, .material-icons, [aria-hidden="true"], .sr-only, .visually-hidden, .lk-on';
    var SPLIT = ':scope > .tr-w, :scope > .sr-word';            // palabras de los reveals

    function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

    function ownsText(el) {
        for (var n = el.firstChild; n; n = n.nextSibling) {
            if (n.nodeType === 3 && n.textContent.trim()) return true;
        }
        return false;
    }

    // Textos "hoja" de un link: el elemento que tiene el texto propio.
    function collect(el, out) {
        if (el.matches(NO_TEXT)) return;
        if (ownsText(el) || el.querySelector(SPLIT)) { out.push(el); return; }
        for (var c = el.firstElementChild; c; c = c.nextElementSibling) collect(c, out);
    }

    function bands(html) {
        var b = '';
        for (var i = 1; i <= 3; i++) {
            b += '<span class="lk-b lk-b' + i + '"' + (i > 1 ? ' aria-hidden="true"' : '') + '>' +
                '<span class="lk-r">' + html + '<span class="lk-c" aria-hidden="true">' + html + '</span></span></span>';
        }
        return b;
    }

    function lineCount(t) {
        var r = document.createRange();
        r.selectNodeContents(t);
        var tops = [].map.call(r.getClientRects(), function (q) { return q.width > 1 ? q.top : null; })
            .filter(function (v) { return v !== null; }).sort(function (a, b) { return a - b; });
        var n = 0, last = -1e9;
        tops.forEach(function (y) { if (y - last > 4) { n++; last = y; } });
        return n;
    }

    function splitLines(t, text) {
        var words = text.split(' ');
        t.innerHTML = words.map(function (w) { return '<span class="lk-wm">' + esc(w) + '</span>'; }).join(' ');
        var out = [], cur = [], top = null;
        [].forEach.call(t.querySelectorAll('.lk-wm'), function (s, i) {
            var y = s.offsetTop;
            if (top !== null && Math.abs(y - top) > 4) { out.push(cur.join(' ')); cur = []; }
            top = y; cur.push(words[i]);
        });
        if (cur.length) out.push(cur.join(' '));
        return out;
    }

    function build(t, d) {
        var text = t.textContent.replace(/\s+/g, ' ').trim();
        if (!text || t.querySelector('br')) return false;              // saltos forzados: se dejan como están
        var lines = lineCount(t);
        if (lines > 1 && getComputedStyle(t).display === 'inline') return false;   // link en medio de un párrafo
        var html = t.querySelector(SPLIT) ? esc(text) : t.innerHTML.trim();
        t._lkOrig = t.innerHTML;
        if (lines > 1) {
            t.innerHTML = splitLines(t, text).map(function (l, k) {
                return '<span class="lk-on lk-ln" style="--lk-d:' + (d + k * 0.04).toFixed(3) + 's">' + bands(esc(l)) + '</span>';
            }).join('');
        } else {
            t.innerHTML = '<span class="lk-on" style="--lk-d:' + d.toFixed(3) + 's">' + bands(html) + '</span>';
        }
        t._lkBuilt = true;
        return true;
    }

    // Si otro script (i18n) reescribe el texto, se vuelve a armar en el próximo hover.
    function watch(t) {
        if (!t._lkMo) t._lkMo = new MutationObserver(function () { t._lkBuilt = false; t._lkMo.disconnect(); });
        t._lkMo.observe(t, { childList: true });
    }

    function reset(t) {
        if (!t._lkBuilt) return;
        t._lkMo.disconnect();
        t.innerHTML = t._lkOrig;
        t._lkBuilt = false;
    }

    function arm(host) {
        var fresh = false, d = 0;
        host._lkT.forEach(function (t) {
            if (!t.isConnected) return;
            if (!t._lkBuilt) {
                if (t._lkMo) t._lkMo.disconnect();
                if (build(t, d)) { fresh = true; watch(t); }
            }
            if (t._lkBuilt) d += 0.04;
        });
        if (fresh) void host.offsetWidth;          // estado inicial calculado → la transición corre
        host._lkMs = 0.62 + 0.1 + d + 0.2;         // duración + cascada (ver --lk-d) + colchón, en segundos
        move(host, true);
    }

    function move(host, hot) {
        clearTimeout(host._lkTm);
        host.classList.add('lk-mv');
        host.classList.toggle('lk-hot', hot);
        host._lkTm = setTimeout(function () { host.classList.remove('lk-mv'); }, (host._lkMs || 1) * 1000);
    }
    function disarm(host) { if (host.classList.contains('lk-hot')) move(host, false); }

    function init() {
        document.querySelectorAll('a[href], button, [data-cut]').forEach(function (a) {
            if (a._lkSeen) return;
            a._lkSeen = true;
            if (a.closest(SKIP)) return;                            // (el menú cerrado es aria-hidden: se incluye igual)
            var ts = [];
            var nol = a.querySelector('.nol-txt');                  // menú: el número queda quieto
            if (nol) ts.push(nol); else collect(a, ts);
            if (!ts.length) return;
            var host = a.closest(CARD) || a;
            host._lkT = (host._lkT || []).concat(ts);
            if (host._lkOn) return;
            host._lkOn = true;
            host.classList.add('lk-host');
            host.addEventListener('pointerenter', function () { arm(host); });
            host.addEventListener('pointerleave', function () { disarm(host); });
            host.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) arm(host); });
            host.addEventListener('focusout', function () { disarm(host); });
        });
    }

    // Al cambiar el ancho cambian los cortes de línea: se desarman y se rearman al pasar el cursor.
    var rt = 0, lastW = window.innerWidth;
    window.addEventListener('resize', function () {
        clearTimeout(rt);
        rt = setTimeout(function () {
            if (window.innerWidth === lastW) return;
            lastW = window.innerWidth;
            document.querySelectorAll('.lk-host').forEach(function (h) {
                if (!h.classList.contains('lk-hot')) h._lkT.forEach(reset);
            });
        }, 200);
    });

    if (document.readyState === 'complete') init();
    else window.addEventListener('load', init, { once: true });
    window.cruzLinkCut = init;
})();

/* ==========================================================================
   LINK CUT — hover de los links de texto con el lenguaje del key visual
   --------------------------------------------------------------------------
   Al pasar el cursor, el texto se corta en 3 franjas horizontales (como el
   círculo del KV): cada franja se desliza hacia la derecha, en cascada, y una
   copia entra desde la izquierda. Al salir, vuelve al revés.
     · Solo links de texto sueltos (no imágenes, tarjetas ni links en medio de
       un párrafo) y solo con mouse (hover real).
     · El texto original queda una sola vez para lectores de pantalla; las
       copias son aria-hidden.
     · Si i18n reescribe el texto, se vuelve a armar.
   Estilos: css/ds-2027.css (bloque LINK CUT).
   ========================================================================== */
(function () {
    'use strict';

    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var SKIP = [
        '.pw-media', '.pw-info', '.whatsapp-fixed', '.navbar-brand > a', '.logo-vectorial',
        '.award-ribbon', '#award-ribbons', '.sf-badge', '.back-arrow-cta', '.project-item',
        '.list-row', '.cg-viewswitch', '.skip-link', '#loader', '.kv-logo', '#stat-strip', '[data-no-cut]'
    ].join(',');
    var BLOCK = 'img, svg, video, picture, canvas, iframe, div, p, h1, h2, h3, h4, h5, h6, ul, ol, li, figure, button';

    function eligible(a) {
        if (a.closest(SKIP)) return false;
        if (a.querySelector(BLOCK)) return false;
        var txt = a.textContent.replace(/\s+/g, ' ').trim();
        if (!txt || txt.length > 48) return false;
        // Link en medio de un párrafo (con texto alrededor): no.
        var p = a.parentElement;
        if (p) {
            for (var n = p.firstChild; n; n = n.nextSibling) {
                if (n !== a && n.nodeType === 3 && n.textContent.trim().length > 1) return false;
            }
        }
        if (a.getClientRects().length > 1) return false;          // partido en dos líneas
        return true;
    }

    function build(t) {
        var html = t.innerHTML;
        var bands = '';
        for (var i = 1; i <= 3; i++) {
            bands += '<span class="lk-b lk-b' + i + '"' + (i > 1 ? ' aria-hidden="true"' : '') + '>' +
                '<span class="lk-r">' + html + '<span class="lk-c" aria-hidden="true">' + html + '</span></span></span>';
        }
        t.innerHTML = bands;
        t.classList.add('lk-on');
    }

    function watch(t) {
        var mo = new MutationObserver(function () {
            if (t.querySelector(':scope > .lk-b1')) return;      // ya armado
            mo.disconnect();
            t.classList.remove('lk-on');
            build(t);
            mo.observe(t, { childList: true });
        });
        mo.observe(t, { childList: true });
    }

    function init() {
        document.querySelectorAll('a[href]').forEach(function (a) {
            if (a.classList.contains('lk-host')) return;
            if (!eligible(a)) return;
            // En el menú el texto vive en .nol-txt (el número queda aparte).
            var t = a.querySelector('.nol-txt') || a;
            a.classList.add('lk-host');
            build(t);
            watch(t);
        });
    }

    // Antes que el text reveal (que corre en load + 120 ms) y con el footer ya montado.
    if (document.readyState === 'complete') init();
    else window.addEventListener('load', init, { once: true });
    window.cruzLinkCut = init;
})();

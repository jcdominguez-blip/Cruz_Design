/**
 * CRUZ ESTUDIO ® — NAV CONTRAST (DS 2027)
 * La navbar no tiene contenedor: la marca y el toggle cambian de color según
 * lo que tienen DETRÁS, con transición (css/nav-menu.css):
 *   fondo oscuro → marca blanca · fondo claro → marca negra.
 *
 * Mide justo detrás de cada elemento (3 puntos a lo ancho de la marca) y
 * calcula la luminancia de lo que haya ahí:
 *   · color de fondo del primer ancestro opaco, o
 *   · el brillo real de la foto / video que pase por detrás (muestreo en canvas).
 * Clases: body.nav-logo-light (marca) y body.nav-light (toggle + idioma).
 * Sigue midiendo un momento después del scroll, porque algunos fondos cambian
 * de color con transición (home). Si lo que hay detrás es un video corriendo,
 * mide todo el tiempo: el video cambia de color aunque nadie scrollee.
 * [data-nav-media]: contenedor cuyo video interior no recibe el puntero.
 *
 * Videos de Vimeo: el navegador no deja leer sus píxeles, así que mientras hay uno
 * detrás la navbar se invierte sola contra la imagen (body.nav-blend).
 *
 * Override: body[data-nav-force="light|dark"] manda sobre ambos (lo usa el hero,
 * cuyo fondo es una capa sin pointer-events que no se puede muestrear).
 */
(function () {
    'use strict';

    var THRESHOLD = 0.3;      // luminancia desde la que el fondo se considera claro

    function init() {
        var nav = document.querySelector('.navbar-modern');
        if (!nav) return;
        var body = document.body;
        var logo = nav.querySelector('.logo-vectorial') || nav.querySelector('.logo');
        var toggle = nav.querySelector('.nav-toggle');
        var live = false;         // ¿hay un video corriendo detrás?
        var cv = document.createElement('canvas');
        cv.width = cv.height = 6;
        var cx = cv.getContext('2d', { willReadFrequently: true });

        function lumRGB(r, g, b) {
            var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
            return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
        }

        function parse(c) {
            var m = c.match(/rgba?\(([^)]+)\)/);
            if (!m) return null;
            var p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
            return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
        }

        // Color de fondo opaco más cercano
        function bgLum(el) {
            while (el) {                                            // incluye body y html
                var c = parse(getComputedStyle(el).backgroundColor);
                if (c && c.a > 0.5) return lumRGB(c.r, c.g, c.b);
                el = el.parentElement;
            }
            return 1;                                               // sin fondo pintado: blanco del navegador
        }

        // Brillo de una foto/video en el punto (x, y) de la pantalla
        function mediaLum(m, x, y) {
            try {
                var nw = m.naturalWidth || m.videoWidth, nh = m.naturalHeight || m.videoHeight;
                if (!nw || !nh) return null;
                var r = m.getBoundingClientRect();
                var fit = getComputedStyle(m).objectFit, sx, sy, ox = 0, oy = 0;
                if (fit === 'cover' || fit === 'contain') {
                    var s = fit === 'cover' ? Math.max(r.width / nw, r.height / nh) : Math.min(r.width / nw, r.height / nh);
                    sx = sy = s;
                    ox = (r.width - nw * s) / 2; oy = (r.height - nh * s) / 2;
                } else { sx = r.width / nw; sy = r.height / nh; }
                var px = (x - r.left - ox) / sx, py = (y - r.top - oy) / sy;
                var rad = 12 / sx;
                if (px < 0 || py < 0 || px > nw || py > nh) return null;
                cx.clearRect(0, 0, 6, 6);
                cx.drawImage(m, Math.max(0, px - rad), Math.max(0, py - rad), rad * 2, rad * 2, 0, 0, 6, 6);
                var d = cx.getImageData(0, 0, 6, 6).data, R = 0, G = 0, B = 0, n = 0;
                for (var i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; R += d[i]; G += d[i + 1]; B += d[i + 2]; n++; }
                return n ? lumRGB(R / n, G / n, B / n) : null;
            } catch (e) { return null; }      // imagen de otro dominio: se usa el color de fondo
        }

        function lumAt(x, y) {
            x = Math.max(1, Math.min(window.innerWidth - 1, x));
            y = Math.max(1, Math.min(window.innerHeight - 1, y));
            var stack = document.elementsFromPoint(x, y);
            for (var i = 0; i < stack.length; i++) {
                var el = stack[i];
                if (nav.contains(el)) continue;
                if (el.hasAttribute('data-nav-media')) el = el.querySelector('video, img') || el;
                if (el.tagName === 'IMG' || el.tagName === 'VIDEO') {
                    if (el.tagName === 'VIDEO' && !el.paused) live = true;
                    var l = mediaLum(el, x, y);
                    if (l !== null) return l;
                }
                return bgLum(el);
            }
            return bgLum(body);   // (sube hasta html)
        }

        function isLight(el, points) {
            if (!el) return null;
            var b = el.getBoundingClientRect();
            if (!b.width) return null;
            var y = b.top + b.height / 2, sum = 0;
            points.forEach(function (f) { sum += lumAt(b.left + b.width * f, y); });
            return sum / points.length > THRESHOLD;
        }

        var vimeo = document.querySelector('.hero-visual .vimeo-wrapper');
        function overVimeo() {
            if (!vimeo) return false;
            var r = vimeo.getBoundingClientRect(), b = nav.getBoundingClientRect();
            return r.top < b.bottom && r.bottom > b.top + b.height / 2 && document.elementsFromPoint(innerWidth / 2, b.top + b.height / 2).indexOf(vimeo) > -1;
        }

        function recompute() {
            live = false;
            var forced = body.getAttribute('data-nav-force');
            if (forced) {
                body.classList.toggle('nav-light', forced === 'light');
                body.classList.toggle('nav-logo-light', forced === 'light');
                return;
            }
            var blend = overVimeo();
            body.classList.toggle('nav-blend', blend);
            if (blend) { body.classList.remove('nav-light', 'nav-logo-light'); return; }
            var l = isLight(logo, [0.15, 0.5, 0.85]);
            if (l !== null) body.classList.toggle('nav-logo-light', l);
            var t = isLight(toggle, [0.5]);
            if (t !== null) body.classList.toggle('nav-light', t);
        }

        // Durante el scroll y un rato después (fondos que cambian con transición).
        var until = 0, running = false, watch = 0;
        function loop() {
            recompute();
            if (performance.now() < until) { requestAnimationFrame(loop); return; }
            running = false;
            clearTimeout(watch);
            if (live) watch = setTimeout(function () { if (!running) loop(); }, 180);
        }
        function kick(ms) {
            until = Math.max(until, performance.now() + (ms || 1300));
            if (!running) { running = true; requestAnimationFrame(loop); }
        }

        window.addEventListener('scroll', function () { kick(); }, { passive: true });
        window.addEventListener('resize', function () { kick(); }, { passive: true });
        window.addEventListener('load', function () { kick(2000); });
        new MutationObserver(function () { kick(800); })
            .observe(body, { attributes: true, attributeFilter: ['data-nav-force', 'class'] });
        kick(1500);

        // Permite forzar un recálculo desde otros módulos (p.ej. el hero)
        window.cruzNavContrast = recompute;
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();

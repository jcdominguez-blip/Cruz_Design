/* ==========================================================================
   KV DEPTH — el key visual acompaña el scroll en "Proyectos destacados"
   --------------------------------------------------------------------------
   UN solo círculo del key visual, detrás del contenido:
     · ENTRADA "stick drop": cortado en franjas horizontales; al entrar la
       sección cada franja cae desde arriba y se apila (la de abajo primero).
     · ACOMPAÑA EL SCROLL: se mantiene a la altura del centro de la pantalla
       (con un leve retraso, natural) mientras dura la sección.
     · CAMBIA DE LUGAR: se ubica en el hueco libre de la grilla, del lado
       opuesto al proyecto que está en pantalla. Al cambiar de lado las franjas
       viajan en cascada (cortes que se deslizan uno tras otro).
   El círculo NUNCA se deforma: las franjas solo se desplazan.
   Estilos: css/ds-2027.css (bloque KV DEPTH).
   ========================================================================== */
(function () {
    'use strict';

    var section = document.getElementById('featured-works');
    if (!section) return;

    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var narrow = function () { return window.innerWidth <= 900; };
    var SRC = window.innerWidth <= 768 ? '/img/kv/kv-circulo-800.webp' : '/img/kv/kv-circulo.webp';

    var layer, orb, strips = [], items = [];
    var size = 0, entered = false;
    var setY, setX = [];

    function build() {
        items = [].slice.call(section.querySelectorAll('.pw-item'));
        if (!items.length) return false;
        layer = document.createElement('div');
        layer.className = 'fw-kv-layer';
        layer.setAttribute('aria-hidden', 'true');
        orb = document.createElement('div');
        orb.className = 'fw-kv-orb';
        var n = narrow() ? 9 : 12;
        for (var k = 0; k < n; k++) {
            var s = document.createElement('div');
            s.className = 'fw-kv-strip';
            orb.appendChild(s);
            strips.push(s);
        }
        layer.appendChild(orb);
        section.insertBefore(layer, section.firstChild);
        return true;
    }

    function layout() {
        var W = section.getBoundingClientRect().width;
        size = Math.round(narrow() ? W * 0.8 : Math.min(W * 0.46, window.innerHeight * 1.05));
        orb.style.width = orb.style.height = size + 'px';
        var h = size / strips.length;
        strips.forEach(function (s, k) {
            s.style.top = (k * h) + 'px';
            s.style.height = (h + 1) + 'px';                          // +1px: sin rendijas
            s.style.backgroundImage = 'url(' + SRC + ')';
            s.style.backgroundSize = size + 'px ' + size + 'px';      // cuadrado → no se deforma
            s.style.backgroundPosition = '0 ' + (-k * h) + 'px';
        });
    }

    // Proyecto más cercano al centro de la pantalla.
    function activeIndex() {
        var mid = window.innerHeight / 2, best = 0, bd = Infinity;
        items.forEach(function (it, i) {
            var r = it.getBoundingClientRect();
            var d = Math.abs(r.top + r.height / 2 - mid);
            if (d < bd) { bd = d; best = i; }
        });
        return best;
    }

    // X (borde izquierdo del círculo) para el proyecto activo.
    function targetX(i) {
        var sr = section.getBoundingClientRect(), W = sr.width;
        var cx;
        if (narrow()) cx = (i % 2 ? -0.06 : 1.06) * W;                 // asoma desde los bordes
        else {
            var r = items[i].getBoundingClientRect();
            var c = (r.left + r.width / 2 - sr.left) / W;
            if (c > 0.35 && c < 0.65) cx = (i % 2 ? 0.12 : 0.88) * W; // proyecto centrado
            else cx = (c < 0.5 ? 0.75 : 0.25) * W;                    // hueco opuesto
        }
        return cx - size / 2;
    }

    // Y (borde superior) para seguir el centro de la pantalla, dentro de la sección.
    function targetY() {
        var sr = section.getBoundingClientRect();
        var y = window.innerHeight / 2 - sr.top - size / 2;
        return Math.max(0, Math.min(y, sr.height - size));
    }

    function placeNow() {
        var gsap = window.gsap;
        var x = targetX(activeIndex());
        if (gsap) { gsap.set(orb, { y: targetY() }); gsap.set(strips, { x: x }); }
        else { orb.style.transform = 'translateY(' + targetY() + 'px)'; strips.forEach(function (s) { s.style.transform = 'translateX(' + x + 'px)'; }); }
    }

    function update() {
        if (!entered) return;
        setY(targetY());
        var x = targetX(activeIndex());
        setX.forEach(function (fn) { fn(x); });
    }

    function init() {
        if (!build()) return;
        layout();
        section.classList.add('fw-kv-on');
        var gsap = window.gsap;
        if (!gsap || !window.ScrollTrigger || reduce) {               // estático: sigue el scroll sin animar
            placeNow();
            var raf = 0;
            window.addEventListener('scroll', function () {
                if (raf) return;
                raf = requestAnimationFrame(function () { raf = 0; placeNow(); });
            }, { passive: true });
            return;
        }
        gsap.registerPlugin(ScrollTrigger);
        placeNow();
        setY = gsap.quickTo(orb, 'y', { duration: 0.9, ease: 'power3.out' });
        // Cada franja con su propio tiempo → al cambiar de lado viajan en cascada.
        setX = strips.map(function (s, k) {
            return gsap.quickTo(s, 'x', { duration: 0.85 + k * 0.045, ease: 'power3.inOut' });
        });

        // Entrada: las franjas caen desde arriba (la de abajo primero) y se apilan.
        gsap.set(strips, { y: -size * 0.9, autoAlpha: 0 });
        ScrollTrigger.create({
            trigger: section,
            start: 'top 70%',
            once: true,
            onEnter: function () {
                placeNow();
                gsap.set(strips, { y: -size * 0.9 });
                gsap.to(strips, {
                    y: 0, autoAlpha: 1, duration: 1.15, ease: 'expo.out',
                    stagger: { each: 0.07, from: 'end' },
                    onComplete: function () { entered = true; update(); }
                });
                entered = true;
            }
        });
        ScrollTrigger.create({
            trigger: section, start: 'top bottom', end: 'bottom top',
            onUpdate: update
        });
        ScrollTrigger.addEventListener('refreshInit', layout);
        ScrollTrigger.addEventListener('refresh', function () { if (entered) placeNow(); });
    }

    // Después de que cargan las imágenes (la grilla cambia de alto).
    var start = function () { setTimeout(init, 60); };
    var img = new Image();
    img.onload = img.onerror = function () {
        if (document.readyState === 'complete') start();
        else window.addEventListener('load', start, { once: true });
    };
    img.src = SRC;
})();

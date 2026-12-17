/* ==========================================================================
   KV DEPTH — el key visual detrás de "Proyectos destacados"
   --------------------------------------------------------------------------
   Por cada proyecto aparece un círculo del key visual en el hueco libre de la
   grilla escalonada (el lado opuesto a la imagen), desenfocado y detrás de
   todo → profundidad.
     · ENTRADA "stick drop": el círculo está cortado en franjas horizontales;
       al entrar en pantalla cada franja cae desde arriba y se apila (la de
       abajo primero), hasta completar el círculo.
     · PARALLAX: la capa se mueve más lento que el contenido al scrollear.
   El círculo NUNCA se deforma: las franjas solo se desplazan (cortes).
   Estilos: css/ds-2027.css (bloque KV DEPTH).
   ========================================================================== */
(function () {
    'use strict';

    var section = document.getElementById('featured-works');
    if (!section) return;

    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var narrow = function () { return window.innerWidth <= 900; };
    var SRC = window.innerWidth <= 768 ? '/img/kv/kv-circulo-800.webp' : '/img/kv/kv-circulo.webp';

    // Variación de tamaño por proyecto (fracción del ancho de la sección)
    var SIZES_D = [0.50, 0.40, 0.56, 0.38, 0.48, 0.42, 0.62];
    var SIZES_M = [0.95, 0.80, 1.00, 0.85, 0.90, 0.80, 1.05];

    var layer, orbs = [];

    function build() {
        var items = [].slice.call(section.querySelectorAll('.pw-item'));
        if (!items.length) return false;
        layer = document.createElement('div');
        layer.className = 'fw-kv-layer';
        layer.setAttribute('aria-hidden', 'true');
        section.insertBefore(layer, section.firstChild);

        var n = narrow() ? 9 : 12;     // franjas por círculo
        items.forEach(function (item, i) {
            var orb = document.createElement('div');
            orb.className = 'fw-kv-orb';
            var strips = [];
            for (var k = 0; k < n; k++) {
                var s = document.createElement('div');
                s.className = 'fw-kv-strip';
                orb.appendChild(s);
                strips.push(s);
            }
            layer.appendChild(orb);
            orbs.push({ el: orb, item: item, strips: strips, i: i });
        });
        return true;
    }

    // Posición y tamaño de cada círculo según dónde quedó su proyecto.
    function layout() {
        var sr = section.getBoundingClientRect();
        var W = sr.width;
        var mobile = narrow();
        orbs.forEach(function (o, i) {
            var r = o.item.getBoundingClientRect();
            var size = Math.round(W * (mobile ? SIZES_M : SIZES_D)[i % 7]);
            var itemCx = (r.left + r.width / 2 - sr.left) / W;
            var cx;
            if (mobile) cx = (i % 2 ? 0.08 : 0.92) * W;                 // asoma desde los bordes
            else if (itemCx > 0.35 && itemCx < 0.65) cx = (i % 2 ? 0.1 : 0.9) * W;   // proyecto centrado
            else cx = (itemCx < 0.5 ? 0.74 : 0.26) * W;                  // hueco opuesto
            var cy = (r.top - sr.top) + r.height * (i % 2 ? 0.4 : 0.3);   // a la altura de las imágenes, no de las bajadas
            o.size = size;
            o.el.style.width = o.el.style.height = size + 'px';
            o.el.style.left = Math.round(cx - size / 2) + 'px';
            o.el.style.top = Math.round(cy - size / 2) + 'px';
            var h = size / o.strips.length;
            o.strips.forEach(function (s, k) {
                s.style.top = (k * h) + 'px';
                s.style.height = (h + 1) + 'px';                         // +1px: sin rendijas
                s.style.backgroundImage = 'url(' + SRC + ')';
                s.style.backgroundSize = size + 'px ' + size + 'px';     // cuadrado → no se deforma
                s.style.backgroundPosition = '0 ' + (-k * h) + 'px';
            });
        });
    }

    function animate(gsap) {
        orbs.forEach(function (o) {
            // Entrada: las franjas caen desde arriba (la de abajo primero) y se apilan.
            gsap.set(o.strips, { y: function () { return -o.size * 0.9; }, autoAlpha: 0 });
            gsap.to(o.strips, {
                y: 0,
                autoAlpha: 1,
                duration: 1.15,
                ease: 'expo.out',
                stagger: { each: 0.07, from: 'end' },
                scrollTrigger: { trigger: o.item, start: 'top 78%', once: true }
            });
            // Profundidad: el círculo se queda atrás respecto del contenido.
            gsap.fromTo(o.el, { y: function () { return o.size * 0.22; } }, {
                y: function () { return -o.size * 0.22; },
                ease: 'none',
                scrollTrigger: { trigger: o.item, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true }
            });
        });
    }

    function init() {
        if (!build()) return;
        layout();
        var gsap = window.gsap;
        if (!gsap || !window.ScrollTrigger || reduce) {      // estático, ya armado
            section.classList.add('fw-kv-on');
            return;
        }
        gsap.registerPlugin(ScrollTrigger);
        section.classList.add('fw-kv-on');
        animate(gsap);
        ScrollTrigger.addEventListener('refreshInit', layout);
        ScrollTrigger.refresh();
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

/* ==========================================================================
   FEATURED STACK — "Proyectos destacados" en cards apiladas a pantalla completa
   --------------------------------------------------------------------------
   Cada card queda fija (position: sticky) y la siguiente le pasa por encima.
   La vuelta propia: la card que llega viene CORTADA EN FRANJAS horizontales,
   como el key visual, y las franjas encastran justo cuando se asienta. La que
   queda atrás retrocede y se apaga.
     · Es un solo elemento con clip-path: nada se duplica ni se deforma.
     · Los videos se cargan al acercarse y solo corre el de la card visible.
     · data-seamless: el panel toma el color exacto del video (se lee de un
       cuadro) para que no se note dónde termina uno y empieza el otro.
   Sin GSAP o con "reducir movimiento": cards enteras, una debajo de la otra.
   ========================================================================== */
(function () {
    'use strict';

    var items = [].slice.call(document.querySelectorAll('#featured-works .pw-item'));
    if (!items.length) return;
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cards = items.map(function (i) { return i.querySelector('.pw-card'); });
    var videos = cards.map(function (c) { return c.querySelector('video'); });
    var seen = cards.map(function () { return false; }), covered = cards.map(function () { return false; });

    function sync(i) {
        var v = videos[i];
        if (!v || reduce) return;
        if (seen[i] && !covered[i]) { var p = v.play(); if (p) p.catch(function () {}); }
        else v.pause();
    }

    // Color exacto del video para el panel (esquina superior izquierda).
    function matchColor(i) {
        if (!cards[i].hasAttribute('data-seamless')) return;
        try {
            var c = document.createElement('canvas'); c.width = c.height = 1;
            var x = c.getContext('2d');
            x.drawImage(videos[i], 4, 4, 4, 4, 0, 0, 1, 1);
            var d = x.getImageData(0, 0, 1, 1).data;
            cards[i].style.setProperty('--card', 'rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ')');
        } catch (e) { /* queda el color del CSS */ }
    }

    videos.forEach(function (v, i) {
        if (!v) return;
        v.addEventListener('loadeddata', function () { matchColor(i); }, { once: true });
    });
    if ('IntersectionObserver' in window) {
        var near = new IntersectionObserver(function (es) {
            es.forEach(function (e) {
                if (!e.isIntersecting) return;
                near.unobserve(e.target);
                var v = videos[items.indexOf(e.target)];
                if (v && !v.src && !reduce) { v.src = v.getAttribute('data-src'); v.load(); }
            });
        }, { rootMargin: '120% 0px' });
        var vis = new IntersectionObserver(function (es) {
            es.forEach(function (e) { var i = items.indexOf(e.target); seen[i] = e.isIntersecting; sync(i); });
        });
        items.forEach(function (it) { near.observe(it); vis.observe(it); });
    }

    if (reduce || !window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    document.getElementById('featured-works').classList.add('is-stack');

    /* ── La card como franjas que encastran ── */
    var B = innerWidth <= 760 ? 7 : 9, STEP = 0.045, SPAN = 1 - STEP * (B - 1);
    var out = function (t) { return 1 - Math.pow(1 - t, 3); };
    function bands(p) {
        if (p >= 1) return 'none';
        var right = [], left = [];
        for (var i = 0; i < B; i++) {
            var t = Math.max(0, Math.min(1, (p - (B - 1 - i) * STEP) / SPAN));   // la de abajo encastra primero
            var gap = (1 - out(t)) * (i % 2 ? 46 : 62);
            var y0 = (i * 100 / B).toFixed(3) + '%', y1 = ((i + 1) * 100 / B).toFixed(3) + '%';
            var x1 = (i % 2 ? 100 - gap : 100).toFixed(2) + '%', x0 = (i % 2 ? 0 : gap).toFixed(2) + '%';
            right.push(x1 + ' ' + y0, x1 + ' ' + y1);
            left.unshift(x0 + ' ' + y1, x0 + ' ' + y0);
        }
        return 'polygon(' + right.concat(left).join(',') + ')';
    }

    items.forEach(function (item, i) {
        var card = cards[i], prev = cards[i - 1];
        var media = card.querySelector('.pw-media-box');
        var shade = prev && prev.querySelector('.pw-shade');
        var draw = function (p) {
            card.style.clipPath = bands(Math.min(1, p / 0.94));
            gsap.set(media, { scale: 1.14 - 0.14 * out(p) });
            if (prev) {
                gsap.set(prev, { scale: 1 - 0.14 * p, yPercent: -3 * p });
                gsap.set(shade, { opacity: 0.72 * p });
                var c = p > 0.97;
                if (c !== covered[i - 1]) { covered[i - 1] = c; sync(i - 1); }
            }
        };
        draw(0);
        ScrollTrigger.create({
            trigger: item, start: 'top bottom', end: 'top top',
            onUpdate: function (s) { draw(s.progress); },
            onRefresh: function (s) { draw(s.progress); }
        });
    });
})();

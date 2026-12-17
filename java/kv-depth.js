/* ==========================================================================
   KV DEPTH — el key visual acompaña el scroll en varias secciones
   --------------------------------------------------------------------------
   En cada sección configurada (lista HOSTS) hay un círculo del key visual,
   detrás del contenido, pero en pantalla se ve UNO SOLO: el de la sección
   que ocupa el centro. Al cambiar de sección, el actual cae y sale y recién
   entonces entra el siguiente (sensación de un único elemento).
     · ENTRADA "stick drop": cortado en franjas horizontales; al entrar la
       sección cada franja cae desde arriba y se apila (la de abajo primero).
     · ACOMPAÑA EL SCROLL: se mantiene a la altura del centro de la pantalla
       (con un leve retraso, natural) mientras dura la sección.
     · CAMBIA DE LUGAR: según el elemento que está en pantalla (o cada ~una
       pantalla de scroll) pasa de un lado al otro; las franjas viajan en
       cascada (cortes que se deslizan uno tras otro).
   El círculo NUNCA se deforma: las franjas solo se desplazan.
   Estilos: css/ds-2027.css (bloque KV DEPTH).
   ========================================================================== */
(function () {
    'use strict';

    // sel: sección · items: elementos que marcan el cambio de lado ·
    // grid: ubicarse del lado opuesto al ítem (grilla escalonada) · scale: tamaño
    var HOSTS = [
        { sel: '#featured-works', items: '.pw-item', grid: true, scale: 0.46 },
        { sel: '#faq', items: '.faq-item', scale: 0.52 },
        { sel: '.about-team', items: '.team-member', scale: 0.52 },
        { sel: '.mtd-process', items: '.mtd-step', scale: 0.52 },
        { sel: '.cs-main', items: '.cs-block', scale: 0.52 },
        { sel: '.site-footer', items: null, scale: 0.38, maxY: 0.02 }   // footer: arriba, junto al título
    ];

    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var narrow = function () { return window.innerWidth <= 900; };
    var SRC = window.innerWidth <= 768 ? '/img/kv/kv-circulo-800.webp' : '/img/kv/kv-circulo.webp';
    var instances = [];

    function KV(host, cfg) {
        var self = this;
        this.host = host; this.cfg = cfg; this.size = 0; this.entered = false; this.strips = [];
        this.items = cfg.items ? [].slice.call(host.querySelectorAll(cfg.items)) : [];

        if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
        host.classList.add('kv-host');
        var layer = document.createElement('div');
        layer.className = 'fw-kv-layer';
        layer.setAttribute('aria-hidden', 'true');
        var orb = document.createElement('div');
        orb.className = 'fw-kv-orb';
        var n = narrow() ? 9 : 12;
        for (var k = 0; k < n; k++) {
            var s = document.createElement('div');
            s.className = 'fw-kv-strip';
            orb.appendChild(s);
            self.strips.push(s);
        }
        layer.appendChild(orb);
        host.insertBefore(layer, host.firstChild);
        this.orb = orb; this.layer = layer;
        this.layout();
    }

    // La capa ocupa SIEMPRE el ancho de la pantalla (aunque la sección sea un
    // contenedor angosto): el círculo solo se corta contra el borde de la pantalla.
    KV.prototype.layout = function () {
        var W = document.documentElement.clientWidth;
        this.layer.style.left = (-this.host.getBoundingClientRect().left) + 'px';
        this.layer.style.right = 'auto';
        this.layer.style.width = W + 'px';
        var size = this.size = Math.round(narrow() ? W * 0.8 : Math.min(W * this.cfg.scale, window.innerHeight * 1.05));
        this.orb.style.width = this.orb.style.height = size + 'px';
        var n = this.strips.length;
        this.strips.forEach(function (s, k) {
            // Bordes en píxeles ENTEROS y 2 px de solapamiento con la franja de
            // abajo: sin líneas finas en las uniones (antialiasing de bordes con
            // decimales). Cada franja tapa la unión con la siguiente.
            var top = Math.round(k * size / n), next = Math.round((k + 1) * size / n);
            s.style.top = top + 'px';
            s.style.height = (next - top + (k < n - 1 ? 2 : 0)) + 'px';
            s.style.backgroundImage = 'url(' + SRC + ')';
            s.style.backgroundSize = size + 'px ' + size + 'px';      // cuadrado → no se deforma
            s.style.backgroundPosition = '0 ' + (-top) + 'px';
        });
    };

    // Índice del elemento más cercano al centro de la pantalla
    // (sin ítems: un tramo por cada ~0.85 pantallas de scroll).
    KV.prototype.activeIndex = function () {
        var mid = window.innerHeight / 2;
        if (!this.items.length) {
            var top = this.host.getBoundingClientRect().top;
            return Math.floor(Math.max(0, mid - top) / (window.innerHeight * 0.85));
        }
        var best = 0, bd = Infinity;
        this.items.forEach(function (it, i) {
            var r = it.getBoundingClientRect();
            if (!r.height) return;
            var d = Math.abs(r.top + r.height / 2 - mid);
            if (d < bd) { bd = d; best = i; }
        });
        return best;
    };

    KV.prototype.targetX = function (i) {
        var W = document.documentElement.clientWidth, cx;
        if (narrow()) cx = (i % 2 ? -0.06 : 1.06) * W;                // asoma desde los bordes
        else if (this.cfg.grid && this.items[i]) {
            var r = this.items[i].getBoundingClientRect();
            var c = (r.left + r.width / 2) / W;
            if (c > 0.35 && c < 0.65) cx = (i % 2 ? 0.12 : 0.88) * W; // ítem centrado
            else cx = (c < 0.5 ? 0.75 : 0.25) * W;                    // hueco opuesto
        }
        else cx = (i % 2 ? 0.03 : 0.97) * W;                          // alterna derecha / izquierda, al corte de la pantalla
        return cx - this.size / 2;
    };

    KV.prototype.targetY = function () {
        var sr = this.host.getBoundingClientRect();
        if (sr.height <= this.size && this.cfg.maxY == null) return (sr.height - this.size) / 2;
        var y = window.innerHeight / 2 - sr.top - this.size / 2;
        var max = this.cfg.maxY != null ? sr.height * this.cfg.maxY : sr.height - this.size;
        return Math.max(0, Math.min(y, max));
    };

    KV.prototype.placeNow = function () {
        var x = this.targetX(this.activeIndex()), y = this.targetY();
        if (window.gsap) { gsap.set(this.orb, { y: y }); gsap.set(this.strips, { x: x }); }
        else {
            this.orb.style.transform = 'translateY(' + y + 'px)';
            this.strips.forEach(function (s) { s.style.transform = 'translateX(' + x + 'px)'; });
        }
    };

    KV.prototype.update = function () {
        this.setY(this.targetY());
        var x = this.targetX(this.activeIndex());
        this.setX.forEach(function (fn) { fn(x); });
    };

    KV.prototype.prepare = function () {
        this.placeNow();
        this.setY = gsap.quickTo(this.orb, 'y', { duration: 0.9, ease: 'power3.out' });
        // Cada franja con su propio tiempo → al cambiar de lado viajan en cascada.
        this.setX = this.strips.map(function (s, k) {
            return gsap.quickTo(s, 'x', { duration: 0.85 + k * 0.045, ease: 'power3.inOut' });
        });
        gsap.set(this.strips, { y: -this.size * 0.9, autoAlpha: 0 });
    };

    // ENTRA: las franjas caen desde arriba y se apilan (la de abajo primero).
    KV.prototype.show = function (delay) {
        this.visible = true;
        this.placeNow();
        gsap.killTweensOf(this.strips, 'y,opacity,visibility');
        gsap.set(this.strips, { y: -this.size * 0.9, autoAlpha: 0 });
        gsap.to(this.strips, {
            y: 0, autoAlpha: 1, duration: 1.15, ease: 'expo.out', delay: delay || 0,
            stagger: { each: 0.07, from: 'end' }
        });
    };

    // SALE: las franjas siguen cayendo y se apagan (la de arriba primero).
    KV.prototype.hide = function () {
        this.visible = false;
        gsap.killTweensOf(this.strips, 'y,opacity,visibility');
        gsap.to(this.strips, {
            y: this.size * 0.5, autoAlpha: 0, duration: 0.35, ease: 'power2.in',
            stagger: { each: 0.02, from: 'start' }
        });
        return 0.35 + 0.02 * (this.strips.length - 1);              // cuánto tarda en irse del todo
    };

    // ── UN SOLO KV EN PANTALLA ──
    // Es siempre "el mismo" círculo: solo se ve el de la sección que ocupa la
    // franja central de la pantalla. Al pasar a otra sección, el actual cae y
    // sale y recién entonces cae el siguiente → nunca hay dos a la vez.
    function overlap(k) {
        var vh = window.innerHeight, r = k.host.getBoundingClientRect();
        return Math.min(vh * 0.7, r.bottom) - Math.max(vh * 0.3, r.top);
    }
    function pick(current) {
        var best = null, bo = 0;
        instances.forEach(function (k) { var o = overlap(k); if (o > bo) { bo = o; best = k; } });
        // Histéresis: no saltar de sección por unos pocos píxeles.
        if (current && best !== current && overlap(current) > 0 && bo < overlap(current) + 40) return current;
        return best;
    }

    var active = null;
    function tick() {
        var next = pick(active);
        if (next !== active) {
            var wait = active ? active.hide() + 0.06 : 0;          // el siguiente entra cuando el anterior ya se fue
            if (next) next.show(wait);
            active = next;
        }
        if (active) active.update();
    }

    function init() {
        HOSTS.forEach(function (cfg) {
            document.querySelectorAll(cfg.sel).forEach(function (host) {
                if (host.classList.contains('kv-host')) return;
                instances.push(new KV(host, cfg));
            });
        });
        if (!instances.length) return;

        if (!window.gsap || !window.ScrollTrigger || reduce) {        // estático: uno solo, sin animar
            var raf = 0, run = function () {
                raf = 0;
                var a = pick(null);
                instances.forEach(function (k) {
                    k.layer.style.visibility = k === a ? '' : 'hidden';
                    if (k === a) k.placeNow();
                });
            };
            run();
            window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(run); }, { passive: true });
            window.addEventListener('resize', function () { instances.forEach(function (k) { k.layout(); }); run(); });
            return;
        }
        gsap.registerPlugin(ScrollTrigger);
        instances.forEach(function (k) { k.prepare(); });
        ScrollTrigger.create({ start: 0, end: 'max', onUpdate: tick });
        ScrollTrigger.addEventListener('refreshInit', function () { instances.forEach(function (k) { k.layout(); }); });
        ScrollTrigger.addEventListener('refresh', function () {
            if (active) active.placeNow();
            tick();
        });
        tick();
    }

    // Después de que cargan las imágenes (cambian los altos) y el footer está montado.
    var start = function () { setTimeout(init, 60); };
    var img = new Image();
    img.onload = img.onerror = function () {
        if (document.readyState === 'complete') start();
        else window.addEventListener('load', start, { once: true });
    };
    img.src = SRC;
})();

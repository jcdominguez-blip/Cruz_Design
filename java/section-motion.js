/* ==========================================================================
   SECTION MOTION — la home desde "Hacemos más que logos" hasta el contacto
   --------------------------------------------------------------------------
   Las entradas van ATADAS al scroll (avanzan y retroceden con él), en el
   centro de la pantalla y no en el borde, para que se vean:
     · TITULARES  cada línea entra desde un costado, alternando, como las franjas
                  del key visual, mientras sus letras suben desde la máscara.
     · BAJADAS    las palabras se encienden una por una.
     · SERVICIOS  cada fila llega desde un lado y su nombre se arma letra a letra.
     · PROCESO    el nombre del paso se arma por letras y el anterior sigue de
                  largo hacia arriba (css/home-2027.css + proceso.js).
     · FAQ        filas alternadas, la pregunta sube palabra por palabra.
     · CONTACTO   cada bloque sube con recorrido largo; las opciones, en cascada.
   Arrancan cuando la sección ya tiene su color de fondo (60% de pantalla).
   Sin GSAP o con "reducir movimiento": todo visible y quieto.
   Carga: antes de pcmp-scroll.js, que le cede estas secciones.
   ========================================================================== */
(function () {
    'use strict';

    var gsap = window.gsap;
    if (!gsap || !window.ScrollTrigger || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);
    window.cruzSectionMotion = true;
    document.documentElement.classList.add('sm-on');

    var small = matchMedia('(max-width: 760px)').matches;
    var START = small ? 'top 70%' : 'top 76%';
    var all = function (sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); };

    // Palabras en máscara (.tr-w) con sus partes adentro. Mismo marcado que
    // text-reveal-2027: el hover en franjas (link-cut.js) lo sabe rearmar.
    function split(el, byChar) {
        var out = [], text = el.textContent.replace(/\s+/g, ' ').trim();
        el.textContent = text;
        var pos = byChar ? charLefts(el.firstChild) : null, fs = parseFloat(getComputedStyle(el).fontSize), n = 0;
        el.textContent = '';
        text.split(' ').forEach(function (w, k) {
            if (k) el.appendChild(document.createTextNode(' '));
            var m = document.createElement('span'); m.className = 'tr-w sm-w';
            (byChar ? Array.from(w) : [w]).forEach(function (c) {
                var s = document.createElement('span'); s.className = 'sm-c'; s.textContent = c;
                s.style.setProperty('--i', out.length);
                m.appendChild(s); out.push(s);
            });
            el.appendChild(m);
            if (pos) { kern(m, pos.slice(n, n + m.childNodes.length), fs); n += m.childNodes.length + 1; }
        });
        return out;
    }

    // Al separar un texto en letras se pierde el kerning y queda más ancho. Se mide
    // dónde caía cada letra y se la devuelve a su lugar (en em: sirve a todo tamaño).
    function charLefts(node) {
        var r = document.createRange(), i = 0;
        return Array.from(node.data).map(function (c) {
            r.setStart(node, i); i += c.length; r.setEnd(node, i);
            return r.getBoundingClientRect().left;
        });
    }
    function kern(word, lefts, fs) {
        var c = word.children, acc = 0;
        if (!word.offsetWidth) return;
        var now = [].map.call(c, function (s) { return s.getBoundingClientRect().left; });
        for (var k = 1; k < c.length; k++) {
            var want = (lefts[k] - lefts[0]) - (now[k] - now[0]), m = want - acc;
            if (Math.abs(m) > fs * 0.25) return;                 // medida inválida (salto de línea): se deja como está
            acc = want;
            if (Math.abs(m) > 0.01) c[k].style.marginLeft = (m / fs).toFixed(4) + 'em';
        }
    }

    function title(el) {
        var st = { trigger: el, start: START, end: small ? 'top 34%' : 'top 26%', scrub: 0.7 };
        if (!window.SplitText) { gsap.from(el, { y: 90, autoAlpha: 0, scrollTrigger: st }); return; }
        SplitText.create(el, {
            type: 'lines,words,chars', mask: 'words', wordsClass: 'spw', linesClass: 'sm-line', autoSplit: true,
            onSplit: function (self) {
                var tl = gsap.timeline({ scrollTrigger: st });
                self.lines.forEach(function (l, i) {
                    var ch = self.chars.filter(function (c) { return l.contains(c); });
                    tl.from(l, { x: (i % 2 ? 1 : -1) * innerWidth * (small ? 0.16 : 0.2), duration: 1, ease: 'power3.out' }, i * 0.16)
                        .from(ch, { yPercent: 130, duration: 0.6, ease: 'power3.out', stagger: { amount: 0.4 } }, i * 0.16);
                });
                return tl;
            }
        });
    }

    function lead(el) {
        var w = split(el, false);
        gsap.from(w, {
            opacity: 0.08, yPercent: 45, ease: 'power2.out', duration: 0.5, stagger: 0.06,
            scrollTrigger: { trigger: el, start: small ? 'top 82%' : 'top 80%', end: small ? 'top 42%' : 'top 40%', scrub: 0.6 }
        });
    }

    // Fila: entra desde un lado mientras su texto se arma
    function row(item, i, box, parts, extra) {
        var side = i % 2 ? 1 : -1;
        var tl = gsap.timeline({ scrollTrigger: { trigger: item, start: small ? 'top 96%' : 'top 94%', end: small ? 'top 64%' : 'top 56%', scrub: 0.6 } });
        tl.from(box, { x: side * innerWidth * (small ? 0.12 : 0.18), duration: 1, ease: 'power3.out' }, 0)
            .from(parts, { yPercent: 125, duration: 0.55, ease: 'power3.out', stagger: { amount: 0.4, from: side < 0 ? 'start' : 'end' } }, 0);
        if (extra.length) tl.fromTo(extra, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'none' }, 0.3);
    }

    function init() {
        // Proceso: letras del nombre de cada paso (las mueve el CSS)
        all('#proceso .pstep-name').forEach(function (n) {
            var p = n.querySelector('.pline');
            n.setAttribute('aria-label', p.textContent.trim());
            p.setAttribute('aria-hidden', 'true');
            split(p, true);
        });

        all('#services .section-display-title, #proceso .section-display-title, #faq .faq-title, #contact .section-display-title').forEach(title);
        all('#services .sva-sub, #proceso .proceso-lead, #faq .faq-sub').forEach(lead);

        all('#services .sva-item').forEach(function (it, i) {
            var btn = it.querySelector('.sva-row'), name = it.querySelector('.sva-name');
            btn.setAttribute('aria-label', name.textContent.trim());
            row(it, i, btn, split(name, true), all('.sva-num, .sva-toggle', it));
        });
        all('#faq .faq-item').forEach(function (it, i) {
            var btn = it.querySelector('.faq-q'), q = it.querySelector('.faq-q-text');
            btn.setAttribute('aria-label', q.textContent.trim());
            row(it, i, btn, split(q, false), all('.faq-icon', it));
        });

        // Contacto
        all('#proceso .proceso-eyebrow, #contact [data-rise-item], #contact .contact-intro .mono-label').forEach(function (el) {
            var st = { trigger: el, start: 'top 98%', end: small ? 'top 74%' : 'top 66%', scrub: 0.6 };
            if (el.hasAttribute('data-magnetic')) { gsap.from(el, { autoAlpha: 0, scrollTrigger: st }); return; }   // el cursor le mueve x/y
            var chips = all('.service-chip', el);
            var tl = gsap.timeline({ scrollTrigger: st });
            tl.from(el, { y: small ? 70 : 130, autoAlpha: 0, duration: 1, ease: 'power2.out' }, 0);
            if (chips.length) tl.from(chips, { y: 70, x: function (i) { return (i % 2 ? 1 : -1) * 40; }, duration: 0.8, ease: 'power3.out', stagger: 0.12 }, 0.1);
        });
        ScrollTrigger.refresh();
    }

    // Con las fuentes listas (los cortes de línea dependen de ellas)
    document.fonts.ready.then(function () {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
        else init();
    });
})();

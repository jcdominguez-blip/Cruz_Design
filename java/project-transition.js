/* ═══════════════════════════════════════════════════════════════════════════
   CRUZ ESTUDIO ® — TRANSICIÓN entre proyectos (réplica pda.archi).
   ---------------------------------------------------------------------------
   Al tocar el "próximo proyecto" la foto toma la pantalla y entra el proyecto
   siguiente. Dos caminos, según soporte del navegador:

   • CHROME / EDGE (View Transitions cross-document): morph nativo foto→hero
     (el elemento compartido 'project-media'; CSS en css/view-transition.css).
   • SAFARI / FIREFOX (sin VT): FALLBACK JS. Un cover con la foto + título hace
     un "wipe" hacia arriba para cubrir la pantalla; se navega; y en la página
     destino el mismo cover continúa el wipe hacia arriba revelando el hero.
     El handoff entre páginas va por sessionStorage. Movimiento continuo.

   Test: agregar ?novt a la URL fuerza el fallback JS aunque haya VT nativas.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    var DUR = 700;                                   // ms del wipe
    var EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
    var KEY = 'cruz-nt';                             // handoff entre páginas
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var VT = ('startViewTransition' in document) && !/[?&]novt\b/.test(location.search);

    function hero() { return document.querySelector('.hero-visual, .projv2-hero-image'); }

    /* ── Opt-in cross-document (solo cuando usamos VT nativas) ── */
    function injectOptIn() {
        if (document.getElementById('cruz-vt-optin')) return;
        var s = document.createElement('style');
        s.id = 'cruz-vt-optin';
        s.textContent = '@view-transition { navigation: auto; }';
        document.head.appendChild(s);
    }

    /* ── Cover del fallback JS ── */
    function buildCover(data) {
        var c = document.createElement('div');
        c.className = 'cruz-nt-cover';
        c.setAttribute('aria-hidden', 'true');
        c.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#151515;overflow:hidden;pointer-events:none;will-change:clip-path;';
        if (data.img) {
            var img = document.createElement('img');
            img.src = data.img; img.alt = '';
            img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;';
            c.appendChild(img);
        }
        if (data.title) {
            var ov = document.createElement('div');
            ov.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;padding:clamp(28px,5vw,90px);box-sizing:border-box;background:linear-gradient(to top,rgba(16,16,15,.62),rgba(16,16,15,0) 56%);color:#FFFDF3;';
            if (data.cue) {
                var cue = document.createElement('p');
                cue.textContent = data.cue;
                cue.style.cssText = 'font-family:Geist,sans-serif;font-weight:300;font-size:clamp(.95rem,1.3vw,1.12rem);color:rgba(255,253,243,.82);margin:0 0 .55em;';
                ov.appendChild(cue);
            }
            var t = document.createElement('h2');
            t.textContent = data.title;
            t.style.cssText = 'font-family:Geist,sans-serif;font-weight:600;font-size:clamp(2.4rem,7vw,6rem);letter-spacing:-.038em;line-height:.96;margin:0;';
            ov.appendChild(t);
            c.appendChild(ov);
        }
        return c;
    }

    /* ── SALIDA (fallback): wipe up para cubrir, luego navegar ── */
    function exitTransition(link, e) {
        var img = link.querySelector('[data-vt-media] img, .np-media img');
        var titleEl = link.querySelector('.np-title');
        var cueEl = link.querySelector('.np-cue');
        var href = link.getAttribute('href');
        if (!href) return;
        e.preventDefault();

        var data = {
            img: img ? (img.currentSrc || img.src) : '',
            title: titleEl ? titleEl.textContent.trim() : '',
            cue: cueEl ? cueEl.textContent.trim() : ''
        };
        try { sessionStorage.setItem(KEY, JSON.stringify({ img: data.img, title: data.title, cue: data.cue, t: Date.now() })); } catch (_) {}

        if (reduce) { window.location.href = href; return; }

        var cover = buildCover(data);
        cover.style.clipPath = 'inset(100% 0 0 0)';   // oculto (abajo)
        document.body.appendChild(cover);
        void cover.offsetWidth;                        // reflow
        cover.style.transition = 'clip-path ' + DUR + 'ms ' + EASE;
        cover.style.clipPath = 'inset(0 0 0 0)';       // cubre toda la pantalla

        var done = false;
        function go() { if (done) return; done = true; window.location.href = href; }
        cover.addEventListener('transitionend', go, { once: true });
        setTimeout(go, DUR + 120);                     // failsafe
    }

    /* ── ENTRADA (fallback): el cover continúa el wipe up revelando el hero ── */
    function entryReveal() {
        var raw;
        try { raw = sessionStorage.getItem(KEY); } catch (_) { return; }
        if (!raw) return;
        try { sessionStorage.removeItem(KEY); } catch (_) {}
        var data;
        try { data = JSON.parse(raw); } catch (_) { return; }
        if (!data || !data.img || (Date.now() - data.t) > 6000 || reduce) return;

        var cover = buildCover(data);
        cover.style.clipPath = 'inset(0 0 0 0)';       // arranca cubriendo
        document.body.appendChild(cover);
        void cover.offsetWidth;
        requestAnimationFrame(function () {
            cover.style.transition = 'clip-path ' + DUR + 'ms ' + EASE;
            cover.style.clipPath = 'inset(0 0 100% 0)'; // se va hacia arriba
        });
        function cleanup() { if (cover.parentNode) cover.parentNode.removeChild(cover); }
        cover.addEventListener('transitionend', cleanup, { once: true });
        setTimeout(cleanup, DUR + 220);
    }

    /* ── Wire de los links del próximo proyecto ── */
    function wire() {
        var links = document.querySelectorAll('[data-vt-next]');
        for (var i = 0; i < links.length; i++) {
            links[i].addEventListener('click', function (e) {
                if (VT) {
                    // Camino nativo: nombrar el media clickeado y liberar el hero. Sin preventDefault.
                    var h = hero();
                    if (h) h.style.viewTransitionName = 'none';
                    var media = this.querySelector('[data-vt-media]') || this;
                    media.style.viewTransitionName = 'project-media';
                    return;
                }
                exitTransition(this, e);   // fallback JS
            });
        }
    }

    function init() {
        if (VT) injectOptIn();
        entryReveal();   // solo actúa si venimos de un exit JS (flag en sessionStorage)
        wire();
    }

    // Al volver por bfcache: restaurar el hero y limpiar cualquier cover.
    window.addEventListener('pageshow', function (e) {
        if (e.persisted) {
            var h = hero();
            if (h) h.style.viewTransitionName = '';
            var c = document.querySelector('.cruz-nt-cover');
            if (c && c.parentNode) c.parentNode.removeChild(c);
        }
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

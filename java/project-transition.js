/* ═══════════════════════════════════════════════════════════════════════════
   CRUZ ESTUDIO ® — TRANSICIÓN FOTO→HEADER entre proyectos (View Transitions).
   ---------------------------------------------------------------------------
   Réplica del efecto de pda.archi/projet: al tocar la foto del "próximo
   proyecto", esa imagen se expande y se convierte en el header de la página
   siguiente, usando View Transitions nativas cross-document.

   Cómo funciona:
   • Inyecta el opt-in cross-document en un <style id="cruz-vt-optin"> aparte.
     page-loader.js lo DESACTIVA antes de sus propias navegaciones (las del
     loader con overlay), así las dos transiciones no pelean. El link del
     próximo proyecto ([data-vt-next]) está excluido del loader → navega nativo
     y dispara la VT.
   • El hero destino (.hero-visual) tiene view-transition-name:project-media fijo
     (en css/view-transition.css). En el click, des-nombramos el hero del origen
     y nombramos la foto clickeada, para que no haya dos 'project-media' a la vez.
   • En navegadores sin soporte, el link navega normal (degradación elegante).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    // 1) Opt-in cross-document en un <style> propio y desactivable.
    function injectOptIn() {
        if (document.getElementById('cruz-vt-optin')) return;
        var s = document.createElement('style');
        s.id = 'cruz-vt-optin';
        s.textContent = '@view-transition { navigation: auto; }';
        document.head.appendChild(s);
    }

    function hero() { return document.querySelector('.hero-visual, .projv2-hero-image'); }

    // 2) Al tocar el próximo proyecto: preparar los nombres del morph.
    function wire() {
        var links = document.querySelectorAll('[data-vt-next]');
        for (var i = 0; i < links.length; i++) {
            links[i].addEventListener('click', function () {
                // Sin soporte, no tocamos nada → navegación normal.
                if (!('startViewTransition' in document)) return;
                var h = hero();
                if (h) h.style.viewTransitionName = 'none';   // libera el nombre en el origen
                var media = this.querySelector('[data-vt-media]') || this;
                media.style.viewTransitionName = 'project-media';
                // No preventDefault: dejamos que la navegación nativa dispare la VT.
            });
        }
    }

    // 3) Al volver por bfcache, restaurar el nombre del hero.
    window.addEventListener('pageshow', function (e) {
        if (e.persisted) {
            var h = hero();
            if (h) h.style.viewTransitionName = '';   // vuelve al valor del CSS
        }
    });

    function init() { injectOptIn(); wire(); }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

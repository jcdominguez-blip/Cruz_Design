/**
 * CRUZ ESTUDIO ® — CURSOR (DS 2027)
 * Se usa el cursor NORMAL del sistema: sin punto + aro y sin la etiqueta
 * "Scroll down" que seguía al puntero en el hero.
 * Queda solo el efecto magnético del toggle del menú.
 */
(function () {
    'use strict';

    // Otros scripts (hero-3d.js) llaman a esta API: queda como no-op.
    window.cruzCursorHint = function () {};

    function init() {
        if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        initMagnetic();
    }

    /**
     * Efecto magnético: el elemento se desplaza levemente hacia el cursor.
     * Se maneja con eventos (sin rAF) y la vuelta la hace una transition CSS.
     */
    function initMagnetic() {
        const STRENGTH = 0.25;
        document.querySelectorAll('.nav-toggle').forEach(el => {
            el.addEventListener('mousemove', e => {
                const r = el.getBoundingClientRect();
                const dx = e.clientX - (r.left + r.width / 2);
                const dy = e.clientY - (r.top + r.height / 2);
                el.style.transform = 'translate(' + (dx * STRENGTH) + 'px,' + (dy * STRENGTH) + 'px)';
            }, { passive: true });
            el.addEventListener('mouseleave', () => { el.style.transform = ''; }, { passive: true });
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

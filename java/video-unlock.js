/* ==========================================================================
   VIDEO UNLOCK — videos de fondo en Safari con "Modo de bajo consumo"
   --------------------------------------------------------------------------
   Con bajo consumo (iPhone y Mac), Safari no deja que ningún video arranque
   solo, ni siquiera sin sonido: queda la imagen de portada. Sí lo permite
   después de un toque, click o tecla. Entonces: si un video fue rechazado, el
   primer gesto en cualquier parte de la página los habilita a todos y
   arrancan los que tenían que estar corriendo.
   En el resto de los casos no hace nada. Va ANTES de los scripts con videos.
   ========================================================================== */
(function () {
    'use strict';

    var proto = window.HTMLMediaElement && HTMLMediaElement.prototype;
    if (!proto || !window.WeakMap) return;
    var play = proto.play, pause = proto.pause;
    var wanted = new WeakMap(), blocked = false;
    var GESTURES = ['click', 'touchend', 'keydown'];

    proto.play = function () {
        var v = this, p = play.apply(v, arguments);
        if (v.tagName === 'VIDEO' && v.muted) {
            wanted.set(v, true);
            if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') block(); });
        }
        return p;
    };
    proto.pause = function () {
        wanted.delete(this);
        return pause.apply(this, arguments);
    };

    function block() {
        if (blocked) return;
        blocked = true;
        // Sin el botón de "play" que Safari dibuja encima: son videos de fondo.
        if (!document.getElementById('video-unlock-css')) {
            var s = document.createElement('style');
            s.id = 'video-unlock-css';
            s.textContent = 'video:not([controls])::-webkit-media-controls-start-playback-button{display:none!important;-webkit-appearance:none}';
            document.head.appendChild(s);
        }
        GESTURES.forEach(function (g) { window.addEventListener(g, unlock, true); });
    }

    function unlock() {
        // Soltar el dedo después de scrollear no cuenta como gesto para Safari.
        if (navigator.userActivation && !navigator.userActivation.isActive) return;
        blocked = false;
        GESTURES.forEach(function (g) { window.removeEventListener(g, unlock, true); });
        [].forEach.call(document.querySelectorAll('video'), function (v) {
            if (!v.muted || v.controls || !v.paused) return;
            var p = play.call(v);
            if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') block(); });
            if (!wanted.has(v)) pause.call(v);          // habilitado, pero todavía no le toca
        });
    }
})();

/* ═══════════════════════════════════════════════════════════════════════════
   SITE FOOTER — componente único e inyectado (estética pda.archi).
   ---------------------------------------------------------------------------
   Una sola fuente de verdad para TODAS las páginas: reemplaza cualquier
   <footer class="footer-global"> existente (o se agrega al final del body si
   no hay) por el footer nuevo. Así el footer se mantiene idéntico en todo el
   sitio editando un único archivo.

   • Inyecta /css/footer.css si no está presente.
   • Traduce vía window.CruzI18n.apply() (el cambio de idioma recarga la página,
     así que basta con aplicar el idioma actual al markup recién inyectado).
   • Reloj de Buenos Aires (GMT-3) en #footer-clock.
   • Reveal al entrar en viewport (IntersectionObserver → .is-in).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    /* ── Datos editables en un solo lugar ─────────────────────────────── */
    var MAIL = 'estudiocruzdesign@gmail.com';
    var IG   = 'https://www.instagram.com/cruzestudio_/';
    var IN   = 'https://www.linkedin.com/company/cruzdesign';

    var AWARD_TROPHY = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960"><path d="M280-120v-80h160v-124q-49-11-87.5-41.5T296-442q-75-9-125.5-65.5T120-640v-40q0-33 23.5-56.5T200-760h80v-80h400v80h80q33 0 56.5 23.5T840-680v40q0 76-50.5 132.5T664-442q-18 46-56.5 76.5T520-324v124h160v80H280Zm0-408v-152h-80v40q0 38 22 68.5t58 43.5Zm200 210q50 0 85-35t35-85v-240H360v240q0 50 35 85t85 35Zm200-210q36-13 58-43.5t22-68.5v-40h-80v152Z"/></svg>';
    var AWARD_BARS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960"><path d="M160-120v-375h175v375H160Zm242 0v-720h175v720H402Zm243 0v-478h175v478H645Z"/></svg>';

    // El gran "¿Tenés una idea?" lleva al cuestionario de propuesta
    // (en la propia página de consulta, a contacto).
    var CTA_HREF = /^\/consulta\/?$/.test(location.pathname) ? '/contacto' : '/consulta';

    function buildFooter() {
        var f = document.createElement('footer');
        f.className = 'site-footer';
        f.setAttribute('role', 'contentinfo');
        f.setAttribute('data-theme', 'light');
        f.innerHTML = [
            '<div class="sf-inner">',

                '<div class="sf-cta">',
                    '<a class="sf-cta-link" href="' + CTA_HREF + '">',
                        '<h2 class="sf-cta-title">',
                            '<span class="sf-line" data-i18n="footer.cta.l1">¿Tenés una idea,</span>',
                            '<span class="sf-line" data-i18n="footer.cta.l2">un proyecto?</span>',
                        '</h2>',
                    '</a>',
                '</div>',

                '<div class="sf-grid">',
                    '<div class="sf-col">',
                        '<span class="sf-col-title" data-i18n="footer.contact.title">CONTACTO</span>',
                        '<a href="mailto:' + MAIL + '">' + MAIL + '</a>',
                        '<p>Buenos Aires, ARG · (GMT-3) <span id="footer-clock">00:00</span></p>',
                    '</div>',
                    '<div class="sf-col">',
                        '<span class="sf-col-title" data-i18n="footer.nav.title">NAVEGACIÓN</span>',
                        '<a href="/trabajos" data-i18n="nav.projects">Proyectos</a>',
                        '<a href="/metodologia" data-i18n="nav.methodology">Metodología</a>',
                        '<a href="/about" data-i18n="nav.studio">Estudio</a>',
                        '<a href="/contacto" data-i18n="nav.contact">Contacto</a>',
                    '</div>',
                    '<div class="sf-col">',
                        '<span class="sf-col-title" data-i18n="footer.follow">SEGUINOS</span>',
                        '<a href="' + IG + '" target="_blank" rel="noopener noreferrer">Instagram</a>',
                        '<a href="' + IN + '" target="_blank" rel="noopener noreferrer">LinkedIn</a>',
                    '</div>',
                    '<div class="sf-col sf-awards">',
                        '<span class="sf-col-title" data-i18n="footer.awards.title">RECONOCIMIENTOS</span>',
                        '<a class="sf-badge" href="https://we.directory/collection" target="_blank" rel="noopener noreferrer">' + AWARD_TROPHY + '<span>Website of the day<br>WE.directory</span></a>',
                        '<a class="sf-badge" href="https://www.awwwards.com/sites/cruz-estudio" target="_blank" rel="noopener noreferrer">' + AWARD_BARS + '<span>Nominee · Honorable Mention<br>Awwwards</span></a>',
                    '</div>',
                '</div>',

                '<div class="sf-legal">',
                    '<div class="sf-legal-left">',
                        '<span>©2018—2026 Cruz Estudio®</span>',
                        '<a href="/politica-de-privacidad" data-i18n="footer.privacy">Política de privacidad</a>',
                    '</div>',
                    '<img loading="lazy" decoding="async" src="/img/positivo-pluma.svg" alt="Sello Cruz Estudio" class="sf-seal">',
                '</div>',

            '</div>'
        ].join('');
        return f;
    }

    function ensureCss() {
        if (document.querySelector('link[href*="/css/footer.css"]')) return;
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = '/css/footer.css?v=2';
        document.head.appendChild(link);
    }

    function startClock() {
        var el = document.getElementById('footer-clock');
        if (!el) return;
        function tick() {
            var now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Argentina/Buenos_Aires' }));
            el.textContent = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
        }
        tick();
        setInterval(tick, 30000);
    }

    function reveal(footer) {
        if (!('IntersectionObserver' in window)) { footer.classList.add('is-in'); return; }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) { footer.classList.add('is-in'); io.disconnect(); }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
        io.observe(footer);
    }

    function mount() {
        ensureCss();
        var footer = buildFooter();
        var old = document.querySelector('footer.footer-global');
        if (old) {
            old.replaceWith(footer);
        } else {
            document.body.appendChild(footer);
        }
        // Traducción del markup recién inyectado (si i18n ya cargó).
        try {
            if (window.CruzI18n && typeof window.CruzI18n.apply === 'function') {
                window.CruzI18n.apply(window.CruzI18n.get());
            }
        } catch (e) {}
        startClock();
        reveal(footer);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount);
    } else {
        mount();
    }
})();

/* ============================================================================
   LEAD TRACKING — mide los contactos que genera el sitio (Google Analytics 4).

   Eventos que envía:
   · contact_whatsapp   clic en cualquier link a WhatsApp (wa.me)
   · contact_email      clic en un mailto:
   · contact_phone      clic en un tel:
   · cta_consulta       clic hacia /consulta
   · generate_lead      formulario enviado (contacto en home/contacto, y la
                        consulta cuando el envío se confirma — ver consulta.js)

   Para activar GA4: crear la propiedad en analytics.google.com, copiar el ID
   de medición (G-XXXXXXXXXX) y pegarlo en GA4_ID. Con eso el script carga
   Google Analytics en todas las páginas que lo incluyen. Mientras GA4_ID esté
   vacío, los eventos igual quedan en el dataLayer (y llegan a la etiqueta de
   Google Ads en las páginas que la tienen).
   En Analytics, marcar como "evento clave" generate_lead y contact_whatsapp.
   ============================================================================ */
(function () {
    'use strict';

    var GA4_ID = '';   // ← pegar acá el ID de medición, ej. 'G-ABC123XYZ9'

    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag('js', new Date());
    }
    if (GA4_ID) {
        if (!document.querySelector('script[src*="gtag/js?id=' + GA4_ID + '"]')) {
            var s = document.createElement('script');
            s.async = true;
            s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA4_ID;
            document.head.appendChild(s);
        }
        window.gtag('config', GA4_ID);
    }

    function track(name, params) {
        params = params || {};
        params.page_path = location.pathname;
        try { window.gtag('event', name, params); } catch (_) {}
    }
    // Disponible para otros scripts (ej. consulta.js al confirmar el envío).
    window.cruzTrack = track;

    // Qué parte de la página originó el clic (nav, footer, botón flotante…).
    function where(el) {
        if (el.closest('.whatsapp-fixed')) return 'boton_flotante';
        if (el.closest('footer, .site-footer, .footer-global')) return 'footer';
        if (el.closest('nav, .navbar-modern, .nav-menu')) return 'menu';
        if (el.closest('.contact-section, #contact')) return 'seccion_contacto';
        return 'contenido';
    }

    document.addEventListener('click', function (e) {
        var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a) return;
        var href = a.getAttribute('href') || '';
        var p = { link_location: where(a) };
        if (/^https?:\/\/(wa\.me|api\.whatsapp\.com|(web\.)?whatsapp\.com)/i.test(href)) track('contact_whatsapp', p);
        else if (/^mailto:/i.test(href)) track('contact_email', p);
        else if (/^tel:/i.test(href)) track('contact_phone', p);
        else if (/^\/consulta\/?(\?|#|$)/.test(href) && location.pathname.indexOf('/consulta') !== 0) track('cta_consulta', p);
    }, true);

    // Formularios que se envían de forma nativa (Formspree). La consulta
    // (#consultaForm) se mide desde consulta.js, solo si el envío sale bien.
    document.addEventListener('submit', function (e) {
        var f = e.target;
        if (!f || f.id === 'consultaForm') return;
        var action = f.getAttribute('action') || '';
        if (!/formspree|formsubmit/i.test(action)) return;
        track('generate_lead', { form_name: location.pathname === '/' ? 'contacto_home' : 'contacto' });
    }, true);
})();

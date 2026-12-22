/* ============================================================================
   PRÓXIMO PROYECTO ALEATORIO — fichas de caso.
   En cada visita, el bloque "Próximo proyecto" (.next-project) muestra un caso
   al azar de todo el portfolio: nunca el actual y nunca el mismo que se mostró
   la vez anterior en esta ficha (se recuerda en localStorage).
   Si el script falla, queda el próximo proyecto fijo que trae el HTML.
   Para sumar un caso nuevo: agregarlo a PROJECTS (slug = URL limpia).
   ============================================================================ */
(function () {
    'use strict';

    var PROJECTS = [
        { slug: 'trenescargas',      name: 'Trenes Argentinos Cargas', img: '/img/cover-tac.webp' },
        { slug: 'fleni-kine',        name: 'Fleni Kine',               img: '/img/casos/fleni-kine/fleni-01.webp' },
        { slug: 'crd',               name: 'CRD Capital',              img: '/img/casos/crd/crd-papeleria.webp' },
        { slug: 'monotributo-facil', name: 'Monotributo Fácil',        img: '/img/casos/monotributo-facil/mf-portada.webp' },
        { slug: 'crowdium',          name: 'Crowdium',                 img: '/img/casos/crowdium/crowdium-portada.webp' },
        { slug: 'espacio-maisha',    name: 'Espacio Maisha',           img: '/img/casos/espacio-maisha/maisha-cuaderno.webp' },
        { slug: 'sc',                name: 'San Cristóbal',            img: '/img/cover-sc.webp' },
        { slug: 'rovex',             name: 'Rovex',                    img: '/img/rovex-index.webp' },
        { slug: 'suuam',             name: 'SUUAM',                    img: '/img/cover-suuam.webp' },
        { slug: 'union-ferroviaria', name: 'Unión Ferroviaria',        img: '/img/cover-union.webp' },
        { slug: 'estacion-sur',      name: 'Estación Sur Vinos',       img: '/img/estacion-sur-img-1.webp' },
        { slug: 'pinta-gaucha',      name: 'Pinta Gaucha',             img: '/img/nueva-img-pinta-01.webp' },
        { slug: 'vientos-de-ruta',   name: 'Vientos de Ruta',          img: '/img/cover-vdr.webp' },
        { slug: 'prisma',            name: 'Prisma',                   img: '/img/cover-prisma.webp' },
        { slug: 'sohat',             name: 'SoHat',                    img: '/img/cover-sohat.webp' },
        { slug: 'typefusion',        name: 'Typefusion®',              img: '/img/cover-typefusion.webp' },
        { slug: 'runakay',           name: 'Runakay',                  img: '/img/cover-runakay.webp' },
        { slug: 'aurea',             name: 'Aurea®',                   img: '/img/cover-aurea.webp' }
    ];

    function currentSlug() {
        // /trenescargas · /trenescargas/ · /pages/trenescargas.html
        var p = location.pathname.replace(/\/+$/, '').split('/').pop() || '';
        return p.replace(/\.html$/, '');
    }

    function pick(current) {
        var key = 'cruz-next:' + current;
        var last = null;
        try { last = localStorage.getItem(key); } catch (_) {}
        var pool = PROJECTS.filter(function (p) { return p.slug !== current && p.slug !== last; });
        if (!pool.length) pool = PROJECTS.filter(function (p) { return p.slug !== current; });
        var choice = pool[Math.floor(Math.random() * pool.length)];
        try { localStorage.setItem(key, choice.slug); } catch (_) {}
        return choice;
    }

    function apply() {
        var link = document.querySelector('a.next-project');
        if (!link) return;
        var current = currentSlug();
        if (!PROJECTS.some(function (p) { return p.slug === current; })) return;   // no es una ficha
        var next = pick(current);

        link.setAttribute('href', '/' + next.slug);
        var cue = link.querySelector('.np-cue');
        var cueText = cue ? cue.textContent.trim() : 'Próximo proyecto';
        link.setAttribute('aria-label', cueText + ': ' + next.name);
        var title = link.querySelector('.np-title');
        if (title) title.textContent = next.name;
        var img = link.querySelector('.np-media img');
        if (img) {
            img.setAttribute('src', next.img);
            img.setAttribute('alt', next.name);
            img.removeAttribute('srcset');
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
    else apply();
})();

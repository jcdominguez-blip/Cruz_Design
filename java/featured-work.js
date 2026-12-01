/**
 * CRUZ ESTUDIO ® — PROYECTOS DESTACADOS (grilla asimétrica, ref. produx.design).
 *
 * · Reveal: al entrar en pantalla se agrega `.is-in` y el CSS abre el contenedor
 *   (clip-path) + desescala la imagen + entra el texto.
 * · Parallax: GSAP mueve la imagen en Y DENTRO del contenedor al scrollear.
 *
 * El disparo del reveal usa ScrollTrigger y NO IntersectionObserver: esta página
 * tiene un hero de 520vh y secciones pineadas, así que en DOMContentLoaded el
 * layout todavía no está armado y un observer dispara todo de una (la sección
 * "cae" dentro del viewport). ScrollTrigger recalcula en cada refresh.
 */
(function () {
    'use strict';

    function init() {
        const items = Array.prototype.slice.call(
            document.querySelectorAll('#featured-works .pw-item')
        );
        if (!items.length) return;

        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduce) {
            items.forEach(el => el.classList.add('is-in'));
            return;
        }

        initSectionSilk();

        const hasGSAP = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';

        if (hasGSAP) {
            gsap.registerPlugin(ScrollTrigger);
            initIntro();   // primero: su pin desplaza a la grilla de abajo
            items.forEach(item => {
                ScrollTrigger.create({
                    trigger: item,
                    start: 'top 88%',
                    once: true,
                    onEnter: () => item.classList.add('is-in')
                });
            });
            initParallax(items);
            // El layout cambia cuando cargan imágenes y se aplican los pins
            window.addEventListener('load', () => ScrollTrigger.refresh());
        } else {
            // Fallback sin GSAP: observer registrado recién en `load`, cuando el
            // layout ya está estable (si no, dispara todo junto).
            const start = () => {
                if (!('IntersectionObserver' in window)) {
                    items.forEach(el => el.classList.add('is-in'));
                    return;
                }
                const io = new IntersectionObserver(entries => {
                    entries.forEach(e => {
                        if (!e.isIntersecting) return;
                        e.target.classList.add('is-in');
                        io.unobserve(e.target);
                    });
                }, { threshold: 0.15 });
                items.forEach(el => io.observe(el));
            };
            if (document.readyState === 'complete') start();
            else window.addEventListener('load', start);
        }
    }

    /**
     * Silk propio de la sección (mismo shader que el hero → continuidad visual).
     * Va sobre el negro sólido: si WebGL falla, el fondo sigue siendo opaco.
     * En pantallas chicas no se monta (perf): queda el negro + el grano.
     */
    function initSectionSilk() {
        const mount = document.querySelector('#featured-works .pw-silk');
        if (!mount) return;
        if (matchMedia('(max-width: 700px)').matches) return;

        let tries = 0;
        (function attempt() {
            if (window.cruzCreateSilk && window.THREE) {
                // rama oscura (igual que el hero) + DPR capado: el mount cubre
                // toda la sección, así el canvas no se vuelve enorme.
                window.cruzCreateSilk(mount, { maxDpr: 1 });
                return;
            }
            if (tries++ < 120) setTimeout(attempt, 80);   // espera a THREE / silk-bg.js
        })();
    }

    /**
     * INTRO estilo pda.archi (medido cuadro a cuadro en pda.archi, home):
     *  1. ENTRADA (top bottom → top top, lineal con el scroll): el recorte pasa
     *     de inset(20px) a 0, la imagen de translateY(-10%) scale(1.1) a 0/1 y
     *     el velo de 0 a 1.
     *  2. PIN (~95vh de scroll, curva power2.out): el recorte se cierra hasta
     *     una ventana centrada — inset(20.56%vh 33.96%vw) — y la imagen se
     *     aleja a scale(0.589). El velo se va, el titular sube -30% y se
     *     desvanece, y aparecen nombre · rótulos · año (escala 0 → 1).
     */
    function initIntro() {
        const root = document.querySelector('[data-pw-intro]');
        if (!root) return;
        const stage = root.querySelector('.pw-intro-stage');
        const card = root.querySelector('.pw-intro-card');
        const media = root.querySelector('.pw-intro-media');
        const shade = root.querySelector('.pw-intro-shade');
        const title = root.querySelector('.pw-intro-title');
        const meta = root.querySelectorAll('.pw-intro-meta > *');
        const mm = gsap.matchMedia();

        mm.add('(min-width: 901px)', () => {
            const enter = { trigger: root, start: 'top bottom', end: 'top top', scrub: true };
            gsap.fromTo(card, { clipPath: 'inset(20px 20px 20px 20px)' },
                { clipPath: 'inset(0px 0px 0px 0px)', ease: 'none', scrollTrigger: enter });
            gsap.fromTo(media, { yPercent: -10, scale: 1.1 },
                { yPercent: 0, scale: 1, ease: 'none', scrollTrigger: Object.assign({}, enter) });
            gsap.fromTo(shade, { opacity: 0 },
                { opacity: 1, ease: 'none', scrollTrigger: Object.assign({}, enter) });

            // Titular: líneas que suben (110% → 0, expo.out 1.2s) al entrar.
            if (window.SplitText && title) {
                gsap.registerPlugin(SplitText);
                SplitText.create(title, {
                    type: 'lines', mask: 'lines', autoSplit: true,
                    onSplit: self => gsap.from(self.lines, {
                        yPercent: 110, duration: 1.2, stagger: 0.08, ease: 'expo.out',
                        scrollTrigger: { trigger: root, start: 'top 55%', once: true }
                    })
                });
            }

            const insetY = () => Math.round(innerHeight * 0.2056);
            const insetX = () => Math.round(innerWidth * 0.3396);
            const tl = gsap.timeline({
                scrollTrigger: {
                    trigger: root, start: 'top top', end: '+=95%',
                    pin: stage, pinSpacing: true, scrub: true,
                    anticipatePin: 1, invalidateOnRefresh: true
                }
            });
            tl.to(card, { clipPath: () => `inset(${insetY()}px ${insetX()}px ${insetY()}px ${insetX()}px)`, ease: 'power2.out', duration: 1 }, 0)
              .to(media, { scale: 0.589, ease: 'power2.out', duration: 1 }, 0)
              .to(shade, { opacity: 0, ease: 'none', duration: 0.6 }, 0)
              .to(title, { yPercent: -30, autoAlpha: 0, ease: 'power2.in', duration: 0.4 }, 0.1)
              .fromTo(meta, { yPercent: 150, scale: 0, autoAlpha: 0 },
                  { yPercent: 0, scale: 1, autoAlpha: 1, ease: 'expo.out', duration: 0.45, stagger: 0.05 }, 0.45);
        });
    }

    /**
     * Parallax: al scrollear hacia abajo la imagen se desplaza suavemente hacia
     * abajo dentro del contenedor. La imagen mide 118% de alto y arranca en
     * top:-9%, así el ±6% de recorrido nunca deja asomar un borde.
     */
    function initParallax(items) {
        items.forEach(item => {
            const img = item.querySelector('.pw-img');
            if (!img) return;
            // pda.archi: imagen 120% de alto (top -10%) y recorrido de -10% a +10%
            // del CUADRO = ±8.33% de la imagen, lineal entre que entra y sale.
            gsap.fromTo(img,
                { yPercent: -8.33 },
                {
                    yPercent: 8.33,
                    ease: 'none',
                    scrollTrigger: {
                        trigger: item,
                        start: 'top bottom',
                        end: 'bottom top',
                        scrub: true,
                        invalidateOnRefresh: true
                    }
                });
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

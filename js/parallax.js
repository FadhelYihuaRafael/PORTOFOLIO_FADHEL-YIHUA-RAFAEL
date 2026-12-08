/**
 * Multi-Layer Parallax Hero (#Home)
 * Exact z-order & GSAP ScrollTrigger timings matching the reference portfolio:
 * z-0: img10.svg (Sky/Backdrop) -> z-10: img20.svg (Mountain Peak) ->
 * z-20: Title (WELCOME TO MY / PORTOFOLIO) -> z-30: hero-fadhel-ridge.webp (Foreground Ridge + Silhouette) ->
 * z-40: hutan.svg (Foreground Forest Arch zooming past camera at 0 -> 22% scroll)
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const homeSection = document.getElementById('Home');
    if (!homeSection || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

    gsap.registerPlugin(ScrollTrigger);

    const isMobile = window.innerWidth < 768;
    const sky = document.getElementById('layer-sky');
    const mountain = document.getElementById('layer-mountain');
    const title = document.getElementById('layer-title');
    const silhouette = document.getElementById('layer-silhouette');
    const forest = document.getElementById('layer-forest');

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: homeSection,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1
      }
    });

    // Phase 1 (0 -> 0.22): Foreground forest canopy rushes forward past the camera
    if (forest) {
      tl.to(forest, {
        scale: isMobile ? 3.8 : 4.6,
        opacity: 0,
        duration: 0.22,
        ease: 'power2.in'
      }, 0);
      tl.set(forest, { display: 'none' }, 0.22);
    }

    // Phase 2 (0.22 -> 0.34): Hero title scales & fades in cleanly behind the standing silhouette
    if (title) {
      tl.fromTo(title,
        { opacity: 0, scale: 0.94, y: 25 },
        { opacity: 1, scale: 1, y: 0, duration: 0.12, ease: 'power2.out' },
        0.22
      );
    }

    // Phase 3 (0.22 -> 1.0): Multi-plane depth separation as user scrolls deeper into About Me
    if (sky) {
      tl.to(sky, { yPercent: -15, ease: 'none', duration: 0.78 }, 0.22);
    }
    if (mountain) {
      tl.to(mountain, { yPercent: -32, scale: 1.06, ease: 'none', duration: 0.78 }, 0.22);
    }
    if (title) {
      tl.to(title, { yPercent: -50, ease: 'none', duration: 0.78 }, 0.22);
      tl.to(title, { opacity: 0, duration: 0.18, ease: 'power1.in' }, 0.82);
    }
    if (silhouette) {
      tl.to(silhouette, { yPercent: -60, scale: 1.04, ease: 'none', duration: 0.78 }, 0.22);
    }
  });
})();

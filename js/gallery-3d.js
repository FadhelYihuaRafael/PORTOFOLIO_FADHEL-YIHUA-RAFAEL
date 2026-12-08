/**
 * 3D Flying Depth Gallery (#Gallery)
 * Matches the reference implementation (assets_D0EbkKc2.js):
 * - Sticky 100svh viewport inside a 220vh scroll container with 1200px perspective
 * - 11 borderless aspect-[4/5] cards arranged on a golden-angle spiral (137.5deg)
 * - Smooth spring-damped Z-axis camera zoom (-1700px -> +500px) & subtle mouse parallax
 */
(function () {
  'use strict';

  const GALLERY_PHOTOS = [
    { src: 'assets/gallery/fadhel_1.jpg', title: 'Fadhel Yihua Rafael' },
    { src: 'assets/gallery/fadhel_2.jpg', title: '' },
    { src: 'assets/gallery/fadhel_3.jpg', title: '' },
    { src: 'assets/gallery/fadhel_4.jpg', title: '' },
    { src: 'assets/gallery/fadhel_5.jpg', title: '' },
    { src: 'assets/gallery/fadhel_6.jpg', title: '' },
    { src: 'assets/gallery/fadhel_7.jpg', title: '' },
    { src: 'assets/gallery/fadhel_8.jpg', title: '' },
    { src: 'assets/gallery/fadhel_9.jpg', title: '' },
    { src: 'assets/gallery/fadhel_10.jpg', title: '' },
    { src: 'assets/gallery/fadhel_11.jpg', title: '' }
  ];

  function clamp(v, min = 0, max = 1) {
    return Math.min(max, Math.max(min, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function multiStopOpacity(t) {
    if (t <= 0) return 0;
    if (t < 0.18) return t / 0.18;
    if (t <= 0.82) return 1;
    if (t < 0.98) return Math.max(0, 1 - (t - 0.82) / 0.16);
    return 0;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const section = document.getElementById('Gallery');
    const stage = document.getElementById('gallery-3d-stage');
    const field = document.getElementById('gallery-3d-field');
    const hintLine = document.getElementById('gallery-scroll-hint');

    if (!section || !stage || !field) return;

    const total = GALLERY_PHOTOS.length;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let isMobile = vw < 768;
    let isNearViewport = false;

    let rawProgress = 0;
    let smoothProgress = 0.14;
    let ptrTargetX = 0;
    let ptrTargetY = 0;
    let ptrCurX = 0;
    let ptrCurY = 0;
    let rafId = 0;

    // Build golden-angle card elements
    const cards = GALLERY_PHOTOS.map((item, i) => {
      const theta = 137.5 * i * (Math.PI / 180);
      const radiusFactorX = 0.28 + (i % 3) * 0.08;
      const radiusFactorY = 0.26 + (i % 2) * 0.09;
      const rotationZ = (i % 2 === 0 ? 1 : -1) * (3 + (i % 5) * 2);

      const el = document.createElement('div');
      el.className = 'gallery-3d-card';
      el.style.zIndex = String(i + 1);
      el.innerHTML = `
        <div class="group relative h-full w-full overflow-hidden rounded-2xl bg-zinc-100 soft-card-shadow">
          <div class="h-full w-full transition-transform group-hover:scale-105">
            <img src="${item.src}" alt="${item.title || 'Gallery photo'}" loading="lazy" decoding="async" draggable="false" class="h-full w-full object-cover" />
          </div>
          ${item.title ? `
            <div class="absolute inset-0 flex p-4">
              <span class="text-xs font-medium text-white">${item.title}</span>
            </div>
          ` : ''}
        </div>
      `;

      el.addEventListener('click', () => {
        if (typeof window.__openLightbox === 'function') {
          window.__openLightbox(item.src);
        }
      });

      field.appendChild(el);
      return {
        el,
        index: i,
        angleCos: Math.cos(theta),
        angleSin: Math.sin(theta),
        radiusFactorX,
        radiusFactorY,
        rotationZ
      };
    });

    function measureStage() {
      vw = window.innerWidth;
      vh = window.innerHeight;
      isMobile = vw < 768;
      stage.style.perspective = isMobile ? '900px' : '1200px';

      const cardW = isMobile
        ? Math.max(135, Math.min(185, 0.38 * vw))
        : Math.max(195, Math.min(285, 0.19 * vw));
      cards.forEach((c) => {
        c.el.style.width = `${cardW}px`;
      });
    }

    function updateScrollTarget() {
      const rect = section.getBoundingClientRect();
      // offset: ['start 30%', 'end end']
      const startY = vh * 0.3;
      const totalDist = Math.max(1, section.offsetHeight - vh + startY);
      rawProgress = clamp((startY - rect.top) / totalDist);
      kickFrame();
    }

    function render() {
      rafId = 0;

      const targetMapped = lerp(0.14, 1.02, rawProgress);
      const pDiff = targetMapped - smoothProgress;
      const xDiff = ptrTargetX - ptrCurX;
      const yDiff = ptrTargetY - ptrCurY;

      smoothProgress += pDiff * (reducedMotion ? 1 : 0.14);
      ptrCurX += xDiff * (reducedMotion ? 1 : 0.1);
      ptrCurY += yDiff * (reducedMotion ? 1 : 0.1);

      const minZ = isMobile ? -1200 : -1700;
      const maxZ = isMobile ? 350 : 500;
      const ptrAmp = isMobile ? 20 : 45;

      cards.forEach((c) => {
        const start = (c.index / total) * (1 - 0.55);
        const local = clamp((smoothProgress - start) / 0.55);
        const z = lerp(minZ, maxZ, local);
        const opacity = multiStopOpacity(local);
        const xPos = c.angleCos * (vw * c.radiusFactorX) - ptrCurX * ptrAmp;
        const yPos = c.angleSin * (vh * c.radiusFactorY) - ptrCurY * ptrAmp;

        c.el.style.transform = `translate3d(calc(-50% + ${xPos.toFixed(1)}px), calc(-50% + ${yPos.toFixed(1)}px), ${z.toFixed(1)}px) rotateZ(${c.rotationZ}deg)`;
        c.el.style.opacity = opacity.toFixed(3);
        c.el.style.pointerEvents = local > 0.06 && local < 0.86 ? 'auto' : 'none';
      });

      if (hintLine) {
        hintLine.style.opacity = String(clamp(1 - smoothProgress / 0.16));
      }

      if (Math.abs(pDiff) > 0.0008 || Math.abs(xDiff) > 0.002 || Math.abs(yDiff) > 0.002) {
        rafId = requestAnimationFrame(render);
      }
    }

    function kickFrame() {
      if (!rafId) rafId = requestAnimationFrame(render);
    }

    window.addEventListener('pointermove', (e) => {
      if (!isNearViewport || reducedMotion || e.pointerType === 'touch') return;
      ptrTargetX = 2 * (e.clientX / vw - 0.5);
      ptrTargetY = 2 * (e.clientY / vh - 0.5);
      kickFrame();
    }, { passive: true });

    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    window.addEventListener('resize', () => {
      measureStage();
      updateScrollTarget();
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        isNearViewport = entries.some((entry) => entry.isIntersecting);
      }, { rootMargin: '250px' });
      io.observe(section);
    }

    measureStage();
    updateScrollTarget();
    render();
  });
})();

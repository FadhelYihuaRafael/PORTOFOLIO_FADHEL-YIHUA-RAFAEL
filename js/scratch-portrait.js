/**
 * Portrait Spiderman Spotlight Reveal + Auto-Hint
 * Matches the exact hover reveal animation in the reference portfolio:
 * - Plays a one-shot ghost fade hint (spiderman-hint-once) when #About scrolls into view
 * - Tracks mouse cursor with spring damping to reveal the Spiderman overlay
 *   via radial-gradient(circle 115px at Xpx Ypx, black 58%, transparent 100%)
 * - Hides default cursor and floats a crisp white dot cursor (desktop)
 * - Supports touch drag / tap preview on mobile devices
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const aboutRoot = document.getElementById('About');
    const stage = document.getElementById('portrait-stage');
    const baseLayer = document.getElementById('portrait-base-layer');
    const hintLayer = document.getElementById('portrait-hint-layer');
    const revealLayer = document.getElementById('portrait-reveal-layer');
    const dotCursor = document.getElementById('portrait-dot-cursor');

    if (!stage || !revealLayer) return;

    const isTouchOnly = window.matchMedia('(hover: none)').matches;

    let isHovered = false;
    let hintShown = false;
    let hintTimerStarted = false;
    let rect = null;

    // Spring state (~stiffness 250, damping 25, mass 0.5)
    let curX = -1000;
    let curY = -1000;
    let targetX = -1000;
    let targetY = -1000;
    let velX = 0;
    let velY = 0;
    let rafId = 0;
    let lastTs = performance.now();

    function applyMask(x, y) {
      const revealMask = `radial-gradient(circle 115px at ${x.toFixed(1)}px ${y.toFixed(1)}px, black 58%, transparent 100%)`;
      const inverseMask = `radial-gradient(circle 115px at ${x.toFixed(1)}px ${y.toFixed(1)}px, transparent 58%, black 100%)`;
      revealLayer.style.webkitMaskImage = revealMask;
      revealLayer.style.maskImage = revealMask;
      if (baseLayer) {
        if (isHovered && x > -500) {
          baseLayer.style.webkitMaskImage = inverseMask;
          baseLayer.style.maskImage = inverseMask;
        } else {
          baseLayer.style.webkitMaskImage = '';
          baseLayer.style.maskImage = '';
        }
      }
      if (dotCursor && !isTouchOnly && isHovered) {
        dotCursor.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      }
    }

    function stepSpring(now) {
      rafId = 0;
      const dt = Math.min((now - lastTs) / 1000, 0.04);
      lastTs = now;

      // Damped spring integration
      const stiffness = 420;
      const damping = 32;
      const ax = -stiffness * (curX - targetX) - damping * velX;
      const ay = -stiffness * (curY - targetY) - damping * velY;
      velX += ax * dt;
      velY += ay * dt;
      curX += velX * dt;
      curY += velY * dt;

      applyMask(curX, curY);

      const settled =
        Math.abs(curX - targetX) < 0.25 &&
        Math.abs(curY - targetY) < 0.25 &&
        Math.abs(velX) < 0.5 &&
        Math.abs(velY) < 0.5;

      if (!settled) {
        rafId = requestAnimationFrame(stepSpring);
      } else {
        curX = targetX;
        curY = targetY;
        applyMask(curX, curY);
        if (!isHovered) {
          revealLayer.style.opacity = '0';
          if (dotCursor) dotCursor.style.opacity = '0';
        }
      }
    }

    function kickLoop() {
      if (!rafId) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(stepSpring);
      }
    }

    function startHover(clientX, clientY) {
      rect = stage.getBoundingClientRect();
      isHovered = true;
      hintShown = true;
      if (hintLayer) hintLayer.classList.remove('animate-spiderman-hint');

      const lx = clientX - rect.left;
      const ly = clientY - rect.top;
      if (curX < -500) {
        curX = lx;
        curY = ly;
        velX = 0;
        velY = 0;
      }
      targetX = lx;
      targetY = ly;
      revealLayer.style.opacity = '1';
      if (dotCursor && !isTouchOnly) dotCursor.style.opacity = '1';
      applyMask(curX, curY);
      kickLoop();
    }

    function endHover() {
      rect = null;
      isHovered = false;
      targetX = -1000;
      targetY = -1000;
      curX = -1000;
      curY = -1000;
      velX = 0;
      velY = 0;
      revealLayer.style.opacity = '0';
      if (baseLayer) {
        baseLayer.style.webkitMaskImage = '';
        baseLayer.style.maskImage = '';
      }
      if (dotCursor) dotCursor.style.opacity = '0';
    }

    stage.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      startHover(e.clientX, e.clientY);
    });

    stage.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      if (!isHovered) {
        startHover(e.clientX, e.clientY);
        return;
      }
      const box = rect || (rect = stage.getBoundingClientRect());
      targetX = e.clientX - box.left;
      targetY = e.clientY - box.top;
      kickLoop();
    });

    stage.addEventListener('pointerleave', () => {
      endHover();
    });

    // Touch support so mobile users can also drag across portrait to reveal Spiderman
    stage.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      if (t) startHover(t.clientX, t.clientY);
    }, { passive: true });

    stage.addEventListener('touchmove', (e) => {
      const t = e.touches[0];
      if (!t) return;
      const box = rect || (rect = stage.getBoundingClientRect());
      targetX = t.clientX - box.left;
      targetY = t.clientY - box.top;
      kickLoop();
    }, { passive: true });

    stage.addEventListener('touchend', () => {
      setTimeout(() => {
        if (!isHovered) return;
        endHover();
      }, 650);
    }, { passive: true });

    // One-time hint trigger when #About portrait enters viewport
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          if (!hintShown && !hintTimerStarted && !isHovered && hintLayer) {
            hintTimerStarted = true;
            hintLayer.classList.add('animate-spiderman-hint');
            hintLayer.addEventListener('animationend', () => {
              hintShown = true;
              hintLayer.classList.remove('animate-spiderman-hint');
            }, { once: true });
          }
        } else {
          endHover();
        }
      }, { threshold: 0.2 });

      io.observe(aboutRoot || stage);
    }
  });
})();

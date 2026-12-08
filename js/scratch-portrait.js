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
    let isTouchActive = false;
    let hintShown = false;
    let hintTimerStarted = false;
    let rect = null;
    let touchEndTimer = 0;
    let fadeCleanupTimer = 0;

    // Spring state (~stiffness 420 on desktop, snappier 620 on touch)
    let curX = -1000;
    let curY = -1000;
    let targetX = -1000;
    let targetY = -1000;
    let lastMaskX = -9999;
    let lastMaskY = -9999;
    let velX = 0;
    let velY = 0;
    let rafId = 0;
    let lastTs = performance.now();

    function getRadius() {
      const w = rect ? rect.width : stage.clientWidth;
      return w && w < 380 ? 96 : 115;
    }

    function applyMask(x, y, force) {
      if (!force && Math.abs(x - lastMaskX) < 0.35 && Math.abs(y - lastMaskY) < 0.35) {
        return;
      }
      lastMaskX = x;
      lastMaskY = y;

      const r = getRadius();
      const fx = x.toFixed(1);
      const fy = y.toFixed(1);
      const revealMask = `radial-gradient(circle ${r}px at ${fx}px ${fy}px, black 58%, transparent 100%)`;
      revealLayer.style.webkitMaskImage = revealMask;
      revealLayer.style.maskImage = revealMask;

      if (baseLayer) {
        if (isHovered && x > -500) {
          const inverseMask = `radial-gradient(circle ${r}px at ${fx}px ${fy}px, transparent 58%, black 100%)`;
          baseLayer.style.webkitMaskImage = inverseMask;
          baseLayer.style.maskImage = inverseMask;
        } else {
          baseLayer.style.webkitMaskImage = '';
          baseLayer.style.maskImage = '';
        }
      }
      if (dotCursor && !isTouchOnly && !isTouchActive && isHovered) {
        dotCursor.style.transform = `translate3d(${fx}px, ${fy}px, 0)`;
      }
    }

    function stepSpring(now) {
      rafId = 0;
      const dt = Math.min((now - lastTs) / 1000, 0.032);
      lastTs = now;

      // Damped spring integration (snappier on touch to keep spotlight glued to finger)
      const stiffness = isTouchActive ? 620 : 420;
      const damping = isTouchActive ? 46 : 32;
      const ax = -stiffness * (curX - targetX) - damping * velX;
      const ay = -stiffness * (curY - targetY) - damping * velY;
      velX += ax * dt;
      velY += ay * dt;
      curX += velX * dt;
      curY += velY * dt;

      applyMask(curX, curY, false);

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
        applyMask(curX, curY, false);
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

    function startHover(clientX, clientY, fromTouch) {
      if (touchEndTimer) {
        clearTimeout(touchEndTimer);
        touchEndTimer = 0;
      }
      if (fadeCleanupTimer) {
        clearTimeout(fadeCleanupTimer);
        fadeCleanupTimer = 0;
      }

      rect = stage.getBoundingClientRect();
      isHovered = true;
      isTouchActive = !!fromTouch;
      hintShown = true;
      if (hintLayer) hintLayer.classList.remove('animate-spiderman-hint');

      const lx = Math.max(0, Math.min(rect.width, clientX - rect.left));
      const ly = Math.max(0, Math.min(rect.height, clientY - rect.top));
      if (curX < -500 || fromTouch) {
        curX = lx;
        curY = ly;
        velX = 0;
        velY = 0;
      }
      targetX = lx;
      targetY = ly;
      revealLayer.style.opacity = '1';
      if (dotCursor && !isTouchOnly && !fromTouch) dotCursor.style.opacity = '1';
      applyMask(curX, curY, true);
      kickLoop();
    }

    function endHover() {
      if (touchEndTimer) {
        clearTimeout(touchEndTimer);
        touchEndTimer = 0;
      }
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      rect = null;
      isHovered = false;
      isTouchActive = false;
      velX = 0;
      velY = 0;
      revealLayer.style.opacity = '0';
      if (dotCursor) dotCursor.style.opacity = '0';

      if (fadeCleanupTimer) clearTimeout(fadeCleanupTimer);
      fadeCleanupTimer = setTimeout(() => {
        fadeCleanupTimer = 0;
        if (isHovered) return;
        targetX = -1000;
        targetY = -1000;
        curX = -1000;
        curY = -1000;
        lastMaskX = -9999;
        lastMaskY = -9999;
        if (baseLayer) {
          baseLayer.style.webkitMaskImage = '';
          baseLayer.style.maskImage = '';
        }
      }, 250);
    }

    stage.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      startHover(e.clientX, e.clientY, false);
    });

    stage.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      if (!isHovered) {
        startHover(e.clientX, e.clientY, false);
        return;
      }
      const box = rect || (rect = stage.getBoundingClientRect());
      targetX = e.clientX - box.left;
      targetY = e.clientY - box.top;
      kickLoop();
    });

    stage.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      endHover();
    });

    // Dedicated smooth touch handling on mobile (prevents scroll hijack & rubbery lag)
    stage.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      if (!t) return;
      startHover(t.clientX, t.clientY, true);
    }, { passive: true });

    stage.addEventListener('touchmove', (e) => {
      const t = e.touches[0];
      if (!t) return;
      if (e.cancelable) e.preventDefault();
      if (!isHovered) {
        startHover(t.clientX, t.clientY, true);
        return;
      }
      const box = rect || (rect = stage.getBoundingClientRect());
      targetX = Math.max(0, Math.min(box.width, t.clientX - box.left));
      targetY = Math.max(0, Math.min(box.height, t.clientY - box.top));
      kickLoop();
    }, { passive: false });

    function scheduleTouchEnd() {
      if (touchEndTimer) clearTimeout(touchEndTimer);
      touchEndTimer = setTimeout(() => {
        touchEndTimer = 0;
        if (!isHovered) return;
        endHover();
      }, 550);
    }

    stage.addEventListener('touchend', scheduleTouchEnd, { passive: true });
    stage.addEventListener('touchcancel', endHover, { passive: true });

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

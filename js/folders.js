/**
 * 3D Interactive Glass Folders (.gf-root)
 * Matches the reference portfolio's SVG-masked glass folders:
 * - Viewport-triggered assembly animation (data-entered="true") with stagger delay
 * - Pointer-tracked 3D tilt (--gf-px / --gf-py) & specular glare highlight
 * - Hinge glass front opening with 4 staggered fanned project/certificate sheets
 * - Dropdown action menu (...) + click sheet / menu action to jump to Portfolio tab
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const folders = Array.from(document.querySelectorAll('.gf-root'));
    if (!folders.length) return;

    function navigateToPortfolioTab(tabIndex) {
      if (typeof tabIndex === 'number') {
        window.dispatchEvent(new CustomEvent('changeTab', { detail: { tabIndex } }));
      }
      const target = document.getElementById('Portofolio');
      if (!target) return;
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY);
      window.scrollTo({ top, behavior: 'smooth' });
    }

    folders.forEach((root) => {
      const hitBtn = root.querySelector('.gf-hit');
      const moreBtn = root.querySelector('.gf-key--more');
      const menu = root.querySelector('.gf-menu');
      const filesWrap = root.querySelector('.gf-files');
      const toggleMenuItem = root.querySelector('[data-gf-toggle]');
      const exploreMenuItem = root.querySelector('[data-gf-explore]');
      const sheets = Array.from(root.querySelectorAll('.gf-sheet'));
      const tabIndex = parseInt(root.dataset.tabIndex || '0', 10);
      const appearDelay = parseInt(root.dataset.appearDelay || '0', 10);

      let isOpen = false;
      let menuOpen = false;
      let box = null;
      let px = 0;
      let py = 0;
      let rafId = 0;

      function syncOpenState(nextOpen) {
        isOpen = nextOpen;
        if (isOpen) {
          root.setAttribute('data-open', 'true');
        } else {
          root.removeAttribute('data-open');
        }
        if (hitBtn) {
          hitBtn.setAttribute('aria-expanded', String(isOpen));
        }
        if (filesWrap) {
          if (isOpen) filesWrap.removeAttribute('inert');
          else filesWrap.setAttribute('inert', '');
        }
        if (toggleMenuItem) {
          toggleMenuItem.textContent = isOpen ? 'Close folder' : 'Open folder';
        }
      }

      function syncMenuState(nextMenuOpen) {
        menuOpen = nextMenuOpen;
        if (menu) {
          if (menuOpen) menu.setAttribute('data-open', 'true');
          else menu.removeAttribute('data-open');
        }
        if (moreBtn) {
          moreBtn.setAttribute('aria-expanded', String(menuOpen));
        }
      }

      function applyPointerVars() {
        rafId = 0;
        root.style.setProperty('--gf-px', px.toFixed(3));
        root.style.setProperty('--gf-py', py.toFixed(3));
      }

      root.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        box = root.getBoundingClientRect();
      }, { passive: true });

      root.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const rect = box || (box = root.getBoundingClientRect());
        if (!rect.width || !rect.height) return;
        px = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        py = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        if (!rafId) rafId = requestAnimationFrame(applyPointerVars);
      }, { passive: true });

      root.addEventListener('pointerleave', () => {
        box = null;
        px = 0;
        py = 0;
        if (!rafId) rafId = requestAnimationFrame(applyPointerVars);
      }, { passive: true });

      if (hitBtn) {
        hitBtn.addEventListener('click', () => {
          syncMenuState(false);
          syncOpenState(!isOpen);
        });
      }

      if (moreBtn) {
        moreBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          syncMenuState(!menuOpen);
        });
      }

      if (toggleMenuItem) {
        toggleMenuItem.addEventListener('click', () => {
          syncMenuState(false);
          syncOpenState(!isOpen);
        });
      }

      if (exploreMenuItem) {
        exploreMenuItem.addEventListener('click', () => {
          syncMenuState(false);
          navigateToPortfolioTab(tabIndex);
        });
      }

      sheets.forEach((sheet) => {
        sheet.addEventListener('click', (e) => {
          e.stopPropagation();
          navigateToPortfolioTab(tabIndex);
        });
      });

      document.addEventListener('pointerdown', (e) => {
        if (menuOpen && menu && !menu.contains(e.target) && !moreBtn.contains(e.target)) {
          syncMenuState(false);
        }
        if (isOpen && !menuOpen && !root.contains(e.target)) {
          syncOpenState(false);
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (menuOpen) {
          syncMenuState(false);
          if (moreBtn) moreBtn.focus();
        } else if (isOpen) {
          syncOpenState(false);
          if (hitBtn) hitBtn.focus();
        }
      });

      // Entrance self-assembly animation when scrolled into viewport
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            io.disconnect();
            window.setTimeout(() => {
              root.setAttribute('data-entered', 'true');
            }, appearDelay);
          }
        }, { threshold: 0.12 });
        io.observe(root);
      } else {
        root.setAttribute('data-entered', 'true');
      }

      syncOpenState(false);
    });
  });
})();

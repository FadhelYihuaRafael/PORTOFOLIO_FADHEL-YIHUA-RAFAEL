/**
 * Main Portfolio Controller (Navigation, Spotlight Timelines, Scroll Reveals, Modals, Forms)
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    if (typeof lucide !== 'undefined') lucide.createIcons();

    /* ----------------------------------------------------
       1. Top Island Navigation & Theme Toggle
    ---------------------------------------------------- */
    const navIsland = document.getElementById('nav-island');
    const navLinks = Array.from(document.querySelectorAll('.nav-item-link'));

    let currentActiveId = 'Home';
    let manualLock = false;
    let manualTimer = 0;

    function positionNavIndicator(sectionId) {
      const targetLink = navLinks.find((a) => a.getAttribute('href') === '#' + sectionId) || navLinks[0];
      if (!targetLink || !navIsland) return;

      navLinks.forEach((a) => a.classList.toggle('active', a === targetLink));
    }

    navLinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        if (!href || !href.startsWith('#')) return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();

        const nextId = href.slice(1);
        manualLock = true;
        clearTimeout(manualTimer);
        if (currentActiveId !== nextId) {
          currentActiveId = nextId;
          positionNavIndicator(nextId);
        }

        const offset = href === '#Portofolio' || href === '#Home' ? 0 : 60;
        const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
        window.scrollTo({ top, behavior: 'smooth' });

        manualTimer = setTimeout(() => {
          manualLock = false;
        }, 1000);
      });
    });

    const portalSection = document.getElementById('Portofolio');
    const portalGallery = document.getElementById('Portofolio-Gallery');
    const trackedIds = ['Home', 'About', 'Portofolio', 'Contact'];
    let scrollSpyRaf = 0;

    function updateNavOnScroll() {
      scrollSpyRaf = 0;

      // Light/dark frosted glass transition
      let isLight = false;
      if (portalGallery) {
        const galRect = portalGallery.getBoundingClientRect();
        const gpProgress = portalSection ? parseFloat(portalSection.dataset.gpProgress || '0') : 0;
        isLight = gpProgress >= 0.72 || galRect.top <= 120;
      }
      if (navIsland) {
        navIsland.classList.toggle('is-light', isLight);
      }

      if (manualLock) return;

      const triggerY = 0.38 * window.innerHeight;
      let resolvedId = trackedIds[0];
      for (const id of trackedIds) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= triggerY) {
          resolvedId = id;
        }
      }

      if (resolvedId !== currentActiveId) {
        currentActiveId = resolvedId;
        positionNavIndicator(resolvedId);
      }
    }

    window.addEventListener('scroll', () => {
      if (!scrollSpyRaf) scrollSpyRaf = requestAnimationFrame(updateNavOnScroll);
    }, { passive: true });

    window.addEventListener('resize', () => {
      positionNavIndicator(currentActiveId);
      updateNavOnScroll();
    }, { passive: true });

    requestAnimationFrame(() => {
      positionNavIndicator(currentActiveId);
      updateNavOnScroll();
    });

    /* ----------------------------------------------------
       2. Education & Experience Spotlight Timelines
    ---------------------------------------------------- */
    function initSpotlightTimeline(containerSelector) {
      const wrap = document.querySelector(containerSelector);
      if (!wrap) return;
      const items = Array.from(wrap.querySelectorAll('.tl-item'));
      if (!items.length) return;

      const setActive = (activeIdx) => {
        items.forEach((item, idx) => {
          item.classList.toggle('is-active', idx === activeIdx);
        });
      };

      setActive(0);

      items.forEach((item, idx) => {
        item.addEventListener('mouseenter', () => setActive(idx));
        item.addEventListener('click', () => setActive(idx));
      });

      wrap.addEventListener('mouseleave', () => setActive(0));
    }

    initSpotlightTimeline('#edu-timeline');
    initSpotlightTimeline('#exp-timeline');

    const expScrollList = document.getElementById('exp-scroll-container');
    const expScrollBtn = document.getElementById('exp-scroll-btn');
    const expScrollFooter = expScrollBtn ? expScrollBtn.closest('.exp-scroll-footer') : null;
    if (expScrollList && expScrollBtn) {
      const syncExpScrollFooter = () => {
        if (!expScrollFooter) return;
        const canScroll = expScrollList.scrollHeight > expScrollList.clientHeight + 8;
        expScrollFooter.style.display = canScroll ? '' : 'none';
      };
      syncExpScrollFooter();
      window.addEventListener('resize', syncExpScrollFooter);
      expScrollBtn.addEventListener('click', () => {
        const atBottom = expScrollList.scrollTop + expScrollList.clientHeight >= expScrollList.scrollHeight - 24;
        expScrollList.scrollTo({
          top: atBottom ? 0 : expScrollList.scrollTop + 110,
          behavior: 'smooth'
        });
      });
    }

    /* ----------------------------------------------------
       3. Scroll Reveals + Contact Fade-Up Transition
    ---------------------------------------------------- */
    const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
    if (revealEls.length && 'IntersectionObserver' in window) {
      const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -40px 0px', threshold: 0.08 });

      revealEls.forEach((el) => revealObserver.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add('is-revealed'));
    }

    const contactSection = document.getElementById('Contact');
    const contactInner = document.getElementById('contact-motion-wrap');
    if (contactSection && contactInner && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let contactRaf = 0;
      const updateContactMotion = () => {
        contactRaf = 0;
        const rect = contactSection.getBoundingClientRect();
        const vh = window.innerHeight;
        // Map top from 92% of vh -> 35% of vh
        const p = Math.min(1, Math.max(0, (vh * 0.92 - rect.top) / (vh * 0.57)));
        const opacity = p < 0.75 ? 0.15 + (0.85 * p) / 0.75 : 1;
        const translateY = 32 * (1 - p);
        contactInner.style.opacity = opacity.toFixed(3);
        contactInner.style.transform = `translate3d(0, ${translateY.toFixed(1)}px, 0)`;
      };

      window.addEventListener('scroll', () => {
        if (!contactRaf) contactRaf = requestAnimationFrame(updateContactMotion);
      }, { passive: true });
      updateContactMotion();
    }

    /* ----------------------------------------------------
       4. Certificate Lightbox & Project Detail Modal
    ---------------------------------------------------- */
    const certModal = document.getElementById('cert-modal');
    const certModalImg = document.getElementById('cert-modal-img');
    const certModalClose = document.getElementById('cert-modal-close');

    window.__openLightbox = function (src) {
      if (!certModal || !certModalImg) return;
      certModalImg.src = src;
      certModal.classList.add('active');
      document.body.style.overflow = 'hidden';
    };

    function closeLightbox() {
      if (!certModal) return;
      certModal.classList.remove('active');
      document.body.style.overflow = '';
    }

    if (certModalClose) certModalClose.addEventListener('click', closeLightbox);
    if (certModal) {
      certModal.addEventListener('click', (e) => {
        if (e.target === certModal) closeLightbox();
      });
    }

    const projModal = document.getElementById('proj-modal');
    const projModalClose = document.getElementById('proj-modal-close');
    const pmImg = document.getElementById('pm-img');
    const pmTitle = document.getElementById('pm-title');
    const pmDesc = document.getElementById('pm-desc');
    const pmTags = document.getElementById('pm-tags');
    const pmLink = document.getElementById('pm-link');

    window.__openProjectModal = function (proj) {
      if (!projModal) return;
      if (pmImg) pmImg.src = proj.img || '';
      if (pmTitle) pmTitle.textContent = proj.title || '';
      if (pmDesc) pmDesc.textContent = proj.description || '';
      if (pmTags) {
        pmTags.innerHTML = (proj.tags || [])
          .map((t) => `<span class="px-3 py-1 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700">${t}</span>`)
          .join('');
      }
      if (pmLink) {
        if (proj.link) {
          pmLink.href = proj.link;
          const labelSpan = pmLink.querySelector('span');
          if (labelSpan) {
            labelSpan.textContent = proj.link.includes('github.com') ? 'View on GitHub' : 'Visit Website';
          }
          pmLink.style.display = 'inline-flex';
        } else {
          pmLink.style.display = 'none';
        }
      }
      projModal.classList.add('active');
      document.body.style.overflow = 'hidden';
    };

    function closeProjectModal() {
      if (!projModal) return;
      projModal.classList.remove('active');
      document.body.style.overflow = '';
    }

    if (projModalClose) projModalClose.addEventListener('click', closeProjectModal);
    if (projModal) {
      projModal.addEventListener('click', (e) => {
        if (e.target === projModal) closeProjectModal();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeLightbox();
        closeProjectModal();
      }
    });

    /* ----------------------------------------------------
       5. Toast Notification, Contact Form & Live Comments
    ---------------------------------------------------- */
    function showToast(msg) {
      let toast = document.getElementById('app-toast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'app-toast';
        toast.className = 'app-toast';
        document.body.appendChild(toast);
      }
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toast.__timer);
      toast.__timer = setTimeout(() => toast.classList.remove('show'), 3200);
    }

    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
      const WHATSAPP_NUMBER = '6285716208964';
      contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const data = new FormData(contactForm);
        const name = String(data.get('name') || '').trim();
        const email = String(data.get('email') || '').trim();
        const message = String(data.get('message') || '').trim();
        if (!name || !email || !message) return;

        const text = `Halo Fadhel, saya ${name} (${email}).\n\nPesan:\n${message}`;
        const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
        const win = window.open(waUrl, '_blank', 'noopener,noreferrer');
        if (!win) {
          window.location.assign(waUrl);
        }

        showToast('Mengarahkan pesan ke WhatsApp...');
        contactForm.reset();
      });
    }

    const commentForm = document.getElementById('comment-form');
    const commentsList = document.getElementById('comments-list');
    const commentCountEl = document.getElementById('comment-count');
    let commentCount = 87;

    function escapeHtml(str) {
      return String(str).replace(/[&<>"']/g, (m) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[m]));
    }

    const photoInput = document.getElementById('cm-photo');
    const photoStatus = document.getElementById('cm-photo-status');
    let pendingAvatarUrl = '';

    if (photoInput) {
      photoInput.addEventListener('change', () => {
        const file = photoInput.files && photoInput.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
          showToast('File size must be less than 5MB.');
          photoInput.value = '';
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          pendingAvatarUrl = String(reader.result || '');
          if (photoStatus) photoStatus.textContent = file.name;
        };
        reader.readAsDataURL(file);
      });
    }

    if (commentForm && commentsList) {
      commentForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const nameEl = document.getElementById('cm-name');
        const msgEl = document.getElementById('cm-msg');
        const name = nameEl ? nameEl.value.trim() : '';
        const msg = msgEl ? msgEl.value.trim() : '';
        if (!name || !msg) return;

        const row = document.createElement('div');
        row.className = 'comment-row';
        row.innerHTML = `
          <div class="comment-row-flex">
            ${pendingAvatarUrl
              ? `<img src="${pendingAvatarUrl}" alt="${escapeHtml(name)}" class="comment-avatar" />`
              : `<div class="comment-avatar-icon"><i data-lucide="user" class="w-5 h-5"></i></div>`}
            <div class="flex-grow min-w-0">
              <div class="comment-meta-bar">
                <h4>${escapeHtml(name)}</h4>
                <span class="comment-date">Just now</span>
              </div>
              <p class="comment-body">${escapeHtml(msg)}</p>
            </div>
          </div>
        `;

        const pinnedRow = commentsList.querySelector('[data-pinned-comment]');
        if (pinnedRow && pinnedRow.nextSibling) {
          commentsList.insertBefore(row, pinnedRow.nextSibling);
        } else {
          commentsList.prepend(row);
        }

        commentCount += 1;
        if (commentCountEl) commentCountEl.textContent = `(${commentCount})`;
        if (typeof lucide !== 'undefined') lucide.createIcons();

        pendingAvatarUrl = '';
        if (photoStatus) photoStatus.textContent = 'Choose Profile Photo';
        commentForm.reset();
        showToast('Komentar berhasil diposting!');
      });
    }
  });
})();

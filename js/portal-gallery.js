/**                 #
 * Giant "PORTOFOLIO" Zoom-Through Portal + Sticky Horizontal Carousel
 * Matches the reference implementation (assets_KBaaddEt.js):
 * - Measures largest inscribed circle inside each glyph (focusing on 'O' by default)
 * - Uses SVG <clipPath><text>PORTOFOLIO</text></clipPath> punching into #fafafa white field
 * - Exponential scale zoom & -4deg subtle roll on scroll (0 -> 78%), revealing light gallery at 78% -> 92%
 * - Sticky horizontal gallery scroll-linked track + segmented tabs + blue arrow controls
 */
(function () {
  'use strict';

  const PORTFOLIO_DATA = {
    projects: [
      {
        id: 1,
        title: 'Undangan Pernikahan Digital',
        description: 'Aplikasi web undangan pernikahan interaktif berbasis Next.js dan Tailwind CSS lengkap dengan sapaan tamu personal, animasi confetti, audio latar, dan navigasi responsif.',
        link: 'https://projekpernikahanfadel.vercel.app',
        img: 'assets/projects/proj-undangan.jpg',
        tags: ['Next.js', 'TypeScript', 'Tailwind CSS']
      },
      {
        id: 2,
        title: 'Kasir Warkop POS',
        description: 'Aplikasi Point of Sale (POS) fullstack dengan React 19, Tailwind CSS v4, dan Express.js dilengkapi manajemen shift, pembayaran Tunai & QRIS, peringatan stok menipis, serta dashboard owner.',
        link: 'https://github.com/FadhelYihuaRafael/KASIR-WARKOP',
        img: 'assets/projects/proj-kasir-warkop.jpg',
        tags: ['React 19', 'Express.js', 'Tailwind v4']
      },
      {
        id: 3,
        title: 'FreshClean Laundry Bot',
        description: 'Bot Telegram pelanggan dan admin berbasis Python untuk pemesanan antar-jemput laundry, pelacakan status cucian real-time, ekspor Excel OpenPyXL, serta asisten CS pintar Gemini AI.',
        link: 'https://github.com/FadhelYihuaRafael/bot-laundry-telegram',
        img: 'assets/projects/proj-laundry-bot.jpg',
        tags: ['Python', 'Telegram Bot', 'Gemini AI']
      },
      {
        id: 4,
        title: 'BookSales REST API',
        description: 'Backend REST API penjualan buku berbasis Laravel 12 dan PHP 8.2 dengan autentikasi Laravel Sanctum, kontrol akses peran Admin/Customer, serta Postman collection pengujian middleware.',
        link: 'https://github.com/FadhelYihuaRafael/booksales-api-laravel',
        img: 'assets/projects/proj-booksales-api.jpg',
        tags: ['Laravel 12', 'PHP 8.2', 'Sanctum API']
      },
      {
        id: 5,
        title: 'Sugih Fishing Web',
        description: 'Landing page toko perlengkapan pancing Sugih Fishing yang menampilkan katalog produk kelas predator, sorotan keunggulan layanan, statistik pelanggan, dan integrasi order WhatsApp.',
        link: 'https://halaman-web-pancing.vercel.app',
        img: 'assets/projects/proj-pancing.jpg',
        tags: ['HTML5', 'CSS3', 'JavaScript']
      },
      {
        id: 6,
        title: 'Sistem Hitung HPP',
        description: 'Aplikasi web berbasis Java Jakarta EE 10 dan PostgreSQL (hitung_hpp) untuk manajemen supplier, stok bahan baku, resep menu, perhitungan HPP, serta kalkulasi margin penjualan.',
        link: 'https://github.com/FadhelYihuaRafael/Projek-PBO-akhir',
        img: 'assets/projects/proj-hitung-hpp.jpg',
        tags: ['Jakarta EE 10', 'PostgreSQL', 'Maven']
      }
    ],
    certificates: [
      { id: 1, img: 'assets/certificates/cert-fullstack-web.jpg', title: 'Full-Stack Web & Frontend Development' },
      { id: 2, img: 'assets/certificates/cert-backend-api.jpg', title: 'Backend Engineering & REST API' },
      { id: 3, img: 'assets/certificates/cert-python-ai.jpg', title: 'Python Automation & AI Bot Engineering' }
    ],
    awards: [
      { id: 1, img: 'assets/awards/award-creative-ui.jpg', title: 'Award of Excellence — Interactive Web & Motion UI' },
      { id: 2, img: 'assets/awards/award-fullstack-impact.jpg', title: 'Honor of Distinction — Full-Stack & Enterprise Systems' },
      { id: 3, img: 'assets/awards/award-ai-innovation.jpg', title: 'Innovation Award — Applied AI & Smart Automation' }
    ]
  };

  function clamp(v, min = 0, max = 1) {
    return Math.min(max, Math.max(min, v));
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }

  // Largest square / inscribed circle inside rendered glyph bitmap
  function findGlyphTarget(ctx, charStr, fontStr) {
    try {
      const cvs = ctx.canvas;
      ctx.font = fontStr;
      const m = ctx.measureText(charStr);
      const pad = 8;
      const left = Math.ceil(m.actualBoundingBoxLeft || 0);
      const ascent = Math.ceil(m.actualBoundingBoxAscent || 80);
      cvs.width = Math.max(1, Math.ceil((m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || m.width || 60)) + 2 * pad);
      cvs.height = Math.max(1, Math.ceil((m.actualBoundingBoxAscent || 80) + (m.actualBoundingBoxDescent || 20)) + 2 * pad);
      ctx.font = fontStr;
      ctx.fontKerning = 'none';
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      ctx.fillText(charStr, pad + left, pad + ascent);

      const { width: w, height: h } = cvs;
      const data = ctx.getImageData(0, 0, w, h).data;
      const dp = new Uint16Array(w + 1);
      let best = 0;
      let bestX = 0;
      let bestY = 0;

      for (let y = 0; y < h; y++) {
        let diag = 0;
        for (let x = 0; x < w; x++) {
          const prev = dp[x + 1];
          dp[x + 1] = data[4 * (y * w + x) + 3] > 245
            ? Math.min(prev, dp[x], diag) + 1
            : 0;
          diag = prev;
          if (dp[x + 1] > best) {
            best = dp[x + 1];
            bestX = x;
            bestY = y;
          }
        }
      }

      if (best < 3) return null;
      return {
        x: (bestX + 1 - best / 2 - pad - left) / 3,
        y: (bestY + 1 - best / 2 - pad - ascent) / 3,
        radius: (best / 2 - 1) / 3
      };
    } catch {
      return null;
    }
  }

  function initPortalSection() {
    const section = document.getElementById('Portofolio');
    if (!section) return;

    const pinEl = section.querySelector('[data-gp-pin]');
    const svgEl = section.querySelector('[data-gp-art]');
    const clipEl = section.querySelector('clipPath');
    const glyphEl = section.querySelector('[data-gp-glyph]');
    const fieldRect = section.querySelector('[data-gp-field-rect]');
    const choicesWrap = section.querySelector('[data-gp-choices]');
    if (!pinEl || !svgEl || !clipEl || !glyphEl || !fieldRect) return;

    const word = 'PORTOFOLIO';
    const scrollLength = parseFloat(section.style.getPropertyValue('--gp-length') || '1.7') || 1.7;
    const reducedMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    const offCtx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const fontFallback = '"Arial Black", "Arial", sans-serif';
    const letterBtns = choicesWrap ? Array.from(choicesWrap.querySelectorAll('button[data-gp-letter]')) : [];

    let vw = 1;
    let vh = 1;
    let scrollDistance = 1;
    let baseScale = 1;
    let targetScale = 1;
    let wordCenter = { x: 0, y: 0 };
    let wordBounds = { x: 0, y: 0, width: 1, height: 1 };
    let glyphTargets = [];
    let letterBoxes = [];
    let activeTarget = null;
    let choosing = false;
    let measuredGlyphs = false;
    let metricsValid = false;
    let needsMeasure = true;
    let rafId = 0;

    function selectGlyph(target) {
      activeTarget = target;
      targetScale = target
        ? Math.max(baseScale, Math.hypot(vw, vh) / (1.35 * target.radius))
        : baseScale;

      section.dataset.gpFocus = target ? word.charAt(target.index) : '';
      section.dataset.gpFocusIndex = String(target ? target.index : -1);

      letterBtns.forEach((btn) => {
        const idx = Number(btn.dataset.gpLetter);
        const match = target && target.index === idx;
        btn.disabled = !glyphTargets.some((g) => g.index === idx);
        btn.setAttribute('aria-checked', String(Boolean(match)));
        btn.tabIndex = match ? 0 : -1;
      });
    }

    function measurePortal() {
      if (!section.clientWidth) return;
      vw = Math.max(1, pinEl.clientWidth);
      const vpMeasurer = section.querySelector('[data-gp-viewport]');
      const vpH = vpMeasurer ? vpMeasurer.offsetHeight : window.innerHeight;
      vh = reducedMedia.matches ? Math.min(0.75 * vpH, 480) : vpH;
      vh = Math.max(1, vh);

      section.style.setProperty('--gp-height', vh + 'px');
      scrollDistance = Math.max(1, vh * scrollLength);
      svgEl.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
      fieldRect.setAttribute('width', String(vw));
      fieldRect.setAttribute('height', String(vh));

      if (!measuredGlyphs && offCtx) {
        const cs = getComputedStyle(glyphEl);
        const fam = cs.fontFamily || fontFallback;
        const wt = cs.fontWeight || '900';
        const fontLarge = `${wt} 300px ${fam}`;
        offCtx.font = `${wt} 100px ${fam}`;
        offCtx.fontKerning = 'none';

        const whole = offCtx.measureText(word);
        const xOffsets = Array.from({ length: word.length }, (_, i) => offCtx.measureText(word.slice(0, i)).width);
        const totalW = (whole.actualBoundingBoxLeft || 0) + (whole.actualBoundingBoxRight || whole.width || 0);
        const totalH = (whole.actualBoundingBoxAscent || 75) + (whole.actualBoundingBoxDescent || 20);

        if (totalW && totalH) {
          wordBounds = {
            x: -(whole.actualBoundingBoxLeft || 0),
            y: -(whole.actualBoundingBoxAscent || 75),
            width: totalW,
            height: totalH
          };
          wordCenter = {
            x: wordBounds.x + wordBounds.width / 2,
            y: wordBounds.y + wordBounds.height / 2
          };

          glyphTargets = [];
          letterBoxes = [];
          for (let i = 0; i < word.length; i++) {
            const ch = word[i];
            offCtx.font = `${wt} 100px ${fam}`;
            const m = offCtx.measureText(ch);
            letterBoxes.push({
              index: i,
              x: xOffsets[i] - (m.actualBoundingBoxLeft || 0),
              y: -(m.actualBoundingBoxAscent || 75),
              width: (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || m.width || 50),
              height: (m.actualBoundingBoxAscent || 75) + (m.actualBoundingBoxDescent || 20)
            });
            const found = findGlyphTarget(offCtx, ch, fontLarge);
            if (found) {
              glyphTargets.push({ ...found, x: found.x + xOffsets[i], index: i });
            }
          }

          // Pick widest circular opening closest to center ('O')
          activeTarget = [...glyphTargets].sort((a, b) =>
            b.radius - a.radius || Math.abs(a.x - wordCenter.x) - Math.abs(b.x - wordCenter.x)
          )[0] || null;
          metricsValid = Boolean(activeTarget);
        }
        measuredGlyphs = true;
      }

      if (!metricsValid) return;

      const maxTextH = vh < 480 ? Math.min(0.38 * vh, Math.max(24, vh - 264)) : 0.38 * vh;
      baseScale = Math.max(0.1, Math.min((0.84 * vw) / wordBounds.width, maxTextH / wordBounds.height));
      selectGlyph(activeTarget);

      letterBtns.forEach((btn) => {
        const box = letterBoxes.find((b) => b.index === Number(btn.dataset.gpLetter));
        if (!box) return;
        btn.style.left = vw / 2 + (box.x - wordCenter.x) * baseScale + 'px';
        btn.style.top = 0.46 * vh + (box.y - wordCenter.y) * baseScale - Math.max(0, 44 - box.height * baseScale) / 2 + 'px';
        btn.style.width = Math.max(1, box.width * baseScale) + 'px';
        btn.style.height = Math.max(44, box.height * baseScale) + 'px';
      });

      section.dataset.gpReady = 'true';
      section.dataset.gpMotion = !reducedMedia.matches && activeTarget ? 'on' : 'off';
    }

    function computeProgress() {
      return clamp(-section.getBoundingClientRect().top / scrollDistance);
    }

    function applyPortalFrame(rawProgress) {
      const freeze = reducedMedia.matches || !activeTarget;
      const progress = freeze ? 0 : rawProgress;
      const u = clamp(progress / 0.78);
      const easeInOutCubic = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

      const scale = Math.exp(Math.log(baseScale) + Math.log(targetScale / baseScale) * easeInOutCubic);
      const panRatio = targetScale === baseScale
        ? 0
        : (1 / scale - 1 / baseScale) / (1 / targetScale - 1 / baseScale);

      const focalX = wordCenter.x + (activeTarget.x - wordCenter.x) * panRatio;
      const focalY = wordCenter.y + (activeTarget.y - wordCenter.y) * panRatio;
      const rollDeg = -4 * smoothstep(0.06, 0.5, u) * (1 - smoothstep(0.62, 0.92, u));

      const rad = (rollDeg * Math.PI) / 180;
      const tx = vw / 2 / scale;
      const ty = (0.46 * vh + 0.04 * vh * easeInOutCubic) / scale;

      clipEl.setAttribute('transform', `scale(${scale}) rotate(${rollDeg})`);
      glyphEl.setAttribute(
        'transform',
        `translate(${Math.cos(rad) * tx + Math.sin(rad) * ty - focalX} ${-Math.sin(rad) * tx + Math.cos(rad) * ty - focalY})`
      );

      if (u >= 1) {
        fieldRect.removeAttribute('clip-path');
        fieldRect.style.clipPath = 'none';
      } else {
        const clipUrl = `url(#${clipEl.id})`;
        fieldRect.setAttribute('clip-path', clipUrl);
        fieldRect.style.clipPath = clipUrl;
      }

      choosing = !freeze && progress < 0.04;
      section.dataset.gpChoosing = String(choosing);

      const reveal = freeze ? 1 : smoothstep(0.78, 0.92, progress);
      section.style.setProperty('--gp-caption', String(1 - smoothstep(0.01, 0.16, progress)));
      section.style.setProperty('--gp-reveal', String(reveal));
      section.style.setProperty('--gp-caption-hit', progress < 0.08 ? 'auto' : 'none');
      section.dataset.gpEntered = String(progress >= 0.88);
      section.dataset.gpProgress = progress.toFixed(5);

      // Pause the dark backdrop topo canvas once portal is nearly white
      if (window.__topoInstances && window.__topoInstances['topo-portal-dark']) {
        window.__topoInstances['topo-portal-dark'].setPaused(progress >= 0.84);
      }
    }

    function updateFrame() {
      rafId = 0;
      if (needsMeasure) {
        needsMeasure = false;
        measurePortal();
      }
      if (metricsValid) {
        applyPortalFrame(computeProgress());
      }
    }

    function queueUpdate() {
      if (!rafId) rafId = requestAnimationFrame(updateFrame);
    }

    if (choicesWrap) {
      choicesWrap.addEventListener('pointerover', (e) => {
        if (!choosing) return;
        const btn = e.target.closest('[data-gp-letter]');
        if (!btn) return;
        const next = glyphTargets.find((g) => g.index === Number(btn.dataset.gpLetter));
        if (next && next !== activeTarget) {
          selectGlyph(next);
          applyPortalFrame(computeProgress());
        }
      });
    }

    window.addEventListener('scroll', queueUpdate, { passive: true });
    window.addEventListener('resize', () => {
      needsMeasure = true;
      queueUpdate();
    }, { passive: true });

    measurePortal();
    if (metricsValid) applyPortalFrame(computeProgress());
  }

  function initHorizontalGallery() {
    const galleryRoot = document.getElementById('Portofolio-Gallery');
    const track = document.getElementById('portfolio-track');
    const tabBtns = Array.from(document.querySelectorAll('[data-portfolio-tab]'));
    const prevBtn = document.getElementById('proj-arrow-left');
    const nextBtn = document.getElementById('proj-arrow-right');

    if (!galleryRoot || !track) return;

    const TAB_KEYS = ['projects', 'certificates', 'awards'];
    let activeTab = 0;
    let maxScrollX = 0;
    let currentX = 0;
    let targetX = 0;
    let rafId = 0;

    function buildProjectCard(item) {
      const card = document.createElement('div');
      card.className = 'portfolio-card-slot transition-transform hover:-translate-y-1';
      card.innerHTML = `
        <article class="group flex flex-col justify-between rounded-2xl bg-white p-3.5 h-full soft-card-shadow">
          <div>
            <div class="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-zinc-100">
              <img src="${item.img}" alt="${item.title}" decoding="async" class="h-full w-full object-cover transition-transform group-hover:scale-105" />
            </div>
            <h3 class="mt-3 text-lg font-bold text-zinc-900 tracking-tight" style="font-family: var(--font-display)">${item.title}</h3>
            <p class="mt-1.5 text-xs text-zinc-600 line-clamp-2 leading-relaxed">${item.description}</p>
          </div>
          <div class="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
            <div class="flex flex-wrap gap-1.5">
              ${(item.tags || []).slice(0, 2).map((tag) => `<span class="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600">${tag}</span>`).join('')}
            </div>
            <button type="button" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#2c67ed] hover:bg-[#1d4ed8] transition-colors cursor-pointer" data-detail-id="${item.id}">
              Detail <span>→</span>
            </button>
          </div>
        </article>
      `;

      const detailBtn = card.querySelector('[data-detail-id]');
      if (detailBtn) {
        detailBtn.addEventListener('click', () => {
          if (typeof window.__openProjectModal === 'function') {
            window.__openProjectModal(item);
          }
        });
      }
      return card;
    }

    function buildCertCard(item) {
      const card = document.createElement('div');
      card.className = 'portfolio-card-slot flex flex-col justify-between rounded-2xl bg-white p-3.5 soft-card-shadow hover:-translate-y-1 transition-transform';
      card.innerHTML = `
        <div class="relative group cursor-pointer overflow-hidden rounded-xl bg-zinc-100 aspect-[4/3]">
          <img src="${item.img}" alt="${item.title || 'Certificate'}" loading="lazy" decoding="async" class="w-full h-full object-cover transition-transform group-hover:scale-105" />
          <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity z-[2] flex items-center justify-center">
            <div class="flex items-center gap-2 px-4 py-2 rounded-xl text-white font-semibold shadow-md transition-transform translate-y-2 group-hover:translate-y-0" style="background: #2c67ed; font-family: var(--font-display)">
              <i data-lucide="maximize-2" class="w-4 h-4"></i>
              <span class="text-sm">View Certificate</span>
            </div>
          </div>
        </div>
      `;
      card.addEventListener('click', () => {
        if (typeof window.__openLightbox === 'function') {
          window.__openLightbox(item.img);
        }
      });
      return card;
    }

    function measureTrack() {
      const sw = track.scrollWidth;
      const vw = window.innerWidth;
      const rightPad = vw >= 768 ? 0.1 * vw : 0.05 * vw;
      maxScrollX = Math.max(0, sw - vw + rightPad);

      galleryRoot.style.height = maxScrollX > 0
        ? `calc(100svh + ${Math.round(1.05 * maxScrollX)}px)`
        : 'calc(100svh + 320px)';

      if (prevBtn && nextBtn) {
        const showArrows = maxScrollX > 0;
        prevBtn.style.display = showArrows ? '' : 'none';
        nextBtn.style.display = showArrows ? '' : 'none';
      }
      computeTarget();
    }

    function renderTab(index) {
      activeTab = index;
      tabBtns.forEach((btn, i) => {
        const isActive = i === activeTab;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
      });

      const key = TAB_KEYS[activeTab] || 'projects';
      const items = PORTFOLIO_DATA[key] || [];
      track.innerHTML = '';

      items.forEach((item) => {
        track.appendChild(activeTab === 0 ? buildProjectCard(item) : buildCertCard(item));
      });

      if (typeof lucide !== 'undefined') lucide.createIcons();

      currentX = 0;
      targetX = 0;
      track.style.transform = 'translate3d(0px, 0, 0)';
      requestAnimationFrame(measureTrack);
    }

    function computeTarget() {
      if (maxScrollX <= 0) {
        targetX = 0;
        return;
      }
      const rect = galleryRoot.getBoundingClientRect();
      const totalScrollable = Math.max(1, galleryRoot.offsetHeight - window.innerHeight);
      const raw = clamp(-rect.top / totalScrollable);
      const p = clamp((raw - 0.04) / 0.92);
      targetX = -maxScrollX * p;
      kickLerp();
    }

    function stepLerp() {
      rafId = 0;
      const diff = targetX - currentX;
      if (Math.abs(diff) < 0.35) {
        currentX = targetX;
        track.style.transform = `translate3d(${currentX.toFixed(1)}px, 0, 0)`;
        return;
      }
      currentX += diff * 0.18;
      track.style.transform = `translate3d(${currentX.toFixed(1)}px, 0, 0)`;
      rafId = requestAnimationFrame(stepLerp);
    }

    function kickLerp() {
      if (!rafId) rafId = requestAnimationFrame(stepLerp);
    }

    function jumpToGalleryTop() {
      const top = Math.max(0, galleryRoot.getBoundingClientRect().top + window.scrollY);
      window.scrollTo({ top, behavior: 'instant' });
      currentX = 0;
      targetX = 0;
      track.style.transform = 'translate3d(0px, 0, 0)';
    }

    tabBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        renderTab(idx);
        jumpToGalleryTop();
      });
    });

    window.addEventListener('changeTab', (e) => {
      if (e.detail && typeof e.detail.tabIndex === 'number') {
        renderTab(e.detail.tabIndex);
      }
    });

    const scrollByCard = (dir) => {
      if (maxScrollX <= 0) return;
      const cardStep = window.innerWidth >= 768 ? 470 : 340;
      const totalVert = Math.round(1.15 * maxScrollX);
      const deltaY = (cardStep / maxScrollX) * totalVert;
      window.scrollBy({ top: dir * deltaY, behavior: 'smooth' });
    };

    if (prevBtn) prevBtn.addEventListener('click', () => scrollByCard(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => scrollByCard(1));

    const ro = new ResizeObserver(measureTrack);
    ro.observe(track);
    window.addEventListener('resize', measureTrack, { passive: true });
    window.addEventListener('scroll', computeTarget, { passive: true });

    renderTab(0);
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPortalSection();
    initHorizontalGallery();
  });
})();

(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Lightweight 3D-Projected Care-Network Particle Stream (#hero-canvas)
  const canvas = document.getElementById('hero-canvas');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;

    const particles = Array.from({ length: 78 }, (_, idx) => ({
      x: (((idx * 73) % 200) - 100) / 100,
      y: (((idx * 137) % 200) - 100) / 100,
      z: ((idx * 47) % 100) / 100,
      r: idx % 9 === 0 ? 18 + (idx % 7) * 3 : 2.5 + (idx % 4) * 1.4,
      isNode: idx % 9 === 0,
      speed: 0.0014 + (idx % 5) * 0.0004,
      phase: idx * 0.6
    }));

    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = rect.width || window.innerWidth;
      height = rect.height || window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      window.addEventListener('pointermove', (e) => {
        pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      });
    }

    function drawFrame(now) {
      smoothX += (pointerX - smoothX) * 0.05;
      smoothY += (pointerY - smoothY) * 0.05;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.56 + smoothX * 26;
      const cy = height * 0.5 + smoothY * 18;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReducedMotion) {
          p.z -= p.speed;
          if (p.z <= 0.04) p.z = 1;
        }
        const depth = 1 / (p.z + 0.18);
        const sx = cx + p.x * width * 0.36 * depth + Math.sin(now * 0.0005 + p.phase) * 8;
        const sy = cy + p.y * height * 0.34 * depth + Math.cos(now * 0.0004 + p.phase) * 6;
        const alpha = Math.max(0, Math.min(0.65, (1 - p.z) * 0.72));

        if (p.isNode) {
          const rad = Math.max(4, p.r * depth * 0.45);
          const grad = ctx.createRadialGradient(sx - rad * 0.25, sy - rad * 0.25, 1, sx, sy, rad);
          grad.addColorStop(0, `rgba(167, 243, 208, ${alpha * 0.55})`);
          grad.addColorStop(0.6, `rgba(13, 107, 93, ${alpha * 0.35})`);
          grad.addColorStop(1, 'rgba(0, 84, 72, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sx, sy, rad, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(184, 224, 212, ${alpha * 0.55})`;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(1, p.r * depth * 0.35), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReducedMotion) {
        requestAnimationFrame(drawFrame);
      }
    }

    requestAnimationFrame(drawFrame);
  }

  // 2. Scroll-Driven Hero Framing (Sera Lab hero-story pattern)
  const heroStory = document.querySelector('.hero-story');
  const heroFrame = document.querySelector('.hero-frame');
  if (heroStory && heroFrame && !prefersReducedMotion) {
    const mobileMq = window.matchMedia('(max-width: 960px)');
    function updateHeroFrame() {
      if (mobileMq.matches) {
        heroFrame.style.removeProperty('--frame-inset');
        heroFrame.style.removeProperty('--frame-radius');
        heroFrame.style.removeProperty('--hero-content-scale');
        return;
      }
      const rect = heroStory.getBoundingClientRect();
      const maxScroll = Math.max(1, heroStory.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -rect.top / maxScroll));
      const framing = progress > 0.35 ? Math.min(1, (progress - 0.35) / 0.65) : 0;
      const inset = framing * 20;
      const radius = framing * 22;
      const scale = 1 - framing * 0.03;
      heroFrame.style.setProperty('--frame-inset', `${inset.toFixed(1)}px`);
      heroFrame.style.setProperty('--frame-radius', `${radius.toFixed(1)}px`);
      heroFrame.style.setProperty('--hero-content-scale', scale.toFixed(4));
    }
    window.addEventListener('scroll', updateHeroFrame, { passive: true });
    window.addEventListener('resize', updateHeroFrame, { passive: true });
    updateHeroFrame();
  }

  // 3. Spectrum Analyzer Bars in Frosted Telemetry Card
  const spectrum = document.getElementById('sample-spectrum');
  if (spectrum) {
    for (let i = 0; i < 32; i++) {
      const bar = document.createElement('span');
      for (let k = 0; k < 4; k++) {
        const val = 0.22 + ((i * 47 + i * i * 13 + k * (i * 19 + 31)) % 79) / 100;
        bar.style.setProperty(`--bar-level-${k}`, val.toFixed(2));
      }
      bar.style.setProperty('--bar-duration', `${4.2 + ((i * 11) % 23) * 0.1}s`);
      bar.style.setProperty('--bar-delay', `${-i * 0.23}s`);
      if (i % 6 === 3) bar.classList.add('is-peak');
      spectrum.appendChild(bar);
    }
  }

  // 4. Line-by-Line Scroll Reveal for About Headline
  const clinicTitle = document.getElementById('clinic-title');
  if (clinicTitle && !prefersReducedMotion) {
    clinicTitle.classList.add('has-line-reveal');
    const titleObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) clinicTitle.classList.add('is-revealed');
        });
      },
      { threshold: 0.25 }
    );
    titleObserver.observe(clinicTitle);
  }

  // 5. Expandable Capabilities Catalog ("See all capabilities")
  const capExpandBtn = document.getElementById('cap-expand-btn');
  const capPreviews = Array.from(document.querySelectorAll('#cap-list .test-card-preview'));
  if (capExpandBtn && capPreviews.length) {
    const setExpanded = (expanded) => {
      capExpandBtn.setAttribute('aria-expanded', String(expanded));
      capExpandBtn.textContent = expanded ? 'Show fewer capabilities' : 'See all capabilities';
      capPreviews.forEach((card) => {
        card.inert = !expanded;
      });
    };
    setExpanded(false);
    capExpandBtn.addEventListener('click', () => {
      setExpanded(capExpandBtn.getAttribute('aria-expanded') !== 'true');
    });
  }

  // 6. Accessible Mobile Navigation Drawer (Subpages)
  const navToggle = document.getElementById('nav-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  if (navToggle && mobileNav) {
    navToggle.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.textContent = open ? 'Close' : 'Menu';
    });
  }

  // 7. Interactive Safety Path Toggle
  const safetyButtons = Array.from(document.querySelectorAll('[data-safety-mode]'));
  const safetyBox = document.getElementById('safety-path-box');
  const SAFETY_PATHS = {
    routine: {
      isAlert: false,
      badge: 'Community Care Path (Cleared by SafetyEngine)',
      title: 'Example: Elderly diabetic patient missed morning insulin refill',
      steps: [
        '1. Situation Engine extracts age, living alone status, and pharmacy distance from voice or text.',
        '2. SafetyEngine checks for cardiac, stroke, respiratory, or trauma red flags: none detected.',
        '3. MatchingService scores verified nearby responders across proximity (40%), skills (25%), availability (15%), language (10%), and reliability (10%).',
        '4. Assigned responder delivers the refill and completes a post-care follow-up check.'
      ]
    },
    emergency: {
      isAlert: true,
      badge: 'Emergency Override (108 Dispatch)',
      title: 'Example: Crushing chest pain radiating to left arm, or sudden facial droop',
      steps: [
        '1. Deterministic SafetyEngine detects acute cardiac, FAST stroke, respiratory, or major trauma keywords.',
        '2. Volunteer matching is bypassed immediately so untrained neighbors are never assigned to acute emergencies.',
        '3. System escalates directly to 108 emergency ambulance dispatch with GPS coordinates and SOS alert.',
        '4. Registered family caregivers and the nearest ASHA hub are notified simultaneously.'
      ]
    }
  };

  function renderSafetyPath(mode) {
    if (!safetyBox) return;
    const data = SAFETY_PATHS[mode] || SAFETY_PATHS.routine;
    safetyButtons.forEach((btn) => {
      const active = btn.getAttribute('data-safety-mode') === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    safetyBox.className = 'safety-box' + (data.isAlert ? ' safety-box--alert' : '');
    safetyBox.replaceChildren();

    const badge = document.createElement('span');
    badge.className = 'safety-box__badge';
    badge.textContent = data.badge;

    const heading = document.createElement('h3');
    heading.textContent = data.title;

    const list = document.createElement('ul');
    data.steps.forEach((stepText) => {
      const li = document.createElement('li');
      li.textContent = stepText;
      list.appendChild(li);
    });
    safetyBox.append(badge, heading, list);
  }

  if (safetyButtons.length && safetyBox) {
    safetyButtons.forEach((btn) => {
      btn.addEventListener('click', () => renderSafetyPath(btn.getAttribute('data-safety-mode')));
    });
    renderSafetyPath('routine');
  }

  // 8. Achievements Data Renderer & Photo Lightbox
  const achievementsContainer = document.getElementById('achievements-list');
  const lightbox = document.getElementById('photo-lightbox');
  const lightboxImg = document.getElementById('lightbox-img') || (lightbox ? lightbox.querySelector('.lightbox-img') : null);
  const lightboxCaption = document.getElementById('lightbox-caption') || (lightbox ? lightbox.querySelector('.lightbox-caption') : null);
  const lightboxClose = document.getElementById('lightbox-close') || (lightbox ? lightbox.querySelector('.lightbox-close') : null);

  function openLightbox(src, caption) {
    if (!lightbox || !lightboxImg || !lightboxCaption) return;
    lightboxImg.src = src;
    lightboxImg.alt = caption || 'App screenshot';
    lightboxCaption.textContent = caption || '';
    lightbox.removeAttribute('hidden');
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    if (lightboxClose) lightboxClose.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    lightbox.setAttribute('hidden', '');
  }

  if (lightbox) {
    lightbox.querySelectorAll('[data-lightbox-close]').forEach((btn) => {
      btn.addEventListener('click', closeLightbox);
    });
    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lightbox.classList.contains('is-open')) closeLightbox();
    });
    document.querySelectorAll('[data-lightbox-src]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        openLightbox(
          trigger.getAttribute('data-lightbox-src'),
          trigger.getAttribute('data-lightbox-caption') || ''
        );
      });
    });
  }

  if (achievementsContainer && Array.isArray(window.ACHIEVEMENTS)) {
    achievementsContainer.replaceChildren();
    window.ACHIEVEMENTS.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'achievement-card';

      const meta = document.createElement('div');
      meta.className = 'achievement-card__meta';
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = item.placement;
      meta.appendChild(badge);
      const metaText = document.createElement('span');
      metaText.textContent = `${item.event} | ${item.date} | ${item.location}`;
      meta.appendChild(metaText);

      const title = document.createElement('h2');
      title.textContent = item.title;
      const summary = document.createElement('p');
      summary.textContent = item.summary;

      card.append(meta, title, summary);

      if (Array.isArray(item.images) && item.images.length > 0) {
        const photoGrid = document.createElement('div');
        photoGrid.className = 'photo-grid';
        item.images.forEach((imgObj) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'photo-thumb';
          const img = document.createElement('img');
          img.src = imgObj.src;
          img.alt = imgObj.caption || item.title;
          img.loading = 'lazy';
          const cap = document.createElement('span');
          cap.textContent = imgObj.caption || 'View photo';
          btn.append(img, cap);
          btn.addEventListener('click', () => openLightbox(imgObj.src, imgObj.caption || item.title));
          photoGrid.appendChild(btn);
        });
        card.appendChild(photoGrid);
      }

      if (Array.isArray(item.tags) && item.tags.length > 0) {
        const tagRow = document.createElement('div');
        tagRow.className = 'tag-row';
        item.tags.forEach((tagText) => {
          const tag = document.createElement('span');
          tag.className = 'tag';
          tag.textContent = tagText;
          tagRow.appendChild(tag);
        });
        card.appendChild(tagRow);
      }

      if (Array.isArray(item.links) && item.links.length > 0) {
        const btnRow = document.createElement('div');
        btnRow.className = 'btn-row';
        btnRow.style.marginTop = '16px';
        btnRow.style.display = 'flex';
        btnRow.style.gap = '10px';
        btnRow.style.flexWrap = 'wrap';
        item.links.forEach((lnk) => {
          const a = document.createElement('a');
          a.className = 'btn btn--secondary';
          a.href = lnk.url;
          a.textContent = lnk.label;
          if (/^https?:\/\//i.test(lnk.url)) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
          }
          btnRow.appendChild(a);
        });
        card.appendChild(btnRow);
      }
      achievementsContainer.appendChild(card);
    });
  }
})();

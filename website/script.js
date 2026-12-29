(() => {
  // 1. Accessible Mobile Navigation Drawer
  const navToggle = document.getElementById('nav-toggle');
  const mobileNav = document.getElementById('mobile-nav');

  if (navToggle && mobileNav) {
    navToggle.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.textContent = open ? 'Close' : 'Menu';
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileNav.classList.contains('is-open')) {
        mobileNav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.textContent = 'Menu';
      }
    });
  }

  // 2. Interactive Safety Path Toggle (Home Page)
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
        '2. Volunteer matching is bypassed immediately so untrained neighbors are never assigned to acute medical emergencies.',
        '3. System escalates directly to 108 emergency ambulance dispatch with GPS coordinates and pre-formatted SOS alert.',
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
      btn.addEventListener('click', () => {
        renderSafetyPath(btn.getAttribute('data-safety-mode'));
      });
    });
    renderSafetyPath('routine');
  }

  // 3. Achievements Data Renderer & Photo Lightbox
  const achievementsContainer = document.getElementById('achievements-list');
  const lightbox = document.getElementById('photo-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxClose = document.getElementById('lightbox-close');

  function openLightbox(src, caption) {
    if (!lightbox || !lightboxImg || !lightboxCaption) return;
    lightboxImg.src = src;
    lightboxImg.alt = caption || 'Achievement photo';
    lightboxCaption.textContent = caption || '';
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    if (lightboxClose) lightboxClose.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
  }

  if (lightbox) {
    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lightbox.classList.contains('is-open')) {
        closeLightbox();
      }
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

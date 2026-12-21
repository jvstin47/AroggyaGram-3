(() => {
  const slides = Array.from(document.querySelectorAll('.slide'));
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const dotsContainer = document.getElementById('slide-dots');
  const slideCounter = document.getElementById('slide-counter');
  const progressBar = document.getElementById('scroll-progress-bar');
  const prevBtn = document.getElementById('prev-slide-btn');
  const nextBtn = document.getElementById('next-slide-btn');

  let currentSlideIndex = 0;

  // Security helper: escape any dynamic text before HTML interpolation
  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // 1. Build Slide Dots HUD
  slides.forEach((slide, idx) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'hud-dot' + (idx === 0 ? ' is-active' : '');
    dot.setAttribute('aria-label', `Go to slide ${idx + 1}`);
    dot.addEventListener('click', () => goToSlide(idx));
    dotsContainer.appendChild(dot);
  });

  const dots = Array.from(dotsContainer.querySelectorAll('.hud-dot'));

  function updateHud(index) {
    currentSlideIndex = index;
    slideCounter.textContent = `${index + 1} / ${slides.length}`;
    const pct = ((index + 1) / slides.length) * 100;
    progressBar.style.width = `${pct}%`;

    dots.forEach((d, i) => d.classList.toggle('is-active', i === index));
    navLinks.forEach((link) => {
      const target = Number(link.getAttribute('data-slide-target'));
      link.classList.toggle('is-active', target === index);
    });
  }

  function goToSlide(index) {
    const clamped = Math.max(0, Math.min(slides.length - 1, index));
    slides[clamped].scrollIntoView({ behavior: 'smooth', block: 'start' });
    updateHud(clamped);
  }

  prevBtn.addEventListener('click', () => goToSlide(currentSlideIndex - 1));
  nextBtn.addEventListener('click', () => goToSlide(currentSlideIndex + 1));

  // Keyboard Arrow Navigation (Left / Right / PageUp / PageDown)
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      goToSlide(currentSlideIndex + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      goToSlide(currentSlideIndex - 1);
    } else if (/^[1-7]$/.test(e.key)) {
      goToSlide(Number(e.key) - 1);
    }
  });

  // Track Active Slide on Scroll
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const idx = Number(entry.target.getAttribute('data-slide-index'));
          if (!Number.isNaN(idx)) updateHud(idx);
        }
      });
    },
    { threshold: 0.45 }
  );
  slides.forEach((s) => observer.observe(s));

  // 2. Two-Minute Stage Demo Countdown Timer
  const timerBtn = document.getElementById('stage-timer-btn');
  const timerDisplay = document.getElementById('stage-timer-display');
  let timerSeconds = 120;
  let timerInterval = null;

  function renderTimer() {
    const mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
    const secs = String(timerSeconds % 60).padStart(2, '0');
    timerDisplay.textContent = `${mins}:${secs}`;
  }

  timerBtn.addEventListener('click', () => {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
      timerSeconds = 120;
      timerBtn.classList.remove('is-running');
      renderTimer();
      return;
    }
    timerBtn.classList.add('is-running');
    timerInterval = setInterval(() => {
      if (timerSeconds > 0) {
        timerSeconds -= 1;
        renderTimer();
      } else {
        clearInterval(timerInterval);
        timerInterval = null;
        timerBtn.classList.remove('is-running');
      }
    }, 1000);
  });

  // 3. Care-Case Flow Explorer (Slide 3)
  const FLOW_STAGES = [
    {
      badge: 'STAGE 01 • VOICE & TEXT INTAKE',
      title: 'Natural Language Intake ("Tell us what is happening")',
      desc: 'Citizens speak colloquially in Malayalam, Hindi, Tamil, Bengali, or English via Capacitor native speech recognition or type raw distress.',
      bullets: [
        'Extracts PersonContext: age, living arrangement, mobility, vulnerability (0–100).',
        'Extracts HealthContext: known diabetes/hypertension, missed insulin, active symptoms.',
        'Works offline with zero medical jargon required.'
      ],
      payload: `{
  "state": "DRAFT -> ANALYZING",
  "language": "ml-IN",
  "transcript": "Appuppan has chest tightness & missed BP pill",
  "personContext": { "age": 74, "livingSituation": "lives_alone" }
}`
    },
    {
      badge: 'STAGE 02 • GEMINI AI + DETERMINISTIC SAFETY',
      title: 'Anti-Hallucination Clinical Safety Guardrails',
      desc: 'Hard-coded deterministic SafetyEngine rules execute before or parallel to Gemini 2.5 / 3.6 Flash Situation Engine.',
      bullets: [
        'Detects Cardiac, Stroke (FAST), Respiratory, Fall/Trauma & Toxic red flags.',
        'Strict Rule: Acute triggers NEVER divert to untrained volunteers.',
        'Instant bypass to ESCALATED state + 108 Emergency Ambulance & Caregiver SMS.'
      ],
      payload: `{
  "state": "ASSESSED -> ESCALATED",
  "riskLevel": "CRITICAL",
  "bypassVolunteerMatching": true,
  "dispatchRecommended": "emergency_108",
  "latencyMs": 14
}`
    },
    {
      badge: 'STAGE 03 • 100-PT MATCHING & LEAFLET MAP',
      title: 'Explainable Multi-Factor Responder Dispatch',
      desc: 'Cleared community cases enter MATCHING and score nearby verified responders across 100 points, rendered on Leaflet + OpenStreetMap.',
      bullets: [
        'Distance (40 pts) + Verified Skills (30 pts) + Availability (15 pts) + Reliability (15 pts).',
        'Generates a transparent "Why this match?" card for every dispatch.',
        'Volunteers only perform scoped logistics (medicine pickup, clinic escort).'
      ],
      payload: `{
  "state": "MATCHING -> ASSIGNED",
  "volunteer": "Arjun Nair (Certified First Responder)",
  "totalScore": 92,
  "breakdown": { "distance": 36, "skills": 30, "availability": 15, "reliability": 11 }
}`
    },
    {
      badge: 'STAGE 04 • SUPABASE SYNC & FOLLOW-UP',
      title: 'Audited Closed-Loop Resolution',
      desc: 'Every transition is timestamped in Supabase PostgreSQL (22 relational entities with RLS) and verified with a post-care checklist.',
      bullets: [
        'Live status updates: ASSIGNED -> IN_PROGRESS -> COMPLETED -> FOLLOW_UP.',
        'Post-care verification: "Did dizziness subside? Were correct medicines received?"',
        'Offline cache automatically reconciles when cellular connectivity returns.'
      ],
      payload: `{
  "state": "COMPLETED -> FOLLOW_UP -> RESOLVED",
  "supabaseAuditId": "case_kanji_9042",
  "followUpVerified": true,
  "totalResponseTimeSec": 36
}`
    }
  ];

  const flowStepBtns = Array.from(document.querySelectorAll('.flow-step'));
  const flowDetailCard = document.getElementById('flow-detail-card');

  function renderFlowStage(index) {
    const stage = FLOW_STAGES[index] || FLOW_STAGES[0];
    flowStepBtns.forEach((btn, i) => {
      const active = i === index;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    flowDetailCard.innerHTML = `
      <div>
        <span class="flow-detail__badge">${stage.badge}</span>
        <h3 class="flow-detail__title">${stage.title}</h3>
        <p class="flow-detail__desc">${stage.desc}</p>
        <ul class="flow-detail__list">
          ${stage.bullets.map((b) => `<li>${b}</li>`).join('')}
        </ul>
      </div>
      <pre class="flow-detail__payload"><code>${stage.payload}</code></pre>
    `;
  }

  flowStepBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      renderFlowStage(Number(btn.getAttribute('data-flow-step')));
    });
  });
  renderFlowStage(0);

  // 4. Interactive Clinical Triage & Dispatch Simulator (Slide 4)
  const PRESETS = {
    cardiac: {
      lang: 'en',
      alone: true,
      elderly: true,
      mobility: false,
      text: 'My 74-year-old grandfather has severe chest pain radiating to his left arm and sweating.'
    },
    insulin: {
      lang: 'ml',
      alone: true,
      elderly: true,
      mobility: false,
      text: 'Ammamma missed her morning insulin dose, feels shaky and dizzy. Pharmacy is 12 km away.'
    },
    fall: {
      lang: 'en',
      alone: true,
      elderly: true,
      mobility: true,
      text: 'Elderly uncle fell in the bathroom and cannot get up. Mild bruising on hip.'
    },
    fever: {
      lang: 'en',
      alone: false,
      elderly: false,
      mobility: false,
      text: 'Mild fever and dry cough since yesterday evening. Need paracetamol refill and tele-check.'
    }
  };

  const simInput = document.getElementById('sim-input');
  const simLang = document.getElementById('sim-lang');
  const ctxAlone = document.getElementById('ctx-alone');
  const ctxElderly = document.getElementById('ctx-elderly');
  const ctxMobility = document.getElementById('ctx-mobility');
  const runBtn = document.getElementById('run-triage-btn');
  const presetBtns = Array.from(document.querySelectorAll('.preset-chip'));

  const outTitle = document.getElementById('sim-case-title');
  const outRisk = document.getElementById('sim-risk-badge');
  const outState = document.getElementById('sim-state-badge');
  const outVuln = document.getElementById('sim-vuln-score');
  const outPathway = document.getElementById('sim-pathway');
  const outLatency = document.getElementById('sim-latency');
  const outDirectives = document.getElementById('sim-directives-box');
  const outMatchCard = document.getElementById('sim-match-card');
  const mapReadout = document.getElementById('map-facility-readout');

  // Real Leaflet + OSM Map (Kanjirappally Block, Kottayam)
  let kanjiMap = null;
  let routePolyline = null;
  let patientPulse = null;

  const COORDS = {
    patient: [9.5569, 76.7867],
    responder: [9.5612, 76.7815],
    maryqueens: [9.5522, 76.8015],
    chc: [9.5592, 76.7795],
    chirakkadavu: [9.5485, 76.7755],
    pharmacy: [9.5595, 76.7918]
  };

  function initLeafletMap() {
    const mapEl = document.getElementById('kanji-leaflet-map');
    if (!mapEl || typeof window.L === 'undefined' || kanjiMap) return;

    const L = window.L;
    kanjiMap = L.map(mapEl, {
      center: [9.5562, 76.788],
      zoom: 14,
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: false
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      maxZoom: 18,
      subdomains: 'abcd'
    }).addTo(kanjiMap);

    const makeIcon = (cls) =>
      L.divIcon({
        className: '',
        html: `<div class="lf-pin ${cls}"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8]
      });

    patientPulse = L.circle(COORDS.patient, {
      radius: 260,
      color: '#d62828',
      fillColor: '#d62828',
      fillOpacity: 0.14,
      weight: 1.5
    }).addTo(kanjiMap);

    L.marker(COORDS.patient, { icon: makeIcon('lf-pin--patient') })
      .addTo(kanjiMap)
      .bindTooltip('Patient', { permanent: true, direction: 'right', offset: [8, 0], className: 'lf-label' });

    const markers = [
      {
        coords: COORDS.maryqueens,
        cls: 'lf-pin--hospital',
        short: 'MaryQueens (1.8 km)',
        info: 'MaryQueens Mission Hospital • 1.8 km • 24/7 Trauma & ICU'
      },
      {
        coords: COORDS.chc,
        cls: 'lf-pin--chc',
        short: 'Kanjirappally CHC',
        info: 'Kanjirappally General CHC • 2.4 km • Public Diagnostics & Pharmacy'
      },
      {
        coords: COORDS.chirakkadavu,
        cls: 'lf-pin--chc',
        short: 'Chirakkadavu PHC',
        info: 'Chirakkadavu PHC • 3.1 km • ASHA Coordination & Maternal Hub'
      },
      {
        coords: COORDS.pharmacy,
        cls: 'lf-pin--pharmacy',
        short: "St. Dominic's 24/7",
        info: "St. Dominic's 24/7 Pharmacy • 2.0 km • Nocturnal Insulin & BP Stock"
      },
      {
        coords: COORDS.responder,
        cls: 'lf-pin--responder',
        short: 'Responder (1.1 km)',
        info: 'Arjun Nair • 1.1 km • Verified First Responder (95/100 match)'
      }
    ];

    markers.forEach((m) => {
      const marker = L.marker(m.coords, { icon: makeIcon(m.cls) }).addTo(kanjiMap);
      marker.bindTooltip(m.short, { direction: 'top', offset: [0, -8], className: 'lf-label' });
      marker.on('click', () => {
        if (mapReadout) mapReadout.textContent = m.info;
      });
    });

    routePolyline = L.polyline([COORDS.patient, COORDS.maryqueens], {
      color: '#d62828',
      weight: 3,
      dashArray: '6 5'
    }).addTo(kanjiMap);
  }

  // Exact SafetyEngine triggers from src/services/safety/safetyEngine.ts
  const CARDIAC_TRIGGERS = ['chest pain', 'crushing chest', 'heart attack', 'left arm', 'pressure in chest', 'tightness in chest', 'jaw pain'];
  const RESP_TRIGGERS = ['cannot breathe', "can't breathe", 'gasping', 'difficulty breathing', 'choking', 'turning blue'];
  const NEURO_TRIGGERS = ['stroke', 'face drooping', 'slurred speech', 'unconscious', 'passed out', 'seizure', 'fainted'];
  const TRAUMA_TRIGGERS = ['cannot get up', "can't get up", 'unable to stand', 'severe bleeding', 'head injury', 'fracture'];

  function evaluateSimulation() {
    const raw = (simInput.value || '').trim();
    const text = raw.toLowerCase();

    const hasCardiac = CARDIAC_TRIGGERS.some((t) => text.includes(t));
    const hasResp = RESP_TRIGGERS.some((t) => text.includes(t));
    const hasNeuro = NEURO_TRIGGERS.some((t) => text.includes(t));
    const hasTrauma = TRAUMA_TRIGGERS.some((t) => text.includes(t));
    const isEmergency = hasCardiac || hasResp || hasNeuro || hasTrauma;

    let vuln = 15;
    const warnings = [];
    if (ctxAlone.checked) {
      vuln += 25;
      warnings.push('Lives alone without immediate supervision (+25).');
    }
    if (ctxElderly.checked) {
      vuln += 20;
      warnings.push('Geriatric patient 70+ with elevated complication risk (+20).');
    }
    if (ctxMobility.checked) {
      vuln += 25;
      warnings.push('Impaired mobility complicates self-care (+25).');
    }

    const isDiabeticUrgent =
      (text.includes('insulin') || text.includes('sugar') || text.includes('diabet')) &&
      (text.includes('missed') || text.includes('shaky') || text.includes('dizzy'));

    if (isDiabeticUrgent) {
      vuln += 20;
      warnings.push('Medication interruption with hypoglycemia warning signs (+20).');
    }

    let title = 'Routine Community Care Case';
    let risk = 'LOW';
    let riskClass = 'risk-badge--low';
    let state = 'ASSIGNED';
    let pathway = 'Volunteer Care Support';
    let directives = [
      'Cleared by SafetyEngine: No acute life-safety red flags.',
      'Matched to nearest verified neighbor for pharmacy pickup & check-in.',
      'Schedule post-care follow-up verification in 4 hours.'
    ];

    if (isEmergency) {
      vuln = Math.min(100, vuln + 50);
      risk = 'CRITICAL';
      riskClass = 'risk-badge--critical';
      state = 'ESCALATED (108)';
      pathway = '108 Ambulance Bypass';
      title = hasCardiac
        ? 'Acute Cardiac Symptoms'
        : hasResp
        ? 'Severe Respiratory Distress'
        : hasNeuro
        ? 'Acute Neurological / Stroke Signs'
        : 'Major Trauma / Fall Unable to Stand';
      directives = [
        'CRITICAL: Deterministic SafetyEngine bypassed volunteer queue.',
        'Initiate immediate 108 Emergency Ambulance dispatch to GPS coordinates.',
        'Alert registered family caregivers & nearest ASHA worker hub.'
      ];
    } else if (isDiabeticUrgent || vuln >= 60) {
      risk = 'HIGH';
      riskClass = 'risk-badge--high';
      state = 'MATCHING → ASSIGNED';
      pathway = 'Priority Responder + Clinic';
      title = isDiabeticUrgent ? 'Urgent Insulin Refill & Check' : 'High-Vulnerability Care Case';
      directives = [
        'Priority community dispatch via St. Dominic’s 24/7 Pharmacy.',
        'First Responder verifies blood glucose & delivers insulin cold-pack.',
        'Escalate to Kanjirappally CHC if dizziness persists.'
      ];
    } else if (vuln >= 35 || text.includes('fever') || text.includes('cough')) {
      risk = 'MODERATE';
      riskClass = 'risk-badge--moderate';
      state = 'MATCHING → ASSIGNED';
      pathway = 'Local Volunteer Escort';
    }

    vuln = Math.min(100, vuln);

    // Update UI
    outTitle.textContent = title;
    outRisk.textContent = risk;
    outRisk.className = `risk-badge ${riskClass}`;
    outState.textContent = state;
    outVuln.textContent = `${vuln} / 100`;
    outPathway.textContent = pathway;
    outLatency.textContent = isEmergency ? '14 ms (Deterministic)' : '380 ms (Gemini + Rules)';

    outDirectives.className = 'sim-directives' + (isEmergency ? ' is-emergency' : '');
    outDirectives.innerHTML = `
      <strong>${isEmergency ? '🚨 Deterministic Safety Directives' : '✅ Orchestrator Action Plan'}</strong>
      <ul>
        ${directives.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}
        ${warnings.map((w) => `<li><em>${escapeHtml(w)}</em></li>`).join('')}
      </ul>
    `;

    // Update Map Route & Match Card
    if (isEmergency) {
      if (routePolyline) {
        routePolyline.setLatLngs([COORDS.patient, COORDS.maryqueens]);
        routePolyline.setStyle({ color: '#d62828' });
      }
      if (patientPulse) {
        patientPulse.setStyle({ color: '#d62828', fillColor: '#d62828' });
      }
      outMatchCard.innerHTML = `
        <div>
          <strong style="color:#D62828">🚨 108 Emergency Override</strong>
          <p style="margin:0.35rem 0;color:#52615d">Untrained volunteer matching is <strong>disabled</strong> for acute life-safety triggers.</p>
        </div>
        <div style="background:#fff;border:1px solid #fecaca;padding:0.65rem;border-radius:10px">
          <div style="font-weight:800;color:#121e1c">Target: MaryQueens Mission</div>
          <div style="color:#52615d;font-size:0.74rem">1.8 km • 24/7 Trauma &amp; ICU</div>
        </div>
      `;
    } else {
      if (routePolyline) {
        routePolyline.setLatLngs([COORDS.responder, COORDS.patient]);
        routePolyline.setStyle({ color: '#2563eb' });
      }
      if (patientPulse) {
        patientPulse.setStyle({ color: '#005448', fillColor: '#005448' });
      }
      const distScore = 36;
      const skillScore = isDiabeticUrgent ? 30 : 25;
      const availScore = 15;
      const relScore = 14;
      const total = distScore + skillScore + availScore + relScore;

      outMatchCard.innerHTML = `
        <div>
          <strong style="color:#005448">🤝 Why this match? (${total}/100)</strong>
          <div style="font-weight:800;margin-top:0.25rem">Arjun Nair • 1.1 km away</div>
          <div style="color:#52615d;font-size:0.72rem">Verified First Responder • ${simLang.value === 'ml' ? 'Malayalam Fluent' : 'Bilingual'}</div>
        </div>
        <div>
          <div>Distance: <strong>${distScore}/40</strong> • Skills: <strong>${skillScore}/30</strong></div>
          <div>Availability: <strong>${availScore}/15</strong> • Reliability: <strong>${relScore}/15</strong></div>
          <div class="match-score-bar"><div style="width:${total}%"></div></div>
        </div>
      `;
    }
  }

  const simOutputPanel = document.getElementById('sim-output-panel');
  const runBtnLabel = document.getElementById('run-btn-label');
  let simTimer = null;

  function runPipelineWithLoading() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      evaluateSimulation();
      return;
    }
    if (simTimer) clearTimeout(simTimer);
    if (simOutputPanel) simOutputPanel.classList.add('is-loading');
    if (runBtnLabel) runBtnLabel.textContent = 'Running SafetyEngine…';
    simTimer = setTimeout(() => {
      evaluateSimulation();
      if (simOutputPanel) simOutputPanel.classList.remove('is-loading');
      if (runBtnLabel) runBtnLabel.textContent = 'Run Triage & Dispatch Pipeline';
    }, 200);
  }

  function applyPreset(key) {
    const p = PRESETS[key];
    if (!p) return;
    presetBtns.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-preset') === key));
    simLang.value = p.lang;
    ctxAlone.checked = p.alone;
    ctxElderly.checked = p.elderly;
    ctxMobility.checked = p.mobility;
    simInput.value = p.text;
    runPipelineWithLoading();
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyPreset(btn.getAttribute('data-preset')));
  });

  runBtn.addEventListener('click', runPipelineWithLoading);
  [ctxAlone, ctxElderly, ctxMobility, simLang].forEach((el) => el.addEventListener('change', runPipelineWithLoading));

  // Initialize Leaflet map + Cardiac Emergency scenario immediately
  initLeafletMap();
  evaluateSimulation();

  // 5. One-Time Forest-Quiet Web Animations Entrance (~1.6s)
  function runHeroEntrance() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (typeof Element.prototype.animate !== 'function') return;

    const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';

    const nav = document.querySelector('.anim-nav');
    if (nav) {
      nav.animate(
        [
          { opacity: 0, transform: 'translateY(-10px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ],
        { duration: 480, easing: ease, fill: 'both' }
      );
    }

    document.querySelectorAll('.anim-line').forEach((line, idx) => {
      line.animate(
        [
          { opacity: 0, transform: 'translateY(16px)', filter: 'blur(8px)' },
          { opacity: 1, transform: 'translateY(0)', filter: 'blur(0px)' }
        ],
        { duration: 620, delay: 120 + idx * 110, easing: ease, fill: 'both' }
      );
    });

    document.querySelectorAll('.anim-sub').forEach((el, idx) => {
      el.animate(
        [
          { opacity: 0, transform: 'translateY(12px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ],
        { duration: 520, delay: 280 + idx * 75, easing: ease, fill: 'both' }
      );
    });

    const cta = document.querySelector('.anim-cta');
    if (cta) {
      cta.animate(
        [
          { opacity: 0, transform: 'translateY(12px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ],
        { duration: 520, delay: 460, easing: ease, fill: 'both' }
      );
    }

    document.querySelectorAll('.anim-card').forEach((card, idx) => {
      card.animate(
        [
          { opacity: 0, transform: 'translateY(22px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ],
        { duration: 640, delay: 560 + idx * 120, easing: ease, fill: 'both' }
      );
    });

    document.querySelectorAll('.bar-fill').forEach((bar, idx) => {
      bar.animate(
        [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }],
        { duration: 680, delay: 780 + idx * 45, easing: ease, fill: 'both' }
      );
    });

    const hrvPath = document.getElementById('hrv-line-path');
    if (hrvPath && typeof hrvPath.getTotalLength === 'function') {
      const len = hrvPath.getTotalLength();
      hrvPath.style.strokeDasharray = String(len);
      hrvPath.animate(
        [{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
        { duration: 850, delay: 840, easing: ease, fill: 'both' }
      );
    }
  }

  let entranceRan = false;
  const preloader = document.getElementById('app-preloader');
  const triggerEntrance = () => {
    if (entranceRan) return;
    entranceRan = true;
    if (preloader) preloader.classList.add('is-done');
    runHeroEntrance();
  };

  if (document.fonts && document.fonts.ready) {
    Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 450))
    ]).then(triggerEntrance);
  } else {
    triggerEntrance();
  }

  // 6. Subtle Scroll-Reveal for Slides 2-7
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
        }
      });
    },
    { threshold: 0.12 }
  );
  slides.forEach((s, idx) => {
    if (idx > 0) revealObserver.observe(s);
  });

  // 7. Handheld & Touch Swipe Navigation (Left / Right)
  let touchStartX = 0;
  let touchStartY = 0;
  const deckEl = document.getElementById('deck-container');
  if (deckEl) {
    deckEl.addEventListener(
      'touchstart',
      (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );

    deckEl.addEventListener(
      'touchend',
      (e) => {
        if (!e.changedTouches || e.changedTouches.length !== 1) return;
        const target = e.target;
        if (target && (target.closest('textarea, input, select') || target.closest('.kanji-map'))) return;

        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) goToSlide(currentSlideIndex + 1);
          else goToSlide(currentSlideIndex - 1);
        }
      },
      { passive: true }
    );
  }

  // 8. Cursor-Based Glass Spotlight Sheen (Fine Pointer Only)
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('[data-spotlight]').forEach((card) => {
      let rafId = 0;
      card.addEventListener('pointermove', (e) => {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          const rect = card.getBoundingClientRect();
          card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
          card.style.setProperty('--my', `${e.clientY - rect.top}px`);
        });
      });
    });
  }

  // 9. Interactive Hero Telemetry Bars & SafetyEngine Rule Cycler
  const dispatchBars = Array.from(document.querySelectorAll('.bar-col'));
  const dispatchNote = document.getElementById('dispatch-note');
  const dispatchPill = document.getElementById('dispatch-pill');
  dispatchBars.forEach((bar) => {
    bar.addEventListener('click', () => {
      dispatchBars.forEach((b) => b.classList.remove('is-selected'));
      bar.classList.add('is-selected');
      const day = bar.getAttribute('data-day');
      const val = bar.getAttribute('data-val');
      if (dispatchNote) dispatchNote.textContent = `${day} avg: ${val} voice-to-responder dispatch across 180 ASHA hubs.`;
      if (dispatchPill) dispatchPill.textContent = `${day} · ${val}`;
    });
  });

  const SAFETY_CYCLES = [
    { val: '14 ms', status: 'DETERMINISTIC 108 BYPASS', sub: 'Cardiac · Chest pain / left arm triggers ↻' },
    { val: 'FAST', status: 'NEURO / STROKE GUARDRAIL', sub: 'Facial droop, slurred speech, syncope ↻' },
    { val: '0% AI', status: 'RESPIRATORY OVERRIDE', sub: 'Dyspnea, choking & stridor bypass queue ↻' },
    { val: 'SOS', status: 'TRAUMA & FALL BYPASS', sub: 'Unable to stand or severe bleeding ↻' },
    { val: '108', status: 'TOXIC & ANAPHYLAXIS', sub: 'Snake bite, poisoning, throat closing ↻' }
  ];
  let safetyIdx = 0;
  const safetyBtn = document.getElementById('safety-cycle-btn');
  const safetyVal = document.getElementById('safety-chip-val');
  const safetyStatus = document.getElementById('safety-chip-status');
  const safetySub = document.getElementById('safety-chip-sub');
  if (safetyBtn) {
    safetyBtn.addEventListener('click', () => {
      safetyIdx = (safetyIdx + 1) % SAFETY_CYCLES.length;
      const item = SAFETY_CYCLES[safetyIdx];
      safetyVal.textContent = item.val;
      safetyStatus.textContent = item.status;
      safetySub.textContent = item.sub;
    });
  }

  // 10. Ensure Leaflet map invalidates size when Slide 4 becomes visible
  const slide4El = document.getElementById('slide-4');
  if (slide4El) {
    const mapResizeObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0] && entries[0].isIntersecting) {
          if (!kanjiMap) initLeafletMap();
          if (kanjiMap) kanjiMap.invalidateSize();
        }
      },
      { threshold: 0.15 }
    );
    mapResizeObserver.observe(slide4El);
  }
})();

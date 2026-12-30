import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import RAPIER from '@dimforge/rapier3d-compat';

const W = {
  effects: {
    background: '#081512',
    fogColor: '#0e2621',
    fogDensity: 0.042,
    bloomStrength: 0.36,
    bloomRadius: 0.55,
    bloomThreshold: 0.72,
    dofFocus: 9.8,
    dofAperture: 0.00018,
    dofMaxBlur: 0.0045
  },
  light: {
    keyColor: '#dcf5ff',
    keyIntensity: 2.6,
    rimColor: '#5eead4',
    rimIntensity: 2.1,
    fillColor: '#ed1834',
    fillIntensity: 0.85,
    ambientColor: '#14332b',
    ambientIntensity: 0.9
  },
  cells: {
    count: 26,
    tealColor: '#0d6b5d',
    crimsonColor: '#9e1928',
    containmentRadius: 5.4,
    springStrength: 0.55,
    damping: 2.2
  },
  particles: {
    count: 220,
    smallColor: '#34d399'
  }
};

const loadingEl = document.getElementById('loading');
const progressValueEl = loadingEl ? loadingEl.querySelector('.scene-progress-value') : null;
const sceneHost = document.getElementById('scene');
const heroStory = document.querySelector('.hero-story');

let progressPct = 0;
let sceneDismissed = false;

function setProgress(pct) {
  progressPct = Math.max(progressPct, Math.min(100, Math.round(pct)));
  if (progressValueEl) {
    progressValueEl.textContent = `${progressPct}%`;
  }
}

function dismissLoader() {
  if (sceneDismissed) return;
  sceneDismissed = true;
  setProgress(100);
  document.body.classList.add('is-scene-ready');
  if (loadingEl) {
    loadingEl.classList.add('is-hidden');
    window.setTimeout(() => {
      loadingEl.setAttribute('hidden', '');
    }, 550);
  }
}

// Safety failsafe so the page never stays behind the loader on slow networks
const loaderFailsafe = window.setTimeout(dismissLoader, 3800);

function createBiconcaveCellGeometry(radius = 0.72, radialSegments = 40, tubularSegments = 24) {
  const geo = new THREE.SphereGeometry(radius, radialSegments, tubularSegments);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x / radius;
    const ny = v.y / radius;
    const nz = v.z / radius;
    const r2 = nx * nx + nz * nz;
    // Biconcave profile: pinched at the center, fuller along the rim
    const pinch = 0.28 + 0.56 * r2 - 0.26 * r2 * r2;
    v.y = ny * radius * pinch;
    v.x *= 1.06;
    v.z *= 1.06;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function setupCountUps() {
  const aboutSection = document.getElementById('about');
  const titleEl = document.getElementById('clinic-title');
  const countEls = Array.from(document.querySelectorAll('.clinic-count[data-target]'));
  if (!aboutSection) return;

  let animated = false;
  const runCounts = () => {
    if (animated) return;
    animated = true;
    if (titleEl) {
      titleEl.classList.add('is-revealed');
    }
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    countEls.forEach((el) => {
      const target = Number.parseInt(el.dataset.target || '0', 10);
      if (reducedMotion || Number.isNaN(target) || target <= 0) {
        el.textContent = String(target);
        return;
      }
      const duration = 900;
      const start = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = String(Math.round(target * eased));
        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = String(target);
        }
      };
      requestAnimationFrame(step);
    });
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            runCounts();
            observer.disconnect();
          }
        });
      },
      { threshold: 0.22 }
    );
    observer.observe(aboutSection);
  } else {
    runCounts();
  }
}

function setupCatalogExpand() {
  const expandBtn = document.querySelector('.test-expand');
  const previewCards = Array.from(document.querySelectorAll('.test-card-preview'));
  if (!expandBtn || previewCards.length === 0) return;

  expandBtn.addEventListener('click', () => {
    const expanded = expandBtn.getAttribute('aria-expanded') === 'true';
    const nextState = !expanded;
    expandBtn.setAttribute('aria-expanded', String(nextState));
    expandBtn.textContent = nextState ? 'Show core capabilities' : 'See all capabilities';
    previewCards.forEach((card) => {
      if (nextState) {
        card.removeAttribute('hidden');
      } else {
        card.setAttribute('hidden', '');
      }
    });
  });
}

function setupSpectrumBars() {
  const bars = Array.from(document.querySelectorAll('.sample-spectrum span'));
  if (bars.length === 0) return;
  const weights = [0.92, 0.72, 0.56, 0.44, 0.44, 0.85, 0.64];
  bars.forEach((bar, i) => {
    const base = weights[i % weights.length];
    bar.style.setProperty('--bar-scale', String(base));
    bar.style.transform = `scaleY(${base})`;
  });
}

function setupScrollFraming(camera, state) {
  if (!heroStory) return;
  const updateScroll = () => {
    const rect = heroStory.getBoundingClientRect();
    const total = Math.max(1, heroStory.offsetHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, -rect.top / total));
    state.scrollProgress = progress;
    if (camera) {
      camera.fov = 42 - progress * 5;
      camera.updateProjectionMatrix();
    }
  };
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();
}

async function initHeroScene() {
  setupCountUps();
  setupCatalogExpand();
  setupSpectrumBars();

  if (!sceneHost) {
    dismissLoader();
    return;
  }

  setProgress(18);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const width = sceneHost.clientWidth || window.innerWidth;
  const height = sceneHost.clientHeight || window.innerHeight;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false
    });
  } catch {
    dismissLoader();
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  sceneHost.appendChild(renderer.domElement);

  // Vision HUD 2D canvas overlay inside #scene
  const hudCanvas = document.createElement('canvas');
  hudCanvas.className = 'scene-hud-canvas';
  hudCanvas.width = width * Math.min(window.devicePixelRatio || 1, 2);
  hudCanvas.height = height * Math.min(window.devicePixelRatio || 1, 2);
  sceneHost.appendChild(hudCanvas);
  const hudCtx = hudCanvas.getContext('2d');

  setProgress(35);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(W.effects.background);
  scene.fog = new THREE.FogExp2(W.effects.fogColor, W.effects.fogDensity);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
  camera.position.set(0.6, 0.35, 9.8);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.autoRotate = !reducedMotion;
  controls.autoRotateSpeed = 0.28;

  // Lighting
  const ambientLight = new THREE.AmbientLight(W.light.ambientColor, W.light.ambientIntensity);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(W.light.keyColor, W.light.keyIntensity);
  keyLight.position.set(5.5, 7.2, 6.4);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(W.light.rimColor, W.light.rimIntensity, 28, 1.4);
  rimLight.position.set(-5.8, -2.5, 4.2);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(W.light.fillColor, W.light.fillIntensity, 22, 1.6);
  fillLight.position.set(4.2, -4.4, -3.5);
  scene.add(fillLight);

  setProgress(52);

  // Post-processing pipeline matching blood-lab
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    W.effects.bloomStrength,
    W.effects.bloomRadius,
    W.effects.bloomThreshold
  );
  composer.addPass(bloomPass);

  const bokehPass = new BokehPass(scene, camera, {
    focus: W.effects.dofFocus,
    aperture: W.effects.dofAperture,
    maxblur: W.effects.dofMaxBlur
  });
  composer.addPass(bokehPass);

  const vignetteShader = {
    uniforms: {
      tDiffuse: { value: null },
      offset: { value: 1.02 },
      darkness: { value: 0.72 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float offset;
      uniform float darkness;
      varying vec2 vUv;
      void main() {
        vec4 texel = texture2D(tDiffuse, vUv);
        vec2 uv = (vUv - vec2(0.5)) * vec2(offset);
        float vig = clamp(1.0 - dot(uv, uv) * darkness, 0.0, 1.0);
        gl_FragColor = vec4(texel.rgb * vig, texel.a);
      }
    `
  };
  composer.addPass(new ShaderPass(vignetteShader));
  composer.addPass(new OutputPass());

  // Initialize Rapier3D physics with graceful fallback
  let world = null;
  try {
    await RAPIER.init();
    world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  } catch {
    world = null;
  }

  setProgress(74);

  const cellGeometry = createBiconcaveCellGeometry(0.72);
  const tealMaterial = new THREE.MeshPhysicalMaterial({
    color: W.cells.tealColor,
    roughness: 0.24,
    metalness: 0.05,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
    sheen: 0.55,
    sheenColor: new THREE.Color('#6ee7b7')
  });

  const crimsonMaterial = new THREE.MeshPhysicalMaterial({
    color: W.cells.crimsonColor,
    roughness: 0.28,
    metalness: 0.06,
    clearcoat: 0.8,
    clearcoatRoughness: 0.2,
    sheen: 0.45,
    sheenColor: new THREE.Color('#fca5a5')
  });

  const cells = [];
  for (let i = 0; i < W.cells.count; i += 1) {
    const isCrimson = i % 5 === 0;
    const mesh = new THREE.Mesh(cellGeometry, isCrimson ? crimsonMaterial : tealMaterial);
    const scale = 0.62 + ((i * 37) % 100) / 170;
    mesh.scale.setScalar(scale);

    const theta = (i / W.cells.count) * Math.PI * 2 + (i % 3) * 0.4;
    const phi = Math.acos(1 - (2 * (i + 0.5)) / W.cells.count);
    const r = 1.6 + (i % 4) * 0.85;
    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = r * Math.cos(phi) * 0.72;
    const z = r * Math.sin(phi) * Math.sin(theta);

    mesh.position.set(x, y, z);
    mesh.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    scene.add(mesh);

    let body = null;
    if (world) {
      const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, y, z)
        .setLinearDamping(W.cells.damping)
        .setAngularDamping(1.6);
      body = world.createRigidBody(bodyDesc);
      const colliderDesc = RAPIER.ColliderDesc.ball(0.55 * scale).setRestitution(0.45);
      world.createCollider(colliderDesc, body);
      body.setAngvel({ x: (i % 2 ? 1 : -1) * 0.22, y: 0.18, z: -0.14 }, true);
    }

    cells.push({
      mesh,
      body,
      scale,
      phase: i * 0.55,
      home: new THREE.Vector3(x, y, z),
      isCrimson
    });
  }

  // Floating ambient particles
  const particleGeo = new THREE.BufferGeometry();
  const particlePos = new Float32Array(W.particles.count * 3);
  for (let i = 0; i < W.particles.count; i += 1) {
    particlePos[i * 3] = (Math.random() - 0.5) * 18;
    particlePos[i * 3 + 1] = (Math.random() - 0.5) * 12;
    particlePos[i * 3 + 2] = (Math.random() - 0.5) * 14;
  }
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
  const particleMat = new THREE.PointsMaterial({
    color: W.particles.smallColor,
    size: 0.045,
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  const state = {
    scrollProgress: 0,
    pointerNdc: new THREE.Vector2(99, 99),
    pointerWorld: new THREE.Vector3()
  };

  setupScrollFraming(camera, state);

  window.addEventListener(
    'pointermove',
    (e) => {
      state.pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
      state.pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    },
    { passive: true }
  );

  const handleResize = () => {
    const w = sceneHost.clientWidth || window.innerWidth;
    const h = sceneHost.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    composer.setSize(w, h);
    hudCanvas.width = Math.round(w * dpr);
    hudCanvas.height = Math.round(h * dpr);
  };
  window.addEventListener('resize', handleResize);

  const trackedCell = cells[0];
  const projected = new THREE.Vector3();
  const clock = new THREE.Clock();

  function drawVisionHud(elapsed) {
    if (!hudCtx || !trackedCell) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = hudCanvas.width;
    const h = hudCanvas.height;
    hudCtx.clearRect(0, 0, w, h);

    projected.copy(trackedCell.mesh.position).project(camera);
    if (projected.z > 1) return;

    const sx = (projected.x * 0.5 + 0.5) * w;
    const sy = (-projected.y * 0.5 + 0.5) * h;
    const boxR = 54 * dpr;

    hudCtx.save();
    hudCtx.strokeStyle = 'rgba(220, 245, 255, 0.42)';
    hudCtx.lineWidth = 1.2 * dpr;

    const c = 12 * dpr;
    const x0 = sx - boxR;
    const y0 = sy - boxR;
    const x1 = sx + boxR;
    const y1 = sy + boxR;

    // Corner reticles
    hudCtx.beginPath();
    hudCtx.moveTo(x0, y0 + c);
    hudCtx.lineTo(x0, y0);
    hudCtx.lineTo(x0 + c, y0);
    hudCtx.moveTo(x1 - c, y0);
    hudCtx.lineTo(x1, y0);
    hudCtx.lineTo(x1, y0 + c);
    hudCtx.moveTo(x0, y1 - c);
    hudCtx.lineTo(x0, y1);
    hudCtx.lineTo(x0 + c, y1);
    hudCtx.moveTo(x1 - c, y1);
    hudCtx.lineTo(x1, y1);
    hudCtx.lineTo(x1, y1 - c);
    hudCtx.stroke();

    // Orbit ring
    hudCtx.strokeStyle = 'rgba(94, 234, 212, 0.28)';
    hudCtx.beginPath();
    hudCtx.arc(sx, sy, boxR * 0.68, elapsed * 0.6, elapsed * 0.6 + Math.PI * 1.35);
    hudCtx.stroke();

    hudCtx.font = `${10 * dpr}px Manrope, sans-serif`;
    hudCtx.fillStyle = 'rgba(235, 250, 246, 0.72)';
    hudCtx.fillText('MEMBRANE 01 / ORBIT', x0, y0 - 8 * dpr);
    hudCtx.fillStyle = 'rgba(94, 234, 212, 0.78)';
    hudCtx.fillText('LIVE / TRACKING', x0, y1 + 14 * dpr);
    hudCtx.restore();
  }

  let rafId = 0;
  function animate() {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.033, clock.getDelta());
    const elapsed = clock.elapsedTime;

    state.pointerWorld.set(state.pointerNdc.x * 4.5, state.pointerNdc.y * 2.8, 0);

    if (world && !reducedMotion) {
      for (let i = 0; i < cells.length; i += 1) {
        const cell = cells[i];
        const t = cell.body.translation();
        const driftX = Math.sin(elapsed * 0.42 + cell.phase) * 0.35;
        const driftY = Math.cos(elapsed * 0.36 + cell.phase) * 0.28;
        const fx = (cell.home.x + driftX - t.x) * W.cells.springStrength;
        const fy = (cell.home.y + driftY - t.y) * W.cells.springStrength;
        const fz = (cell.home.z - t.z) * W.cells.springStrength;
        cell.body.applyImpulse({ x: fx * dt, y: fy * dt, z: fz * dt }, true);
      }
      world.step();
      for (let i = 0; i < cells.length; i += 1) {
        const cell = cells[i];
        const p = cell.body.translation();
        const q = cell.body.rotation();
        cell.mesh.position.set(p.x, p.y, p.z);
        cell.mesh.quaternion.set(q.x, q.y, q.z, q.w);
      }
    } else if (!reducedMotion) {
      for (let i = 0; i < cells.length; i += 1) {
        const cell = cells[i];
        cell.mesh.position.x = cell.home.x + Math.sin(elapsed * 0.45 + cell.phase) * 0.28;
        cell.mesh.position.y = cell.home.y + Math.cos(elapsed * 0.38 + cell.phase) * 0.22;
        cell.mesh.rotation.x += dt * 0.14;
        cell.mesh.rotation.y += dt * 0.18;
      }
    }

    if (!reducedMotion) {
      particles.rotation.y = elapsed * 0.025;
      particles.rotation.x = state.scrollProgress * 0.15;
    }

    controls.update();
    composer.render();
    drawVisionHud(elapsed);
  }

  // Render first frame then dismiss loader
  composer.render();
  drawVisionHud(0);
  window.clearTimeout(loaderFailsafe);
  dismissLoader();

  if (!reducedMotion) {
    animate();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!document.hidden && !reducedMotion && !rafId) {
      clock.getDelta();
      animate();
    }
  });
}

initHeroScene().catch(() => {
  dismissLoader();
});

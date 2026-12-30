import * as THREE from 'three';
import { Euler, MathUtils, Quaternion, Vector3 } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import RAPIER from '@dimforge/rapier3d-compat';

const W = {
  cell: {
    color: '#aa1025',
    radius: 1.46,
    thickness: 0.53,
    dent: 0.84,
    rim: 1.5,
    asymmetry: 0,
    roughness: 0.42,
    texture: 0.025,
    textureScale: 4.4,
    clearcoat: 0.18,
    sheen: 0.23,
    scatter: 0.5,
    variation: 0.24
  },
  flow: {
    count: 65,
    speed: 0.65,
    direction: -145,
    swirl: 0.47,
    rotation: 0.76,
    spread: 1.8,
    turbulence: 2,
    edgeCoverage: 0.62,
    chaos: 0.9,
    sizeVariation: 0.48,
    heroScale: 1.28,
    single: false,
    heroTiltX: -20,
    heroTiltY: 28,
    heroTiltZ: 34
  },
  particles: {
    count: 1000,
    size: 0.035,
    speed: 0.85,
    turbulence: 0.6,
    opacity: 0.55,
    color: '#b8d8df',
    smallCount: 85,
    smallSize: 0.085,
    smallSpeed: 1.1,
    smallRotation: 0.55,
    smallColor: '#db2c40'
  },
  physics: {
    enabled: true,
    heroCollisions: true,
    restitution: 0.58,
    friction: 0.24,
    drag: 0.72,
    heroReturn: 1.8,
    heroDamping: 0.85,
    heroMass: 18,
    appearance: 22,
    heroImpact: 4.2,
    heroTargeting: 0.74
  },
  vision: {
    enabled: true,
    color: '#ffffff',
    opacity: 1,
    margin: 1.43,
    offset: 0.37,
    ticks: 120,
    markers: 7,
    speed: 2,
    fontSize: 0.11,
    links: 0.52,
    scan: true,
    labels: true,
    textColor: '#ffffff',
    backgroundColor: '#ffffff',
    backgroundOpacity: 0.17
  },
  light: {
    keyColor: '#dcf5ff',
    key: 3.5,
    keyX: 6,
    keyY: 7,
    keyZ: 5,
    fillColor: '#ed1834',
    fill: 1.6,
    fillX: -7,
    fillY: -2,
    fillZ: 4,
    rimColor: '#a0e3ee',
    rim: 5.2,
    rimX: 5,
    rimY: 5,
    rimZ: -8,
    ambient: 0.28,
    reflection: 0.5,
    glow: 0.75
  },
  camera: {
    fov: 37,
    focus: 13.2,
    aperture: 0.0023,
    blur: 0.013,
    dof: true,
    parallax: 25.15,
    parallaxSmoothing: 1.5,
    zoom: 1.04
  },
  effects: {
    bg: '#11151d',
    fogColor: '#2b2c3b',
    fog: 0.022,
    bloom: 0.25,
    exposure: 1.05,
    vignette: 0.36,
    grain: 0.025,
    saturation: 1.08,
    chromatic: 0.0006,
    quality: 1.75
  }
};

const FIXED_DT = 1 / 90;
const STAGED_CELLS = [
  [-1.3, 1.07, 0.65, -0.35, -0.45],
  [-1.7, 1.12, -0.2, 0.5, 0.45],
  [-7, 1.22, 0.4, 0.75, -0.4],
  [-1.5, 1.05, 1, -0.2, 0.2],
  [7.6, 1.32, 0.4, 1.1, -0.4],
  [5, 1.16, 0.6, 0.3, 0.1],
  [-12, 0.9, 1.3, -0.5, 0.6],
  [-11, 1, 0.7, 0.4, 0.6],
  [-17, 1.05, 0.8, -0.5, 0.3],
  [-23, 0.7, -0.8, 0.5, 1],
  [-2.8, 0.64, 0.65, -0.4, 0.3],
  [-6.5, 0.78, -0.5, 0.6, -0.2],
  [-10.5, 0.85, 0.4, -0.7, 0.4]
];

const loadingEl = document.getElementById('loading');
const progressValueEl = loadingEl ? loadingEl.querySelector('.scene-progress-value') : null;
const sceneHost = document.getElementById('scene');
const heroStory = document.querySelector('.hero-story');
const heroFrame = document.querySelector('.hero-frame');
const toastStack = document.getElementById('toast-stack');

let progressPct = 0;
let sceneDismissed = false;
const loadStartedAt = performance.now();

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
  const remaining = Math.max(0, 2000 - (performance.now() - loadStartedAt));
  window.setTimeout(() => {
    document.body.classList.add('is-scene-ready');
    if (loadingEl) {
      loadingEl.classList.add('is-ready');
      window.setTimeout(() => {
        loadingEl.setAttribute('hidden', '');
      }, 600);
    }
  }, remaining);
}

function showNotice(msg) {
  if (!toastStack) return;
  while (toastStack.children.length >= 3) {
    toastStack.removeChild(toastStack.firstElementChild);
  }
  const item = document.createElement('div');
  item.className = 'toast-item';
  item.textContent = msg;
  toastStack.appendChild(item);
  window.setTimeout(() => {
    item.classList.add('is-leaving');
    window.setTimeout(() => item.remove(), 220);
  }, 3200);
}

const loaderFailsafe = window.setTimeout(dismissLoader, 5000);

function mulberry32(seed = 173) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createCellGeometry(cell, segS = 88, segR = 48) {
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];

  for (let j = 0; j <= segR; j++) {
    const phi = (j / segR) * Math.PI;
    const r = Math.sin(phi);
    const r2 = r * r;
    const profile =
      1 - cell.dent + cell.dent * ((2.2 + cell.rim * 0.9) * r2 - (0.8 + cell.rim * 0.5) * r2 * r2);
    const halfH = cell.thickness * Math.cos(phi) * profile;

    for (let i = 0; i <= segS; i++) {
      const theta = (i / segS) * Math.PI * 2;
      const irreg =
        cell.asymmetry *
        (0.46 * Math.sin(theta * 3 + 0.4) +
          0.26 * Math.cos(theta * 5 - phi * 2) +
          0.18 * Math.sin(theta * 9 + phi * 3));
      const d = cell.radius * r * (1 + irreg * r);
      const z = halfH * (1 + irreg * 0.6) + cell.asymmetry * 0.16 * r2 * Math.sin(theta * 4 + phi * 2);

      positions.push(d * Math.cos(theta), d * Math.sin(theta), z);
      uvs.push(i / segS, j / segR);

      const occ = 1 - cell.dent * (0.68 - 0.68 * MathUtils.smoothstep(r, 0.12, 0.88));
      colors.push(occ, occ, occ);

      if (j < segR && i < segS) {
        const a = j * (segS + 1) + i;
        const b = a + segS + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const normals = geo.attributes.normal;
  const avg = new Vector3();
  const other = new Vector3();
  for (let j = 1; j < segR; j++) {
    const a = j * (segS + 1);
    const b = a + segS;
    avg.fromBufferAttribute(normals, a).add(other.fromBufferAttribute(normals, b)).normalize();
    normals.setXYZ(a, avg.x, avg.y, avg.z);
    normals.setXYZ(b, avg.x, avg.y, avg.z);
  }
  for (let i = 0; i <= segS; i++) {
    normals.setXYZ(i, 0, 0, 1);
    normals.setXYZ(segR * (segS + 1) + i, 0, 0, -1);
  }
  geo.computeBoundingSphere();
  return geo;
}

function createMembraneTexture() {
  const rand = mulberry32(91);
  const octaves = [8, 24, 64, 160].map((count) => ({
    count,
    values: Float32Array.from({ length: count * count }, rand)
  }));
  const weights = [0.18, 0.23, 0.3, 0.29];
  const data = new Uint8Array(512 * 512 * 4);
  const smooth = (t) => t * t * (3 - 2 * t);

  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      let val = 0;
      for (let o = 0; o < octaves.length; o++) {
        const { count, values } = octaves[o];
        const fx = (x / 512) * count;
        const fy = (y / 512) * count;
        const ix = Math.floor(fx);
        const iy = Math.floor(fy);
        const sx = smooth(fx - ix);
        const sy = smooth(fy - iy);
        const at = (dx, dy) => values[((iy + dy) % count) * count + ((ix + dx) % count)];
        val +=
          MathUtils.lerp(
            MathUtils.lerp(at(0, 0), at(1, 0), sx),
            MathUtils.lerp(at(0, 1), at(1, 1), sx),
            sy
          ) * weights[o];
      }
      const idx = (y * 512 + x) * 4;
      const byte = Math.round(val * 255);
      data[idx] = byte;
      data[idx + 1] = byte;
      data[idx + 2] = byte;
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, 512, 512);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function createCellMaterial(settings, membraneTex, colorHex = settings.cell.color) {
  const uniforms = {
    uMembrane: { value: membraneTex },
    uTextureScale: { value: settings.cell.textureScale },
    uTextureStrength: { value: settings.cell.texture },
    uScatter: { value: settings.cell.scatter }
  };

  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: settings.cell.roughness,
    metalness: 0,
    clearcoat: settings.cell.clearcoat,
    clearcoatRoughness: 0.3,
    sheen: settings.cell.sheen,
    sheenColor: new THREE.Color('#f76579'),
    sheenRoughness: 0.6,
    envMapIntensity: settings.light.reflection,
    vertexColors: true
  });

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vMembranePosition;
        varying vec3 vMembraneNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vMembranePosition = position;
        vMembraneNormal = normal;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uMembrane;
        uniform float uTextureScale;
        uniform float uTextureStrength;
        uniform float uScatter;
        varying vec3 vMembranePosition;
        varying vec3 vMembraneNormal;
        float membraneNoise(vec3 p) {
          vec3 weights = pow(abs(normalize(vMembraneNormal)), vec3(4.0));
          weights /= max(dot(weights, vec3(1.0)), 0.0001);
          return texture2D(uMembrane, p.yz).r * weights.x
            + texture2D(uMembrane, p.xz).r * weights.y
            + texture2D(uMembrane, p.xy).r * weights.z;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float membraneColor = membraneNoise(vMembranePosition * uTextureScale * 0.23);
        diffuseColor.rgb *= mix(1.0, 0.72 + membraneColor * 0.5, min(uTextureStrength * 3.0, 1.0));`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        float height = membraneNoise(vMembranePosition * uTextureScale);
        vec3 surfQ0 = dFdx(-vViewPosition);
        vec3 surfQ1 = dFdy(-vViewPosition);
        vec3 surfR1 = cross(surfQ1, normal);
        vec3 surfR2 = cross(normal, surfQ0);
        float surfDet = dot(surfQ0, surfR1) * faceDirection;
        vec3 surfGradient = sign(surfDet) * (dFdx(height) * surfR1 + dFdy(height) * surfR2);
        normal = normalize(abs(surfDet) * normal - uTextureStrength * surfGradient);`
      )
      .replace(
        '#include <opaque_fragment>',
        `float membraneFresnel = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.6);
        float membraneBacklight = pow(saturate(dot(-normal, normalize(vec3(0.6, 0.8, -0.5)))), 2.0);
        outgoingLight += vec3(0.7, 0.018, 0.035) * uScatter
          * (membraneFresnel * 0.4 + membraneBacklight * 0.24);
        #include <opaque_fragment>`
      );
  };
  mat.customProgramCacheKey = () => 'blood-membrane-v1';
  return mat;
}

function createLane(i) {
  const rand = mulberry32(i * 607 + 1049);
  const mod = i % 4;
  const sx = mod < 2 ? 1 : -1;
  const sy = mod % 2 === 0 ? 1 : -1;
  return {
    coverage: ((i * 7) % 10 + 0.5) / 10,
    outerX: sx * (0.4 + rand() * 0.43),
    outerY: sy * (0.4 + rand() * 0.43),
    innerX: (rand() - 0.5) * 1.05,
    innerY: (rand() - 0.5) * 1.05,
    phase: rand() * Math.PI * 2,
    frequency: 0.7 + rand() * 0.6
  };
}

function viewBounds(camCfg, aspect, z) {
  const tangent = Math.tan(MathUtils.degToRad(camCfg.fov) / 2) / camCfg.zoom;
  const height = Math.max(1.5, 16 - z) * tangent;
  return { width: height * aspect, height, tangent };
}

function sampleLane(lane, time, flow, useOuter) {
  const chaos = flow.chaos;
  const phase = lane.phase;
  const tau = time * lane.frequency;
  const width = MathUtils.clamp(0.85 + (flow.spread - 1) * 0.15, 0.75, 1.05);
  const bx = useOuter ? lane.outerX : lane.innerX;
  const by = useOuter ? lane.outerY : lane.innerY;
  return {
    x: width * bx + chaos * (Math.sin(tau * 0.24 + phase) * 0.115 + Math.sin(tau * 0.51 + phase * 2) * 0.045),
    y: width * by + chaos * (Math.cos(tau * 0.21 + phase) * 0.11 + Math.sin(tau * 0.43 + phase * 3) * 0.04),
    dx: chaos * lane.frequency * (Math.cos(tau * 0.24 + phase) * 0.115 * 0.24 + Math.cos(tau * 0.51 + phase * 2) * 0.045 * 0.51),
    dy: chaos * lane.frequency * (-Math.sin(tau * 0.21 + phase) * 0.11 * 0.21 + Math.cos(tau * 0.43 + phase * 3) * 0.04 * 0.43)
  };
}

function depthGrowth(z, appearance = 22) {
  return MathUtils.smoothstep(z, -56, -56 + appearance);
}

function sampleHullPoints(cell, scale) {
  const pts = [];
  for (let j = 0; j <= 8; j++) {
    const phi = (j / 8) * Math.PI;
    const r = Math.sin(phi);
    const r2 = r * r;
    const profile =
      1 - cell.dent + cell.dent * ((2.2 + cell.rim * 0.9) * r2 - (0.8 + cell.rim * 0.5) * r2 * r2);
    const halfH = cell.thickness * Math.cos(phi) * profile * scale;
    const ringCount = j === 0 || j === 8 ? 1 : 16;
    for (let i = 0; i < ringCount; i++) {
      const theta = (i / ringCount) * Math.PI * 2;
      const irreg =
        cell.asymmetry *
        (0.46 * Math.sin(theta * 3 + 0.4) +
          0.26 * Math.cos(theta * 5 - phi * 2) +
          0.18 * Math.sin(theta * 9 + phi * 3));
      const d = cell.radius * r * (1 + irreg * r) * scale;
      pts.push(
        d * Math.cos(theta),
        d * Math.sin(theta),
        halfH * (1 + irreg * 0.6) + cell.asymmetry * 0.16 * r2 * Math.sin(theta * 4 + phi * 2) * scale
      );
    }
  }
  return new Float32Array(pts);
}

function makePose() {
  return { position: new Vector3(), rotation: new Quaternion() };
}

function readPose(rec, out) {
  const t = rec.body.translation();
  const r = rec.body.rotation();
  out.position.set(t.x, t.y, t.z);
  out.rotation.set(r.x, r.y, r.z, r.w);
}

class PhysicsWorld {
  constructor(settings, cellsData, smallData, aspect = 16 / 9) {
    this.settings = settings;
    this.aspect = aspect;
    this.random = mulberry32(1938);
    this.world = new RAPIER.World({ x: 0, y: 0, z: 0 });
    this.world.timestep = FIXED_DT;
    this.world.numSolverIterations = 6;
    this.world.maxCcdSubsteps = 4;
    this.events = new RAPIER.EventQueue(true);
    this.colliderRecords = new Map();
    this.accumulator = 0;
    this.time = 0;
    this.impactPulse = 0;
    this.heroRestRotation = new Quaternion();
    this.heroRotationError = new Quaternion();
    this.heroInverseRotation = new Quaternion();
    this.heroAnchor = { x: 0, y: 0, z: 1.8 };

    this.hero = this.createBody({ x: 0, y: 0, z: 1.8, phase: 0, pace: 1 }, 'hero');
    this.cells = cellsData.map((d, i) => this.createBody(d, 'cell', i));
    this.smallCells = smallData.map((d, i) => this.createBody(d, 'small', i));
    this.records = [...this.cells, ...this.smallCells];
    this.syncAll();
    this.records.forEach((rec) => {
      if (rec.data.lane && rec.active) {
        const t = rec.body.translation();
        rec.body.setTranslation(this.streamPosition(rec, t.z), true);
      }
      this.setFlowVelocity(rec);
      this.snap(rec);
    });
  }

  createBody(data, kind, index = 0) {
    const isHero = kind === 'hero';
    const rot = new Quaternion().setFromEuler(
      new Euler(data.rx ?? data.phase, data.ry ?? data.phase * 0.7, data.rz ?? data.phase)
    );
    const desc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(data.x * this.settings.flow.spread, data.y * this.settings.flow.spread, data.z)
      .setRotation(rot)
      .setCanSleep(false)
      .setCcdEnabled(true)
      .setAngularDamping(isHero ? 0 : 0.22)
      .setLinearDamping(0);

    return {
      body: this.world.createRigidBody(desc),
      data,
      kind,
      collider: null,
      active: true,
      scale: 1,
      colliderScale: 0,
      previous: makePose(),
      current: makePose(),
      rendered: makePose(),
      aimSeed: mulberry32(index * 119 + 37)(),
      hasHitHero: false,
      aimOffset: { x: Math.cos(data.phase * 1.7) * 0.95, y: Math.sin(data.phase * 1.7) * 0.7 },
      targetHero: false,
      lastHit: -10,
      passedHero: !!data.lane && data.z > 3.3
    };
  }

  snap(rec) {
    readPose(rec, rec.current);
    rec.previous.position.copy(rec.current.position);
    rec.previous.rotation.copy(rec.current.rotation);
    rec.rendered.position.copy(rec.current.position);
    rec.rendered.rotation.copy(rec.current.rotation);
  }

  isPeripheral(rec) {
    return !!rec.data.lane && rec.data.lane.coverage < this.settings.flow.edgeCoverage;
  }

  setAspect(aspect) {
    this.aspect = aspect;
  }

  streamPosition(rec, z) {
    const { flow, camera, cell } = this.settings;
    if (rec.targetHero && z < this.heroAnchor.z - 1) {
      const dir = MathUtils.degToRad(flow.direction);
      const rem = this.heroAnchor.z - z;
      return {
        x: this.heroAnchor.x + rec.aimOffset.x - Math.cos(dir) * rem * 0.09,
        y: this.heroAnchor.y + rec.aimOffset.y - Math.sin(dir) * rem * 0.09,
        z
      };
    }
    const lane = sampleLane(
      rec.data.lane,
      this.time,
      flow,
      this.isPeripheral(rec) || rec.hasHitHero || rec.passedHero
    );
    const bounds = viewBounds(camera, this.aspect, z);
    const peel = MathUtils.smoothstep(z, 2, 12) * cell.radius * rec.scale * 1.35;
    return {
      x: lane.x * bounds.width + Math.sign(rec.data.lane.outerX) * peel,
      y: lane.y * bounds.height + Math.sign(rec.data.lane.outerY) * peel,
      z
    };
  }

  scaleFor(rec) {
    const { flow, particles } = this.settings;
    if (rec.kind === 'hero') return flow.heroScale;
    if (rec.kind === 'small') return rec.data.scale * particles.smallSize;
    return rec.data.scale * (1 + (rec.data.tint - 0.5) * flow.sizeVariation);
  }

  updateShape(rec, scale) {
    const pts = sampleHullPoints(this.settings.cell, Math.max(Math.min(rec.scale, 0.015), scale));
    if (rec.collider) {
      rec.collider.setShape(new RAPIER.ConvexPolyhedron(pts));
    } else {
      const colDesc = RAPIER.ColliderDesc.convexHull(pts);
      if (!colDesc) return;
      rec.collider = this.world.createCollider(colDesc, rec.body);
      this.colliderRecords.set(rec.collider.handle, rec);
      if (rec.kind === 'hero') {
        rec.collider.setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
      }
    }
    rec.colliderScale = scale;
    rec.collider.setMass(rec.kind === 'hero' ? this.settings.physics.heroMass : Math.max(0.003, scale ** 3));
    rec.collider.setContactSkin(Math.min(0.012, this.settings.cell.radius * scale * 0.008));
    rec.collider.setRestitution(this.settings.physics.restitution);
    rec.collider.setFriction(this.settings.physics.friction);
    rec.collider.setSensor(
      !this.settings.physics.enabled || (rec.kind === 'hero' && !this.settings.physics.heroCollisions)
    );
  }

  syncAll() {
    const { flow, physics } = this.settings;
    const all = [this.hero, ...this.records];
    for (const rec of all) {
      const active =
        rec.kind === 'hero' ||
        (!flow.single &&
          (rec.kind === 'cell'
            ? this.cells.indexOf(rec) < flow.count
            : this.smallCells.indexOf(rec) < this.settings.particles.smallCount));
      rec.active = active;
      rec.body.setEnabled(active);
      rec.scale = this.scaleFor(rec);
      rec.targetHero =
        rec.kind === 'cell' &&
        !rec.hasHitHero &&
        !rec.passedHero &&
        !this.isPeripheral(rec) &&
        rec.aimSeed < physics.heroTargeting;
      const g = rec.kind === 'hero' ? 1 : depthGrowth(rec.body.translation().z, physics.appearance);
      this.updateShape(rec, rec.scale * Math.max(0.015, g));
    }

    this.heroRestRotation.setFromEuler(
      new Euler(
        MathUtils.degToRad(flow.heroTiltX),
        MathUtils.degToRad(flow.heroTiltY),
        MathUtils.degToRad(flow.heroTiltZ)
      )
    );
    this.hero.body.setTranslation(this.heroAnchor, true);
    this.hero.body.setRotation(this.heroRestRotation, true);
    this.hero.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.hero.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.snap(this.hero);
  }

  restoreHero() {
    const { heroReturn, heroDamping } = this.settings.physics;
    const body = this.hero.body;
    const pos = body.translation();
    const lv = body.linvel();
    const rot = body.rotation();
    const av = body.angvel();

    const dx = this.heroAnchor.x - pos.x;
    const dy = this.heroAnchor.y - pos.y;
    const dz = this.heroAnchor.z - pos.z;

    this.heroInverseRotation.set(rot.x, rot.y, rot.z, rot.w).invert();
    const err = this.heroRotationError.copy(this.heroRestRotation).multiply(this.heroInverseRotation).normalize();
    if (err.w < 0) err.set(-err.x, -err.y, -err.z, -err.w);

    const sinHalf = Math.hypot(err.x, err.y, err.z);
    const angle = 2 * Math.atan2(sinHalf, err.w);
    const factor = sinHalf > 1e-8 ? angle / sinHalf : 2;

    if (
      Math.hypot(dx, dy, dz) < 0.00015 &&
      angle < 0.00015 &&
      Math.hypot(lv.x, lv.y, lv.z) < 0.001 &&
      Math.hypot(av.x, av.y, av.z) < 0.001
    ) {
      body.setTranslation(this.heroAnchor, false);
      body.setRotation(this.heroRestRotation, false);
      body.setLinvel({ x: 0, y: 0, z: 0 }, false);
      body.setAngvel({ x: 0, y: 0, z: 0 }, false);
      return;
    }

    const k = heroReturn * heroReturn;
    const c = 2 * heroDamping * heroReturn;
    body.setLinvel(
      {
        x: lv.x + (dx * k - lv.x * c) * FIXED_DT,
        y: lv.y + (dy * k - lv.y * c) * FIXED_DT,
        z: lv.z + (dz * k - lv.z * c) * FIXED_DT
      },
      true
    );
    body.setAngvel(
      {
        x: av.x + (err.x * factor * k - av.x * c) * FIXED_DT,
        y: av.y + (err.y * factor * k - av.y * c) * FIXED_DT,
        z: av.z + (err.z * factor * k - av.z * c) * FIXED_DT
      },
      true
    );
  }

  flowVelocity(rec) {
    const { flow, particles } = this.settings;
    const isSmall = rec.kind === 'small';
    const speed = (isSmall ? particles.smallSpeed : flow.speed) * 3.6 * rec.data.pace;
    const dir = MathUtils.degToRad(flow.direction);
    const phase = rec.data.phase;
    const swirl = flow.swirl;
    const turb = isSmall ? particles.turbulence * 0.3 : flow.turbulence;
    const pos = rec.body.translation();

    const wallX = Math.max(0, Math.abs(pos.x) - 10 * flow.spread) * -Math.sign(pos.x) * 0.65;
    const wallY = Math.max(0, Math.abs(pos.y) - 7 * flow.spread) * -Math.sign(pos.y) * 0.65;

    const vel = {
      x:
        Math.cos(dir) * speed * 0.09 +
        Math.sin(this.time * 0.4 + phase) * swirl * 0.42 +
        Math.sin(this.time * 0.8 + phase * 2) * turb * 0.2 +
        wallX,
      y:
        Math.sin(dir) * speed * 0.09 +
        Math.cos(this.time * 0.32 + phase) * swirl * 0.3 +
        Math.cos(this.time * 0.7 + phase * 2) * turb * 0.16 +
        wallY,
      z: speed
    };

    if (rec.data.lane && !rec.targetHero && speed > 0.01) {
      const lane = sampleLane(
        rec.data.lane,
        this.time,
        flow,
        this.isPeripheral(rec) || rec.hasHitHero || rec.passedHero
      );
      const bounds = viewBounds(this.settings.camera, this.aspect, pos.z);
      const target = this.streamPosition(rec, pos.z);
      const u = MathUtils.clamp((pos.z - 2) / 10, 0, 1);
      const peelV = 0.6 * u * (1 - u) * speed * this.settings.cell.radius * rec.scale * 1.35;
      vel.x =
        lane.dx * bounds.width -
        lane.x * bounds.tangent * this.aspect * speed +
        (target.x - pos.x) * 0.55 +
        Math.sign(rec.data.lane.outerX) * peelV;
      vel.y =
        lane.dy * bounds.height -
        lane.y * bounds.tangent * speed +
        (target.y - pos.y) * 0.55 +
        Math.sign(rec.data.lane.outerY) * peelV;
      vel.z = speed * (1 + Math.sin(this.time * 0.29 + phase) * flow.chaos * 0.14);
      return vel;
    }

    if (rec.targetHero && speed > 0.01 && pos.z < this.heroAnchor.z - 0.5) {
      const hp = this.hero.body.translation();
      const travelT = Math.max((hp.z - pos.z) / speed, 0.4);
      const vx = (hp.x + rec.aimOffset.x - pos.x) / travelT;
      const vy = (hp.y + rec.aimOffset.y - pos.y) / travelT;
      vel.x = MathUtils.lerp(vel.x, MathUtils.clamp(vx, -speed * 0.8, speed * 0.8), 0.92);
      vel.y = MathUtils.lerp(vel.y, MathUtils.clamp(vy, -speed * 0.8, speed * 0.8), 0.92);
    }

    return vel;
  }

  setFlowVelocity(rec) {
    rec.body.setLinvel(this.flowVelocity(rec), true);
    const rot = rec.kind === 'small' ? this.settings.particles.smallRotation : this.settings.flow.rotation;
    const p = rec.data.phase;
    rec.body.setAngvel({ x: Math.sin(p) * rot, y: Math.cos(p) * rot * 0.7, z: Math.sin(p * 2) * rot * 0.55 }, true);
  }

  recycle(rec) {
    const { flow } = this.settings;
    const rand = this.random;
    rec.hasHitHero = false;
    rec.passedHero = false;
    rec.targetHero = rec.kind === 'cell' && !this.isPeripheral(rec) && rec.aimSeed < this.settings.physics.heroTargeting;

    const targetHero = rec.targetHero;
    const z = -58 - rand() * 5;
    const dir = MathUtils.degToRad(flow.direction);
    const rem = this.heroAnchor.z - z;
    const ang = rand() * Math.PI * 2;
    const rad = this.settings.cell.radius * flow.heroScale * (0.25 + rand() * 0.55);

    rec.aimOffset.x = Math.cos(ang) * rad;
    rec.aimOffset.y = Math.sin(ang) * rad * 0.8;

    const x =
      this.heroAnchor.x +
      (targetHero ? rec.aimOffset.x + (rand() - 0.5) : (rand() - 0.5) * 23 * flow.spread) -
      (targetHero ? Math.cos(dir) * rem * 0.09 : 0);
    const y =
      this.heroAnchor.y +
      (targetHero ? rec.aimOffset.y + (rand() - 0.5) : (rand() - 0.5) * 15 * flow.spread) -
      (targetHero ? Math.sin(dir) * rem * 0.09 : 0);

    rec.body.setTranslation(rec.data.lane ? this.streamPosition(rec, z) : { x, y, z }, true);
    rec.body.setRotation(
      new Quaternion().setFromEuler(new Euler(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI)),
      true
    );
    this.setFlowVelocity(rec);
    this.snap(rec);
  }

  tick() {
    const { physics, flow, particles } = this.settings;
    const linBlend = 1 - Math.exp(-physics.drag * FIXED_DT);
    const angBlend = 1 - Math.exp(-0.55 * FIXED_DT);

    this.restoreHero();
    const prevLv = this.hero.body.linvel();
    const prevAv = this.hero.body.angvel();
    this.hero.previous.position.copy(this.hero.current.position);
    this.hero.previous.rotation.copy(this.hero.current.rotation);

    for (const rec of this.records) {
      if (!rec.active) continue;
      const pos = rec.body.translation();
      const bounds = viewBounds(this.settings.camera, this.aspect, pos.z);
      if (rec.data.lane && pos.z > this.heroAnchor.z + 1.5) {
        rec.passedHero = true;
        rec.targetHero = false;
      }
      if (
        pos.z > 20 + this.settings.cell.radius * rec.scale ||
        Math.abs(pos.x) > Math.max(40, bounds.width * 1.6) ||
        Math.abs(pos.y) > Math.max(30, bounds.height * 1.6)
      ) {
        this.recycle(rec);
      }

      rec.previous.position.copy(rec.current.position);
      rec.previous.rotation.copy(rec.current.rotation);

      const lv = rec.body.linvel();
      const targetV = this.flowVelocity(rec);
      rec.body.setLinvel(
        {
          x: MathUtils.lerp(lv.x, targetV.x, linBlend),
          y: MathUtils.lerp(lv.y, targetV.y, linBlend),
          z: MathUtils.lerp(lv.z, targetV.z, linBlend)
        },
        true
      );

      const av = rec.body.angvel();
      const rot = rec.kind === 'small' ? particles.smallRotation : flow.rotation;
      const p = rec.data.phase;
      rec.body.setAngvel(
        {
          x: MathUtils.lerp(av.x, Math.sin(p) * rot, angBlend),
          y: MathUtils.lerp(av.y, Math.cos(p) * rot * 0.7, angBlend),
          z: MathUtils.lerp(av.z, Math.sin(p * 2) * rot * 0.55, angBlend)
        },
        true
      );

      const g = depthGrowth(rec.body.translation().z, physics.appearance);
      const targetScale = rec.scale * Math.max(0.015, g);
      if (Math.abs(targetScale - rec.colliderScale) > Math.max(0.001, rec.scale * 0.045) || (g === 1 && rec.colliderScale !== rec.scale)) {
        this.updateShape(rec, targetScale);
      }
    }

    this.impactPulse *= Math.exp(-3.8 * FIXED_DT);
    this.world.step(this.events);

    let hit = false;
    this.events.drainCollisionEvents((h1, h2, started) => {
      if (!started || !physics.enabled || !physics.heroCollisions || !this.hero.collider) return;
      const otherHandle = h1 === this.hero.collider.handle ? h2 : h2 === this.hero.collider.handle ? h1 : null;
      const rec = this.colliderRecords.get(otherHandle);
      if (!rec || rec.kind === 'hero' || this.time - rec.lastHit < 0.5) return;
      rec.hasHitHero = true;
      rec.targetHero = false;
      rec.lastHit = this.time;
      hit = true;
    });

    if (hit) {
      const lv = this.hero.body.linvel();
      const av = this.hero.body.angvel();
      const imp = physics.heroImpact;
      const dLv = new Vector3(lv.x - prevLv.x, lv.y - prevLv.y, lv.z - prevLv.z).multiplyScalar(imp);
      const dAv = new Vector3(av.x - prevAv.x, av.y - prevAv.y, av.z - prevAv.z).multiplyScalar(imp);
      this.impactPulse = Math.min(1, Math.max(this.impactPulse, dLv.length() * 2 + dAv.length()));
      dLv.add(new Vector3(prevLv.x, prevLv.y, prevLv.z)).clampLength(0, 2.5);
      dAv.add(new Vector3(prevAv.x, prevAv.y, prevAv.z)).clampLength(0, 2.2);
      this.hero.body.setLinvel(dLv, true);
      this.hero.body.setAngvel(dAv, true);
    }

    this.time += FIXED_DT;
    readPose(this.hero, this.hero.current);
    for (const rec of this.records) {
      if (rec.active) readPose(rec, rec.current);
    }
  }

  step(dt) {
    this.accumulator += Math.min(Math.max(dt, 0), 0.1);
    while (this.accumulator + 1e-10 >= FIXED_DT) {
      this.tick();
      this.accumulator = Math.max(0, this.accumulator - FIXED_DT);
    }
    const alpha = this.accumulator / FIXED_DT;
    for (const rec of [this.hero, ...this.records]) {
      if (!rec.active) continue;
      rec.rendered.position.lerpVectors(rec.previous.position, rec.current.position, alpha);
      rec.rendered.rotation.slerpQuaternions(rec.previous.rotation, rec.current.rotation, alpha);
    }
  }
}

const MAX_GLYPHS = 700;
const fmtSigned = (v) => `${v >= 0 ? '+' : '-'}${Math.abs(v).toFixed(2)}`;

class LineBatch {
  constructor(capacity, color, opacity) {
    this.data = new Float32Array(capacity * 6);
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.data, 3).setUsage(THREE.DynamicDrawUsage));
    this.material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthTest: true,
      depthWrite: false,
      toneMapped: false
    });
    this.object = new THREE.LineSegments(this.geometry, this.material);
    this.object.frustumCulled = false;
    this.count = 0;
  }
  clear() {
    this.count = 0;
  }
  segment(x0, y0, x1, y1, z = 0) {
    const idx = this.count * 6;
    if (idx + 6 > this.data.length) return;
    this.data.set([x0, y0, z, x1, y1, z], idx);
    this.count++;
  }
  commit() {
    this.geometry.setDrawRange(0, this.count * 2);
    this.geometry.attributes.position.needsUpdate = true;
  }
}

function createGlyphAtlas() {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ+-./:_%()[]?';
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.font = '600 48px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], (i % 16) * 32 + 16, Math.floor(i / 16) * 64 + 48);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;

  const positions = new Float32Array(MAX_GLYPHS * 12);
  const uvs = new Float32Array(MAX_GLYPHS * 8);
  const indices = new Uint16Array(MAX_GLYPHS * 6);
  for (let i = 0; i < MAX_GLYPHS; i++) {
    indices.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2).setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color: '#ffffff',
    transparent: true,
    opacity: 1,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;

  return { chars, cols: 16, rows: 3, positions, uvs, geometry, material, mesh, count: 0 };
}

class VisionOverlay {
  constructor(settings) {
    this.settings = settings;
    this.scene = new THREE.Scene();
    this.root = new THREE.Group();
    this.plane = new THREE.Group();
    this.scene.add(this.root);
    this.root.add(this.plane);

    this.random = mulberry32(513);
    this.nodes = [];
    this.analysisTime = 0;
    this.lastTime = 0;
    this.cameraLocal = new Vector3();
    this.invQuat = new Quaternion();
    this.facingSide = 1;
    this.heroYaw = new Euler(0, 0, 0, 'YXZ');

    const col = settings.vision.color;
    this.frameBatch = new LineBatch(480, col, 0.27);
    this.rulerBatch = new LineBatch(320, col, 0.72);
    this.markerBatch = new LineBatch(280, col, 0.95);
    this.linkBatch = new LineBatch(120, col, settings.vision.links);
    this.scanBatch = new LineBatch(8, col, 0.33);

    this.labelBgGeo = new THREE.BufferGeometry();
    this.labelBgPos = new Float32Array(25 * 12);
    const bgIdx = new Uint16Array(25 * 6);
    for (let i = 0; i < 25; i++) {
      bgIdx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    }
    this.labelBgGeo.setAttribute('position', new THREE.BufferAttribute(this.labelBgPos, 3).setUsage(THREE.DynamicDrawUsage));
    this.labelBgGeo.setIndex(new THREE.BufferAttribute(bgIdx, 1));
    this.labelBgMat = new THREE.MeshBasicMaterial({
      color: settings.vision.backgroundColor,
      transparent: true,
      opacity: settings.vision.backgroundOpacity,
      depthTest: true,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide
    });
    this.labelBgMesh = new THREE.Mesh(this.labelBgGeo, this.labelBgMat);
    this.labelBgMesh.frustumCulled = false;
    this.labelBgMesh.renderOrder = 4;

    this.glyphs = createGlyphAtlas();
    this.plane.add(
      this.frameBatch.object,
      this.rulerBatch.object,
      this.markerBatch.object,
      this.linkBatch.object,
      this.scanBatch.object,
      this.labelBgMesh,
      this.glyphs.mesh
    );

    const count = settings.vision.markers;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + 0.1;
      const rad = 0.68 * settings.cell.radius;
      const x = Math.cos(ang) * rad;
      const y = Math.sin(ang) * rad;
      this.nodes.push({
        sector: i,
        x,
        y,
        fromX: x,
        fromY: y,
        toX: x,
        toY: y,
        start: 0,
        duration: 2 + this.random() * 3,
        phase: this.random() * Math.PI * 2
      });
    }
  }

  surfaceDepth() {
    let maxZ = 0;
    const { dent, rim, thickness } = this.settings.cell;
    for (let j = 0; j <= 40; j++) {
      const phi = (j / 40) * Math.PI * 0.5;
      const r = Math.sin(phi);
      const r2 = r * r;
      const p = 1 - dent + dent * ((2.2 + rim * 0.9) * r2 - (0.8 + rim * 0.5) * r2 * r2);
      maxZ = Math.max(maxZ, Math.abs(thickness * Math.cos(phi) * p));
    }
    return maxZ;
  }

  pushQuad(arr, count, x, y, w, h, z) {
    const i = count * 12;
    arr.set([x, y, z, x + w, y, z, x + w, y + h, z, x, y + h, z], i);
  }

  addText(str, x, y, size, z = 0.01) {
    const gw = size * 0.6;
    let cx = x;
    for (let i = 0; i < str.length; i++) {
      if (this.glyphs.count >= MAX_GLYPHS) break;
      const ch = str[i];
      const idx = this.glyphs.chars.indexOf(ch);
      if (idx >= 0) {
        const col = idx % this.glyphs.cols;
        const row = Math.floor(idx / this.glyphs.cols);
        const u0 = col / this.glyphs.cols;
        const u1 = (col + 1) / this.glyphs.cols;
        const v1 = 1 - row / this.glyphs.rows;
        const v0 = 1 - (row + 1) / this.glyphs.rows;

        this.pushQuad(this.glyphs.positions, this.glyphs.count, cx, y, gw, size, z);
        this.glyphs.uvs.set([u0, v0, u1, v0, u1, v1, u0, v1], this.glyphs.count * 8);
        this.glyphs.count++;
      }
      cx += gw;
    }
  }

  update(heroPose, heroScale, camera, sceneTime, impactPulse) {
    const dt = Math.max(0, sceneTime - this.lastTime);
    this.lastTime = sceneTime;
    this.analysisTime += dt * this.settings.vision.speed;

    this.root.position.copy(heroPose.position);
    this.root.quaternion.copy(heroPose.rotation);
    this.root.scale.setScalar(heroScale);

    this.invQuat.copy(heroPose.rotation).invert();
    this.cameraLocal.copy(camera.position).sub(heroPose.position).applyQuaternion(this.invQuat);
    if (Math.abs(this.cameraLocal.z) > 0.3) {
      this.facingSide = this.cameraLocal.z >= 0 ? 1 : -1;
    }
    const zPlane = this.surfaceDepth() + this.settings.vision.offset;
    this.plane.position.set(0, 0, this.facingSide * zPlane);
    this.plane.rotation.set(0, this.facingSide === 1 ? 0 : Math.PI, 0);

    const h = this.settings.cell.radius * this.settings.vision.margin;
    const alpha = Math.min(1, 1 + 0.2 * impactPulse);

    this.frameBatch.material.opacity = 0.27 * alpha;
    this.rulerBatch.material.opacity = 0.72 * alpha;
    this.markerBatch.material.opacity = 0.95 * alpha;
    this.linkBatch.material.opacity = this.settings.vision.links * alpha;
    this.scanBatch.material.opacity = 0.33 * alpha;
    this.labelBgMat.opacity = this.settings.vision.backgroundOpacity * alpha;
    this.glyphs.material.opacity = alpha;

    this.frameBatch.clear();
    this.rulerBatch.clear();
    this.markerBatch.clear();
    this.linkBatch.clear();
    this.scanBatch.clear();
    this.glyphs.count = 0;

    // Dashed outer frame
    const dash = h / 65;
    const stepH = dash * 3;
    for (let x = -h; x < h; x += stepH) {
      const x1 = Math.min(x + dash, h);
      this.frameBatch.segment(x, h, x1, h);
      this.frameBatch.segment(x, -h, x1, -h);
    }
    const stepV = dash * 4;
    for (let y = -h; y < h; y += stepV) {
      const y1 = Math.min(y + dash, h);
      this.frameBatch.segment(-h, y, -h, y1);
      this.frameBatch.segment(h, y, h, y1);
    }

    // 121 outward ticks top and bottom + corner brackets
    const ticks = this.settings.vision.ticks;
    for (let i = 0; i <= ticks; i++) {
      const x = -h + (i / ticks) * h * 2;
      const len = i % 10 === 0 ? 0.055 * h : i % 5 === 0 ? 0.033 * h : 0.015 * h;
      this.rulerBatch.segment(x, h, x, h + len);
      this.rulerBatch.segment(x, -h, x, -h - len);
    }
    const cb = 0.085 * h;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        this.rulerBatch.segment(sx * h, sy * h, sx * (h - cb), sy * h);
        this.rulerBatch.segment(sx * h, sy * h, sx * h, sy * (h - cb));
      }
    }

    // Update markers
    const count = this.nodes.length;
    for (let i = 0; i < count; i++) {
      const node = this.nodes[i];
      if (this.analysisTime - node.start >= node.duration) {
        node.fromX = node.x;
        node.fromY = node.y;
        const sectorAngle = (node.sector / count) * Math.PI * 2;
        const sectorSpan = ((Math.PI * 2) / count) * 0.4;
        const ang = sectorAngle + (this.random() * 2 - 1) * sectorSpan;
        const rad = (0.4 + this.random() * 0.5) * this.settings.cell.radius;
        node.toX = Math.cos(ang) * rad;
        node.toY = Math.sin(ang) * rad;
        node.start = this.analysisTime;
        node.duration = 2 + this.random() * 3;
      }
      const u = MathUtils.smoothstep((this.analysisTime - node.start) / node.duration, 0, 1);
      node.x = MathUtils.lerp(node.fromX, node.toX, u);
      node.y = MathUtils.lerp(node.fromY, node.toY, u);

      const ms = 0.0737;
      const arm = ms * 0.52;
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          const cx = node.x + sx * ms;
          const cy = node.y + sy * ms;
          this.markerBatch.segment(cx, cy, cx - sx * arm, cy);
          this.markerBatch.segment(cx, cy, cx, cy - sy * arm);
        }
      }
    }

    // Two nearest-neighbor links
    const linked = new Set();
    for (let i = 0; i < count; i++) {
      const a = this.nodes[i];
      const dists = [];
      for (let j = 0; j < count; j++) {
        if (i === j) continue;
        const b = this.nodes[j];
        dists.push({ j, d: Math.hypot(a.x - b.x, a.y - b.y) });
      }
      dists.sort((p, q) => p.d - q.d);
      for (let k = 0; k < Math.min(2, dists.length); k++) {
        const j = dists[k].j;
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (linked.has(key)) continue;
        linked.add(key);
        const b = this.nodes[j];
        this.linkBatch.segment(a.x, a.y, b.x, b.y);
      }
    }

    // Scan chord
    const scanY = Math.sin(0.8 * this.analysisTime) * this.settings.cell.radius;
    const chord = Math.sqrt(Math.max(0, this.settings.cell.radius ** 2 - scanY ** 2));
    if (chord > 0.05) {
      this.scanBatch.segment(-chord, scanY, chord, scanY);
      this.scanBatch.segment(-chord * 0.98, scanY + 0.017, chord * 0.98, scanY + 0.017);
    }

    // Labels with overlap avoidance
    const fontSize = this.settings.vision.fontSize;
    const gw = fontSize * 0.6;
    const placed = [];
    let bgCount = 0;
    const qT = Math.floor(this.analysisTime * 9) / 9;

    for (let i = 0; i < count; i++) {
      const node = this.nodes[i];
      const v = 0.18 * Math.sin(0.7 * qT + node.phase);
      const label = `${String(i + 1).padStart(2, '0')} ${fmtSigned(node.x / this.settings.cell.radius)} ${fmtSigned(
        node.y / this.settings.cell.radius
      )} ${fmtSigned(v)}`;
      const w = label.length * gw;
      let lx = MathUtils.clamp(node.x + 1.6 * 0.0737, -h + 0.04, h - w - 0.04);
      let ly = node.y + 1.3 * 0.0737;

      for (let step = 0; step < 8; step++) {
        const collides = placed.some(
          (r) => lx < r.x + r.w + 0.04 && lx + w + 0.04 > r.x && ly < r.y + fontSize + 0.03 && ly + fontSize + 0.03 > r.y
        );
        if (!collides) break;
        const dir = step % 2 === 0 ? 1 : -1;
        const mult = Math.floor(step / 2) + 1;
        ly = node.y + 1.3 * 0.0737 + dir * mult * 1.55 * fontSize;
      }

      placed.push({ x: lx, y: ly, w });
      if (Math.hypot(lx - node.x, ly - node.y) > 0.22) {
        this.markerBatch.segment(node.x, node.y, lx, ly + fontSize * 0.5);
      }
      if (bgCount < 25) {
        this.pushQuad(this.labelBgPos, bgCount++, lx - 0.015, ly, w + 0.035, fontSize, 0.005);
      }
      this.addText(label, lx, ly, fontSize, 0.01);
    }

    // Corner HUD captions
    this.heroYaw.setFromQuaternion(heroPose.rotation, 'YXZ');
    const yawDeg = MathUtils.radToDeg(this.heroYaw.y);
    const capSize = fontSize * 0.83;
    const trkSize = fontSize * 0.75;
    const frames = String(Math.floor(sceneTime * 24)).padStart(6, '0');
    this.addText(`MEMBRANE 01 / ORBIT ${fmtSigned(yawDeg)}`, -h, h + 0.12, capSize, 0.01);
    this.addText(`${frames} FRAMES  07 PTS`, -h, -h - 0.19, capSize, 0.01);
    const statusStr = impactPulse > 0.15 ? 'IMPACT / TRACKING' : 'LIVE / TRACKING';
    this.addText(statusStr, h - statusStr.length * trkSize * 0.6, -h - 0.19, trkSize, 0.01);

    this.frameBatch.commit();
    this.rulerBatch.commit();
    this.markerBatch.commit();
    this.linkBatch.commit();
    this.scanBatch.commit();
    this.labelBgGeo.setDrawRange(0, bgCount * 6);
    this.labelBgGeo.attributes.position.needsUpdate = true;
    this.glyphs.geometry.setDrawRange(0, this.glyphs.count * 6);
    this.glyphs.geometry.attributes.position.needsUpdate = true;
    this.glyphs.geometry.attributes.uv.needsUpdate = true;
  }
}

function createBackgroundTexture(settings) {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 864;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = settings.effects.bg;
  ctx.fillRect(0, 0, 1536, 864);

  const glows = [
    [1450, -80, 1250, settings.light.rimColor, 0.7125],
    [1630, 100, 620, settings.light.keyColor, 0.6375],
    [90, 690, 820, settings.light.fillColor, 0.316],
    [730, 770, 550, '#0b0d15', 0.6]
  ];

  for (const [x, y, rad, hex, alpha] of glows) {
    const c = new THREE.Color(hex);
    const r = Math.round(c.r * 255);
    const g = Math.round(c.g * 255);
    const b = Math.round(c.b * 255);
    const grad = ctx.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, `rgba(${r},${g},${b},${alpha})`);
    grad.addColorStop(0.45, `rgba(${r},${g},${b},${alpha * 0.4})`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1536, 864);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSpectrumBars() {
  const container = document.querySelector('.sample-spectrum');
  if (!container) return;
  container.replaceChildren();
  for (let i = 0; i < 32; i++) {
    const bar = document.createElement('span');
    if (i % 6 === 3) bar.className = 'is-peak';
    for (let k = 0; k < 4; k++) {
      const level = 0.22 + ((47 * i + 13 * i * i + k * (19 * i + 31)) % 79) / 100;
      bar.style.setProperty(`--bar-level-${k}`, level.toFixed(2));
    }
    const duration = 4.2 + ((11 * i) % 23) * 0.1;
    bar.style.setProperty('--bar-duration', `${duration.toFixed(1)}s`);
    bar.style.setProperty('--bar-delay', `${(-0.23 * i).toFixed(2)}s`);
    container.appendChild(bar);
  }
}

function setupAboutInteractions() {
  const aboutTitle = document.getElementById('clinic-title');
  const benefitsGrid = document.querySelector('.clinic-benefits');
  const countEls = Array.from(document.querySelectorAll('.clinic-count'));
  const targets = countEls.map((el) => Number.parseInt(el.dataset.target || el.textContent || '0', 10));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (aboutTitle && !reducedMotion && 'IntersectionObserver' in window) {
    aboutTitle.classList.add('has-line-reveal');
    const titleObs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.25) {
            aboutTitle.classList.add('is-revealed');
          } else if (!entry.isIntersecting) {
            aboutTitle.classList.remove('is-revealed');
          }
        }
      },
      { threshold: [0, 0.25] }
    );
    titleObs.observe(aboutTitle);
  }

  if (benefitsGrid && !reducedMotion && 'IntersectionObserver' in window) {
    const buildOdometer = (el, val) => {
      const str = String(val);
      el.replaceChildren();
      for (const ch of str) {
        const digit = Number.parseInt(ch, 10);
        const wrap = document.createElement('span');
        wrap.className = 'odometer-digit';
        const track = document.createElement('span');
        track.className = 'odometer-track';
        for (let d = 0; d <= 9; d++) {
          const cell = document.createElement('span');
          cell.textContent = String(d);
          track.appendChild(cell);
        }
        track.style.transform = 'translateY(0%)';
        wrap.appendChild(track);
        wrap.dataset.targetDigit = String(Number.isNaN(digit) ? 0 : digit);
        el.appendChild(wrap);
      }
    };

    const setOdometer = (el, reset = false) => {
      el.querySelectorAll('.odometer-digit').forEach((wrap, idx) => {
        const track = wrap.querySelector('.odometer-track');
        if (!track) return;
        const d = reset ? 0 : Number.parseInt(wrap.dataset.targetDigit || '0', 10);
        track.style.transitionDelay = reset ? '0ms' : `${idx * 90}ms`;
        track.style.transform = `translateY(-${d * 10}%)`;
      });
    };

    countEls.forEach((el, idx) => buildOdometer(el, targets[idx]));

    const gridObs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.25) {
            requestAnimationFrame(() => countEls.forEach((el) => setOdometer(el, false)));
          } else if (!entry.isIntersecting) {
            countEls.forEach((el) => setOdometer(el, true));
          }
        }
      },
      { threshold: [0, 0.25] }
    );
    gridObs.observe(benefitsGrid);
  }
}

function setupCatalogExpand() {
  const expandBtn = document.querySelector('.test-expand');
  const previewCards = Array.from(document.querySelectorAll('.test-card-preview'));
  if (!expandBtn || previewCards.length === 0) return;

  expandBtn.removeAttribute('hidden');
  const setCollapsed = (collapsed) => {
    expandBtn.setAttribute('aria-expanded', String(!collapsed));
    expandBtn.textContent = collapsed ? 'See all capabilities' : 'Show fewer capabilities';
    previewCards.forEach((card) => {
      if (collapsed) card.setAttribute('inert', '');
      else card.removeAttribute('inert');
    });
  };
  setCollapsed(true);

  expandBtn.addEventListener('click', () => {
    const isExpanded = expandBtn.getAttribute('aria-expanded') === 'true';
    setCollapsed(isExpanded);
  });
}

function setupHeroNav() {
  const links = Array.from(document.querySelectorAll('.lab-nav a, .lab-brand'));
  const navLinks = Array.from(document.querySelectorAll('.lab-nav a'));
  const notes = Array.from(document.querySelectorAll('.lab-note'));
  const compactMq = window.matchMedia('(max-width: 767px), (pointer: coarse) and (max-height: 480px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  for (const link of links) {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href') || '';
      if (!href.startsWith('#')) return;
      e.preventDefault();
      const targetId = href.slice(1);
      navLinks.forEach((n) => {
        if (n.getAttribute('href') === href) n.setAttribute('aria-current', 'location');
        else n.removeAttribute('aria-current');
      });
      notes.forEach((note) => {
        if (note.id === targetId) note.classList.add('is-highlighted');
        else note.classList.remove('is-highlighted');
      });

      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.focus({ preventScroll: true });
        if (compactMq.matches || targetId === 'about' || targetId === 'tests' || targetId === 'screens') {
          targetEl.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
        }
      }
    });
  }
}

function setupDeviceOptimizedInteractions() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // 1. Desktop cursor-reactive spotlight + magnetic CTA pull
  if (finePointer && !reducedMotion) {
    document.querySelectorAll('.test-card, .screen-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      });
    });

    document.querySelectorAll('.lab-cta').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.12;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
        btn.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  } else {
    // 2. Touch-optimized tap-to-activate liquid scan tiles
    const tiles = Array.from(document.querySelectorAll('.clinic-benefit'));
    if (tiles.length > 0) {
      tiles[0].classList.add('is-touched');
      tiles.forEach((tile) => {
        tile.addEventListener('click', () => {
          tiles.forEach((t) => t.classList.remove('is-touched'));
          tile.classList.add('is-touched');
        });
      });
    }
  }

  // 3. Auto-scrolling screenshot strip + Carousel Depth + Drag Lift
  const strip = document.querySelector('[data-autoscroll-strip]');
  if (strip) {
    const cards = Array.from(strip.querySelectorAll('.screen-card'));
    const updateDepth = () => {
      if (reducedMotion || cards.length === 0) return;
      const rect = strip.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      cards.forEach((card) => {
        const cr = card.getBoundingClientRect();
        const cardCenter = cr.left + cr.width / 2;
        const norm = Math.max(-1, Math.min(1, (cardCenter - center) / (rect.width * 0.65)));
        const absN = Math.abs(norm);
        card.style.setProperty('--depth-scale', (1 - absN * 0.065).toFixed(3));
        card.style.setProperty('--depth-ry', `${(-norm * 6).toFixed(2)}deg`);
        card.style.setProperty('--depth-opacity', (1 - absN * 0.22).toFixed(3));
      });
    };
    strip.addEventListener('scroll', updateDepth, { passive: true });
    window.addEventListener('resize', updateDepth, { passive: true });
    updateDepth();

    // Desktop drag-to-scroll with click-vs-drag guard
    if (finePointer) {
      let dragging = false;
      let moved = false;
      let startX = 0;
      let startScroll = 0;

      strip.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        dragging = true;
        moved = false;
        startX = e.clientX;
        startScroll = strip.scrollLeft;
        strip.classList.add('is-dragging');
      });

      window.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 5) moved = true;
        strip.scrollLeft = startScroll - dx;
      });

      window.addEventListener('pointerup', () => {
        if (!dragging) return;
        dragging = false;
        strip.classList.remove('is-dragging');
      });

      strip.addEventListener(
        'click',
        (e) => {
          if (moved) {
            e.preventDefault();
            e.stopPropagation();
            moved = false;
          }
        },
        true
      );
    }

    if (!reducedMotion) {
      let paused = false;
      let resumeTimer = 0;
      let dir = 1;
      const pause = (ms = 3200) => {
        paused = true;
        window.clearTimeout(resumeTimer);
        if (ms > 0) {
          resumeTimer = window.setTimeout(() => {
            paused = false;
          }, ms);
        }
      };

      strip.addEventListener('pointerenter', () => pause(0));
      strip.addEventListener('pointerleave', () => pause(800));
      strip.addEventListener('touchstart', () => pause(3500), { passive: true });
      strip.addEventListener('wheel', () => pause(3500), { passive: true });

      let lastTick = performance.now();
      let floatScroll = strip.scrollLeft;
      const stepStrip = (now) => {
        const dt = Math.min(0.05, (now - lastTick) / 1000);
        lastTick = now;
        if (!paused && !document.hidden) {
          const maxScroll = strip.scrollWidth - strip.clientWidth;
          if (maxScroll > 12) {
            const rect = strip.getBoundingClientRect();
            if (rect.bottom > 0 && rect.top < window.innerHeight) {
              if (Math.abs(strip.scrollLeft - floatScroll) > 3) {
                floatScroll = strip.scrollLeft;
              }
              floatScroll += dir * 34 * dt;
              if (floatScroll >= maxScroll) {
                floatScroll = maxScroll;
                dir = -1;
              } else if (floatScroll <= 0) {
                floatScroll = 0;
                dir = 1;
              }
              strip.scrollLeft = floatScroll;
              updateDepth();
            }
          }
        }
        requestAnimationFrame(stepStrip);
      };
      requestAnimationFrame(stepStrip);
    }
  }

  // 5. Dark Mode Wipe (ViewTransition circular clip-path)
  const themeBtn = document.querySelector('.theme-toggle');
  if (themeBtn) {
    const applyTheme = (dark) => {
      document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
      themeBtn.setAttribute('aria-pressed', String(dark));
      showNotice(dark ? 'Night Shift clinical mode enabled' : 'Clinical Daylight mode enabled');
    };
    themeBtn.addEventListener('click', (e) => {
      const nextDark = document.documentElement.getAttribute('data-theme') !== 'dark';
      const rect = themeBtn.getBoundingClientRect();
      const x = e.clientX || rect.left + rect.width / 2;
      const y = e.clientY || rect.top + rect.height / 2;
      const maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

      if (!reducedMotion && typeof document.startViewTransition === 'function') {
        const vt = document.startViewTransition(() => applyTheme(nextDark));
        vt.ready.then(() => {
          document.documentElement.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxR}px at ${x}px ${y}px)`] },
            { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
          );
        });
      } else {
        applyTheme(nextDark);
      }
    });
  }

  // 6. Text Decode on clinical kickers & case ID
  if (!reducedMotion) {
    const glyphs = '0123456789ABCDEF#+-';
    const decodeEl = (el) => {
      const target = el.dataset.decodeText || el.textContent || '';
      el.dataset.decodeText = target;
      let frame = 0;
      const total = 10;
      const timer = window.setInterval(() => {
        frame++;
        const progress = frame / total;
        el.textContent = target
          .split('')
          .map((ch, idx) => {
            if (ch === ' ' || idx / target.length < progress) return ch;
            return glyphs[(frame + idx * 3) % glyphs.length];
          })
          .join('');
        if (frame >= total) {
          window.clearInterval(timer);
          el.textContent = target;
        }
      }, 32);
    };

    const decodeTargets = Array.from(document.querySelectorAll('.clinic-kicker, .test-kicker, .lab-sample h2'));
    if ('IntersectionObserver' in window) {
      const decObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              decodeEl(entry.target);
              decObs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.4 }
      );
      decodeTargets.forEach((el) => decObs.observe(el));
    }
  }

  // 7. Responder Avatar Fan-Out & APK Download Toast
  const fan = document.querySelector('.responder-fan');
  if (fan) {
    fan.addEventListener('click', () => {
      fan.classList.toggle('is-fanned');
      showNotice('Verified network: ASHA workers, EMTs, RNs & Medical Officers');
    });
  }

  const apkBtn = document.querySelector('.lab-cta--secondary');
  if (apkBtn) {
    apkBtn.addEventListener('click', () => {
      showNotice('Opening AroggyaGram v1.0.4 Android APK release (5.63 MB)');
    });
  }

  // 8. In-Browser Interactive Triage Simulator + Leaflet Map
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

  if (simInput && runBtn && outTitle) {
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

    const COORDS = {
      patient: [9.5569, 76.7867],
      responder: [9.5612, 76.7815],
      maryqueens: [9.5522, 76.8015],
      chc: [9.5592, 76.7795],
      chirakkadavu: [9.5485, 76.7755],
      pharmacy: [9.5595, 76.7918]
    };

    let kanjiMap = null;
    let routePolyline = null;
    let patientPulse = null;

    const initLeaflet = () => {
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
          iconSize: [14, 14],
          iconAnchor: [7, 7]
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

      [
        { coords: COORDS.maryqueens, cls: 'lf-pin--hospital', short: 'MaryQueens (1.8 km)', info: 'MaryQueens Mission Hospital · 1.8 km · 24/7 Trauma & ICU' },
        { coords: COORDS.chc, cls: 'lf-pin--chc', short: 'Kanjirappally CHC', info: 'Kanjirappally General CHC · 2.4 km · Diagnostics & Pharmacy' },
        { coords: COORDS.chirakkadavu, cls: 'lf-pin--chc', short: 'Chirakkadavu PHC', info: 'Chirakkadavu PHC · 3.1 km · ASHA Coordination Hub' },
        { coords: COORDS.pharmacy, cls: 'lf-pin--pharmacy', short: "St. Dominic's 24/7", info: "St. Dominic's 24/7 Pharmacy · 2.0 km · Insulin & BP Stock" },
        { coords: COORDS.responder, cls: 'lf-pin--responder', short: 'Responder (1.1 km)', info: 'Arjun Nair · 1.1 km · Verified First Responder (95/100 match)' }
      ].forEach((m) => {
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
    };

    const CARDIAC = ['chest pain', 'crushing chest', 'heart attack', 'left arm', 'pressure in chest', 'tightness in chest', 'jaw pain'];
    const RESP = ['cannot breathe', "can't breathe", 'gasping', 'difficulty breathing', 'choking', 'turning blue'];
    const NEURO = ['stroke', 'face drooping', 'slurred speech', 'unconscious', 'passed out', 'seizure', 'fainted'];
    const TRAUMA = ['cannot get up', "can't get up", 'unable to stand', 'severe bleeding', 'head injury', 'fracture'];

    const evaluateSim = (notify = false) => {
      const text = (simInput.value || '').trim().toLowerCase();
      const hasCardiac = CARDIAC.some((t) => text.includes(t));
      const hasResp = RESP.some((t) => text.includes(t));
      const hasNeuro = NEURO.some((t) => text.includes(t));
      const hasTrauma = TRAUMA.some((t) => text.includes(t));
      const isEmergency = hasCardiac || hasResp || hasNeuro || hasTrauma;

      let vuln = 15;
      const warnings = [];
      if (ctxAlone && ctxAlone.checked) {
        vuln += 25;
        warnings.push('Lives alone without immediate supervision (+25).');
      }
      if (ctxElderly && ctxElderly.checked) {
        vuln += 20;
        warnings.push('Age 70+ elevated complication risk (+20).');
      }
      if (ctxMobility && ctxMobility.checked) {
        vuln += 25;
        warnings.push('Impaired mobility complicates self-care (+25).');
      }

      const isDiabeticUrgent =
        (text.includes('insulin') || text.includes('sugar') || text.includes('diabet')) &&
        (text.includes('missed') || text.includes('shaky') || text.includes('dizzy'));
      if (isDiabeticUrgent) {
        vuln += 20;
        warnings.push('Missed medication with hypoglycemia signs (+20).');
      }

      let title = 'Routine Community Care Case';
      let risk = 'LOW';
      let riskClass = 'risk-badge--low';
      let state = 'ASSIGNED';
      let pathway = 'Volunteer Care Support';
      let directives = [
        'Cleared by SafetyEngine: No acute life-safety red flags.',
        'Matched to nearest verified volunteer for pharmacy pickup & check-in.',
        'Schedule follow-up verification in 4 hours.'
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
          : 'Major Trauma / Unable to Stand';
        directives = [
          'CRITICAL: Deterministic SafetyEngine bypassed volunteer queue.',
          'Initiate immediate 108 Emergency Ambulance dispatch to GPS coordinates.',
          'Alert registered family caregivers & nearest ASHA hub.'
        ];
      } else if (isDiabeticUrgent || vuln >= 60) {
        risk = 'HIGH';
        riskClass = 'risk-badge--high';
        state = 'MATCHING -> ASSIGNED';
        pathway = 'Priority Responder + Clinic';
        title = isDiabeticUrgent ? 'Urgent Insulin Refill & Check' : 'High-Vulnerability Care Case';
        directives = [
          "Priority community dispatch via St. Dominic's 24/7 Pharmacy.",
          'First Responder verifies blood glucose & delivers insulin cold-pack.',
          'Escalate to Kanjirappally CHC if dizziness persists.'
        ];
      } else if (vuln >= 35 || text.includes('fever') || text.includes('cough')) {
        risk = 'MODERATE';
        riskClass = 'risk-badge--moderate';
        state = 'MATCHING -> ASSIGNED';
        pathway = 'Local Volunteer Escort';
      }

      vuln = Math.min(100, vuln);
      outTitle.textContent = title;
      outRisk.textContent = risk;
      outRisk.className = `risk-badge ${riskClass}`;
      outState.textContent = state;
      outVuln.textContent = `${vuln} / 100`;
      outPathway.textContent = pathway;
      outLatency.textContent = isEmergency ? '14 ms (Deterministic)' : '380 ms (Gemini + Rules)';

      outDirectives.className = `sim-directives${isEmergency ? ' is-emergency' : ''}`;
      outDirectives.replaceChildren();
      const heading = document.createElement('strong');
      heading.textContent = isEmergency ? 'Deterministic Safety Directives' : 'Orchestrator Action Plan';
      const list = document.createElement('ul');
      [...directives, ...warnings].forEach((line) => {
        const li = document.createElement('li');
        li.textContent = line;
        list.appendChild(li);
      });
      outDirectives.append(heading, list);

      outMatchCard.replaceChildren();
      if (isEmergency) {
        if (routePolyline) {
          routePolyline.setLatLngs([COORDS.patient, COORDS.maryqueens]);
          routePolyline.setStyle({ color: '#d62828' });
        }
        if (patientPulse) patientPulse.setStyle({ color: '#d62828', fillColor: '#d62828' });

        const h = document.createElement('strong');
        h.style.color = '#b42318';
        h.textContent = '108 Emergency Override';
        const p = document.createElement('p');
        p.style.margin = '6px 0 8px';
        p.textContent = 'Untrained volunteer matching is disabled for acute red-flag triggers.';
        const target = document.createElement('div');
        target.innerHTML = '<strong>Target: MaryQueens Mission</strong><br><span>1.8 km · 24/7 Trauma &amp; ICU</span>';
        outMatchCard.append(h, p, target);
      } else {
        if (routePolyline) {
          routePolyline.setLatLngs([COORDS.responder, COORDS.patient]);
          routePolyline.setStyle({ color: '#2563eb' });
        }
        if (patientPulse) patientPulse.setStyle({ color: '#005448', fillColor: '#005448' });

        const distScore = 36;
        const skillScore = isDiabeticUrgent ? 30 : 25;
        const availScore = 15;
        const relScore = 14;
        const total = distScore + skillScore + availScore + relScore;

        const h = document.createElement('strong');
        h.style.color = '#0d6b5d';
        h.textContent = `Match Score (${total}/100)`;
        const sub = document.createElement('div');
        sub.style.margin = '6px 0';
        sub.innerHTML = `<strong>Arjun Nair · 1.1 km away</strong><br><span>First Responder · ${simLang && simLang.value === 'ml' ? 'Malayalam Fluent' : 'Bilingual'}</span>`;
        const br = document.createElement('div');
        br.textContent = `Distance ${distScore}/40 · Skills ${skillScore}/30 · Availability ${availScore}/15`;
        const bar = document.createElement('div');
        bar.className = 'match-score-bar';
        const fill = document.createElement('div');
        fill.style.width = `${total}%`;
        bar.appendChild(fill);
        outMatchCard.append(h, sub, br, bar);
      }

      if (notify) showNotice(`${title}: ${state}`);
    };

    const applyPreset = (key, notify = false) => {
      const p = PRESETS[key];
      if (!p) return;
      presetBtns.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-preset') === key));
      if (simLang) simLang.value = p.lang;
      if (ctxAlone) ctxAlone.checked = p.alone;
      if (ctxElderly) ctxElderly.checked = p.elderly;
      if (ctxMobility) ctxMobility.checked = p.mobility;
      simInput.value = p.text;
      evaluateSim(notify);
    };

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => applyPreset(btn.getAttribute('data-preset'), true));
    });
    runBtn.addEventListener('click', () => evaluateSim(true));
    [ctxAlone, ctxElderly, ctxMobility, simLang].forEach((el) => {
      if (el) el.addEventListener('change', () => evaluateSim(false));
    });

    if (document.readyState === 'complete') initLeaflet();
    else window.addEventListener('load', initLeaflet);
    applyPreset('cardiac', false);
  }

  // 4. Staggered scroll-triggered reveals
  if (!reducedMotion && 'IntersectionObserver' in window) {
    const revealTargets = Array.from(document.querySelectorAll('.test-card:not(.test-card-preview), .membership-card, .faq-item'));
    revealTargets.forEach((el, idx) => {
      el.setAttribute('data-reveal', '');
      el.style.transitionDelay = `${(idx % 3) * 55}ms`;
    });
    const revObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            revObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );
    revealTargets.forEach((el) => revObs.observe(el));
  }
}

async function initScene() {
  buildSpectrumBars();
  setupAboutInteractions();
  setupCatalogExpand();
  setupHeroNav();
  setupDeviceOptimizedInteractions();

  setProgress(10);
  if (!sceneHost) {
    dismissLoader();
    return;
  }
  setProgress(35);

  try {
    await RAPIER.init();
  } catch {
    dismissLoader();
    return;
  }
  setProgress(60);

  const compactMq = window.matchMedia('(max-width: 767px), (pointer: coarse) and (max-height: 480px)');
  const getSize = () => ({
    w: sceneHost.clientWidth || window.innerWidth,
    h: sceneHost.clientHeight || window.innerHeight
  });
  let { w, h } = getSize();

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  } catch {
    dismissLoader();
    return;
  }

  const getPixelRatio = () =>
    Math.min(window.devicePixelRatio || 1, compactMq.matches ? 1.35 : W.effects.quality);

  renderer.setPixelRatio(getPixelRatio());
  renderer.setSize(w, h);
  renderer.setClearColor(W.effects.bg, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = W.effects.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;
  renderer.domElement.setAttribute('aria-label', 'Live three-dimensional red blood cell flow');
  sceneHost.appendChild(renderer.domElement);

  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    showNotice('Graphics context interrupted. Reload the page to restore the 3D scene.');
  });

  const scene = new THREE.Scene();
  const bgTexture = createBackgroundTexture(W);
  scene.background = bgTexture;
  scene.fog = new THREE.FogExp2(W.effects.fogColor, W.effects.fog);

  const camera = new THREE.PerspectiveCamera(W.camera.fov, w / h, 0.1, 90);
  camera.position.set(0, 0, 16);
  camera.lookAt(0, 0, 1.8);

  // PMREM environment map
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#10151b');
  const addEnvCard = (col, mult, pos, size) => {
    const c = new THREE.Color(col).multiplyScalar(mult);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size[0], size[1]),
      new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
    );
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
  };
  addEnvCard('#d6f1fa', 3, [7, 9, 4], [9, 5]);
  addEnvCard('#ec2942', 2, [-7, -3, 3], [7, 8]);
  addEnvCard('#9edfea', 2.5, [5, 4, -8], [5, 9]);
  scene.environment = pmrem.fromScene(envScene, 0.035).texture;
  pmrem.dispose();

  // Lights
  const hemi = new THREE.HemisphereLight('#b4d5e6', '#370511', W.light.ambient);
  scene.add(hemi);
  const addDirLight = (col, intensity, x, y, z) => {
    const l = new THREE.DirectionalLight(col, intensity);
    l.position.set(x, y, z);
    scene.add(l);
  };
  addDirLight(W.light.keyColor, W.light.key, W.light.keyX, W.light.keyY, W.light.keyZ);
  addDirLight(W.light.fillColor, W.light.fill, W.light.fillX, W.light.fillY, W.light.fillZ);
  addDirLight(W.light.rimColor, W.light.rim, W.light.rimX, W.light.rimY, W.light.rimZ);

  // Cell geometries & materials
  const membraneTex = createMembraneTexture();
  const mainMat = createCellMaterial(W, membraneTex, W.cell.color);
  const smallMat = createCellMaterial(W, membraneTex, W.particles.smallColor);

  const heroGeo = createCellGeometry(W.cell, 144, 80);
  const streamGeo = createCellGeometry(W.cell, 88, 48);
  const smallGeo = createCellGeometry(W.cell, 24, 14);

  const heroMesh = new THREE.Mesh(heroGeo, mainMat);
  scene.add(heroMesh);

  // Generate stream & small cell data
  const streamRand = mulberry32(821);
  const streamData = [];
  for (let i = 0; i < 140; i++) {
    let x = (streamRand() - 0.5) * 25;
    let y = (streamRand() - 0.5) * 16;
    let z = -9 - streamRand() * 28;
    let scale = 0.35 + streamRand() * 0.7;
    let rx = streamRand() * Math.PI;
    let ry = (streamRand() - 0.5) * 2.4;
    let rz = streamRand() * Math.PI * 2;

    if (i < STAGED_CELLS.length) {
      const s = STAGED_CELLS[i];
      z = s[0];
      scale = s[1];
      rx = s[2];
      ry = s[3];
      rz = s[4];
    }

    streamData.push({
      x,
      y,
      z,
      scale,
      rx,
      ry,
      rz,
      phase: streamRand() * Math.PI * 2,
      pace: 0.65 + streamRand() * 0.65,
      tint: streamRand(),
      spin: (streamRand() - 0.5) * 1.0,
      lane: createLane(i)
    });
  }

  const smallData = [];
  for (let i = 0; i < 350; i++) {
    smallData.push({
      x: (streamRand() - 0.5) * 25,
      y: (streamRand() - 0.5) * 16,
      z: -30 + streamRand() * 41,
      scale: 0.55 + streamRand() * 0.95,
      phase: streamRand() * Math.PI * 2,
      pace: 0.7 + streamRand() * 0.8
    });
  }

  const streamMesh = new THREE.InstancedMesh(streamGeo, mainMat, 140);
  streamMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const tintColor = new THREE.Color();
  for (let i = 0; i < 140; i++) {
    const g = 1 - streamData[i].tint * W.cell.variation;
    tintColor.setRGB(g, g, g);
    streamMesh.setColorAt(i, tintColor);
  }
  streamMesh.instanceColor.needsUpdate = true;
  scene.add(streamMesh);

  const smallMesh = new THREE.InstancedMesh(smallGeo, smallMat, 350);
  smallMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(smallMesh);

  // Plasma dust points
  const dustRand = mulberry32(221);
  const dustCount = W.particles.count;
  const dustBase = [];
  const dustPos = new Float32Array(dustCount * 3);
  const dustScale = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    const x = (dustRand() - 0.5) * 31;
    const y = (dustRand() - 0.5) * 21;
    const z = -56 + dustRand() * 69;
    const phase = dustRand() * Math.PI * 2;
    const scale = 0.4 + dustRand() * 1.3;
    const pace = 0.5 + dustRand();
    dustBase.push({ x, y, z, phase, scale, pace });
    dustPos[i * 3] = x;
    dustPos[i * 3 + 1] = y;
    dustPos[i * 3 + 2] = z;
    dustScale[i] = scale;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3).setUsage(THREE.DynamicDrawUsage));
  dustGeo.setAttribute('aScale', new THREE.BufferAttribute(dustScale, 1));
  const dustUniforms = {
    uSize: { value: W.particles.size * h * getPixelRatio() },
    uFocus: { value: W.camera.focus },
    uAperture: { value: W.camera.aperture },
    uOpacity: { value: W.particles.opacity },
    uColor: { value: new THREE.Color(W.particles.color) }
  };
  const dustMat = new THREE.ShaderMaterial({
    uniforms: dustUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aScale;
      uniform float uSize;
      uniform float uFocus;
      uniform float uAperture;
      varying float vAlpha;
      varying float vDefocus;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float d = length(mv.xyz);
        float vis = smoothstep(-56.0, -32.0, position.z) * (1.0 - smoothstep(10.0, 16.0, position.z));
        float defocus = min(abs(d - uFocus) * uAperture * 90.0, 5.0);
        vDefocus = defocus;
        vAlpha = vis * exp(-0.018 * d) / (1.0 + 0.35 * defocus);
        gl_PointSize = clamp(uSize * aScale / max(d, 1.0) * (1.0 + defocus), 1.0, 55.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      uniform vec3 uColor;
      varying float vAlpha;
      varying float vDefocus;
      void main() {
        float r = length(gl_PointCoord - vec2(0.5)) * 2.0;
        if (r > 1.0) discard;
        float disc = 1.0 - smoothstep(0.25, 1.0, r);
        float a = disc * uOpacity * vAlpha;
        gl_FragColor = vec4(uColor * (1.2 + 0.5 * disc), a);
      }
    `
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  const physics = new PhysicsWorld(W, streamData, smallData, w / h);
  const vision = new VisionOverlay(W);

  // Composer pipeline
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bokehPass = new BokehPass(scene, camera, {
    focus: W.camera.focus,
    aperture: W.camera.aperture,
    maxblur: W.camera.blur
  });
  const origBokehRender = bokehPass.render.bind(bokehPass);
  bokehPass.render = (rend, writeBuf, readBuf, delta, mask) => {
    const prevBg = scene.background;
    const prevDust = dustPoints.visible;
    scene.background = null;
    dustPoints.visible = false;
    origBokehRender(rend, writeBuf, readBuf, delta, mask);
    scene.background = prevBg;
    dustPoints.visible = prevDust;
  };
  composer.addPass(bokehPass);

  const bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), W.effects.bloom, 0.65, 0.85);
  composer.addPass(bloomPass);

  const gradePass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uChromatic: { value: W.effects.chromatic },
      uSaturation: { value: W.effects.saturation },
      uVignette: { value: W.effects.vignette },
      uGrain: { value: W.effects.grain },
      uTime: { value: 0 }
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
      uniform float uChromatic;
      uniform float uSaturation;
      uniform float uVignette;
      uniform float uGrain;
      uniform float uTime;
      varying vec2 vUv;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      void main() {
        vec2 off = (vUv - 0.5) * uChromatic;
        float r = texture2D(tDiffuse, vUv + off).r;
        float g = texture2D(tDiffuse, vUv).g;
        float b = texture2D(tDiffuse, vUv - off).b;
        vec3 col = vec3(r, g, b);
        float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(vec3(lum), col, uSaturation);
        float v = smoothstep(0.18, 0.73, length((vUv - 0.5) * vec2(1.05, 1.0)));
        col *= 1.0 - uVignette * v;
        float n = hash(vUv * 500.0 + uTime);
        col += (n - 0.5) * uGrain * 0.25;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  composer.addPass(gradePass);
  composer.addPass(new OutputPass());

  // Mouse parallax + Scroll state
  const pointerTarget = { x: 0, y: 0 };
  const pointerSmooth = { x: 0, y: 0 };
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || e.target !== renderer.domElement) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointerTarget.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointerTarget.y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
  });
  document.addEventListener('mouseleave', () => {
    pointerTarget.x = 0;
    pointerTarget.y = 0;
  });

  let rawScroll = 0;
  let smoothScroll = 0;
  const updateRawScroll = () => {
    if (!heroStory) return;
    const rect = heroStory.getBoundingClientRect();
    if (compactMq.matches) {
      const stageH = Math.max(520, window.innerHeight * 0.82);
      rawScroll = MathUtils.clamp(-rect.top / (0.72 * stageH), 0, 1);
    } else {
      const dist = Math.max(1, heroStory.offsetHeight - window.innerHeight);
      rawScroll = MathUtils.clamp(-rect.top / dist, 0, 1);
    }
  };
  window.addEventListener('scroll', updateRawScroll, { passive: true });
  updateRawScroll();
  smoothScroll = rawScroll;

  const updateViewport = () => {
    const s = getSize();
    w = s.w;
    h = s.h;
    const dpr = getPixelRatio();
    const aspect = w / h;
    camera.aspect = aspect;
    if (compactMq.matches) {
      camera.zoom = W.camera.zoom * Math.min(1, aspect / 0.78);
      camera.setViewOffset(w, h, 0, -h * 0.15, w, h);
    } else {
      camera.zoom = W.camera.zoom;
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloomPass.setSize(w, h);
    dustUniforms.uSize.value = W.particles.size * h * dpr;
    physics.setAspect(aspect);
  };
  updateViewport();
  window.addEventListener('resize', updateViewport);

  const dummyMatrix = new THREE.Matrix4();
  const dummyScale = new THREE.Vector3();
  const clock = new THREE.Clock();

  function syncMeshes() {
    heroMesh.position.copy(physics.hero.rendered.position);
    heroMesh.quaternion.copy(physics.hero.rendered.rotation);
    heroMesh.scale.setScalar(physics.hero.scale);

    let sIdx = 0;
    for (const rec of physics.cells) {
      if (!rec.active) continue;
      const g = depthGrowth(rec.rendered.position.z, W.physics.appearance);
      dummyScale.setScalar(rec.scale * g);
      dummyMatrix.compose(rec.rendered.position, rec.rendered.rotation, dummyScale);
      streamMesh.setMatrixAt(sIdx++, dummyMatrix);
    }
    streamMesh.count = sIdx;
    streamMesh.instanceMatrix.needsUpdate = true;

    let mIdx = 0;
    for (const rec of physics.smallCells) {
      if (!rec.active) continue;
      const g = depthGrowth(rec.rendered.position.z, W.physics.appearance);
      dummyScale.setScalar(rec.scale * g);
      dummyMatrix.compose(rec.rendered.position, rec.rendered.rotation, dummyScale);
      smallMesh.setMatrixAt(mIdx++, dummyMatrix);
    }
    smallMesh.count = mIdx;
    smallMesh.instanceMatrix.needsUpdate = true;
  }

  function renderFrame(dt) {
    const scrollBlend = 1 - Math.exp(-11 * dt);
    if (Math.abs(rawScroll - smoothScroll) < 0.0001) smoothScroll = rawScroll;
    else smoothScroll = MathUtils.lerp(smoothScroll, rawScroll, scrollBlend);

    const centering = MathUtils.smoothstep(smoothScroll, 0.1, 0.38);
    const retreat = 2.8 * MathUtils.smoothstep(smoothScroll, 0.4, 0.72);
    const framing = compactMq.matches ? 0 : MathUtils.smoothstep(smoothScroll, 0.74, 1.0);

    if (heroFrame) {
      if (compactMq.matches) {
        heroFrame.style.removeProperty('--frame-inset');
        heroFrame.style.removeProperty('--scene-scale');
        heroFrame.style.removeProperty('--hero-content-scale');
      } else {
        const inset = 24 * framing;
        const sceneScale = Math.max(1 - (2 * inset) / w, 1 - (2 * inset) / h);
        heroFrame.style.setProperty('--frame-inset', `${inset.toFixed(2)}px`);
        heroFrame.style.setProperty('--scene-scale', sceneScale.toFixed(5));
        heroFrame.style.setProperty('--hero-content-scale', (16 / (16 + retreat)).toFixed(5));
      }
    }

    const pBlend = 1 - Math.exp(-dt / W.camera.parallaxSmoothing);
    pointerSmooth.x = MathUtils.lerp(pointerSmooth.x, pointerTarget.x, pBlend);
    pointerSmooth.y = MathUtils.lerp(pointerSmooth.y, pointerTarget.y, pBlend);

    const pxScale = compactMq.matches ? 0 : 1 - centering;
    const ambientX = compactMq.matches ? Math.sin(physics.time * 0.45) * 0.52 : 0;
    const ambientY = compactMq.matches ? Math.cos(physics.time * 0.35) * 0.32 : 0;
    camera.position.set(
      pointerSmooth.x * W.camera.parallax * pxScale + ambientX,
      -pointerSmooth.y * W.camera.parallax * 0.6 * pxScale + ambientY,
      16 + retreat
    );
    camera.lookAt(0, 0, 1.8);

    const focus = 13.2 + retreat;
    bokehPass.uniforms.focus.value = focus;
    dustUniforms.uFocus.value = focus;
    gradePass.uniforms.uTime.value = physics.time;

    // Update plasma dust
    const flowDir = MathUtils.degToRad(W.flow.direction);
    const posAttr = dustGeo.attributes.position;
    for (let i = 0; i < dustCount; i++) {
      const p = dustBase[i];
      p.z += dt * W.particles.speed * p.pace * 3.6;
      p.x += dt * W.particles.speed * 0.13 * Math.cos(flowDir);
      p.y += dt * W.particles.speed * 0.13 * Math.sin(flowDir);
      if (p.z > 18) {
        p.z = -58 - dustRand() * 5;
        p.x = (dustRand() - 0.5) * 31;
        p.y = (dustRand() - 0.5) * 21;
      }
      posAttr.setXYZ(
        i,
        p.x + 0.6 * Math.sin(0.25 * physics.time + p.phase),
        p.y + 0.36 * Math.cos(0.35 * physics.time + p.phase),
        p.z
      );
    }
    posAttr.needsUpdate = true;

    physics.step(dt);
    syncMeshes();
    vision.update(physics.hero.rendered, physics.hero.scale, camera, physics.time, physics.impactPulse);

    composer.render();

    // Rebuild depth on screen buffer so Vision Overlay is occluded by nearer cells
    const gl = renderer.getContext();
    renderer.clearDepth();
    const prevBg = scene.background;
    const prevDust = dustPoints.visible;
    scene.background = null;
    dustPoints.visible = false;
    gl.colorMask(false, false, false, false);
    renderer.render(scene, camera);
    gl.colorMask(true, true, true, true);
    scene.background = prevBg;
    dustPoints.visible = prevDust;

    renderer.render(vision.scene, camera);
  }

  setProgress(90);
  renderFrame(0.016);
  window.clearTimeout(loaderFailsafe);
  dismissLoader();

  function loop() {
    requestAnimationFrame(loop);
    const rect = heroStory ? heroStory.getBoundingClientRect() : null;
    const onScreen = !rect || (rect.bottom > 0 && rect.top < window.innerHeight);
    if (document.hidden || !onScreen) {
      clock.getDelta();
      return;
    }
    const dt = Math.min(clock.getDelta(), 0.05);
    renderFrame(dt);
  }
  loop();
}

initScene().catch(() => {
  dismissLoader();
});

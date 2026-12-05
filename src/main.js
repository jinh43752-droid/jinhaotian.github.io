import { PACK_BRAND, PACK_THEMES, PACK_PATTERNS, PACK_ARTWORK, RARITY_META, CARD_POOL } from './cards-config.js';
import { mountHeader, mountCollectionMotion } from '../assets/ui/header.js';
import { createSoundController } from './sound.js';
import { createArtwork, escapeHtml } from './card-art.js';

const $ = (sel) => document.querySelector(sel);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const rand = (min, max) => min + Math.random() * (max - min);
const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
const pickDifferent = (options, previous) => pickOne(options.filter(option => option !== previous));

const stageEl = $('#stage');
const orbitCardLayer = $('#orbitCardLayer');
const pack = $('#pack');
const tearFlap = $('#tearFlap');
const grabZone = $('#grabZone');
const groundShadow = $('#groundShadow');
const againBtn = $('#againBtn');
const liveStatus = $('#liveStatus');
const lightJet = $('#lightJet');
const jetAnchor = $('#jetAnchor');
const confettiCanvas = $('#confettiCanvas');
const ctx2d = confettiCanvas.getContext('2d');

const pouchFaces = [...pack.querySelectorAll(':scope > .pouch-face')];
const bodyLip = $('#bodyLip');
const packCat = $('#packCat');

// 初始化品牌文案
$('#brandLogo').textContent = PACK_BRAND.logo;
$('#backLogo').textContent = PACK_BRAND.logo;

const sound = createSoundController();

document.documentElement.dataset.studioLight = 'day';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).get('motion') === 'reduce';
const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

/* ---------- 阻尼弹簧求解器 ---------- */
class SpringValue {
  constructor(initial = 0, response = 0.5, bounce = 0) {
    this.x = initial;
    this.to = initial;
    this.v = 0;
    this.configure(response, bounce);
  }
  configure(response, bounce = 0) {
    const omega = (2 * Math.PI) / response;
    this.k = omega * omega;
    this.c = (4 * Math.PI * (1 - bounce)) / response;
    return this;
  }
  step(dt) {
    this.v += (this.k * (this.to - this.x) - this.c * this.v) * dt;
    this.x += this.v * dt;
  }
}

function createSpringGroup(initObj, response, bounce) {
  const out = {};
  for (const [k, val] of Object.entries(initObj)) {
    out[k] = new SpringValue(val, response, bounce);
  }
  return out;
}

/* ---------- 袋身圆润侧边切片 ---------- */
const polyFromPoints = (pts) => `polygon(${pts.map(([x, y]) => `${(+x).toFixed(2)}% ${(+y).toFixed(2)}%`).join(',')})`;
const mirrorPointsX = (pts) => pts.map(([x, y]) => [100 - x, y]);

const gussetSlices = [];
const gussetAngles = isCoarsePointer ? [80, 40, 0, -40, -80] : [80, 60, 40, 20, 0, -20, -40, -60, -80];
for (const sideSign of [-1, 1]) {
  for (const angleDeg of gussetAngles) {
    const rad = (angleDeg * Math.PI) / 180;
    const depthRatio = (1 - Math.sin(rad)) / 2;
    const baseW = 4;
    const bulgeW = 5 * Math.cos(rad);
    const el = document.createElement('i');
    const curve = Array.from({ length: 13 }, (_, i) => [
      ((baseW + bulgeW * Math.pow(Math.sin((Math.PI * i) / 12), 0.8)) / (baseW + bulgeW)) * 100,
      (i / 12) * 100,
    ]);
    const shape = [[0, 0], ...curve, [0, 100]];
    const mixTone = sideSign > 0 ? `#000 ${(10 + depthRatio * 40).toFixed(0)}%` : `#fff ${(45 * (1 - depthRatio)).toFixed(0)}%`;
    const topInset = 11.5 + depthRatio * 13;

    el.className = 'gusset-slice';
    el.style.cssText =
      `${sideSign > 0 ? 'left' : 'right'}:calc(50% + var(--pack-w)*0.476 - ${baseW}px);` +
      `width:${(baseW + bulgeW).toFixed(2)}px;` +
      `top:${topInset.toFixed(2)}%;bottom:${topInset.toFixed(2)}%;` +
      `transform:translateZ(calc(var(--pack-depth)*${(Math.sin(rad) / 2).toFixed(3)}));` +
      `clip-path:${polyFromPoints(sideSign > 0 ? shape : mirrorPointsX(shape))};` +
      `background:color-mix(in srgb, var(--pack-color), ${mixTone});`;

    pack.insertBefore(el, tearFlap);
    gussetSlices.push({ el, sideSign, defaultTop: topInset });
  }
}

/* ---------- 封口随机反光折痕与底部褶皱阴影 ---------- */
const inlineSvgUrl = (inner) =>
  `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'>${inner}</svg>")`;

function randomizeFoilShading(styleTarget) {
  const fmt = (n) => n.toFixed(2);
  let streaks = '';
  for (let x = 0; x < 100; ) {
    const w = rand(0.5, 2.5);
    streaks += `<rect x='${fmt(x)}' y='6.8' width='${fmt(w)}' height='${fmt(rand(3.2, 8.4))}' fill='url(%23g)' fill-opacity='${fmt(rand(0.08, 0.42))}'/>`;
    x += w + rand(0, 1.4);
  }
  let foldPath = 'M0 93.2V91.6';
  for (let x = 0; x < 100; ) {
    const w = rand(2.5, 6.8);
    const peak = x + w * rand(0.35, 0.65);
    x = Math.min(100, x + w);
    foldPath += `Q${fmt(peak)} ${fmt(rand(86.6, 90.0))} ${fmt(x)} ${fmt(rand(91.1, 91.7))}`;
  }

  styleTarget.setProperty(
    '--foil-shine',
    inlineSvgUrl(
      `<linearGradient id='g' x2='0' y2='1'><stop stop-color='%23fff' stop-opacity='.72'/><stop offset='1' stop-color='%23fff' stop-opacity='0'/></linearGradient>` +
      `<filter id='b'><feGaussianBlur stdDeviation='.28 .5'/></filter><g filter='url(%23b)'>${streaks}</g>`
    )
  );
  styleTarget.setProperty(
    '--foil-shade',
    inlineSvgUrl(`<filter id='b'><feGaussianBlur stdDeviation='.35 .24'/></filter><path d='${foldPath}V93.2Z' fill-opacity='.11' filter='url(%23b)'/>`)
  );
}

/* ---------- 可偏折锯齿撕裂几何与卷曲封条 ---------- */
const TEAR_BASE_Y = 10.6;
const TEAR_SEGMENTS = isCoarsePointer ? 48 : 96;
const STRIP_SLICES = isCoarsePointer ? 5 : 12;
const TEAR_MIN_Y = 8.0;
const TEAR_MAX_Y = 19.5;

const stripSegments = Array.from({ length: STRIP_SLICES }, () => {
  const el = document.createElement('div');
  el.className = 'strip-segment';
  el.hidden = true;
  el.innerHTML =
    `<div class="pouch-face front"><i class="foil-lip"></i><i class="curl-shade"></i></div>` +
    `<div class="pouch-face foil-lining"><i class="curl-shade"></i></div>`;
  tearFlap.append(el);
  const [frontEl, liningEl] = el.children;
  return {
    el,
    frontEl,
    liningEl,
    lipEl: frontEl.querySelector('.foil-lip'),
    frontShade: frontEl.querySelector('.curl-shade'),
    backShade: liningEl.querySelector('.curl-shade'),
    locked: false,
  };
});

let tearVertices = [];
let curlTightness = 1;

function applyVertexBend(vert, bendOffset) {
  vert[5] = bendOffset;
  vert[1] = clamp(vert[2] + bendOffset, TEAR_MIN_Y, TEAR_MAX_Y) + vert[3];
}

function generateTearLine() {
  curlTightness = rand(0.7, 1.38);
  const slope = rand(-7.0, 7.0);
  const arch = rand(-2.8, 2.8);
  const waveFreq = rand(1.6, 3.4);
  const wavePhase = rand(0, Math.PI * 2);
  const waveAmp = rand(0.3, 1.05);
  const startY = rand(10.6, 13.8);
  let drift = 0;

  tearVertices = Array.from({ length: TEAR_SEGMENTS + 1 }, (_, i) => {
    const x = (i / TEAR_SEGMENTS) * 100;
    const normX = x / 50 - 1;
    drift = clamp(drift + rand(-0.24, 0.24) + (Math.random() < 0.05 ? rand(-1.4, 1.4) : 0), -2.1, 2.1);
    const px = i > 0 && i < TEAR_SEGMENTS ? x + rand(-0.28, 0.28) : x;
    const baseY = startY + slope * normX + arch * (1 - normX * normX) + waveAmp * Math.sin(normX * waveFreq * Math.PI + wavePhase) + drift;
    const microTooth = rand(-0.4, 0.4) + (Math.random() < 0.14 ? rand(-1.15, 1.15) : 0);
    const lipWidth = Math.random() < 0.12 ? rand(1.2, 2.05) : rand(0.36, 1.08);
    const v = [px, 0, baseY, microTooth, lipWidth, 0];
    applyVertexBend(v, 0);
    return v;
  });
}

function tearYAt(xPercent) {
  const f = (clamp(xPercent, 0, 100) / 100) * TEAR_SEGMENTS;
  const idx = Math.min(TEAR_SEGMENTS - 1, Math.floor(f));
  return tearVertices[idx][1] + (tearVertices[idx + 1][1] - tearVertices[idx][1]) * (f - idx);
}

function steerRemainingTear(steerSlope, progress, dir) {
  const pivotIdx = clamp(Math.round((dir > 0 ? progress : 1 - progress) * TEAR_SEGMENTS), 0, TEAR_SEGMENTS);
  for (let i = pivotIdx + dir; i >= 0 && i <= TEAR_SEGMENTS; i += dir) {
    const dist = (Math.abs(i - pivotIdx) * 100) / TEAR_SEGMENTS;
    applyVertexBend(tearVertices[i], tearVertices[pivotIdx][5] + steerSlope * dist);
  }
}

const buildLipBand = (pts, dirSign) => [
  ...pts,
  ...pts.slice().reverse().map((q) => [q[0], q[1] + dirSign * q[4]]),
];

/* ---------- 舞台状态变量 ---------- */
const packPose = createSpringGroup({ x: 0, y: 0, rx: 0, ry: 0, rz: 0 }, 0.7, 0.28);
const tearState = {
  p: new SpringValue(0, 0.1),
  zAngle: new SpringValue(0, 0.28, 0.35),
  xAngle: new SpringValue(0, 0.3, 0.2),
  dir: 1,
  prevP: 0,
};
const squeezeSpring = new SpringValue(0, 0.3, 0.45);
const jetGlowSpring = new SpringValue(0, 0.5);

const pointer = {
  x: window.innerWidth / 2,
  y: window.innerHeight / 2,
  inside: false,
  down: false,
  isTouch: false,
};

let stageState = 'enter';
let currentTheme = null;
let enterTimer = null;
let dragSession = null;
let didDragMove = false;
let openedByKeyboard = false;
let packFall = null;
let stripFlight = null;
let jetAnchorFrozen = { y: 0, rx: 0, ry: 0, rz: 0, sq: 0 };
let cards = [];
let preparedCards = [];
let confettiBits = [];
let sparkParticles = [];
let shockRings = [];
let confettiDirty = false;
let particleFrameElapsed = 0;
let clockSec = 0;
let lastFrameMs = 0;
let frameRequest = null;
let openedAtSec = 0;
let orbitStartedAt = 0;
let openedTearY = 0;
let nextIdleNudgeSec = 5.0;
let sparkCarry = 0;
let packWidth = 280;
let packHeight = 406;
let orbitLayout;

function measureStage() {
  packWidth = pack.offsetWidth || 280;
  packHeight = pack.offsetHeight || 406;
  orbitLayout = measureOrbitLayout(window.innerWidth, window.innerHeight, packWidth * 0.84);
  hoverDirty = true;
  const dpr = Math.min(isCoarsePointer ? 1 : 2, window.devicePixelRatio || 1);
  confettiCanvas.width = Math.floor(window.innerWidth * dpr);
  confettiCanvas.height = Math.floor(window.innerHeight * dpr);
}

let lastTearClipUpdate = -Infinity;
let lastTearClipProgress = 0;

function updateTearClips(p) {
  lastTearClipUpdate = clockSec;
  lastTearClipProgress = p;
  const d = tearState.dir;
  const tipX = d > 0 ? p * 100 : 100 - p * 100;
  const tipY = tearYAt(tipX);
  const tipVert = [tipX, tipY, 0, 0, 0];

  const tornPart = tearVertices.filter(([x]) => (d > 0 ? x < tipX : x > tipX));
  const bodyPoly =
    d > 0
      ? [[tipX, 0], [100, 0], [100, 100], [0, 100], ...tornPart, [tipX, tipY]]
      : [[0, 0], [tipX, 0], [tipX, tipY], ...tornPart, [100, 100], [0, 100]];

  pouchFaces[0].style.clipPath = polyFromPoints(bodyPoly);
  pouchFaces[1].style.clipPath = polyFromPoints(mirrorPointsX(bodyPoly));
  bodyLip.style.clipPath = polyFromPoints(buildLipBand(d > 0 ? [...tornPart, tipVert] : [tipVert, ...tornPart], 1));

  for (const g of gussetSlices) {
    const edgeX = g.sideSign > 0 ? 100 : 0;
    if (d > 0 ? edgeX <= tipX : edgeX >= tipX) {
      g.el.style.top = Math.max(g.defaultTop, tearYAt(edgeX) + 1.4).toFixed(2) + '%';
    }
  }

  tearFlap.style.transformOrigin = `${tipX}% ${tipY}%`;
  const sliceW = 100 / STRIP_SLICES;
  const seamOverlap = 0.25;

  stripSegments.forEach((seg, idx) => {
    const lo = d > 0 ? idx * sliceW : Math.max(idx * sliceW, tipX);
    const hi = d > 0 ? Math.min((idx + 1) * sliceW, tipX) : (idx + 1) * sliceW;
    if (hi <= lo) {
      seg.el.hidden = true;
      return;
    }
    seg.el.hidden = false;
    if (!seg.locked) {
      const leftEdge = d < 0 && lo === tipX ? lo : Math.max(0, lo - seamOverlap);
      const rightEdge = d > 0 && hi === tipX ? hi : Math.min(100, hi + seamOverlap);
      const span = [
        [leftEdge, tearYAt(leftEdge), 0, 0, 0.8],
        ...tearVertices.filter((q) => q[0] > leftEdge && q[0] < rightEdge),
        [rightEdge, tearYAt(rightEdge), 0, 0, 0.8],
      ];
      const flapPoly = [[leftEdge, 0], [rightEdge, 0], ...span.slice().reverse()];
      seg.frontEl.style.clipPath = polyFromPoints(flapPoly);
      seg.liningEl.style.clipPath = polyFromPoints(mirrorPointsX(flapPoly));
      seg.lipEl.style.clipPath = polyFromPoints(buildLipBand(span, -1));
      seg.locked = d > 0 ? hi < tipX || tipX >= 100 : lo > tipX || tipX <= 0;
    }
  });

  const activeSlice = clamp(Math.floor((d > 0 ? tipX - 1e-6 : tipX) / sliceW), 0, STRIP_SLICES - 1);
  const curlBase = (2.6 + 2.6 * p) * curlTightness;
  const flutter = Math.min(1, Math.abs(tearState.p.v) * 0.4) * 1.6;
  let matrixChain = '';
  let totalAngle = 0;

  for (let n = 0, k = activeSlice; k >= 0 && k < STRIP_SLICES; n++, k -= d) {
    const hingePx = (((n ? (d > 0 ? k + 1 : k) * sliceW : tipX) / 100) * packWidth).toFixed(2);
    const degY = d * (curlBase * (0.4 + 0.3 * n) + Math.sin(clockSec * 16 + n * 0.9) * flutter);
    const degZ = (d * 0.9 * n) / 4;
    totalAngle += degY;
    matrixChain += `translateX(${hingePx}px) rotateY(${degY.toFixed(2)}deg) rotateZ(${degZ.toFixed(2)}deg) translateX(-${hingePx}px) `;

    const seg = stripSegments[k];
    seg.el.style.transform = matrixChain;
    seg.frontShade.style.opacity = Math.min(0.5, Math.abs(totalAngle) / 200).toFixed(2);
    seg.backShade.style.opacity = Math.max(0, 0.34 - Math.abs(totalAngle) / 420).toFixed(2);
  }
}

/* ---------- 袋口 32 道矢量彩虹流光 ---------- */
const RAINBOW_PALETTE = ['#ff3d6e', '#ff8a3d', '#ffd34d', '#4fd9a0', '#4fb2ff', '#8b6cff', '#ff5cc8'];
const RIBBON_COUNT = isCoarsePointer ? 10 : 32;
const JET_ORIGIN_Y = 107.5;
const JET_SPAN = 1500;
const JET_TIP = 36;
const JET_STEP = isCoarsePointer ? 7 : 2.5;
const JET_MOTES = isCoarsePointer ? 4 : 10;

let jetEdges = [];
let jetRibbons = [];
let jetMotes = [];
let bandPaths = [];
let seamPaths = [];
let fadeStops = [];
let jetReach = 0;
let jetDrained = false;
let lastJetUpdate = -Infinity;
let jetStartY = 62.5;
let jetRadius0 = 45;

const lightenHex = (hex, ratio) =>
  '#' +
  [1, 3, 5]
    .map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - ratio) + 255 * ratio).toString(16).padStart(2, '0'))
    .join('');

function initLightJet() {
  jetDrained = false;
  lastJetUpdate = -Infinity;
  const colorOffset = Math.floor(rand(0, 7));
  const unit = packWidth / 100;
  jetStartY = 62.5 + (((TEAR_MAX_Y - TEAR_BASE_Y) / 100) * packHeight) / unit;
  jetRadius0 = JET_ORIGIN_Y - jetStartY;

  jetEdges = Array.from({ length: RIBBON_COUNT + 1 }, (_, j) => {
    const ox = 3 + (94 * j) / RIBBON_COUNT;
    const x = 50 + ((ox - 50) * jetRadius0) / 45;
    const angle = Math.atan2(x - 50, jetRadius0) + rand(-0.012, 0.012);
    return { ox, x, ux: Math.sin(angle), uy: -Math.cos(angle), phase: j * 0.35 + rand(-0.1, 0.1), r: Math.hypot(x - 50, jetRadius0) };
  });

  jetRibbons = Array.from({ length: RIBBON_COUNT }, (_, j) => {
    const r = (jetEdges[j].r + jetEdges[j + 1].r) / 2;
    return {
      midX: (jetEdges[j].ox + jetEdges[j + 1].ox) / 2,
      gradX: (jetEdges[j].x + jetEdges[j + 1].x) / 2,
      r,
      maxLen: 0,
      color: RAINBOW_PALETTE[(j + colorOffset) % 7],
      active: false,
      len: 0,
      growth: new SpringValue(0, 0.4, prefersReducedMotion ? 0 : 0.3),
    };
  });

  lightJet.innerHTML = `<defs>
    <radialGradient id="jetMote"><stop offset=".2" stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    ${jetRibbons
      .map((b, j) => {
        const ux = (jetEdges[j].ux + jetEdges[j + 1].ux) / 2;
        const uy = (jetEdges[j].uy + jetEdges[j + 1].uy) / 2;
        const hotDist = 26 + jetStartY - 62.5;
        return `<linearGradient id="jb${j}" gradientUnits="userSpaceOnUse" x1="${b.gradX.toFixed(2)}" y1="${jetStartY}" x2="${(b.gradX + ux * hotDist).toFixed(2)}" y2="${(jetStartY + uy * hotDist).toFixed(2)}"><stop stop-color="${lightenHex(b.color, 0.7)}"/><stop offset="1" stop-color="${b.color}"/></linearGradient>`;
      })
      .join('')}
    <radialGradient id="jetFadeGrad" gradientUnits="userSpaceOnUse" cx="50" cy="${jetStartY + jetRadius0}" r="${JET_SPAN}">
      <stop stop-color="#fff" stop-opacity="0"/><stop stop-color="#fff"/><stop stop-color="#fff"/><stop stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <mask id="jetFadeMask" maskUnits="userSpaceOnUse"><rect fill="url(#jetFadeGrad)"/></mask>
    <filter id="jetBloom" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="2.4"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <g${isCoarsePointer ? '' : ' filter="url(#jetBloom)"'}>
    <g${isCoarsePointer ? '' : ' mask="url(#jetFadeMask)"'}>
      ${jetRibbons.map((_, j) => `<path class="jet-band" fill="url(#jb${j})"/>`).join('')}
      ${isCoarsePointer ? '' : `<g fill="none" stroke="#fff" stroke-opacity=".68" stroke-width=".4">${'<path class="jet-seam"/>'.repeat(RIBBON_COUNT + 1)}</g>`}
      ${'<circle class="jet-spark" fill="url(#jetMote)"/>'.repeat(JET_MOTES)}
    </g>
  </g>`;

  bandPaths = [...lightJet.querySelectorAll('.jet-band')];
  seamPaths = [...lightJet.querySelectorAll('.jet-seam')];
  fadeStops = [...lightJet.querySelectorAll('#jetFadeGrad stop')];
  jetMotes = [...lightJet.querySelectorAll('.jet-spark')].map((el) => ({
    el,
    bandIdx: -1,
    u: Math.random(),
    v: rand(0.2, 0.8),
    speed: rand(0.3, 0.5),
    radius: rand(1.6, 3.0),
  }));

  fitLightJetBounds();
}

function fitLightJetBounds() {
  const unit = packWidth / 100;
  const topRoom = 2.5 + (window.innerHeight / 2 - packHeight * (0.5 - TEAR_BASE_Y / 100)) / unit;
  const halfSpanW = Math.min(window.innerWidth / 2 / unit, topRoom * 1.2 + 60) + 20;
  jetReach = prefersReducedMotion ? 45 + topRoom * 0.6 : (45 + topRoom) * Math.hypot(47 / 45, 1) + JET_TIP + 20;
  for (const b of jetRibbons) b.maxLen = jetReach - b.r;

  const bbox = { x: 50 - halfSpanW, y: 32.5 - topRoom, width: 2 * halfSpanW, height: topRoom + 60 };
  for (const el of lightJet.querySelectorAll('#jetFadeMask, #jetFadeMask rect, #jetBloom')) {
    for (const [k, val] of Object.entries(bbox)) el.setAttribute(k, val.toFixed(1));
  }
}

function stepLightJet(dt) {
  const animT = prefersReducedMotion ? 0 : clockSec;
  const tipX = tearState.dir > 0 ? tearState.p.x * 100 : 100 - tearState.p.x * 100;
  const sway = Math.sin(animT * 0.9) * 1.5;
  const unit = packWidth / 100;
  const rzRad = (jetAnchorFrozen.rz * Math.PI) / 180;
  const screenRoof = 60 + ((-window.innerHeight / 2 - jetAnchorFrozen.y) / Math.cos(rzRad) + packHeight * (0.5 - TEAR_BASE_Y / 100)) / unit;

  const farDist = jetReach;
  const tailDist = jetRadius0 - 5;

  for (const b of jetRibbons) {
    if (stageState === 'idle' && tearState.p.x > 0 && (tearState.dir > 0 ? b.midX < tipX : b.midX > tipX)) {
      b.active = true;
    }
    b.growth.to = b.active ? 1 : 0;
    b.len = b.maxLen * Math.max(0, b.growth.x);
  }

  if (!isCoarsePointer) {
    [tailDist - 16, tailDist, farDist - JET_TIP, farDist].forEach((val, idx) => {
      fadeStops[idx]?.setAttribute('offset', clamp(Math.min(val, farDist) / JET_SPAN, 0, 1).toFixed(4));
    });
  }

  const pointAlongEdge = (edgeIdx, dist) => {
    const e = jetEdges[edgeIdx];
    const k = Math.min(1, dist / 90);
    const wave = (0.4 + 2 * k) * Math.sin((dist / 22 - animT * 1.4) * Math.PI * 2 + e.phase) + sway * k;
    return [e.x + e.ux * dist - e.uy * wave, jetStartY + e.uy * dist + e.ux * wave];
  };

  const leadPad = isCoarsePointer ? 0 : 20;
  const maxSide = window.innerWidth / 2 / unit + 14;
  const snap = (n) => Math.round(n * 20) / 20;

  const sampledEdges = jetEdges.map((e, j) => {
    const stopLimit = Math.min((jetStartY - screenRoof) / -e.uy, (maxSide - Math.abs(e.x - 50)) / Math.abs(e.ux)) + 24;
    const len = Math.min(Math.max(jetRibbons[j - 1]?.len || 0, jetRibbons[j]?.len || 0), stopLimit);
    const iStart = Math.max(0, Math.floor((tailDist - leadPad - e.r) / JET_STEP));
    const pts = [];
    if (len > iStart * JET_STEP) {
      for (let i = iStart; ; i++) {
        const d = Math.min(i * JET_STEP, len);
        const [px, py] = pointAlongEdge(j, d);
        pts.push(`${snap(px)} ${snap(py)}`);
        if (d >= len) break;
      }
    }
    return { iStart, pts };
  });

  const slicePts = (edgeObj, len) => edgeObj.pts.slice(0, Math.max(0, Math.ceil(len / JET_STEP) - edgeObj.iStart + 1));

  jetRibbons.forEach((b, j) => {
    const leftPts = slicePts(sampledEdges[j], b.len);
    const rightPts = slicePts(sampledEdges[j + 1], b.len);
    bandPaths[j].setAttribute('d', leftPts.length > 1 && rightPts.length > 1 ? `M${leftPts.join('L')}L${rightPts.slice().reverse().join('L')}Z` : '');
  });

  seamPaths.forEach((el, j) => {
    el.setAttribute('d', sampledEdges[j].pts.length > 1 ? `M${sampledEdges[j].pts.join('L')}` : '');
  });

  const activeIndices = jetRibbons.flatMap((b, j) => (b.active ? [j] : []));
  for (const m of jetMotes) {
    if (!prefersReducedMotion) m.u += dt * m.speed;
    if (m.u > 1 || !jetRibbons[m.bandIdx]?.active) {
      if (m.u > 1) m.u -= 1;
      if (!activeIndices.length) {
        m.el.setAttribute('opacity', '0');
        continue;
      }
      m.bandIdx = activeIndices[Math.floor(rand(0, activeIndices.length))];
    }
    const len = jetRibbons[m.bandIdx].len;
    const d0 = Math.max(0, tailDist - jetEdges[m.bandIdx].r);
    const dist = d0 + m.u * (len - d0);
    const [x1, y1] = pointAlongEdge(m.bandIdx, dist);
    const [x2, y2] = pointAlongEdge(m.bandIdx + 1, dist);
    m.el.setAttribute('cx', (x1 + (x2 - x1) * m.v).toFixed(2));
    m.el.setAttribute('cy', (y1 + (y2 - y1) * m.v).toFixed(2));
    m.el.setAttribute('r', (m.radius * (0.6 + m.u * 0.7)).toFixed(2));
    m.el.setAttribute('opacity', (Math.sin(Math.PI * m.u) * Math.min(1, len / 20)).toFixed(2));
  }
}

/* ---------- Canvas 2D 纸屑、撕口火花与翻牌冲击波 ---------- */
const CONFETTI_SHAPES = [new Path2D(), new Path2D(), new Path2D('M0-6 1.3-1.3 6 0 1.3 1.3 0 6-1.3 1.3-6 0-1.3-1.3Z')];
CONFETTI_SHAPES[0].arc(0, 0, 4.4, 0, Math.PI * 2);
CONFETTI_SHAPES[1].roundRect(-3.4, -6, 6.8, 12, 2);

const STAR_SPARK_PATH = new Path2D('M0-7 1.4-1.4 7 0 1.4 1.4 0 7-1.4 1.4-7 0-1.4-1.4Z');

function stageToScreen(x, y, z = 0) {
  const persp = 1400 / Math.max(200, 1400 - z);
  return [
    window.innerWidth / 2 + x * persp,
    window.innerHeight * 0.4 + (window.innerHeight * 0.1 + y) * persp,
    persp,
  ];
}

function preloadConfettiPool() {
  confettiBits = [];
  const count = isCoarsePointer || orbitLayout.compact ? 28 : 96;
  const colors = [...RAINBOW_PALETTE, '#ffffff'];
  for (let i = 0; i < count; i++) {
    confettiBits.push({ shapeIdx: i % 3, color: colors[i % colors.length] });
  }
}

function packLocalToStage(lx, ly, lz) {
  const deg = Math.PI / 180;
  const cx = Math.cos(packPose.rx.x * deg), sx = Math.sin(packPose.rx.x * deg);
  const cy = Math.cos(packPose.ry.x * deg), sy = Math.sin(packPose.ry.x * deg);
  const cz = Math.cos(packPose.rz.x * deg), sz = Math.sin(packPose.rz.x * deg);
  const x0 = ((lx - 50) / 100) * packWidth;
  const y0 = ((ly - 50) / 100) * packHeight;
  const x1 = x0 * cz - y0 * sz;
  const y1 = x0 * sz + y0 * cz;
  const x2 = x1 * cy + lz * sy;
  const z2 = -x1 * sy + lz * cy;
  return [x2 + packPose.x.x, y1 * cx - z2 * sx + packPose.y.x + (packFall ? packFall.y : 0), y1 * sx + z2 * cx];
}

function launchConfetti() {
  confettiBits.forEach((bit, i) => {
    if (bit.age !== undefined) return;
    const lx = rand(6, 94);
    const termVel = 260 + 400 * Math.pow(Math.random(), 1.5);
    Object.assign(bit, {
      insidePouch: true,
      lx,
      ly: tearYAt(lx) + rand(1, 16),
      lz: rand(4.5, 7.0),
      upSpeed: rand(900, 2550),
      spreadAngle: ((lx - 50) / 50 + rand(-0.5, 0.5)) * clamp(window.innerWidth / 1000, 0.5, 1),
      burstSpeed: rand(520, 2650),
      rot: rand(0, 360),
      spin: rand(-700, 700),
      dragCoeff: 2600 / (termVel * termVel),
      flutterAmp: rand(900, 2500),
      driftX: Math.sign(lx - 50) * rand(-180, 880),
      scale: rand(0.9, 1.85),
      phase: rand(0, Math.PI * 2),
      age: i < 48 ? 0 : -rand(0, 0.22),
      x: 0,
      y: 0,
      z: 0,
    });
  });
}

function emitScreenSparks(sx, sy, { count = 12, colors = ['#ffffff'], speedMin = 120, speedMax = 420, gravity = 680, lifeMin = 0.28, lifeMax = 0.62, scaleMin = 0.55, scaleMax = 1.25 } = {}) {
  if (prefersReducedMotion) return;
  for (let i = 0; i < count; i++) {
    const ang = rand(0, Math.PI * 2);
    const spd = rand(speedMin, speedMax);
    sparkParticles.push({
      x: sx,
      y: sy,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - rand(20, 90),
      gravity,
      age: 0,
      life: rand(lifeMin, lifeMax),
      scale: rand(scaleMin, scaleMax),
      rot: rand(0, Math.PI * 2),
      spin: rand(-8, 8),
      color: pickOne(colors),
    });
  }
}

function emitChampagneTap(card, event) {
  const bounds = card.getBoundingClientRect();
  const x = event.detail ? event.clientX : bounds.left + bounds.width / 2;
  const y = event.detail ? event.clientY : bounds.top + bounds.height / 2;
  shockRings.push({ x, y, r0: 4, r1: 28, age: 0, life: 0.32, color: '#ffe2a5', width: 1.8 });
  emitScreenSparks(x, y, {
    count: 5, colors: ['#fff4d7', '#d9ad70'], speedMin: 46, speedMax: 108,
    gravity: 120, lifeMin: 0.24, lifeMax: 0.4, scaleMin: 0.36, scaleMax: 0.65,
  });
}

/* ---------- 双面卡牌构建、螺旋出包与悬念翻牌 ---------- */
const ORBIT_DURATION = 1.22;
const smoothStep = (a, b, x) => {
  const k = clamp((x - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};

function buildCardBackMarkup(card) {
  const { summary, topics } = card.preview;
  return `<div class="card-back" aria-hidden="true">
    <div class="profile-back-id"><img src="${escapeHtml(card.character.image)}" alt="">
      <div><strong>${escapeHtml(card.print?.title ?? card.name)}</strong><span>${escapeHtml(card.english)}</span></div>
      <b>${escapeHtml(card.number)}</b></div>
    <p class="profile-abstract">${escapeHtml(summary)}</p>
    <ul class="profile-topics">${topics.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
    <div class="profile-foot"><span>阅读全文</span><b>↗</b></div>
  </div>`;
}

function buildCardMarkup(cardDef) {
  const edges = '<i class="card-edge"></i><i class="card-edge"></i><i class="card-edge"></i>';
  const back = buildCardBackMarkup(cardDef);

  if (cardDef.fullArtImage) {
    return (
      edges +
      back +
      `<div class="card-face"><img class="card-full-art" src="${cardDef.fullArtImage}" alt="${cardDef.name}">` +
      `<i class="foil-holo"></i><i class="foil-glare"></i><i class="foil-clearcoat"></i></div>`
    );
  }
  const artwork = createArtwork(cardDef.character.image, cardDef.artCrop);
  const figureFinish = cardDef.print?.finish === 'champagne';
  if (figureFinish) {
    const foil = document.createElement('i');
    foil.className = 'figure-foil';
    foil.setAttribute('aria-hidden', 'true');
    foil.style.maskImage = `url(${JSON.stringify(artwork.querySelector('img').src)})`;
    artwork.append(foil);
  }
  let coverMarkup;
  if (cardDef.print) {
    const seriesLabel = cardDef.id.startsWith('project-')
      ? 'CASE STUDY'
      : cardDef.id === 'contact'
        ? 'CONNECT'
        : 'PROFILE';
    coverMarkup = `
      <div class="print-top">
        <span class="print-series" lang="en"><i class="print-dot" aria-hidden="true"></i>${seriesLabel}</span>
        <span class="print-serial" lang="en">${escapeHtml(cardDef.number)} / 08</span>
      </div>
      <div class="print-pattern" aria-hidden="true"></div>
      <div class="profile-plaque">
        <div class="profile-name">
          <strong>${escapeHtml(cardDef.print.title)}</strong>
          <span lang="en">${escapeHtml(cardDef.english)}</span>
        </div>
        <footer class="profile-foot">
          <span class="profile-trait">${escapeHtml(cardDef.trait || '查看档案')}</span>
          <b aria-hidden="true">↗</b>
        </footer>
      </div>`;
  } else if (cardDef.coverCrop) {
    const cover = createArtwork(cardDef.coverArt || cardDef.character.image, cardDef.coverCrop);
    cover.classList.add('sheet-cover-view');
    coverMarkup = cover.outerHTML;
  } else {
    const printedNumber = escapeHtml(String(cardDef.number).padStart(3, '0'));
    coverMarkup = `
      <i class="card-inner-bevel"></i>
      <i class="doodle-ink-frame" aria-hidden="true"></i>
      <header class="doodle-header">
        <div class="doodle-edition">
          <span class="doodle-english">${escapeHtml(cardDef.english)}</span>
          <i class="doodle-rule" aria-hidden="true"></i>
          <span class="doodle-number">N°${printedNumber}</span>
        </div>
        <b class="doodle-title">${escapeHtml(cardDef.name)}</b>
        <p class="doodle-kicker">${escapeHtml(cardDef.trait || '')}</p>
      </header>`;
  }
  const subject = `<div class="char-pop">${artwork.outerHTML}</div>`;
  return `${edges}${back}
    <div class="card-face">
      ${coverMarkup}
      ${cardDef.print ? '' : '<i class="foil-glare"></i><i class="foil-clearcoat"></i>'}
    </div>
    ${cardDef.coverArt || cardDef.print ? `<div class="subject-window">${subject}</div>` : subject}
    ${cardDef.print ? '' : '<i class="foil-holo" aria-hidden="true"></i>'}`;
}

function applyDoodleCardStyle(el, def) {
  if (def.fullArtImage) return;
  el.classList.add('doodle-card');

  if (def.print) {
    const { enamel, paper, field, finish } = def.print;
    el.classList.add('print-card', 'layered-cover');
    el.classList.toggle('parallax-enabled', !prefersReducedMotion);
    if (finish) el.dataset.finish = finish;
    el.style.setProperty('--plate-enamel', enamel ?? '');
    el.style.setProperty('--plate-paper', paper);
    el.style.setProperty('--plate-field', field);
    return;
  }

  const { artCrop, coverCrop } = def;
  if (!artCrop) return;
  el.classList.add('doodle-scene');
  el.style.setProperty('--doodle-panel-ratio', artCrop.width / artCrop.height);
  if (!coverCrop) return;

  // Give the moving illustration the same bounds as its area on the printed cover.
  const left = (artCrop.x - coverCrop.x) / coverCrop.width * 100;
  const top = (artCrop.y - coverCrop.y) / coverCrop.height * 100;
  const width = artCrop.width / coverCrop.width * 100;
  const right = left + width;
  const bottom = top + artCrop.height / coverCrop.height * 100;
  el.classList.add('sheet-cover');
  if (def.coverArt) {
    el.classList.add('layered-cover');
    el.classList.toggle('parallax-enabled', !prefersReducedMotion);
  }
  el.style.setProperty('--cover-ratio', coverCrop.width / coverCrop.height);
  el.style.setProperty('--doodle-window-inset', `${left}%`);
  el.style.setProperty('--doodle-window-top', `${top}%`);
  el.style.setProperty('--doodle-window-width', `${width}%`);
  el.style.setProperty('--cover-art-hole', `polygon(evenodd,
    0 0, 100% 0, 100% 100%, 0 100%, 0 0,
    ${left}% ${top}%, ${right}% ${top}%, ${right}% ${bottom}%, ${left}% ${bottom}%, ${left}% ${top}%)`);
}

const orbitAngle = new SpringValue(0, .56, .17);
let orbitDrag = null;
let orbitIdleSeconds = 0;
let selectedSlot = 0;
let syncedSlot = -1;
let hoverDirty = true;
let hoverPointerMoved = false;
let hoveredOrbitCard = null;
let orbitWasAtRest = false;
let detailIsOpen = false;
let suppressCardClickUntil = 0;
let focusWhenSettled = false;
let touchPreview = null;
const orbitControls = $('#orbitControls');
const orbitDots = $('#orbitDots');
const wrapSlot = n => ((n % CARD_POOL.length) + CARD_POOL.length) % CARD_POOL.length;
const collectionNav = $('#collectionNav');
const collectionHeading = $('#collectionHeading');
const collectionTitle = $('#collectionTitle');
const collectionSubtitle = $('#collectionSubtitle');
const headerSerial = $('#headerSerial');
document.documentElement.toggleAttribute('data-reduced-preview', new URLSearchParams(location.search).get('motion') === 'reduce');
const renderCollectionTitle = mountCollectionMotion(collectionTitle, CARD_POOL.map(card => card.print?.title ?? card.name), prefersReducedMotion);
const categoryItems = Array.from(collectionNav.querySelectorAll('button'), button => ({
  value: button.dataset.start,
  label: button.textContent,
}));
const categoryStarts = categoryItems.map(item => CARD_POOL.findIndex(card => card.id === item.value));
const setCategory = mountHeader({
  nav: collectionNav, items: categoryItems, sound,
  onCategory: id => selectOrbit(CARD_POOL.findIndex(card => card.id === id)),
});
const ORBIT_CARD_STAGGER = [
  { y: -5, roll: 0.6, pitch: 0.5 },
  { y:  5, roll: -2.6, pitch: 1.4 },
  { y: -9, roll: 2.7, pitch: -1.2 },
  { y:  3, roll: -1.6, pitch: 1.1 },
  { y: -8, roll: 2.2, pitch: -0.6 },
  { y:  8, roll: -2.4, pitch: -1.5 },
  { y: -7, roll: 3.1, pitch: 0.9 },
  { y:  4, roll: -1.1, pitch: -0.8 },
];

function showCollectionTitle(slot, previous) {
  const card = CARD_POOL[slot];
  const changing = !collectionHeading.hidden && previous >= 0;
  const direction = wrapSlot(slot - previous) <= CARD_POOL.length / 2 ? 1 : -1;
  renderCollectionTitle(slot, direction);
  collectionSubtitle.textContent = card.print?.word ?? card.english;
  if (headerSerial) headerSerial.textContent = `${card.number} / 08`;
  const activePaper = card.id === 'project-01' ? (card.print?.field ?? '#f1cb77') : (card.print?.paper ?? '#ffd368');
  const activeEnamel = card.id === 'project-01' ? '#ac2a4c' : (card.print?.enamel ?? '#8d5a12');
  document.body.style.setProperty('--active-paper', activePaper);
  document.body.style.setProperty('--active-enamel', activeEnamel);
  const destination = wrapSlot(Math.round(-orbitAngle.to / 45));
  const category = categoryStarts.findLastIndex(start => destination >= start);
  setCategory(categoryItems[category].value);
  if (changing && !prefersReducedMotion) {
    const frames = [{ opacity: .5, translate: '0 3px' }, { opacity: 1, translate: '0' }];
    const timing = { duration: 180, easing: 'ease-out' };
    collectionSubtitle.getAnimations().forEach(animation => animation.cancel());
    collectionSubtitle.animate(frames, timing);
    collectionSubtitle.animate(
      [{ backgroundPosition: '100% 50%' }, { backgroundPosition: '0% 50%' }],
      { duration: 820, easing: 'ease-in-out' },
    );
  }
}

let syncedAngle;
let syncedLayout;
let syncedDetailOpen;

function syncOrbitUI() {
  if (syncedSlot >= 0 && syncedAngle === orbitAngle.x
    && syncedLayout === orbitLayout && syncedDetailOpen === detailIsOpen) return;
  syncedAngle = orbitAngle.x;
  syncedLayout = orbitLayout;
  syncedDetailOpen = detailIsOpen;
  selectedSlot = wrapSlot(Math.round(-orbitAngle.x / 45));
  if (selectedSlot !== syncedSlot) {
    const previous = syncedSlot;
    syncedSlot = selectedSlot;
    hoverDirty = true;
    showCollectionTitle(selectedSlot, previous);
    Array.from(orbitDots.children).forEach((dot, i) => {
      dot.setAttribute('aria-current', String(i === selectedSlot));
    });
  }
  for (const card of cards) {
    const facing = computeFanSlot(card).distance < 2.5;
    const interactive = facing && !detailIsOpen;
    if (card.interactive !== interactive) {
      card.interactive = interactive;
      card.el.style.pointerEvents = interactive ? 'auto' : 'none';
    }
    const selected = card.slot === selectedSlot;
    if (card.selected !== selected) {
      card.selected = selected;
      card.el.tabIndex = selected ? 0 : -1;
      card.el.setAttribute('aria-label', `${card.def.name}，第${card.slot + 1}张，共八张。点击阅读详情`);
      card.el.setAttribute('aria-current', String(selected));
      card.el.classList.toggle('orbit-selected', selected);
    }
  }
}
function selectOrbit(index, { focus = false } = {}) {
  if (stageState !== 'spread') return;
  touchPreview = null;
  const current = Math.round(-orbitAngle.to/45);
  let delta = wrapSlot(index-wrapSlot(current));
  if(delta>4)delta-=8;
  orbitAngle.to = -(current+delta)*45;
  if(prefersReducedMotion)orbitAngle.x=orbitAngle.to;
  focusWhenSettled=focus;
  requestTick();
}
function openPersonalCard(card, returnFocus) {
  if (!card || stageState !== 'spread') return;
  if (!detailIsOpen) {
    sound.call('cardFlip', card.def.print?.finish ? 'ultra' : card.def.rarity, card.slot);
  }
  window.dispatchEvent(new CustomEvent('portfolio:open', {
    detail: { id: card.def.id, source: card.el, returnFocus },
  }));
}
CARD_POOL.forEach((def,i)=>{
  const dot=document.createElement('button');dot.type='button';
  dot.className='orbit-dot';dot.setAttribute('aria-label',`转到${def.name}`);
  dot.addEventListener('click',()=>selectOrbit(i));orbitDots.append(dot);
});
function stepOrbit(direction) {
  selectOrbit(wrapSlot(Math.round(-orbitAngle.to / 45) + direction));
}
$('#orbitPrev').addEventListener('click', () => stepOrbit(-1));
$('#orbitNext').addEventListener('click', () => stepOrbit(1));

let wheelDistance = 0;
let wheelDirection = 0;
let lastWheelEvent = -Infinity;
let lastWheelStep = -Infinity;
function scrollOrbit(event) {
  if (stageState !== 'spread' || detailIsOpen || orbitDrag) return;
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  const mode = event.deltaMode;
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  if (!delta) return;
  event.preventDefault();

  const now = performance.now();
  const direction = Math.sign(delta);
  const freshGesture = now - lastWheelEvent > 140 || direction !== wheelDirection;
  lastWheelEvent = now;
  wheelDirection = direction;
  if (freshGesture) wheelDistance = 0;
  if (!freshGesture && now - lastWheelStep < 160) return;

  // High-resolution trackpads emit many small pixel deltas per gesture.
  const threshold = mode === WheelEvent.DOM_DELTA_PIXEL ? 40 : 1;
  wheelDistance += Math.abs(delta);
  if (wheelDistance < threshold) return;
  wheelDistance = 0;
  lastWheelStep = now;
  stepOrbit(direction);
}
stageEl.addEventListener('wheel', scrollOrbit, { passive: false });
orbitControls.addEventListener('wheel', scrollOrbit, { passive: false });
$('#openPackBtn').addEventListener('click',()=>{
  if(stageState!=='idle'&&stageState!=='enter')return;
  clearTimeout(enterTimer);stageState='idle';activateTearingFeedback();autoCompleteTear(.52);
});
window.addEventListener('portfolio:detail',event=>{
  touchPreview = null;
  detailIsOpen=Boolean(event.detail.open);orbitDrag=null;pointer.down=false;
  document.body.toggleAttribute('data-detail-open', detailIsOpen);
  hoverDirty = true;
  hoverPointerMoved = false;
  if (!detailIsOpen) {
    focusWhenSettled = false;
    requestTick();
  }
});
window.addEventListener('portfolio:select', event => {
  const idx = CARD_POOL.findIndex(item => item.id === event.detail?.id);
  if (idx < 0 || stageState !== 'spread') return;
  selectOrbit(idx);
  orbitAngle.x = orbitAngle.to;
  orbitAngle.v = 0;
  syncOrbitUI();
  requestTick();
});
stageEl.addEventListener('pointerdown',event=>{
  if(stageState!=='spread'||detailIsOpen||event.button!==0)return;
  orbitDrag={id:event.pointerId,x:event.clientX,y:event.clientY,angle:orbitAngle.x,moved:false};
});
window.addEventListener('pointermove',event=>{
  if(!orbitDrag||event.pointerId!==orbitDrag.id)return;
  const dx=event.clientX-orbitDrag.x,dy=event.clientY-orbitDrag.y;
  if(!orbitDrag.moved&&Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){orbitDrag=null;return;}
  if(Math.abs(dx)>8||orbitDrag.moved){
    if(!orbitDrag.moved){touchPreview=null;orbitDrag.moved=true;stageEl.setPointerCapture(event.pointerId);}
    orbitAngle.x=orbitAngle.to=orbitDrag.angle+dx/orbitLayout.stepWidth*45;
    orbitAngle.v=0;
  }
});
function finishOrbitDrag(event){
  if(!orbitDrag||(event?.pointerId!==undefined&&event.pointerId!==orbitDrag.id))return;
  const drag=orbitDrag;orbitDrag=null;
  if(stageEl.hasPointerCapture(drag.id))stageEl.releasePointerCapture(drag.id);
  if(drag.moved){orbitAngle.to=Math.round(orbitAngle.x/45)*45;suppressCardClickUntil=performance.now()+450;}
}
window.addEventListener('pointerup',finishOrbitDrag);
window.addEventListener('pointercancel',finishOrbitDrag);
window.addEventListener('blur',()=>finishOrbitDrag());
stageEl.addEventListener('lostpointercapture',e=>{if(e.target===stageEl)finishOrbitDrag(e);});

function measureOrbitLayout(width, height, baseWidth) {
  const mobile = width < 720;
  const shortLandscape = height < 600 && width > height;
  const cardHeight = Math.min(500, height * (shortLandscape ? .46 : .51), width * .96);
  const footerSpace = shortLandscape ? 55 : clamp(height * .108, 72, 112);
  // Leave a readable strip of the adjacent card even when the outer wings fall off screen.
  const stepWidth = clamp(width * .18, cardHeight * .38, cardHeight * .52);
  return {
    cardHeight, stepWidth, height,
    centerY: height * .5 - footerSpace - cardHeight * .5,
    scale: cardHeight / (baseWidth * 1.4),
    compact: mobile || shortLandscape,
  };
}

function computeFanSlot(card) {
  if (card.fanLayout === orbitLayout && card.fanAngle === orbitAngle.x) return card.fan;
  const { cardHeight, stepWidth, centerY, scale, height } = orbitLayout;
  const theta = (card.slot * 45 + orbitAngle.x) * Math.PI / 180;
  const front = Math.cos(theta);
  const side = Math.sin(theta);
  const depth = 1 - front;
  const distance = Math.acos(clamp(front, -1, 1)) * 4 / Math.PI;
  const z = -depth * cardHeight * .42;
  const unproject = 1 - z / 1400;
  const stagger = ORBIT_CARD_STAGGER[card.slot];
  card.fanLayout = orbitLayout;
  card.fanAngle = orbitAngle.x;
  // The rear half loops behind the wings, so crossing card 8 → 1 stays continuous.
  const x = side * (1 + .40 * depth) * stepWidth * 1.24;
  const y = centerY + cardHeight * .15 * depth + stagger.y * .28;
  card.fan = { distance, opacity: 1 - smoothStep(2.15, 2.95, distance),
    pose: {
      x: x * unproject,
      y: (y + height * .1) * unproject - height * .1,
      z, rx: stagger.pitch * .45, ry: -side * 7,
      rz: side * (7 + 5 * depth) + stagger.roll * .35,
      s: scale * (1 - depth * .035),
    },
  };
  return card.fan;
}

function updateDockButtons() {
  if(stageState!=='spread')return;
  againBtn.hidden = false;
  orbitControls.hidden=false;
  collectionNav.hidden=false;
  $('#packIntro').hidden=true;$('#openPackBtn').hidden=true;
  groundShadow.style.removeProperty('transform');
  groundShadow.style.removeProperty('opacity');
  document.body.dataset.phase='browsing';
  syncOrbitUI();
  collectionHeading.hidden = false;
}

function preparePackCards() {
  preparedCards = CARD_POOL.map((def, idx) => {
    const meta = RARITY_META[def.rarity];
    const el = document.createElement('div');
    el.className = `card rarity-${def.rarity} revealed`;
    el.classList.add(prefersReducedMotion ? 'front-visible' : 'deal-back');
    applyDoodleCardStyle(el, def);
    el.dataset.cardId=def.id;
    el.style.setProperty('--card-frame-bg', def.frameBg);
    el.style.setProperty('--card-plaque-bg', def.plaqueBg || 'rgba(20, 20, 28, 0.92)');
    el.style.setProperty('--card-edge-color', def.edgeColor);
    el.style.setProperty('--card-text-color', def.textColor);
    el.style.setProperty('--card-window-bg', def.windowBg);
    el.style.setProperty('--aura-color', meta.aura);
    el.innerHTML = buildCardMarkup(def);
    if (def.print?.finish === 'champagne' && !prefersReducedMotion) {
      const glints = document.createElement('span');
      glints.className = 'champagne-glints';
      glints.setAttribute('aria-hidden', 'true');
      glints.append(document.createElement('i'), document.createElement('i'), document.createElement('i'));
      el.append(glints);
    }
    el.setAttribute('role', 'button');
    el.setAttribute('aria-description', def.preview.summary);
    el.style.zIndex = String(CARD_POOL.length - idx);
    el.tabIndex = -1;

    const cardObj = {
      el,
      def,
      idx,
      slot: idx,
      floatTime: 0,
      floatPhase: idx * 2.4,
      floatRate: Math.PI * 2 / (4.3 + (idx * 5 % CARD_POOL.length) * 0.41),
      swayRate: Math.PI * 2 / (2.9 + (idx * 3 % CARD_POOL.length) * 0.24),
      floatHeight: 10 + 8 * idx / Math.max(1, CARD_POOL.length - 1),
      phase: 'inside',
      frontShown: prefersReducedMotion,
      hovered: false,
      kbFocused: false,
      hx: 0.5,
      hy: 0.5,
      flip: new SpringValue(prefersReducedMotion ? 0 : 180, def.print?.finish ? .58 : .44, .25),
      pose: createSpringGroup({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 0.94 }, 0.55, 0.22),
    };
    cardObj.springs = [...Object.values(cardObj.pose), cardObj.flip];

    el.addEventListener('keydown', e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click();}});
    el.addEventListener('focus', () => {
      cardObj.kbFocused = el.matches(':focus-visible');
      requestTick();
    });
    el.addEventListener('blur', () => {
      cardObj.kbFocused = false;
      requestTick();
    });
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if(stageState!=='spread'||cardObj.phase!=='fanned'||detailIsOpen||performance.now()<suppressCardClickUntil||orbitDrag?.moved)return;
      if (def.print?.finish === 'champagne' && !prefersReducedMotion) {
        emitChampagneTap(el, e);
      }
      const touch = e.pointerType === 'touch' || (e.detail > 0 && pointer.isTouch);
      if (touch && touchPreview !== cardObj) {
        if (cardObj.slot !== selectedSlot) selectOrbit(cardObj.slot);
        touchPreview = cardObj;
        requestTick();
        return;
      }
      openPersonalCard(cardObj, el);
    });

    return cardObj;
  });

}

function spawnPackCards() {
  cards = preparedCards;
  preparedCards = [];
  openedTearY = Math.max(...tearVertices.map((vertex) => vertex[1]));
  const startY = packPose.y.x + packHeight * ((openedTearY + 39) / 100 - 0.5);
  const fragment = document.createDocumentFragment();
  for (let i = cards.length - 1; i >= 0; i--) {
    const c = cards[i];
    const fan = computeFanSlot(c);
    // The rear slots start out of sight. Fading their faces across the opening
    // stack lets text and silhouettes from separate cards show through.
    c.el.hidden = fan.opacity === 0;
    const start = prefersReducedMotion ? fan.pose : {
      x: packPose.x.x,
      y: startY,
      z: 3.5 - c.idx * 1.75,
      rx: packPose.rx.x,
      ry: packPose.ry.x,
      rz: packPose.rz.x,
      s: 0.94,
    };
    for (const [axis, value] of Object.entries(start)) c.pose[axis].x = c.pose[axis].to = value;
    if (prefersReducedMotion) {
      c.phase = 'fanned';
      c.el.classList.add('settled');
    }
    fragment.append(c.el);
  }
  orbitCardLayer.replaceChildren(fragment);
}

function beginCardOrbit(c) {
  if (!orbitStartedAt) {
    orbitStartedAt = clockSec;
    sound.call('swirl', ORBIT_DURATION);
  }
  const p = c.pose;
  const start = {
    x: p.x.x, y: p.y.x, z: p.z.x,
    rx: packPose.rx.x, ry: packPose.ry.x, rz: p.rz.x, s: p.s.x,
  };
  c.phase = 'orbit';
  c.orbitStart = clockSec;
  c.orbitOrigin = start;
  c.ejectVy = p.y.v;
  for (const spring of c.springs) spring.v = 0;
}

function stepCardOrbit(c) {
  const p = c.pose;
  const fan = computeFanSlot(c);
  const f = fan.pose;
  const start = c.orbitOrigin;
  const u = clamp((clockSec - c.orbitStart) / ORBIT_DURATION, 0, 1);
  if (u >= .24 + c.idx * .032) c.flip.to = 0;
  const spread = smoothStep(0, .9, u);
  const settle = smoothStep(0, 1, u);
  // Carry the upward release velocity into one arc and ease into the final hand.
  const rise = (c.ejectVy / 10) * (1 - Math.exp(-10 * u * ORBIT_DURATION));
  const arc = Math.sin(Math.PI * settle);
  p.x.x = start.x + (f.x - start.x) * spread;
  p.y.x = (start.y + rise) * (1 - settle) + f.y * settle;
  p.z.x = start.z + (f.z - start.z) * settle + arc * 38;
  p.rz.x = start.rz + (f.rz - start.rz) * spread + f.rz * .38 * arc;
  p.ry.x = start.ry + (f.ry - start.ry) * settle;
  p.rx.x = start.rx + (f.rx - start.rx) * settle - arc * 6;
  p.s.x = start.s + (f.s - start.s) * settle;

  if (u === 1) {
    // Normalize equivalent angles and seed settled springs from the visible pose.
    for (const [axis, value] of Object.entries(f)) {
      p[axis].x = p[axis].to = value;
      p[axis].v = 0;
      p[axis].configure(0.5, 0.22);
    }
    c.phase = 'fanned';
    c.el.classList.add('settled');
    sound.call('cardLand', c.slot);
  }
}

function hitTestHoveredCard() {
  const target = document.elementFromPoint(pointer.x, pointer.y);
  const pointedCard = target?.closest('.card');
  let card = cards.find((candidate) => candidate.el === pointedCard && candidate.interactive);
  if (!card && hoveredOrbitCard && stageEl.contains(target)) {
    // Keep the original hit area while lifting. Otherwise the card can slide
    // out from beneath the pointer at an edge and re-enter as soon as it falls.
    const bounds = hoveredOrbitCard.hoverBounds;
    if (bounds && pointer.x >= bounds.left && pointer.x <= bounds.right
      && pointer.y >= bounds.top && pointer.y <= bounds.bottom) {
      card = hoveredOrbitCard;
    }
  }
  if (!card) return null;
  if (card !== hoveredOrbitCard) card.hoverBounds = card.el.getBoundingClientRect();
  const bounds = card.hoverBounds;
  card.hx = clamp((pointer.x - bounds.left) / bounds.width, 0, 1);
  card.hy = clamp((pointer.y - bounds.top) / bounds.height, 0, 1);
  return card;
}

/* ---------- 新卡包入场与撕包事件 ---------- */
function enterFreshPack() {
  stageState = 'enter';
  document.body.dataset.phase='enter';
  collectionNav.hidden = collectionHeading.hidden = true;
  if (headerSerial) headerSerial.textContent = 'VOL.01';
  document.body.style.removeProperty('--active-paper');
  document.body.style.removeProperty('--active-enamel');
  orbitIdleSeconds = 0;
  syncedSlot = -1;
  hoveredOrbitCard = null;
  hoverPointerMoved = false;
  orbitWasAtRest = false;
  hoverDirty = true;
  orbitAngle.x=orbitAngle.to=orbitAngle.v=0;orbitDrag=null;
  focusWhenSettled = false;
  orbitControls.hidden=true;$('#packIntro').hidden=false;$('#openPackBtn').hidden=false;

  currentTheme = pickDifferent(PACK_THEMES, currentTheme);
  pack.dataset.pattern = pickDifferent(PACK_PATTERNS, pack.dataset.pattern);
  packCat.src = pickDifferent(PACK_ARTWORK, packCat.getAttribute('src'));

  preparePackCards();

  pack.style.setProperty('--pack-color', currentTheme.color);
  pack.style.setProperty('--pack-highlight', currentTheme.highlight);
  pack.style.setProperty('--pack-shadow', currentTheme.shadow);
  pack.classList.toggle('dark-ink', Boolean(currentTheme.darkInk));
  randomizeFoilShading(pack.style);
  generateTearLine();

  againBtn.hidden = true;

  for (const f of pouchFaces) f.style.clipPath = '';
  bodyLip.style.clipPath = '';
  for (const seg of stripSegments) {
    seg.el.hidden = true;
    seg.locked = false;
    seg.el.style.transform = '';
  }
  for (const g of gussetSlices) g.el.style.top = g.defaultTop + '%';

  tearFlap.className = 'tear-flap';
  tearFlap.style.transform = '';
  lightJet.style.cssText = '';
  pack.style.visibility = '';
  jetAnchor.style.visibility = '';
  pack.classList.remove('tearing', 'wincing', 'tugging');
  stageEl.classList.remove('impact-ultra');

  initLightJet();
  if (!prefersReducedMotion) {
    preloadConfettiPool();
    sound.call('packArrive');
  }

  grabZone.disabled = false;
  packFall = null;
  stripFlight = null;
  dragSession = null;
  orbitStartedAt = 0;
  tearState.prevP = 0;
  lastTearClipUpdate = -Infinity;
  lastTearClipProgress = 0;
  tearState.dir = 1;

  for (const s of [tearState.p, tearState.zAngle, tearState.xAngle, squeezeSpring, jetGlowSpring, ...Object.values(packPose)]) {
    s.x = s.to = s.v = 0;
  }
  for (const s of Object.values(packPose)) s.configure(0.7, 0.28);

  if (!prefersReducedMotion) {
    packPose.x.x = window.innerWidth * 0.62;
    packPose.y.x = -50;
    packPose.ry.x = -200;
    packPose.rz.x = 16;
  }

  clearTimeout(enterTimer);
  enterTimer = setTimeout(() => {
    stageState = 'idle';document.body.dataset.phase='ready';
  }, prefersReducedMotion ? 0 : 900);
}

function activateTearingFeedback() {
  if (!pack.classList.contains('wincing')) sound.call('ouch');
  tearFlap.classList.add('visible');
  pack.classList.remove('tugging');
  pack.classList.add('tearing', 'wincing');
}

function autoCompleteTear(responseSec) {
  tearState.p.configure(responseSec);
  tearState.p.to = 1;
  tearState.zAngle.to = rand(14, 30);
  tearState.xAngle.to = -rand(20, 44);
}

function triggerPackBurst() {
  if (dragSession && grabZone.hasPointerCapture(dragSession.id)) {
    grabZone.releasePointerCapture(dragSession.id);
  }
  stageState = 'open';document.body.dataset.phase='opening';$('#openPackBtn').hidden=true;
  $('#packIntro').hidden = true;
  openedAtSec = clockSec;
  jetDrained = true;
  dragSession = null;

  tearState.p.x = tearState.p.to = 1;
  updateTearClips(1);
  grabZone.disabled = true;

  liveStatus.textContent = '八张个人闪卡正在展开。';
  packPose.rx.configure(0.3);
  packPose.ry.configure(0.3);
  packPose.rx.to = 0;
  packPose.ry.to = 0;

  if (prefersReducedMotion) {
    pack.style.visibility = 'hidden';
    jetAnchor.style.visibility = 'hidden';
    tearFlap.className = 'tear-flap';
  } else {
    stripFlight = {
      x: 0,
      y: 0,
      vx: tearState.dir * 245,
      vy: -1880,
      rz: tearState.zAngle.x,
      vrz: 520,
      rx: tearState.xAngle.x,
      vrx: -320,
    };
    packPose.y.v += 320;
    packPose.rz.v -= tearState.dir * 40;
    launchConfetti();

    const [mx, my] = stageToScreen(packPose.x.x, packPose.y.x - packHeight * 0.34, 20);
    shockRings.push(
      { x: mx, y: my, r0: packWidth * 0.22, r1: packWidth * 1.35, age: 0, life: 0.46, color: '#5ce6ff', width: 4.2 },
      { x: mx, y: my, r0: packWidth * 0.18, r1: packWidth * 1.65, age: -0.05, life: 0.52, color: '#ff66dc', width: 2.8 }
    );
    emitScreenSparks(mx, my, {
      count: isCoarsePointer || orbitLayout.compact ? 16 : 24,
      colors: ['#ffd454', '#ffffff', '#5ce6ff', '#ff66dc', '#4fd9a0'],
      speedMin: 180,
      speedMax: 620,
      gravity: 540,
      lifeMin: 0.36,
      lifeMax: 0.78,
      scaleMin: 0.75,
      scaleMax: 1.5,
    });
    stageEl.classList.add('impact-ultra');
  }

  spawnPackCards();
  sound.call('setRip', 0);
  sound.call('burst', false);
  if (prefersReducedMotion) {
    for (const c of cards) sound.call('cardLand', c.slot);
  }
}

/* ---------- 指针、横扫翻牌与键盘交互 ---------- */
grabZone.addEventListener('pointerdown', (e) => {
  openedByKeyboard = false;
  if (e.button !== 0 || dragSession) return;
  if (stageState === 'enter') {
    clearTimeout(enterTimer);
    stageState = 'idle';
    squeezeSpring.v -= 6;
    for (const s of Object.values(packPose)) s.configure(0.28, 0.25);
  }
  if (stageState !== 'idle') return;
  grabZone.setPointerCapture(e.pointerId);
  sound.call('grab');
  dragSession = {
    id: e.pointerId,
    x0: e.clientX,
    y0: e.clientY,
    p0: tearState.p.to,
    moved: false,
    dy: 0,
    steer: 0,
  };
});

grabZone.addEventListener('pointermove', (e) => {
  if (!dragSession || e.pointerId !== dragSession.id || stageState !== 'idle') return;
  if (e.pointerType === 'mouse' && !e.buttons) {
    endDrag(e);
    return;
  }

  const dx = e.clientX - dragSession.x0;
  let dy = e.clientY - dragSession.y0;

  if (!dragSession.moved) {
    if (Math.hypot(dx, dy) < 6) return;
    dragSession.moved = true;
    tearState.p.configure(0.1);
    pack.classList.add('tugging');
  }

  if (tearState.p.to === 0) {
    dragSession.dy = dy;
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 0.5) return;
    tearState.dir = dx < 0 ? -1 : 1;
    dragSession.y0 = e.clientY;
    dy = 0;
  }

  activateTearingFeedback();
  const deltaP = (dragSession.p0 ? Math.abs(dx) : dx * tearState.dir) / (packWidth * 0.85);
  tearState.p.to = clamp(dragSession.p0 + deltaP, tearState.p.to, 1);
  tearState.zAngle.to = 6 + tearState.p.to * 14 + clamp(-dy * 0.16, -6, 22);
  tearState.xAngle.to = -(8 + tearState.p.to * 22) - clamp(-dy * 0.2, 0, 24);

  const targetSteer = clamp(dy / Math.max(60, Math.abs(dx)), -0.7, 0.7) * (packWidth / packHeight);
  dragSession.steer += (targetSteer - dragSession.steer) * 0.3;
  dragSession.steerPending = true;
});

function endDrag(e) {
  if (!dragSession || (e.pointerId !== undefined && e.pointerId !== dragSession.id)) return;
  didDragMove = dragSession.moved;
  dragSession = null;
  if (!didDragMove || stageState !== 'idle') return;

  if (tearState.p.to > 0.54) {
    autoCompleteTear(0.18);
    return;
  }
  sound.call(pack.classList.contains('wincing') ? 'relief' : 'boing');
  pack.classList.remove('tearing', 'wincing', 'tugging');
  tearState.zAngle.to = 3 + tearState.p.to * 10;
  tearState.xAngle.to = -tearState.p.to * 14;
}

for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  grabZone.addEventListener(evt, endDrag);
}

grabZone.addEventListener('click', (e) => {
  if (didDragMove && e.detail) {
    didDragMove = false;
    return;
  }
  if (stageState !== 'idle') return;
  openedByKeyboard = e.detail === 0;
  if (!tearState.p.to) tearState.dir = Math.random() < 0.5 ? -1 : 1;
  activateTearingFeedback();
  autoCompleteTear(tearState.p.to ? 0.18 : 0.52);
});

window.addEventListener('pointermove', (e) => {
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.inside = true;
  pointer.isTouch = e.pointerType !== 'mouse';
  hoverDirty = true;
  hoverPointerMoved = !pointer.isTouch && !pointer.down;
});

window.addEventListener('pointerdown', (e) => {
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.inside = true;
  pointer.down = true;
  pointer.isTouch = e.pointerType !== 'mouse';
  hoverDirty = true;
});

window.addEventListener('pointerup', () => {
  pointer.down = false;
  hoverDirty = true;
});
window.addEventListener('pointercancel', () => {
  pointer.down = false;
  hoverDirty = true;
});

document.documentElement.addEventListener('pointerleave', () => {
  pointer.inside = false;
  pointer.down = false;
  hoverDirty = true;
});

window.addEventListener('blur', (e) => {
  endDrag(e);
  pointer.inside = false;
  pointer.down = false;
  hoverDirty = true;
});

window.addEventListener('resize', () => {
  if (!window.innerWidth || !window.innerHeight) return;
  measureStage();
  fitLightJetBounds();
  requestTick();
  if (stageState === 'idle' && tearState.p.x > 0) {
    updateTearClips(Math.min(1, tearState.p.x));
  }
});

window.addEventListener('keydown', e=>{
  if(e.defaultPrevented || detailIsOpen || stageState!=='spread')return;
  if(e.key==='Escape') touchPreview=null;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();const next=wrapSlot(Math.round(-orbitAngle.to/45)+(e.key==='ArrowRight'?1:-1));
    selectOrbit(next,{focus:true});
  }else if(e.key==='Home'||e.key==='End'){
    e.preventDefault();selectOrbit(e.key==='Home'?0:7,{focus:true});
  }
});

againBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  touchPreview = null;
  sound.call('click');
  for (const c of cards) c.el.remove();
  cards = [];
  againBtn.hidden = true;
  enterFreshPack();
  if (openedByKeyboard) grabZone.focus();
});

/* ---------- 主渲染循环 ---------- */
const packSprings = [
  ...Object.values(packPose),
  tearState.p,
  tearState.zAngle,
  tearState.xAngle,
  squeezeSpring,
];
const frameSprings = [];
const depthOrder = [];

function requestTick() {
  if (frameRequest !== null || document.hidden) return;
  if (!lastFrameMs) lastFrameMs = performance.now();
  frameRequest = requestAnimationFrame(tick);
}

function tick(nowMs) {
  frameRequest = null;
  const dt = clamp((nowMs - lastFrameMs) / 1000, 0, 0.05);
  lastFrameMs = nowMs;
  clockSec += dt;

  const motionScale = prefersReducedMotion ? 0 : 1;
  const isBeingTorn = pack.classList.contains('tearing');
  const verticalTug =
    motionScale && dragSession?.moved && !tearState.p.to
      ? Math.sign(dragSession.dy) * 170 * (1 - 1 / (1 + Math.abs(dragSession.dy) / 170))
      : 0;

  squeezeSpring.to = verticalTug ? -Math.abs(verticalTug) / 90 : isBeingTorn && stageState === 'idle' ? motionScale : 0;

  if (stageState === 'enter' || stageState === 'idle') {
    const dragDamp = dragSession?.moved ? 0.25 : 1;
    const tiltFactor = dragDamp * (prefersReducedMotion ? 0.5 : 1);
    const nx = pointer.inside ? clamp((pointer.x / window.innerWidth) * 2 - 1, -1, 1) : 0;
    const ny = pointer.inside ? clamp((pointer.y / window.innerHeight) * 2 - 1, -1, 1) : 0;

    packPose.y.to = Math.sin(clockSec * 1.4) * 7 * motionScale + verticalTug;
    packPose.ry.to = nx * 22 * tiltFactor;
    packPose.rx.to = -ny * 16 * tiltFactor - squeezeSpring.x * 6;
    packPose.rz.to = Math.sin(clockSec * 0.9) * 1.6 * motionScale - (isBeingTorn && tearState.p.x > 0 ? tearState.dir * tearState.p.x * 3 : 0);

    if (stageState === 'idle' && !dragSession && tearState.p.to < 1 && motionScale && clockSec > nextIdleNudgeSec) {
      packPose.rz.v += (Math.random() < 0.5 ? -1 : 1) * 68;
      if (tearState.p.to > 0) tearState.zAngle.v += 115;
      nextIdleNudgeSec = clockSec + rand(4.2, 7.0);
    }
  }

  // 240Hz 子步进更新全部弹簧
  frameSprings.length = 0;
  frameSprings.push(orbitAngle, jetGlowSpring);
  if (stageState !== 'spread') frameSprings.push(...packSprings);
  if (!jetDrained) {
    for (const ribbon of jetRibbons) frameSprings.push(ribbon.growth);
  }
  if (!prefersReducedMotion) {
    for (const card of cards) {
      if (card.phase === 'orbit') frameSprings.push(card.flip);
      else if (!card.el.hidden || card.phase !== 'fanned') frameSprings.push(...card.springs);
    }
  }
  const substeps = Math.max(1, Math.ceil(dt * 240));
  const subDt = dt / substeps;
  for (let s = 0; s < substeps; s++) {
    for (const sp of frameSprings) sp.step(subDt);
  }

  // 撕裂推进、铝箔裂口星火与音效联动
  if (stageState === 'idle' && tearState.p.x > 0) {
    const p = Math.min(1, tearState.p.x);
    if (dragSession?.steerPending) {
      steerRemainingTear(dragSession.steer, p, tearState.dir);
      dragSession.steerPending = false;
    }
    const dp = p - tearState.prevP;
    tearState.prevP = p;

    sound.call('setRip', dp > 0 ? Math.pow(dp / Math.max(dt, 0.004) / 4, 0.6) : 0);

    if (dp > 0 && motionScale) {
      packPose.rz.v += rand(-1, 1) * Math.min(dp, 0.02) * 880;
      packPose.y.v += dp * 410;
      tearState.zAngle.v += dp * 290;
      squeezeSpring.v += dp * 19;
      for (const b of jetRibbons) if (b.active) b.growth.v += dp * 6;

      // 沿撕裂尖端实时迸射铝箔金属与虹彩火花
      sparkCarry += dp * 46;
      const emitCount = Math.min(6, Math.floor(sparkCarry));
      if (emitCount > 0) {
        sparkCarry -= emitCount;
        const tipX = tearState.dir > 0 ? p * 100 : 100 - p * 100;
        const tipY = tearYAt(tipX);
        const [wx, wy, wz] = packLocalToStage(tipX, tipY, 8);
        const [sx, sy] = stageToScreen(wx, wy, wz);
        emitScreenSparks(sx, sy, {
          count: emitCount,
          colors: ['#ffffff', '#dce8ff', '#ffd454', '#5ce6ff', '#ff66dc'],
          speedMin: 70,
          speedMax: 250,
          gravity: 640,
          lifeMin: 0.18,
          lifeMax: 0.42,
          scaleMin: 0.45,
          scaleMax: 0.95,
        });
      }
    }

    const breeze = dragSession ? 0 : motionScale * (Math.sin(clockSec * 5.3) + Math.sin(clockSec * 8.7) * 0.5);
    tearFlap.style.transform = `rotateZ(${(tearState.zAngle.x + breeze) * tearState.dir}deg) rotateX(${tearState.xAngle.x + breeze * 1.5}deg)`;

    if (p > 0.985 && tearState.p.to >= 1) {
      triggerPackBurst();
    } else if (p !== lastTearClipProgress && (!isCoarsePointer || clockSec - lastTearClipUpdate >= 1 / 30 - 0.001)) {
      updateTearClips(p);
    }
  }

  // Keep the last ribbon drawing at the tear, then move and fade it as one
  // layer instead of resampling its SVG paths while the cards fly out.
  jetGlowSpring.to = stageState === 'idle' && tearState.p.x > 0 ? 1 : 0;
  if (jetGlowSpring.x > 0.003 || jetGlowSpring.to) {
    lightJet.style.opacity = jetGlowSpring.x.toFixed(3);
    // SVG paths repaint. Update the ribbons less often on touch screens
    // while the pack and tear flap still follow the pointer every frame.
    const jetElapsed = clockSec - lastJetUpdate;
    if (!jetDrained && (!isCoarsePointer || jetElapsed >= 1 / 30 - 0.001)) {
      stepLightJet(Math.min(jetElapsed, 0.05));
      lastJetUpdate = clockSec;
    }
  }

  // 撕断封口条抛物线飞走
  if (stripFlight) {
    stripFlight.vy += 2600 * dt;
    stripFlight.x += stripFlight.vx * dt;
    stripFlight.y += stripFlight.vy * dt;
    stripFlight.rz += stripFlight.vrz * dt;
    stripFlight.rx += stripFlight.vrx * dt;
    tearFlap.style.transform = `translate3d(${stripFlight.x}px, ${stripFlight.y}px, 0) rotateZ(${stripFlight.rz * tearState.dir}deg) rotateX(${stripFlight.rx}deg)`;
    if (clockSec - openedAtSec > 1.6) {
      stripFlight = null;
      tearFlap.className = 'tear-flap';
    }
  }

  // 空铝箔袋反冲坠落
  if (stageState === 'open' && !packFall && !prefersReducedMotion && clockSec - openedAtSec > 0.02) {
    packFall = { y: 0, v: (1500 * packHeight) / 420 };
  }
  if (packFall && packFall.y < window.innerHeight) {
    packFall.v += 2800 * dt;
    packFall.y += packFall.v * dt;
    packPose.rz.to = tearState.dir * 9;
  }

  if (pack.style.visibility !== 'hidden') {
    const fallY = packFall ? packFall.y : 0;
    pack.style.transform =
      `translate3d(${packPose.x.x}px, ${packPose.y.x + fallY}px, 0) ` +
      `rotateX(${packPose.rx.x}deg) rotateY(${packPose.ry.x}deg) rotateZ(${packPose.rz.x}deg) ` +
      `scale3d(${1 + 0.03 * squeezeSpring.x}, ${1 - 0.06 * squeezeSpring.x}, 1)`;

    if (!packFall && !isCoarsePointer) {
      pack.style.setProperty('--glint-x', clamp(-packPose.ry.x * 0.12, -1.5, 3).toFixed(2));
      pack.style.setProperty('--glint-op', clamp(0.8 - packPose.ry.x * 0.012, 0.45, 1).toFixed(2));
      pack.style.setProperty('--shine-pos', clamp(50 + packPose.ry.x * 1.2, 20, 80).toFixed(1));
      pack.style.setProperty('--shine-op', clamp(0.85 + packPose.rx.x * 0.015, 0.5, 1).toFixed(2));
    }
    if (fallY > window.innerHeight) pack.style.visibility = 'hidden';
  }

  if (!packFall) {
    jetAnchorFrozen = { y: packPose.y.x, rx: packPose.rx.x, ry: packPose.ry.x, rz: packPose.rz.x, sq: squeezeSpring.x };
    jetAnchor.style.transform = pack.style.transform;
  } else if (Math.abs(jetAnchorFrozen.rz) + Math.abs(jetAnchorFrozen.rx) + Math.abs(jetAnchorFrozen.sq) > 0.01) {
    const decay = Math.exp(-dt / 0.05);
    jetAnchorFrozen.rz *= decay;
    jetAnchorFrozen.rx *= decay;
    jetAnchorFrozen.ry *= decay;
    jetAnchorFrozen.sq *= decay;
    jetAnchor.style.transform =
      `translate3d(${packPose.x.x}px, ${jetAnchorFrozen.y}px, 0) ` +
      `rotateX(${jetAnchorFrozen.rx}deg) rotateY(${jetAnchorFrozen.ry}deg) rotateZ(${jetAnchorFrozen.rz}deg) ` +
      `scale3d(${1 + 0.03 * jetAnchorFrozen.sq}, ${1 - 0.06 * jetAnchorFrozen.sq}, 1)`;
  }

  if (stageState !== 'spread') {
    groundShadow.style.transform = `translate3d(${packPose.x.x}px, ${packHeight / 2 + 26}px, 0) scale(${1 - packPose.y.x / 300})`;
    groundShadow.style.opacity = String(
      stageState === 'enter' || stageState === 'idle'
        ? clamp(1 - Math.abs(packPose.x.x) / 300, 0, 1)
        : packFall
          ? clamp(1 - packFall.y / 160, 0, 1)
          : 0
    );
  }

  // 卡牌出包、螺旋与扇形交互
  if (stageState === 'open' && !prefersReducedMotion) {
    const mouthY = packPose.y.x + (packFall?.y ?? 0) + packHeight * (openedTearY / 100 - 0.5);
    for (const card of cards) {
      if (card.phase === 'ejected' && card.pose.y.x + packWidth * 1.176 * 0.36 < mouthY) {
        beginCardOrbit(card);
      }
      if (card.phase === 'orbit') stepCardOrbit(card);
    }
  }

  depthOrder.length = 0;
  for (const card of cards) {
    if (!card.el.hidden) depthOrder.push(card);
  }
  depthOrder.sort((a, b) => a.pose.z.x - b.pose.z.x);
  for (let i = 0; i < depthOrder.length; i++) depthOrder[i].depthRank = i + 1;

  const orbitAtRest = Math.abs(orbitAngle.x - orbitAngle.to) < 0.08 && Math.abs(orbitAngle.v) < 0.3;
  if(stageState==='spread'){
    if (orbitAtRest && !orbitDrag) {
      orbitAngle.x = orbitAngle.to;
      orbitAngle.v = 0;
    }
    syncOrbitUI();
    if(orbitAtRest){
      if(focusWhenSettled){cards.find(c=>c.slot===selectedSlot)?.el.focus({preventScroll:true});focusWhenSettled=false;}
    }
  }
  const hoverAvailable = stageState === 'spread' && orbitAtRest && !orbitDrag && !pointer.down && !detailIsOpen;
  if (hoverDirty || orbitAtRest !== orbitWasAtRest) {
    const pointerCanHover = pointer.inside && !pointer.isTouch;
    const nextHover = pointerCanHover && hoverAvailable ? hitTestHoveredCard() : null;
    if (nextHover && nextHover !== hoveredOrbitCard && hoverPointerMoved && !sound.isMuted) {
      sound.call('cardHover', nextHover.slot);
    }
    hoveredOrbitCard = nextHover;
    hoverDirty = false;
    hoverPointerMoved = false;
  }
  orbitWasAtRest = orbitAtRest;
  const hoveredTarget = hoveredOrbitCard;

  const canFloat = !prefersReducedMotion && stageState === 'spread' && orbitAtRest
    && !orbitDrag && !pointer.down && !detailIsOpen;
  orbitIdleSeconds = canFloat ? Math.min(0.8, orbitIdleSeconds + dt) : 0;
  const floatAmount = smoothStep(0.16, 0.8, orbitIdleSeconds) * (orbitLayout.compact ? 0.65 : 1);

  for (const c of cards) {
    const p = c.pose;
    const sinceOpen = clockSec - openedAtSec;

    if (c.phase === 'inside' && !prefersReducedMotion && sinceOpen > c.idx * 0.022) {
      c.phase = 'ejected';
      p.s.to = 1;
      p.y.k = 0;
      p.y.c = 1.2;
      p.y.v = (-rand(1260, 1450) * packHeight) / 420;
    }

    // 翻面跨过 90 度瞬间弹出 3D 角色立绘
    if (!c.frontShown && c.flip.x < 90) {
      c.frontShown = true;
      c.el.classList.remove('deal-back');
      c.el.classList.add('front-visible');
    }

    if (c.phase === 'fanned') {
      const fan = computeFanSlot(c);
      const f = fan.pose;
      const wasHidden = c.el.hidden;
      if (c.renderedFan === fan && wasHidden) continue;
      if (c.renderedFan !== fan) {
        c.renderedFan = fan;
        c.el.hidden = fan.opacity === 0;
        c.el.style.opacity = String(fan.opacity);
      }
      if (wasHidden || c.el.hidden) {
        for (const [axis, spring] of Object.entries(p)) {
          spring.x = spring.to = f[axis];
          spring.v = 0;
        }
        if (c.el.hidden) continue;
      }
      const mouseHover = hoverAvailable && c === hoveredTarget;
      const keyboardFocus = hoverAvailable && c.slot === selectedSlot && c.kbFocused;
      const active = mouseHover || keyboardFocus;
      if (!detailIsOpen && (!pointer.down || orbitDrag?.moved)) {
        c.el.classList.toggle('summary-up', active || c === touchPreview);
      }
      if (c.hovered !== active) {
        c.hovered = active;
        c.el.classList.toggle('hovered', active);
      }

      // Hold the float phase on hover or focus and let the existing springs
      // ease the offsets back to the slot during direct manipulation.
      if (floatAmount > 0 && !active) c.floatTime += dt;
      const liftPhase = c.floatTime * c.floatRate + c.floatPhase;
      const swayPhase = c.floatTime * c.swayRate - c.floatPhase * 1.3;
      const lift = c.floatHeight * (0.72 * Math.sin(liftPhase) + 0.28 * Math.sin(swayPhase));
      const magnet = mouseHover && !prefersReducedMotion;
      const depth = c.selected ? 46 : 20;
      const yLift = orbitLayout.compact ? 8 : 12;
      const tilt = orbitLayout.compact ? 0.65 : 1;
      p.x.to = f.x + floatAmount * (3.4 * Math.cos(liftPhase) + 1.2 * Math.sin(swayPhase));
      p.y.to = f.y + floatAmount * lift - (magnet ? yLift : keyboardFocus && !prefersReducedMotion ? 7 : 0);
      p.z.to = f.z + (magnet ? depth : 0);
      p.s.to = f.s;
      p.rz.to = magnet ? f.rz * 0.3 : f.rz + floatAmount * 1.7 * Math.sin(swayPhase);
      p.rx.to = magnet ? f.rx * 0.35 + (0.5 - c.hy) * 32 * tilt : f.rx + floatAmount * 2.1 * Math.cos(swayPhase);
      p.ry.to = magnet ? f.ry + (c.hx - 0.5) * 36 * tilt : f.ry;
      c.elevated = c.selected && hoverAvailable && (magnet || (c.elevated && p.z.x > f.z + 15));
      if (prefersReducedMotion) {
        for (const spring of Object.values(p)) {
          spring.x = spring.to;
          spring.v = 0;
        }
      }
    }

    const isFree = c.phase === 'fanned' || c.phase === 'orbit';
    const rx = isFree ? p.rx.x - clamp(p.y.v * 0.006, -8, 8) : packPose.rx.x;
    const tiltRy = isFree ? p.ry.x + clamp(p.x.v * 0.008, -12, 12) : packPose.ry.x;
    const totalRy = tiltRy + c.flip.x;

    const poseTransform =
      `translate3d(${p.x.x}px, ${p.y.x}px, ${p.z.x}px) ` +
      `rotateZ(${p.rz.x}deg) rotateX(${rx}deg) rotateY(${totalRy}deg) scale(${p.s.x})`;
    if (c.renderedTransform !== poseTransform) {
      c.el.style.transform = poseTransform;
      c.renderedTransform = poseTransform;
    }

    const zIndex = c.elevated || c.el.classList.contains('summary-up') ? cards.length + 2 : isFree ? c.depthRank + 1 : cards.length - c.idx;
    if (zIndex !== c.renderedDepth) {
      c.el.style.zIndex = String(zIndex);
      c.renderedDepth = zIndex;
    }

    if (c.phase === 'fanned' && c.frontShown) {
      const pointed = hoverAvailable && c === hoveredTarget;
      // The metal picks up a different part of the spectrum as a card crosses the fan.
      const x = pointed ? c.hx : Math.round(50 - c.fan.pose.ry * 5) / 100;
      const y = pointed ? c.hy : (c.selected ? 0.82 : 0.5);
      if (x !== c.shineX || y !== c.shineY) {
        c.shineX = x;
        c.shineY = y;
        c.el.style.setProperty('--px', (x * 100).toFixed(1));
        c.el.style.setProperty('--py', (y * 100).toFixed(1));
        c.el.style.setProperty('--hyp', Math.min(1, Math.hypot((x - 0.5) * 2, (y - 0.5) * 2)).toFixed(3));
      }
    }
  }

  if (stageState === 'open' && cards.length && cards.every((card) => card.phase === 'fanned')) {
    for (const { el } of cards) {
      const rotor = document.createElement('div');
      rotor.className = 'profile-rotor';
      rotor.append(...el.querySelectorAll(':scope > :not(.champagne-glints)'));
      el.prepend(rotor);
    }
    stageState = 'spread';
    hoverDirty = true;
    updateDockButtons();
    if(openedByKeyboard)cards.find(c=>c.slot===0)?.el.focus({preventScroll:true});
    liveStatus.textContent='八张闪卡已展开，左右拖动或使用方向键切换。';
  }

  const particlesVisible = confettiDirty || sparkParticles.length || shockRings.length
    || ((stageState === 'open' || stageState === 'spread') && confettiBits.length);
  if (particlesVisible) {
    particleFrameElapsed += dt;
    if (particleFrameElapsed >= 1 / (isCoarsePointer ? 30 : 60) - 0.001) {
      drawParticles(particleFrameElapsed);
      particleFrameElapsed = 0;
    }
  } else {
    particleFrameElapsed = 0;
  }

  if (!detailIsOpen || particlesVisible) {
    requestTick();
  } else {
    lastFrameMs = 0;
  }
}

function drawParticles(dt) {
  if (confettiDirty) {
    ctx2d.setTransform(1, 0, 0, 1, 0, 0);
    ctx2d.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    confettiDirty = false;
  }

  const dpr = confettiCanvas.width / window.innerWidth;
  const originX = window.innerWidth / 2;
  const originY = window.innerHeight * 0.4;
  const deg = Math.PI / 180;

  // 1. 冲击波扩散光环
  if (shockRings.length) {
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    shockRings = shockRings.filter((ring) => {
      ring.age += dt;
      if (ring.age < 0) return true;
      const u = ring.age / ring.life;
      if (u >= 1) return false;
      const ease = 1 - Math.pow(1 - u, 3);
      const r = ring.r0 + (ring.r1 - ring.r0) * ease;
      ctx2d.save();
      ctx2d.globalAlpha = Math.pow(1 - u, 1.6) * 0.9;
      ctx2d.strokeStyle = ring.color;
      ctx2d.lineWidth = Math.max(0.5, ring.width * (1 - u * 0.7));
      ctx2d.beginPath();
      ctx2d.arc(ring.x, ring.y, r, 0, Math.PI * 2);
      ctx2d.stroke();
      ctx2d.restore();
      confettiDirty = true;
      return true;
    });
  }

  // 2. 四芒星火花粒子
  if (sparkParticles.length) {
    sparkParticles = sparkParticles.filter((sp) => {
      sp.age += dt;
      if (sp.age >= sp.life) return false;
      sp.vy += sp.gravity * dt;
      sp.vx *= 1 - Math.min(0.9, 2.4 * dt);
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.rot += sp.spin * dt;
      const u = sp.age / sp.life;
      const k = dpr * sp.scale * (1 - u * 0.65);
      const cr = Math.cos(sp.rot);
      const sr = Math.sin(sp.rot);
      ctx2d.setTransform(k * cr, k * sr, -k * sr, k * cr, sp.x * dpr, sp.y * dpr);
      ctx2d.globalAlpha = Math.pow(1 - u, 1.25);
      ctx2d.fillStyle = sp.color;
      ctx2d.fill(STAR_SPARK_PATH);
      ctx2d.globalAlpha = 1;
      confettiDirty = true;
      return true;
    });
  }

  // 3. 3D 翻滚彩纸屑
  confettiBits = confettiBits.filter((b) => {
    if (b.age === undefined || (b.age += dt) < 0) return true;
    if (b.insidePouch) {
      b.ly -= (b.upSpeed * dt / packHeight) * 100;
      b.rot += b.spin * dt;
      if (b.ly > tearYAt(b.lx)) return true;
      [b.x, b.y, b.z] = packLocalToStage(b.lx, b.ly, b.lz);
      b.insidePouch = false;
      b.age = 0;
      b.rot0 = b.rot;
      b.vx = Math.sin(b.spreadAngle) * b.burstSpeed;
      b.vy = -Math.cos(b.spreadAngle) * b.burstSpeed;
      b.vz = rand(0, 160);
    }

    b.z += b.vz * dt;
    b.vy += 2600 * dt;
    b.vx += (Math.sin(b.phase) * b.flutterAmp + b.driftX) * dt;

    const speed = Math.hypot(b.vx, b.vy);
    const dragFactor = 1 / (1 + b.dragCoeff * Math.min(1, 0.06 + b.age / 0.45) * speed * dt);
    const tumbleRate = 0.35 + speed / 800;

    b.vx *= dragFactor;
    b.vy *= dragFactor;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.rot += b.spin * tumbleRate * dt;
    b.phase += 7 * tumbleRate * dt;

    if (b.y >= window.innerHeight / 2 + 40) return false;

    const persp = 1400 / (1400 - b.z);
    const k = dpr * persp * b.scale;
    const cr = Math.cos(b.rot * deg);
    const sr = Math.sin(b.rot * deg);
    const foreshorten = Math.cos((b.rot - b.rot0) * 0.7 * deg);

    ctx2d.setTransform(k * cr, k * sr, -k * sr * foreshorten, k * cr * foreshorten, (originX + b.x * persp) * dpr, (originY + (window.innerHeight * 0.1 + b.y) * persp) * dpr);
    ctx2d.fillStyle = b.color;
    ctx2d.fill(CONFETTI_SHAPES[b.shapeIdx]);
    confettiDirty = true;
    return true;
  });

}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (frameRequest !== null) cancelAnimationFrame(frameRequest);
    frameRequest = null;
    lastFrameMs = 0;
  } else {
    requestTick();
  }
});

measureStage();
enterFreshPack();
requestTick();

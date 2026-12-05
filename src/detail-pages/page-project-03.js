import { make, createSectionHead } from './utils.js';
import { makeZoomableFigure, renderMasonryGallery } from './gallery.js';
import { createVelocityRibbon, createScrollExpandBand } from './scroll-effects.js';

export const project03Toc = [
  { id: 'sec-hero', label: '封面' },
  { id: 'sec-identity', label: '档案与色板' },
  { id: 'sec-turnaround', label: '三视图' },
  { id: 'sec-applications', label: '场景延展' },
  { id: 'sec-gallery', label: '作品长图' },
];

const SWATCH_THEMES = [
  { hex: '#FFD368', name: 'SUNNY AMBER', bg: '#f2c86b' },
  { hex: '#FB8C55', name: 'WARM CORAL', bg: '#e88b5a' },
  { hex: '#B8DDF2', name: 'MIST BLUE', bg: '#a4cce3' },
  { hex: '#D3E6A4', name: 'SOFT SAGE', bg: '#bdd48e' },
];

export function renderProject03Page({ card, art }) {
  const editorial = card.editorial ?? {};
  const detail = card.detail ?? {};
  const edSections = editorial.sections ?? [];
  const root = make('div', 'zine-page zine-page-project-03');

  // --- Hero: Calm Art-Toy Studio Exhibition ---
  const hero = make('section', 'zine-hero p3-hero');
  hero.id = 'sec-hero';

  const heroCard = make('div', 'zine-card p3-hero-card');

  const pedestal = make('div', 'p3-studio-pedestal');
  pedestal.append(art);

  const heroCopy = make('div', 'p3-hero-copy');
  const eyebrow = make('div', 'zine-eyebrow-meta');
  eyebrow.append(make('span', 'zine-eyebrow-dot'), make('span', '', '07 · CASE STUDY 03 · CHARACTER IDENTITY'));

  const title = make('h2', 'p3-title', editorial.title ?? card.print?.title ?? '布起眼');
  title.id = 'personalDetailTitle';
  title.tabIndex = -1;

  const enSub = make('p', 'p3-en-sub', `${editorial.english ?? 'Buqiyan'} · 原创猫咪 IP 视觉系统`);
  const lead = make('p', 'zine-lead p3-lead', editorial.lead ?? card.preview?.summary ?? '');

  const traitChips = make('div', 'p3-trait-chips');
  for (const trait of ['半垂的眼睛', '深色耳朵', '金色铃铛', '表情延展']) {
    traitChips.append(make('span', 'p3-trait-chip', trait));
  }

  heroCopy.append(eyebrow, title, enSub, lead, traitChips);
  heroCard.append(pedestal, heroCopy);
  hero.append(heroCard);
  root.append(hero);

  // Quiet architectural watermark
  root.append(createVelocityRibbon({
    texts: [
      'BUQIYAN CHARACTER SYSTEM · ORIGINAL ART TOY · PROPORTION & SILHOUETTE ·',
    ],
    speed: 36,
    skew: 4,
  }));

  // --- Section (01): Spec Monolith + Restrained 2x2 Expression Swatches ---
  const idSec = make('section', 'zine-section p3-identity-sec');
  idSec.id = 'sec-identity';
  idSec.dataset.reveal = '';
  idSec.append(createSectionHead({
    number: '01',
    kicker: 'CHARACTER PROFILE & EXPRESSIONS',
    title: '角色档案与情绪色彩',
  }));

  const idGrid = make('div', 'p3-identity-grid');

  const specCard = make('article', 'zine-card p3-spec-card');
  const specHead = make('div', 'p3-spec-head');
  const specSerial = make('span', 'p3-spec-serial', 'IP SPEC · NO.07');
  specSerial.lang = 'en';
  const specStar = make('span', 'p3-spec-rarity', 'ORIGINAL IP');
  specStar.lang = 'en';
  specHead.append(specSerial, specStar);

  const specTitle = make('h4', 'p3-spec-name', '布起眼角色设定');
  const specList = make('dl', 'p3-spec-list');
  const profile = editorial.profile ?? [
    { label: '类型', value: '原创猫咪 IP' },
    { label: '眼睛', value: '半垂' },
    { label: '耳朵', value: '深色' },
    { label: '标志', value: '金色铃铛' },
  ];
  for (const row of profile) {
    const item = make('div', 'p3-spec-row');
    item.append(make('dt', '', row.label), make('dd', '', row.value));
    specList.append(item);
  }
  const specNote = make('p', 'p3-spec-note', '本个人网站的卡包封面与八张个人展品卡均沿用这套角色视觉设定。');
  specCard.append(specHead, specTitle, specList, specNote);

  const swatchGrid = make('div', 'p3-swatch-grid');
  swatchGrid.dataset.rbStagger = '';
  const expressions = editorial.expressions ?? [
    { label: '兴奋', image: 'assets/personal/pack/excited-cutout.webp' },
    { label: '不爽', image: 'assets/personal/pack/grumpy-cutout.webp' },
    { label: '得意', image: 'assets/personal/pack/smirk-cutout.webp' },
    { label: '惊讶', image: 'assets/personal/pack/surprised-cutout.webp' },
  ];

  expressions.forEach((expr, idx) => {
    const sw = SWATCH_THEMES[idx % SWATCH_THEMES.length];
    const tile = make('div', 'zine-card p3-swatch-tile');
    tile.style.setProperty('--sw-bg', sw.bg);

    const meta = make('div', 'p3-swatch-meta');
    const mood = make('strong', 'p3-swatch-mood', expr.label);
    const name = make('span', 'p3-swatch-name', sw.name);
    name.lang = 'en';
    const hex = make('span', 'p3-swatch-hex', sw.hex);
    hex.lang = 'en';
    meta.append(mood, name, hex);

    const img = make('img', 'p3-swatch-cat');
    img.src = expr.image;
    img.alt = `布起眼 · ${expr.label}表情`;
    img.loading = 'lazy';
    img.decoding = 'async';

    tile.append(meta, img);
    swatchGrid.append(tile);
  });

  idGrid.append(specCard, swatchGrid);
  idSec.append(idGrid);
  root.append(idSec);

  // Full-bleed uncropped ScrollExpand dark aquarium key visual poster
  root.append(createScrollExpandBand({
    src: 'assets/personal/cases/project-03/125.webp',
    alt: '布起眼 IP 设计主视觉海报',
    kicker: '',
    title: '',
    caption: '',
    startWidth: 66,
    startHeight: 74,
    startRadius: 24,
    mediaZoom: 1.16,
  }));

  // --- Section (02): Character Turnaround ---
  const turnSec = edSections[0];
  if (turnSec) {
    const sec2 = make('section', 'zine-section p3-board-sec');
    sec2.id = 'sec-turnaround';
    sec2.dataset.reveal = '';
    sec2.append(createSectionHead({
      number: '02',
      kicker: 'CHARACTER SYSTEM · 角色三视图',
      title: turnSec.title,
    }));

    const board = make('div', 'zine-card p3-showcase-card is-dark-frame');
    board.append(make('p', 'p3-board-desc', turnSec.body));
    if (turnSec.image) {
      board.append(makeZoomableFigure({
        src: turnSec.image,
        alt: turnSec.imageAlt || turnSec.title,
        width: turnSec.imageWidth,
        height: turnSec.imageHeight,
        caption: '布起眼正面、侧面与背面三视图比例设定（点击放大）',
      }));
    }
    sec2.append(board);
    root.append(sec2);
  }

  // --- Section (03): Applications ---
  const appSec = edSections[1];
  if (appSec) {
    const sec3 = make('section', 'zine-section p3-board-sec');
    sec3.id = 'sec-applications';
    sec3.dataset.reveal = '';
    sec3.append(createSectionHead({
      number: '03',
      kicker: 'APPLICATIONS · 动作与场景延展',
      title: appSec.title,
    }));

    const board = make('div', 'zine-card p3-showcase-card');
    board.append(make('p', 'p3-board-desc', appSec.body));
    if (appSec.image) {
      board.append(makeZoomableFigure({
        src: appSec.image,
        alt: appSec.imageAlt || appSec.title,
        width: appSec.imageWidth,
        height: appSec.imageHeight,
        caption: '布起眼的日常姿态与叙事场景延展（点击放大）',
      }));
    }
    sec3.append(board);
    root.append(sec3);
  }

  // --- Section (04): Full Sequential Long-Scroll Gallery + Lightbox ---
  if (detail.gallery) {
    root.append(renderMasonryGallery({
      title: detail.title,
      gallery: detail.gallery,
      id: 'sec-gallery',
      number: '04',
    }));
  }

  return root;
}

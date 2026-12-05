import { make, createSectionHead, createCardJumpButton, createSvgMarkup } from './utils.js';
import { makeZoomableFigure } from './gallery.js';
import { createVelocityRibbon } from './scroll-effects.js';

export const aboutToc = [
  { id: 'sec-hero', label: '简介' },
  { id: 'sec-bento', label: '能力' },
  { id: 'sec-tools', label: '工具' },
];

const TOOL_META = {
  Figma: {
    role: '界面与交互原型',
    color: '#6b4fbb',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65"><path d="M9 3h3v6H9a3 3 0 1 1 0-6Z"/><path d="M12 3h3a3 3 0 1 1 0 6h-3V3Z"/><path d="M9 9h3v6H9a3 3 0 1 1 0-6Z"/><circle cx="15" cy="12" r="3"/><path d="M9 15h3v3a3 3 0 1 1-3-3Z"/></svg>',
  },
  Photoshop: {
    role: '视觉合成与精修',
    color: '#2c68b8',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 16V8h3a2.5 2.5 0 0 1 0 5H8"/><path d="M16.5 11.3c-.4-.5-1-.8-1.6-.8-1 0-1.6.5-1.6 1.2 0 .8.7 1 1.7 1.3 1 .3 1.7.7 1.7 1.6 0 1-.8 1.6-2 1.6-.8 0-1.5-.3-2-.9"/></svg>',
  },
  Illustrator: {
    role: '矢量图形与 IP',
    color: '#b86228',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7.5 16 10.5 8l3 8M8.5 13.5h4"/><path d="M16.2 11v5M16.2 8.2v.4"/></svg>',
  },
  'After Effects': {
    role: '微交互与动效',
    color: '#5a4eb2',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M6.8 16 9.5 8l2.7 8M7.7 13.5h3.6"/><path d="M14.2 13.2h3.4c0-1.5-.7-2.5-1.8-2.5-1.2 0-2 1-2 2.6 0 1.7.9 2.7 2.2 2.7.8 0 1.4-.3 1.8-.8"/></svg>',
  },
};

export function renderAboutPage({ card, art, onNavigate }) {
  const editorial = card.editorial ?? {};
  const detail = card.detail ?? {};
  const root = make('div', 'zine-page zine-page-about');

  // --- Hero: Spacious Architectural Profile Slab ---
  const hero = make('section', 'zine-hero about-hero');
  hero.id = 'sec-hero';

  const slab = make('div', 'zine-card about-hero-slab');
  const grid = make('div', 'about-hero-grid');

  const copy = make('div', 'about-hero-copy');
  const eyebrow = make('div', 'zine-eyebrow-meta');
  eyebrow.append(make('span', 'zine-eyebrow-dot'), make('span', '', `01 · ${detail.label ?? 'UI / UX 设计师'}`));

  const title = make('h2', 'about-nameplate', editorial.title ?? card.title);
  title.id = 'personalDetailTitle';
  title.tabIndex = -1;

  const lead = make('p', 'zine-lead about-lead', editorial.lead ?? card.summary ?? '');

  const factsRow = make('div', 'about-facts-row');
  for (const fact of detail.facts ?? []) {
    const cell = make('div', 'about-fact-cell');
    cell.append(make('span', 'about-fact-k', fact.label), make('strong', 'about-fact-v', fact.value));
    factsRow.append(cell);
  }

  const ctaRow = make('div', 'zine-cta-row');
  ctaRow.append(
    createCardJumpButton('查看项目案例', 'projects', onNavigate, 'primary'),
    createCardJumpButton('联系我', 'contact', onNavigate, 'secondary'),
  );

  copy.append(eyebrow, title, lead, factsRow, ctaRow);

  // Right: Calm studio-lit pedestal housing the 3D sculpture (.pd-art)
  const studioStage = make('div', 'about-studio-stage');
  studioStage.append(art);

  grid.append(copy, studioStage);
  slab.append(grid);
  hero.append(slab);
  root.append(hero);

  // Whisper-subtle architectural watermark drifting with scroll velocity
  root.append(createVelocityRibbon({
    texts: [
      'UI / UX DESIGN · INTERACTION PROTOTYPING · VISUAL SYSTEM ·',
      'SPATIAL CLARITY · DESIGN TOKENS · PRODUCT CRAFT ·',
    ],
    speed: 36,
    skew: 4,
  }));

  // --- Section (01): Biograph-style 2x2 Capability Grid + Practice Showcase ---
  const bentoSec = make('section', 'zine-section about-bento-sec');
  bentoSec.id = 'sec-bento';
  bentoSec.dataset.reveal = '';
  bentoSec.append(createSectionHead({
    number: '01',
    kicker: 'CAPABILITIES & APPROACH',
    title: '从梳理任务，到可试用的原型',
  }));

  const bentoGrid = make('div', 'about-bento-grid');
  bentoGrid.dataset.rbStagger = '';
  (card.sections ?? []).forEach((item, idx) => {
    const tile = make('article', 'zine-card about-bento-tile');
    const top = make('div', 'about-tile-top');
    const label = make('span', 'about-tile-badge', item.label ?? '');
    const num = make('span', 'about-tile-num', String(idx + 1).padStart(2, '0'));
    num.lang = 'en';
    top.append(label, num);

    const bodyWrap = make('div', 'about-tile-body-wrap');
    bodyWrap.append(make('h4', 'about-tile-title', item.title), make('p', 'about-tile-body', item.body));
    tile.append(top, bodyWrap);
    bentoGrid.append(tile);
  });
  bentoSec.append(bentoGrid);

  const edSections = editorial.sections ?? [];
  const imgSec = edSections.find(s => s.image);
  if (imgSec) {
    const showcase = make('div', 'zine-card about-practice-card');
    const textCol = make('div', 'about-practice-copy');
    for (const s of edSections) {
      const block = make('div', 'about-practice-item');
      const p = make('p', '', s.body);
      p.dataset.rbReveal = '';
      block.append(make('h4', '', s.title), p);
      textCol.append(block);
    }
    const fig = makeZoomableFigure({
      src: imgSec.image,
      alt: imgSec.imageAlt || imgSec.title,
      width: imgSec.imageWidth,
      height: imgSec.imageHeight,
      caption: '设计方案与移动端流程示意（点击放大）',
      className: 'about-practice-fig',
    });
    showcase.append(textCol, fig);
    bentoSec.append(showcase);
  }
  root.append(bentoSec);

  // --- Section (02): Minimal Toolkit Strip ---
  const toolsSec = make('section', 'zine-section about-tools-sec');
  toolsSec.id = 'sec-tools';
  toolsSec.dataset.reveal = '';
  toolsSec.append(createSectionHead({
    number: '02',
    kicker: 'DESIGN TOOLKIT',
    title: '工具栈与工作流',
  }));

  const toolsStrip = make('div', 'about-tools-grid');
  toolsStrip.dataset.rbStagger = '';
  const tools = editorial.tools ?? ['Figma', 'Photoshop', 'Illustrator', 'After Effects'];
  for (const name of tools) {
    const meta = TOOL_META[name] ?? { role: '设计工具', color: '#161614', svg: '' };
    const pill = make('div', 'zine-card about-tool-card');
    pill.style.setProperty('--tool-color', meta.color);
    const icon = createSvgMarkup(meta.svg, 'about-tool-icon');
    const info = make('div', 'about-tool-info');
    info.append(make('strong', 'about-tool-name', name), make('span', 'about-tool-role', meta.role));
    pill.append(icon, info);
    toolsStrip.append(pill);
  }
  toolsSec.append(toolsStrip);
  root.append(toolsSec);

  return root;
}

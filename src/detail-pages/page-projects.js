import { make, createSectionHead } from './utils.js';
import { createVelocityRibbon } from './scroll-effects.js';

export const projectsToc = [
  { id: 'sec-hero', label: '概览' },
  { id: 'sec-grid', label: '精选项目' },
];

const CARD_META = [
  {
    cardId: 'project-01',
    index: '01',
    tag: '学习工具 · 移动端改版',
    period: '2026.07 – 2026.09',
    hasProto: true,
    tone: 'is-canto',
    cover: 'assets/personal/cases/project-01/30.webp',
    coverPos: 'center 38%',
  },
  {
    cardId: 'project-02',
    index: '02',
    tag: '旅居服务 · 体验迭代',
    period: '2025.06 – 2025.08',
    hasProto: true,
    tone: 'is-aranya',
  },
  {
    cardId: 'project-03',
    index: '03',
    tag: '原创 IP · 角色设定',
    period: '个人视觉实践',
    hasProto: false,
    tone: 'is-ip',
  },
];

export function renderProjectsPage({ card, cards, onNavigate }) {
  const editorial = card.editorial ?? {};
  const edSections = editorial.sections ?? [];
  const cardLinks = card.links ?? [];
  const root = make('div', 'zine-page zine-page-projects');

  // --- Hero ---
  const hero = make('section', 'zine-hero proj-hero');
  hero.id = 'sec-hero';

  const eyebrow = make('div', 'zine-eyebrow-meta');
  eyebrow.append(make('span', 'zine-eyebrow-dot'), make('span', '', '04 · PROJECT INDEX · 03 SELECTED WORKS'));

  const title = make('h2', 'proj-title', card.title);
  title.id = 'personalDetailTitle';
  title.tabIndex = -1;
  const lead = make('p', 'zine-lead', editorial.lead ?? card.summary ?? '');

  const quickRow = make('div', 'proj-quick-pills');
  CARD_META.forEach((meta, idx) => {
    const linkInfo = cardLinks[idx];
    const pill = make('button', 'proj-quick-pill');
    pill.type = 'button';
    pill.append(
      make('span', 'proj-quick-num', meta.index),
      make('span', '', linkInfo?.label ?? edSections[idx]?.title ?? ''),
      make('span', 'proj-quick-arrow', '↗'),
    );
    pill.addEventListener('click', () => onNavigate(meta.cardId));
    quickRow.append(pill);
  });

  hero.append(eyebrow, title, lead, quickRow);
  root.append(hero);

  root.append(createVelocityRibbon({
    texts: ['SELECTED WORKS · CANTONESE LEARNING APP · ARANYA RESORT · BUQIYAN IP ·'],
    speed: 36,
    skew: 4,
  }));

  // --- Section (01): Porcelain 1 + 2 Interactive Gallery Grid ---
  const gridSec = make('section', 'zine-section proj-grid-sec');
  gridSec.id = 'sec-grid';
  gridSec.dataset.reveal = '';
  gridSec.append(createSectionHead({
    number: '01',
    kicker: 'SELECTED CASE STUDIES · 点击任意作品进入完整页面',
    title: '三个方向的设计实践',
  }));

  const bento = make('div', 'proj-bento-grid');
  bento.dataset.rbStagger = '';

  CARD_META.forEach((meta, idx) => {
    const sec = edSections[idx] ?? {};
    const linkInfo = cardLinks[idx];
    const targetCard = cards.find(c => c.id === meta.cardId);

    const tile = make('button', `zine-card proj-bento-card ${meta.tone}${idx === 0 ? ' is-featured' : ''}`);
    tile.type = 'button';
    tile.setAttribute('aria-label', `打开案例：${linkInfo?.label ?? sec.title}`);

    const media = make('div', 'proj-card-media');
    const coverSrc = meta.cover || sec.image;
    if (coverSrc) {
      const img = make('img');
      img.src = coverSrc;
      img.alt = sec.imageAlt || sec.title;
      img.loading = 'lazy';
      img.decoding = 'async';
      if (meta.coverPos) img.style.objectPosition = meta.coverPos;
      if (!meta.cover && sec.imageWidth && sec.imageHeight) {
        img.width = sec.imageWidth;
        img.height = sec.imageHeight;
      }
      media.append(img);
    }

    const badgeOverlay = make('div', 'proj-card-badges');
    const numPill = make('span', 'proj-card-num', `CASE ${meta.index}`);
    numPill.lang = 'en';
    badgeOverlay.append(numPill);
    if (meta.hasProto) {
      badgeOverlay.append(make('span', 'proj-card-proto-tag', '▶ 含交互原型'));
    }
    media.append(badgeOverlay);

    const body = make('div', 'proj-card-body');
    const metaLine = make('div', 'proj-card-meta');
    metaLine.append(make('span', 'proj-card-tag', meta.tag), make('span', 'proj-card-period', meta.period));

    const heading = make('h4', 'proj-card-title', linkInfo?.label ?? targetCard?.detail?.title ?? sec.title);
    const desc = make('p', 'proj-card-desc', sec.body ?? targetCard?.preview?.summary ?? '');
    const captionNote = linkInfo?.caption ? make('p', 'proj-card-caption', linkInfo.caption) : null;

    const foot = make('div', 'proj-card-foot');
    foot.append(make('span', 'proj-card-cta', '进入完整案例'), make('span', 'proj-card-go', '→'));

    body.append(metaLine, heading, desc);
    if (captionNote) body.append(captionNote);
    body.append(foot);

    tile.append(media, body);
    tile.addEventListener('click', () => onNavigate(meta.cardId));
    bento.append(tile);
  });

  gridSec.append(bento);
  root.append(gridSec);

  return root;
}

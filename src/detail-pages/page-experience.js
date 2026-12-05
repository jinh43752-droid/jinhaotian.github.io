import { make, createSectionHead, createCardJumpButton } from './utils.js';
import { makeZoomableFigure } from './gallery.js';
import { createVelocityRibbon } from './scroll-effects.js';

export const experienceToc = [
  { id: 'sec-hero', label: '时间标尺' },
  { id: 'sec-chapters', label: '经历章节' },
  { id: 'sec-samples', label: '界面样张' },
];

export function renderExperiencePage({ card, onNavigate, article }) {
  const editorial = card.editorial ?? {};
  const entries = (card.sections ?? []).filter(item => item.period);
  const sampleSec = (editorial.sections ?? []).find(item => item.image);
  const relatedLinks = card.links ?? [];
  const root = make('div', 'zine-page zine-page-experience');

  // --- Hero + Hairline Horizontal Year Ruler ---
  const hero = make('section', 'zine-hero exp-hero');
  hero.id = 'sec-hero';

  const heroHead = make('div', 'exp-hero-head');
  const eyebrow = make('div', 'zine-eyebrow-meta');
  eyebrow.append(make('span', 'zine-eyebrow-dot'), make('span', '', `03 · ${card.detail?.label ?? 'UI / UX 设计经历'}`));

  const title = make('h2', 'exp-title', card.detail?.title ?? card.title);
  title.id = 'personalDetailTitle';
  title.tabIndex = -1;
  const lead = make('p', 'zine-lead', editorial.lead ?? card.summary ?? '');
  heroHead.append(eyebrow, title, lead);

  const rulerCard = make('div', 'zine-card exp-ruler-card');
  const rulerTop = make('div', 'exp-ruler-years');
  const y2025 = make('span', 'exp-ruler-year', '2025');
  y2025.lang = 'en';
  const yMid = make('span', 'exp-ruler-caption', 'CAREER TIMELINE · 点击定位章节');
  const y2026 = make('span', 'exp-ruler-year', '2026');
  y2026.lang = 'en';
  rulerTop.append(y2025, yMid, y2026);

  const track = make('div', 'exp-ruler-track');
  const ticks = make('div', 'exp-ruler-ticks');
  ticks.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 17; i += 1) {
    ticks.append(make('i', i % 4 === 0 ? 'is-major' : ''));
  }

  const bars = make('div', 'exp-ruler-bars');
  const chronological = [...entries].map((entry, originalIdx) => ({ entry, originalIdx })).reverse();

  chronological.forEach(({ entry, originalIdx }) => {
    const bar = make('button', 'exp-ruler-bar');
    bar.type = 'button';
    bar.append(
      make('span', 'exp-bar-period', entry.period),
      make('strong', 'exp-bar-company', entry.title),
    );
    bar.addEventListener('click', () => {
      const target = article.querySelector(`#exp-chapter-${originalIdx + 1}`);
      if (!target) return;
      article.dispatchEvent(new CustomEvent('zine:reveal-all'));
      let top = 0;
      for (let node = target; node && node !== article; node = node.offsetParent) top += node.offsetTop;
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      article.scrollTo({ top: Math.max(0, top - 86), behavior: reduced ? 'auto' : 'smooth' });
      target.classList.remove('is-pulse');
      void target.offsetWidth;
      target.classList.add('is-pulse');
    });
    bars.append(bar);
  });

  track.append(ticks, bars);
  rulerCard.append(rulerTop, track);

  hero.append(heroHead, rulerCard);
  root.append(hero);

  // --- Section (01): Spatial ScrollStack Chapters ---
  const chaptersSec = make('section', 'zine-section exp-chapters-sec');
  chaptersSec.id = 'sec-chapters';
  chaptersSec.dataset.reveal = '';
  chaptersSec.append(createSectionHead({
    number: '01',
    kicker: 'EXPERIENCE CHAPTERS',
    title: '两段产品设计实践',
  }));

  const list = make('div', 'exp-chapters-list');
  list.dataset.rbStack = '';
  entries.forEach((entry, idx) => {
    const chapter = make('article', `zine-card exp-chapter is-ch-${idx + 1}`);
    chapter.id = `exp-chapter-${idx + 1}`;

    const stamp = make('div', 'exp-chapter-stamp');
    const chNum = make('span', 'exp-chapter-index', `CHAPTER 0${idx + 1}`);
    chNum.lang = 'en';
    const chPeriod = make('span', 'exp-chapter-period', entry.period);
    chPeriod.lang = 'en';
    const chRole = make('span', 'exp-chapter-role', 'UI / UX 设计师');
    stamp.append(chNum, chPeriod, chRole);

    const bodyGrid = make('div', 'exp-chapter-grid');

    const leftCol = make('div', 'exp-chapter-left');
    leftCol.append(
      make('h4', 'exp-company-name', entry.title),
      make('p', 'exp-company-summary', entry.body ?? ''),
    );

    const related = relatedLinks[idx];
    if (related?.cardId) {
      const actionWrap = make('div', 'exp-chapter-action');
      actionWrap.append(createCardJumpButton(`查看关联案例 · ${related.label}`, related.cardId, onNavigate, 'secondary'));
      leftCol.append(actionWrap);
    }

    const rightCol = make('div', 'exp-chapter-right');
    const listTitle = make('p', 'exp-contrib-label', 'KEY CONTRIBUTIONS · 主要职责');
    listTitle.lang = 'en';
    const ul = make('ul', 'exp-contrib-list');
    ul.dataset.rbStagger = '';
    for (const itemText of entry.items ?? []) {
      const li = make('li', 'exp-contrib-item');
      li.append(make('span', 'exp-contrib-dot'), make('span', '', itemText));
      ul.append(li);
    }
    rightCol.append(listTitle, ul);

    bodyGrid.append(leftCol, rightCol);
    chapter.append(stamp, bodyGrid);
    list.append(chapter);
  });

  chaptersSec.append(list);
  root.append(chaptersSec);

  // Quiet spatial watermark
  root.append(createVelocityRibbon({
    texts: ['APP REDESIGN · DESIGN SYSTEM · MULTI-PLATFORM UI · PROTOTYPING ·'],
    speed: 34,
    skew: 4,
  }));

  // --- Section (02): Design System Sample Board ---
  if (sampleSec) {
    const sampleWrap = make('section', 'zine-section exp-samples-sec');
    sampleWrap.id = 'sec-samples';
    sampleWrap.dataset.reveal = '';
    sampleWrap.append(createSectionHead({
      number: '02',
      kicker: 'DESIGN SAMPLES',
      title: sampleSec.title || '界面与组件规范',
    }));

    const board = make('div', 'zine-card exp-sample-card');
    if (sampleSec.body) board.append(make('p', 'exp-sample-intro', sampleSec.body));
    board.append(makeZoomableFigure({
      src: sampleSec.image,
      alt: sampleSec.imageAlt || sampleSec.title,
      width: sampleSec.imageWidth,
      height: sampleSec.imageHeight,
      caption: '阿那亚 App 结构布局与图标规范样张（点击放大查看细节）',
      className: 'exp-sample-fig',
    }));
    sampleWrap.append(board);
    root.append(sampleWrap);
  }

  return root;
}

import { make, createSectionHead, createPrototypeButton } from './utils.js';
import { makeZoomableFigure, renderMasonryGallery } from './gallery.js';

export const project01Toc = [
  { id: 'sec-hero', label: '概览' },
  { id: 'sec-context', label: '背景与问题' },
  { id: 'sec-solution', label: '改版方案' },
  { id: 'sec-gallery', label: '作品长图' },
];

export function renderProject01Page({ card, onOpenPrototype, article }) {
  const editorial = card.editorial ?? {};
  const detail = card.detail ?? {};
  const root = make('div', 'zine-page zine-page-project-01');

  // --- Hero: Restrained Editorial Case Study Slab ---
  const hero = make('section', 'zine-hero p1-hero');
  hero.id = 'sec-hero';

  const heroBox = make('div', 'zine-card p1-hero-card');
  const eyebrow = make('div', 'zine-eyebrow-meta');
  eyebrow.append(make('span', 'zine-eyebrow-dot'), make('span', '', '05 · CASE STUDY 01 · APP REDESIGN'));

  const title = make('h2', 'p1-title', editorial.title ?? detail.title ?? card.title);
  title.id = 'personalDetailTitle';
  title.tabIndex = -1;
  const lead = make('p', 'zine-lead p1-lead', editorial.lead ?? card.preview?.summary ?? '');

  const ctaRow = make('div', 'zine-cta-row');
  if (detail.prototype) {
    ctaRow.append(createPrototypeButton({ prototype: detail.prototype, title: detail.title, onOpenPrototype }));
  }
  const jumpGallery = make('button', 'zine-pill-btn is-secondary', '查看作品长图 ↓');
  jumpGallery.type = 'button';
  jumpGallery.addEventListener('click', () => {
    const target = article.querySelector('#sec-gallery');
    if (!target) return;
    article.dispatchEvent(new CustomEvent('zine:reveal-all'));
    let top = 0;
    for (let node = target; node && node !== article; node = node.offsetParent) top += node.offsetTop;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    article.scrollTo({ top: Math.max(0, top - 74), behavior: reduced ? 'auto' : 'smooth' });
  });
  ctaRow.append(jumpGallery);

  const metaStrip = make('dl', 'p1-meta-strip');
  const metaFacts = [
    { label: '项目时间', value: '2026.07 – 2026.09' },
    { label: '核心场景', value: '发音学习与跟读' },
    { label: '设计内容', value: '用户调研 · 信息层级 · 设计规范' },
    { label: '交付形式', value: '界面设计 + 可运行交互原型' },
  ];
  for (const fact of metaFacts) {
    const cell = make('div', 'p1-meta-cell');
    cell.append(make('dt', '', fact.label), make('dd', '', fact.value));
    metaStrip.append(cell);
  }

  heroBox.append(eyebrow, title, lead, ctaRow, metaStrip);
  hero.append(heroBox);
  root.append(hero);

  // --- Section (01): Background & Research ---
  const contextSec = make('section', 'zine-section p1-context-sec');
  contextSec.id = 'sec-context';
  contextSec.dataset.reveal = '';
  contextSec.append(createSectionHead({
    number: '01',
    kicker: 'PROBLEM STATEMENT & RESEARCH',
    title: '项目背景与学习链路问题',
  }));

  const contextCard = make('div', 'zine-card p1-context-card');
  const contextCopy = make('div', 'p1-context-copy');
  const contextLead = make('p', 'p1-context-lead', '这次改版从初学者的一次学习过程出发。原有体验在三个环节容易中断，导致新用户难以坚持：');
  contextLead.dataset.rbReveal = '';
  contextCopy.append(contextLead);

  const painList = make('ul', 'p1-pain-list');
  painList.dataset.rbStagger = '';
  const pains = [
    { stage: '学习前', text: '第一次打开时，找不到适合当前水平的课程起点。' },
    { stage: '学习中', text: '听示范、认词与跟读分散，练习过程中缺少清晰引导。' },
    { stage: '学习后', text: '练完缺少反馈汇总，难以判断自己是否真的进步了。' },
  ];
  for (const pain of pains) {
    const li = make('li', 'p1-pain-item');
    li.append(make('span', 'p1-pain-stage', pain.stage), make('span', '', pain.text));
    painList.append(li);
  }
  contextCopy.append(painList);

  const researchFig = makeZoomableFigure({
    src: 'assets/personal/cases/project-01/37.webp',
    alt: '原方案的学习链路分析，从学习前、学习中和学习后三个阶段梳理问题',
    width: 1920,
    height: 1194,
    caption: '原项目的学习链路问题探究（点击放大查看完整分析）',
    className: 'p1-research-fig',
  });

  contextCard.append(contextCopy, researchFig);
  contextSec.append(contextCard);
  root.append(contextSec);

  // --- Section (02): Redesign Solution + Spatial ScrollStack Boards ---
  const solSec = make('section', 'zine-section p1-solution-sec');
  solSec.id = 'sec-solution';
  solSec.dataset.reveal = '';
  solSec.append(createSectionHead({
    number: '02',
    kicker: 'SOLUTION ARCHITECTURE',
    title: '改版方案：打通前、中、后三步闭环',
  }));

  const flow = make('ol', 'p1-flow-grid');
  flow.dataset.rbStagger = '';
  const steps = [
    {
      num: '01',
      stage: '学习前',
      title: '把计划接到首页',
      body: '用当前水平、目标和可用时间生成学习计划。回到首页就能进入课程，学到一半也能从「继续学习」接上。',
    },
    {
      num: '02',
      stage: '学习中',
      title: '把词句放进真实场景',
      body: '用茶楼点单把听示范、认词和拼句连成一个任务，让用户能把学过的粤语用在一段对话里。',
    },
    {
      num: '03',
      stage: '学习后',
      title: '让学习进度可见',
      body: '在练习中给出答题反馈，再用学习报告汇总学习时长、答题和错题复习情况，方便回顾。',
    },
  ];

  for (const step of steps) {
    const li = make('li', 'zine-card p1-step-card');
    const head = make('div', 'p1-step-head');
    const stepNum = make('span', 'p1-step-num', step.num);
    stepNum.lang = 'en';
    head.append(stepNum, make('span', 'p1-step-stage', step.stage));
    li.append(head, make('h4', 'p1-step-title', step.title), make('p', 'p1-step-body', step.body));
    flow.append(li);
  }
  solSec.append(flow);

  const edSections = editorial.sections ?? [];
  if (edSections.length) {
    const boardsGrid = make('div', 'p1-boards-grid');
    boardsGrid.dataset.rbStack = '';
    for (const sec of edSections) {
      const board = make('article', 'zine-card p1-board-card');
      board.append(make('h4', 'p1-board-title', sec.title), make('p', 'p1-board-body', sec.body));
      if (sec.image) {
        board.append(makeZoomableFigure({
          src: sec.image,
          alt: sec.imageAlt || sec.title,
          width: sec.imageWidth,
          height: sec.imageHeight,
          caption: `${sec.title}（点击放大）`,
          className: 'p1-board-fig',
        }));
      }
      boardsGrid.append(board);
    }
    solSec.append(boardsGrid);
  }

  root.append(solSec);

  // --- Section (03): Full Sequential Long-Scroll Gallery + Lightbox ---
  if (detail.gallery) {
    root.append(renderMasonryGallery({
      title: detail.title,
      gallery: detail.gallery,
      id: 'sec-gallery',
      number: '03',
    }));
  }

  return root;
}

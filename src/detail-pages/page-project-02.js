import { make, createSectionHead, createPrototypeButton } from './utils.js';
import { makeZoomableFigure, renderMasonryGallery } from './gallery.js';
import { createScrollExpandBand } from './scroll-effects.js';

export const project02Toc = [
  { id: 'sec-hero', label: '封面' },
  { id: 'sec-discovery', label: '活动发现' },
  { id: 'sec-system', label: '视觉规范' },
  { id: 'sec-gallery', label: '作品长图' },
];

export function renderProject02Page({ card, onOpenPrototype }) {
  const editorial = card.editorial ?? {};
  const detail = card.detail ?? {};
  const edSections = editorial.sections ?? [];
  const root = make('div', 'zine-page zine-page-project-02');

  // --- Hero: Serene Coastal Architectural Cover ---
  const hero = make('section', 'zine-hero p2-hero');
  hero.id = 'sec-hero';

  const cover = make('div', 'zine-card p2-cover');
  const coverImg = make('img', 'p2-cover-img');
  coverImg.src = 'assets/personal/cases/project-02/13.webp';
  coverImg.alt = '阿那亚海边礼堂与海岸线';
  coverImg.width = 1920;
  coverImg.height = 896;
  coverImg.decoding = 'async';

  const scrim = make('div', 'p2-cover-scrim');
  scrim.setAttribute('aria-hidden', 'true');

  const coverTop = make('div', 'p2-cover-top');
  const issueTag = make('span', 'p2-issue-pill', '06 · CASE STUDY 02 · TRAVEL EDITORIAL · 2025.06–08');
  issueTag.lang = 'en';
  coverTop.append(issueTag);

  const coverBottom = make('div', 'p2-cover-bottom');
  const coverText = make('div', 'p2-cover-text');
  const title = make('h2', 'p2-title', card.print?.title ?? detail.title ?? '阿那亚 App');
  title.id = 'personalDetailTitle';
  title.tabIndex = -1;
  const sub = make('p', 'p2-subtitle', '品牌视觉与核心预订路径 · 旅居服务体验迭代');
  coverText.append(title, sub);

  const coverActions = make('div', 'p2-cover-actions');
  if (detail.prototype) {
    coverActions.append(createPrototypeButton({ prototype: detail.prototype, title: detail.title, onOpenPrototype }));
  }
  coverBottom.append(coverText, coverActions);

  cover.append(coverImg, scrim, coverTop, coverBottom);

  const masthead = make('div', 'zine-card p2-masthead');
  const leadCol = make('div', 'p2-masthead-lead');
  const leadTag = make('span', 'p2-editorial-note', 'EDITORIAL NOTE · 卷首语');
  leadTag.lang = 'en';
  const leadP = make('p', 'zine-lead p2-lead', editorial.lead ?? card.preview?.summary ?? '');
  leadCol.append(leadTag, leadP);

  const factsCol = make('dl', 'p2-masthead-facts');
  const facts = [
    { label: '迭代时间', value: '2025.06 – 2025.08' },
    { label: '产品场景', value: '旅居服务与活动发现' },
    { label: '重点任务', value: '首页层级 · 预订路径 · 组件规范' },
  ];
  for (const fact of facts) {
    const row = make('div', 'p2-fact-row');
    row.append(make('dt', '', fact.label), make('dd', '', fact.value));
    factsCol.append(row);
  }
  masthead.append(leadCol, factsCol);

  hero.append(cover, masthead);
  root.append(hero);

  // ScrollExpand sunlit onboarding frame
  root.append(createScrollExpandBand({
    src: 'assets/personal/cases/project-02/11.webp',
    alt: '阿那亚 App 光影质感欢迎登录界面',
    kicker: 'ARANYA RESORT · 光影登录界面',
    title: '',
    caption: '',
    startWidth: 78,
    startHeight: 86,
    startRadius: 22,
    mediaZoom: 1.12,
  }));

  // --- Section (01): Discovery Spread ---
  const discSec = edSections[0];
  if (discSec) {
    const sec1 = make('section', 'zine-section p2-spread-sec');
    sec1.id = 'sec-discovery';
    sec1.dataset.reveal = '';

    const spread = make('div', 'p2-spread');
    const rail = make('div', 'p2-spread-rail');
    rail.append(
      createSectionHead({ number: '01', kicker: 'DISCOVERY & IA', title: discSec.title }),
      make('p', 'p2-spread-body', discSec.body),
      make('div', 'p2-callout-card', '以「内容发现 → 活动了解 → 服务预订」的旅居动线为主轴，减少首页信息干扰。'),
    );

    const visual = make('div', 'zine-card p2-spread-visual');
    visual.append(makeZoomableFigure({
      src: discSec.image,
      alt: discSec.imageAlt || discSec.title,
      width: discSec.imageWidth,
      height: discSec.imageHeight,
      caption: '阿那亚 App 首页结构与界面方案（点击放大）',
    }));

    spread.append(rail, visual);
    sec1.append(spread);
    root.append(sec1);
  }

  // --- Section (02): Visual System Stacked Boards ---
  const sysSec = edSections[1];
  if (sysSec) {
    const sec2 = make('section', 'zine-section p2-system-sec');
    sec2.id = 'sec-system';
    sec2.dataset.reveal = '';
    sec2.append(createSectionHead({
      number: '02',
      kicker: 'VISUAL SYSTEM & COMPONENTS',
      title: sysSec.title,
    }));

    sec2.append(make('p', 'p2-system-intro', sysSec.body));

    const pair = make('div', 'p2-pair-grid');
    pair.dataset.rbStack = '';
    const boardA = make('div', 'zine-card p2-pair-card');
    boardA.append(makeZoomableFigure({
      src: sysSec.image,
      alt: sysSec.imageAlt || sysSec.title,
      width: sysSec.imageWidth,
      height: sysSec.imageHeight,
      caption: '精选内容卡片与版式应用（点击放大）',
    }));

    const boardB = make('div', 'zine-card p2-pair-card');
    boardB.append(makeZoomableFigure({
      src: 'assets/personal/cases/project-02/10.webp',
      alt: '阿那亚 App 结构布局与图标设计规范',
      width: 1920,
      height: 1826,
      caption: '品牌关键词、间距体系与线性图标规范（点击放大）',
    }));

    pair.append(boardA, boardB);
    sec2.append(pair);
    root.append(sec2);
  }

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

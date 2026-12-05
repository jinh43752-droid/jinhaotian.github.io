import { make, safeUrl, createSectionHead, createSvgMarkup } from './utils.js';

export const educationToc = [
  { id: 'sec-hero', label: '学术档案' },
  { id: 'sec-bento', label: '课程与荣誉' },
  { id: 'sec-sources', label: '资料来源' },
];

export function renderEducationPage({ card, art }) {
  const editorial = card.editorial ?? {};
  const detail = card.detail ?? {};
  const facts = detail.facts ?? [];
  const root = make('div', 'zine-page zine-page-education');

  const factMap = Object.fromEntries(facts.map(f => [f.label, f.value]));

  // --- Hero: Clean Architectural Academic Dossier ---
  const hero = make('section', 'zine-hero edu-hero');
  hero.id = 'sec-hero';

  const dossier = make('div', 'zine-card edu-dossier-card');
  const idBody = make('div', 'edu-id-body');

  const photoFrame = make('div', 'edu-id-photo');
  photoFrame.append(art);

  const infoCol = make('div', 'edu-id-info');
  const eyebrow = make('div', 'zine-eyebrow-meta');
  eyebrow.append(make('span', 'zine-eyebrow-dot'), make('span', '', '02 · ACADEMIC RECORD · EDUCATION'));

  const schoolName = make('h2', 'edu-school-title', factMap['学校'] ?? card.kicker ?? '天津职业技术师范大学');
  schoolName.id = 'personalDetailTitle';
  schoolName.tabIndex = -1;

  const metaRow = make('div', 'edu-id-fields');
  const displayFacts = [
    { label: '专业', value: factMap['专业'] ?? '视觉传达设计' },
    { label: '学历', value: factMap['学历'] ?? '本科' },
    { label: '就读时间', value: factMap['时间'] ?? '2022.06 – 2026.06' },
  ];
  for (const field of displayFacts) {
    const cell = make('div', 'edu-id-field');
    cell.append(make('span', 'edu-id-field-k', field.label), make('strong', 'edu-id-field-v', field.value));
    metaRow.append(cell);
  }

  const lead = make('p', 'zine-lead edu-lead', editorial.lead ?? card.summary ?? '');
  infoCol.append(eyebrow, schoolName, metaRow, lead);

  idBody.append(photoFrame, infoCol);
  dossier.append(idBody);
  hero.append(dossier);
  root.append(hero);

  // --- Section (01): Porcelain Academic Bento ---
  const bentoSec = make('section', 'zine-section edu-bento-sec');
  bentoSec.id = 'sec-bento';
  bentoSec.dataset.reveal = '';
  bentoSec.append(createSectionHead({
    number: '01',
    kicker: 'CURRICULUM & RECOGNITION',
    title: '专业培养、核心课程与竞赛',
  }));

  const edSections = editorial.sections ?? [];
  const uniSec = edSections[0];
  const progSec = edSections[1];
  const awardSec = edSections[2];

  const bento = make('div', 'edu-bento-grid');
  bento.dataset.rbStagger = '';

  const progTile = make('article', 'zine-card edu-tile-programme');
  const progHead = make('div', 'edu-tile-kicker', 'PROGRAMME · 核心课程');
  progHead.lang = 'en';
  progTile.append(
    progHead,
    make('h4', 'edu-tile-title', progSec?.title ?? '视觉传达设计'),
    make('p', 'edu-tile-body', progSec?.body ?? ''),
  );
  const courses = editorial.courses ?? ['文字与版式', '品牌形象策划', '交互技术', 'UI 设计', '包装设计'];
  const cloud = make('div', 'edu-course-cloud');
  cloud.dataset.rbStagger = '';
  for (const course of courses) {
    cloud.append(make('span', 'edu-course-pill', course));
  }
  progTile.append(cloud);
  const extNote = card.sections?.[0];
  if (extNote?.body) {
    progTile.append(make('p', 'edu-tile-subnote', extNote.body));
  }
  bento.append(progTile);

  const awardTile = make('article', 'zine-card edu-tile-award');
  const trophy = createSvgMarkup(
    '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7h16v9a8 8 0 0 1-16 0V7Z"/><path d="M12 10H7a3 3 0 0 0 3 6h2"/><path d="M28 10h5a3 3 0 0 1-3 6h-2"/><path d="M20 24v6"/><path d="M14 33h12"/></svg>',
    'edu-award-icon',
  );
  const awardTag = make('span', 'edu-award-kicker', 'RECOGNITION');
  awardTag.lang = 'en';
  const awardTitle = make('h4', 'edu-award-title', '全国大学生广告艺术大赛');
  const awardPill = make('span', 'edu-award-badge', '市级三等奖');
  const awardDesc = make('p', 'edu-award-desc', awardSec?.body ?? '全国大学生广告艺术大赛市级三等奖。');
  awardTile.append(trophy, awardTag, awardTitle, awardPill, awardDesc);
  bento.append(awardTile);

  if (uniSec) {
    const uniTile = make('article', 'zine-card edu-tile-uni');
    const uniMeta = make('div', 'edu-uni-meta');
    const uniKicker = make('span', 'edu-tile-kicker', 'UNIVERSITY');
    uniKicker.lang = 'en';
    const estBadge = make('span', 'edu-est-badge', 'EST. 1979');
    estBadge.lang = 'en';
    uniMeta.append(uniKicker, estBadge);
    uniTile.append(uniMeta, make('h4', 'edu-tile-title', uniSec.title), make('p', 'edu-tile-body', uniSec.body));
    bento.append(uniTile);
  }

  bentoSec.append(bento);
  root.append(bentoSec);

  // --- Section (02): Official Sources ---
  const sources = editorial.sources ?? [];
  if (sources.length) {
    const srcSec = make('section', 'zine-section edu-sources-sec');
    srcSec.id = 'sec-sources';
    srcSec.dataset.reveal = '';
    srcSec.append(createSectionHead({
      number: '02',
      kicker: 'REFERENCES',
      title: '学校与专业公开资料',
    }));

    const srcGrid = make('div', 'edu-sources-grid');
    srcGrid.dataset.rbStagger = '';
    for (const item of sources) {
      const parsed = safeUrl(item.url);
      if (!parsed) continue;
      const anchor = make('a', 'zine-card edu-source-card');
      anchor.href = parsed.href;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      const textWrap = make('div', 'edu-source-text');
      textWrap.append(
        make('strong', 'edu-source-label', item.label),
        make('span', 'edu-source-host', parsed.hostname),
      );
      anchor.append(textWrap, make('span', 'edu-source-arrow', '↗'));
      srcGrid.append(anchor);
    }
    srcSec.append(srcGrid);
    root.append(srcSec);
  }

  return root;
}

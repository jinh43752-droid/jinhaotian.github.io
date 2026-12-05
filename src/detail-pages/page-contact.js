import { make, safeUrl, createSectionHead, createCardJumpButton } from './utils.js';
import { createVelocityRibbon } from './scroll-effects.js';

export const contactToc = [
  { id: 'sec-hero', label: '联系' },
  { id: 'sec-email', label: '邮箱' },
  { id: 'sec-topics', label: '交流方向' },
];

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.append(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
}

export function renderContactPage({ card, art, onNavigate, onClose }) {
  const editorial = card.editorial ?? {};
  const detail = card.detail ?? {};
  const emailFact = (detail.facts ?? []).find(f => f.label === '邮箱')?.value ?? '1516478353@qq.com';
  const mailLink = (card.links ?? []).find(l => l.url?.startsWith('mailto:'));
  const mailHref = safeUrl(mailLink?.url ?? `mailto:${emailFact}`)?.href ?? `mailto:${emailFact}`;
  const root = make('div', 'zine-page zine-page-contact');

  // --- Hero: Swiss Architectural Contact Sheet ---
  const hero = make('section', 'zine-hero contact-hero');
  hero.id = 'sec-hero';

  const heroGrid = make('div', 'contact-hero-grid');
  const heroCopy = make('div', 'contact-hero-copy');

  const eyebrow = make('div', 'zine-eyebrow-meta');
  eyebrow.append(make('span', 'zine-eyebrow-dot'), make('span', '', `08 · ${detail.label ?? '金昊天 · UI / UX 设计师'}`));

  const title = make('h2', 'contact-monument', detail.title ?? card.title);
  title.id = 'personalDetailTitle';
  title.tabIndex = -1;

  const lead = make('p', 'zine-lead contact-lead', editorial.lead ?? card.summary ?? '');
  heroCopy.append(eyebrow, title, lead);

  const studioStage = make('div', 'contact-studio-stage');
  studioStage.append(art);

  heroGrid.append(heroCopy, studioStage);
  hero.append(heroGrid);
  root.append(hero);

  // --- Section (01): Spacious Hairline Email Slab ---
  const emailSec = make('section', 'zine-section contact-email-sec');
  emailSec.id = 'sec-email';
  emailSec.dataset.reveal = '';

  const emailBox = make('div', 'zine-card contact-email-box');
  const emailLabel = make('span', 'contact-email-kicker', 'DIRECT EMAIL · 邮件联系');
  emailLabel.lang = 'en';

  const emailLink = make('a', 'contact-email-address', emailFact);
  emailLink.href = mailHref;

  const actionRow = make('div', 'contact-email-actions');

  const copyBtn = make('button', 'zine-pill-btn is-primary contact-copy-btn');
  copyBtn.type = 'button';
  const copyLabel = make('span', '', '一键复制邮箱');
  copyBtn.append(copyLabel);
  let copyTimer = 0;
  copyBtn.addEventListener('click', async () => {
    const ok = await copyText(emailFact);
    clearTimeout(copyTimer);
    copyBtn.classList.toggle('is-copied', ok);
    copyLabel.textContent = ok ? '已复制邮箱 ✓' : '请手动选择复制';
    copyTimer = setTimeout(() => {
      copyBtn.classList.remove('is-copied');
      copyLabel.textContent = '一键复制邮箱';
    }, 2200);
  });

  const sendAnchor = make('a', 'zine-pill-btn is-secondary', '打开邮件客户端 ↗');
  sendAnchor.href = mailHref;

  actionRow.append(copyBtn, sendAnchor);
  emailBox.append(emailLabel, emailLink, actionRow);
  emailSec.append(emailBox);
  root.append(emailSec);

  // Quiet spatial watermark
  root.append(createVelocityRibbon({
    texts: ['OPEN FOR UI / UX ROLES · MOBILE REDESIGN · INTERACTION PROTOTYPING ·'],
    speed: 34,
    skew: 4,
  }));

  // --- Section (02): Topics & Actions ---
  const topicSec = make('section', 'zine-section contact-topics-sec');
  topicSec.id = 'sec-topics';
  topicSec.dataset.reveal = '';
  topicSec.append(createSectionHead({
    number: '01',
    kicker: 'OPEN FOR CONVERSATIONS',
    title: editorial.sections?.[0]?.title ?? '可以聊什么',
  }));

  const topicGrid = make('div', 'contact-topics-grid');

  const chipsCard = make('div', 'zine-card contact-chips-card');
  const topics = editorial.topics ?? ['UI / UX 设计岗位', '产品改版', '界面与组件设计', '运营视觉', '可试用的交互原型'];
  const chipsWrap = make('div', 'contact-chips-wrap');
  chipsWrap.dataset.rbStagger = '';
  for (const topic of topics) {
    chipsWrap.append(make('span', 'contact-topic-chip', topic));
  }
  const bodyNote = editorial.sections?.[0]?.body;
  chipsCard.append(chipsWrap);
  if (bodyNote) chipsCard.append(make('p', 'contact-topics-note', bodyNote));

  const quickCard = make('div', 'zine-card contact-quick-card');
  const qLabel = make('span', 'contact-quick-kicker', 'EXPLORE MORE');
  qLabel.lang = 'en';
  const qTitle = make('h4', '', '继续浏览作品');
  const qDesc = make('p', '', '可以直接跳回精选项目索引，或返回首页继续浏览八张空间展品卡。');
  const qActions = make('div', 'zine-cta-row');
  const backDeckBtn = make('button', 'zine-pill-btn is-ghost', '返回展品卡组 ✕');
  backDeckBtn.type = 'button';
  backDeckBtn.addEventListener('click', onClose);
  qActions.append(createCardJumpButton('查看项目索引', 'projects', onNavigate, 'primary'), backDeckBtn);
  quickCard.append(qLabel, qTitle, qDesc, qActions);

  topicGrid.append(chipsCard, quickCard);
  topicSec.append(topicGrid);
  root.append(topicSec);

  return root;
}

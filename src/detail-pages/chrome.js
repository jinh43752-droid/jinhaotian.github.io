import { make } from './utils.js';

export function renderZineNav({ card, cards, toc = [], onNavigate, onClose, article }) {
  const index = cards.findIndex(item => item.id === card.id);
  const prevCard = cards[(index - 1 + cards.length) % cards.length];
  const nextCard = cards[(index + 1) % cards.length];

  const nav = make('header', 'zine-nav');
  nav.setAttribute('aria-label', '详情页导航');

  const brand = make('div', 'zine-nav-brand');
  const mark = make('img', 'zine-nav-mascot');
  mark.src = 'assets/personal/raglow-mark.svg';
  mark.width = 24;
  mark.height = 21;
  mark.alt = '';
  mark.draggable = false;

  const serial = make('span', 'zine-nav-serial', `${card.number} / ${String(cards.length).padStart(2, '0')}`);
  serial.lang = 'en';

  const title = make('span', 'zine-nav-title', card.print?.title ?? card.title);
  brand.append(mark, serial, title);

  const tocNav = make('nav', 'zine-toc');
  tocNav.setAttribute('aria-label', '本页目录');
  const tocLinks = new Map();

  for (const item of toc) {
    const link = make('a', 'zine-toc-link', item.label);
    link.href = `#${item.id}`;
    link.addEventListener('click', event => {
      event.preventDefault();
      const target = article.querySelector(`#${CSS.escape(item.id)}`);
      if (!target) return;
      article.querySelectorAll('[data-editorial-pending]').forEach(el => {
        el.removeAttribute('data-editorial-pending');
      });
      article.dispatchEvent(new CustomEvent('zine:reveal-all'));
      let top = 0;
      for (let node = target; node && node !== article; node = node.offsetParent) {
        top += node.offsetTop;
      }
      const offset = nav.offsetHeight + 12;
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      article.scrollTo({ top: Math.max(0, top - offset), behavior: reduced ? 'auto' : 'smooth' });
    });
    tocLinks.set(item.id, link);
    tocNav.append(link);
  }

  const controls = make('div', 'zine-nav-controls');

  const prevBtn = make('button', 'zine-nav-step');
  prevBtn.type = 'button';
  prevBtn.setAttribute('aria-label', `上一张：${prevCard.title}`);
  prevBtn.title = `上一张：${prevCard.print?.title ?? prevCard.title}`;
  prevBtn.append(make('span', '', '←'), make('span', 'zine-nav-step-label', prevCard.print?.title ?? prevCard.title));
  prevBtn.addEventListener('click', () => onNavigate(prevCard.id));

  const nextBtn = make('button', 'zine-nav-step');
  nextBtn.type = 'button';
  nextBtn.setAttribute('aria-label', `下一张：${nextCard.title}`);
  nextBtn.title = `下一张：${nextCard.print?.title ?? nextCard.title}`;
  nextBtn.append(make('span', 'zine-nav-step-label', nextCard.print?.title ?? nextCard.title), make('span', '', '→'));
  nextBtn.addEventListener('click', () => onNavigate(nextCard.id));

  const closeBtn = make('button', 'zine-nav-close', '✕');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', '关闭详情并返回卡组');
  closeBtn.title = '返回卡组 (Esc)';
  closeBtn.addEventListener('click', onClose);

  controls.append(prevBtn, nextBtn, closeBtn);
  nav.append(brand, tocNav, controls);

  function mountSpy() {
    if (!toc.length || typeof IntersectionObserver === 'undefined') return () => {};
    const firstId = toc[0]?.id;
    if (firstId) tocLinks.get(firstId)?.classList.add('is-active');

    const observed = toc
      .map(item => article.querySelector(`#${CSS.escape(item.id)}`))
      .filter(Boolean);

    if (!observed.length) return () => {};

    const observer = new IntersectionObserver(entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (!visible.length) return;
      const activeId = visible[0].target.id;
      tocLinks.forEach((link, id) => {
        link.classList.toggle('is-active', id === activeId);
      });
    }, { root: article, rootMargin: '-18% 0px -62% 0px', threshold: 0 });

    observed.forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }

  return { nav, mountSpy };
}

export function renderZineFooter({ card, cards, onNavigate, onClose }) {
  const index = cards.findIndex(item => item.id === card.id);
  const nextCard = cards[(index + 1) % cards.length];
  const isLast = index === cards.length - 1;

  const footer = make('footer', 'zine-footer');

  const banner = make('button', 'zine-next-banner');
  banner.type = 'button';
  const nextIsDarkPaper = nextCard.id === 'project-01';
  banner.style.setProperty('--next-bg', nextIsDarkPaper ? (nextCard.print?.field ?? '#f1cb77') : (nextCard.print?.paper ?? '#ffd368'));
  banner.style.setProperty('--next-enamel', nextCard.print?.enamel ?? '#232220');

  const bannerCopy = make('div', 'zine-next-copy');
  const kicker = make('span', 'zine-next-kicker', isLast ? `LOOP · ${nextCard.number} / 08` : `NEXT CARD · ${nextCard.number} / 08`);
  kicker.lang = 'en';
  const heading = make('strong', 'zine-next-title', nextCard.print?.title ?? nextCard.title);
  const desc = make('span', 'zine-next-desc', nextCard.preview?.summary ?? nextCard.summary ?? nextCard.kicker ?? '');
  const cta = make('span', 'zine-next-cta', isLast ? '回到第 01 页 →' : '翻到下一页 →');
  bannerCopy.append(kicker, heading, desc, cta);

  const artWrap = make('span', 'zine-next-art');
  const artImg = make('img');
  artImg.src = nextCard.art;
  artImg.alt = '';
  artImg.loading = 'lazy';
  artImg.decoding = 'async';
  artWrap.append(artImg);

  banner.append(bannerCopy, artWrap);
  banner.addEventListener('click', () => onNavigate(nextCard.id));

  const bar = make('div', 'zine-footer-bar');
  const colophon = make('p', 'zine-footer-colophon', '金昊天 · UI / UX 设计师 · 个人作品集');

  const jumper = make('nav', 'zine-footer-jumper');
  jumper.setAttribute('aria-label', '快速切换卡片');
  for (const item of cards) {
    const pill = make('button', item.id === card.id ? 'zine-jump-pill is-current' : 'zine-jump-pill', item.number);
    pill.type = 'button';
    pill.title = item.print?.title ?? item.title;
    pill.setAttribute('aria-label', `${item.number} ${item.print?.title ?? item.title}`);
    if (item.id === card.id) pill.setAttribute('aria-current', 'page');
    pill.addEventListener('click', () => {
      if (item.id !== card.id) onNavigate(item.id);
    });
    jumper.append(pill);
  }

  const backBtn = make('button', 'zine-pill-btn is-ghost zine-footer-back', '返回卡组 ✕');
  backBtn.type = 'button';
  backBtn.addEventListener('click', onClose);

  bar.append(colophon, jumper, backBtn);
  footer.append(banner, bar);
  return footer;
}

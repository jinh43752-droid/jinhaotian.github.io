import { make } from './utils.js';

export function openLightbox(items, startIndex = 0) {
  if (!items.length) return;
  let index = Math.max(0, Math.min(startIndex, items.length - 1));
  let zoomed = false;

  const box = make('dialog', 'zine-lightbox');
  box.setAttribute('aria-label', '图片放大预览');

  const bar = make('header', 'zine-lb-bar');
  const counter = make('span', 'zine-lb-counter');
  const caption = make('p', 'zine-lb-caption');
  const actions = make('div', 'zine-lb-actions');

  const zoomBtn = make('button', 'zine-lb-btn', '放大');
  zoomBtn.type = 'button';
  const prevBtn = make('button', 'zine-lb-btn', '←');
  prevBtn.type = 'button';
  prevBtn.setAttribute('aria-label', '上一张');
  const nextBtn = make('button', 'zine-lb-btn', '→');
  nextBtn.type = 'button';
  nextBtn.setAttribute('aria-label', '下一张');
  const closeBtn = make('button', 'zine-lb-btn is-close', '✕');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', '关闭预览');

  if (items.length > 1) actions.append(prevBtn, nextBtn);
  actions.append(zoomBtn, closeBtn);
  bar.append(counter, caption, actions);

  const stage = make('div', 'zine-lb-stage');
  const img = make('img', 'zine-lb-img');
  img.decoding = 'async';
  stage.append(img);

  function render() {
    const current = items[index];
    zoomed = false;
    stage.classList.remove('is-zoomed');
    zoomBtn.textContent = '100%';
    img.src = current.src;
    img.alt = current.alt || '';
    counter.textContent = items.length > 1 ? `${String(index + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}` : 'PREVIEW';
    caption.textContent = current.caption || current.alt || '';
    prevBtn.disabled = items.length <= 1;
    nextBtn.disabled = items.length <= 1;
    stage.scrollTop = 0;
    stage.scrollLeft = 0;
  }

  function step(delta) {
    if (items.length <= 1) return;
    index = (index + delta + items.length) % items.length;
    render();
  }

  function toggleZoom() {
    zoomed = !zoomed;
    stage.classList.toggle('is-zoomed', zoomed);
    zoomBtn.textContent = zoomed ? '适配' : '100%';
  }

  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  zoomBtn.addEventListener('click', toggleZoom);
  img.addEventListener('click', toggleZoom);
  closeBtn.addEventListener('click', () => box.close());

  stage.addEventListener('click', event => {
    if (event.target === stage) box.close();
  });

  box.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      step(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      step(1);
    } else if (event.key === 'Escape') {
      event.stopPropagation();
    }
  });

  box.addEventListener('close', () => box.remove(), { once: true });
  box.append(bar, stage);
  document.body.append(box);
  render();
  box.showModal();
  closeBtn.focus({ preventScroll: true });
}

export function makeZoomableFigure({ src, alt, width, height, caption, className = '' }) {
  const figure = make('figure', `zine-zoom-fig ${className}`.trim());
  const trigger = make('button', 'zine-zoom-trigger');
  trigger.type = 'button';
  trigger.setAttribute('aria-label', `放大查看：${alt || caption || '图片'}`);

  const img = make('img');
  img.src = src;
  img.alt = alt || '';
  img.loading = 'lazy';
  img.decoding = 'async';
  if (width && height) {
    img.width = width;
    img.height = height;
  }
  const badge = make('span', 'zine-zoom-badge', '点击放大 ⤢');
  badge.setAttribute('aria-hidden', 'true');
  trigger.append(img, badge);
  trigger.addEventListener('click', () => {
    openLightbox([{ src, alt, caption: caption || alt }], 0);
  });

  figure.append(trigger);
  if (caption) {
    figure.append(make('figcaption', 'zine-zoom-caption', caption));
  }
  return figure;
}

export function renderMasonryGallery({ title, gallery, id = 'sec-gallery', number = '04' }) {
  const section = make('section', 'zine-section zine-gallery-section');
  section.id = id;

  const total = gallery.heights.length;
  const items = gallery.heights.map((height, idx) => {
    const page = gallery.startPage + idx;
    return {
      src: `${gallery.directory}/${page}.${gallery.format ?? 'webp'}`,
      width: gallery.width,
      height,
      page,
      seq: idx + 1,
      alt: `${title} · 第 ${idx + 1} 页（作品集 P.${page}）`,
      caption: `${title} · ${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`,
    };
  });

  const head = make('header', 'zine-gallery-head');
  head.dataset.reveal = '';
  const titleWrap = make('div', 'zine-gallery-title-wrap');
  const meta = make('div', 'zine-sec-meta');
  const num = make('span', 'zine-sec-num', `(${number})`);
  num.lang = 'en';
  const kicker = make('span', 'zine-sec-kicker', `FULL CASE SCROLL · 01 → ${String(total).padStart(2, '0')}`);
  kicker.lang = 'en';
  meta.append(num, kicker);
  titleWrap.append(meta, make('h3', 'zine-sec-title', '完整作品集长图'));
  head.append(titleWrap);

  const actions = make('div', 'zine-longscroll-actions');
  const lightboxBtn = make('button', 'zine-pill-btn is-secondary', '全屏灯箱逐页浏览 ⤢');
  lightboxBtn.type = 'button';
  lightboxBtn.addEventListener('click', () => openLightbox(items, 0));

  const skipBtn = make('button', 'zine-pill-btn is-ghost', '跳到底部下一案例 ↓');
  skipBtn.type = 'button';
  skipBtn.addEventListener('click', () => {
    const scrollRoot = section.closest('.pd-editorial');
    const footer = scrollRoot?.querySelector('.zine-footer');
    if (!scrollRoot || !footer) return;
    const top = footer.getBoundingClientRect().top - scrollRoot.getBoundingClientRect().top + scrollRoot.scrollTop - 74;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollRoot.scrollTo({ top: Math.max(0, top), behavior: reduced ? 'auto' : 'smooth' });
  });

  actions.append(lightboxBtn, skipBtn);
  head.append(actions);
  section.append(head);

  // Strictly single-column, full-width sequential long-scroll canvas (Behance-style)
  const frame = make('div', 'zine-card zine-longscroll-frame');
  const stream = make('div', 'zine-longscroll');
  const frag = document.createDocumentFragment();

  items.forEach((item, i) => {
    const slice = make('button', 'zine-longscroll-item');
    slice.type = 'button';
    slice.setAttribute('aria-label', `点击放大第 ${item.seq} / ${total} 页：${title}`);

    const img = make('img');
    img.src = item.src;
    img.alt = item.alt;
    img.width = item.width;
    img.height = item.height;
    img.loading = i < 2 ? 'eager' : 'lazy';
    img.decoding = 'async';

    const tag = make('span', 'zine-longscroll-tag', `${String(item.seq).padStart(2, '0')} / ${String(total).padStart(2, '0')} · 点击放大 ⤢`);
    tag.setAttribute('aria-hidden', 'true');

    slice.append(img, tag);
    slice.addEventListener('click', () => openLightbox(items, i));
    frag.append(slice);
  });

  stream.append(frag);
  frame.append(stream);
  section.append(frame);

  return section;
}

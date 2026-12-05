import { PERSONAL_CONTENT as content } from './cards-config.js';
import { createArtwork } from './card-art.js';
import { DETAIL_PAGES } from './detail-pages/index.js';
import { renderZineNav, renderZineFooter } from './detail-pages/chrome.js';
import { mountScrollEffects } from './detail-pages/scroll-effects.js';

const make = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

const dialog = make('dialog', 'portfolio-dialog');
dialog.id = 'personalDetail';
dialog.setAttribute('aria-labelledby', 'personalDetailTitle');
const detailFrame = make('div', 'pd-detail-frame');
const shell = make('div', 'pd-shell');
const close = make('button', 'pd-close', '×');
close.type = 'button';
close.setAttribute('aria-label', '关闭详情');
const art = make('aside', 'pd-art');
const pictureSlot = make('div', 'pd-art-image');
let picture = null;
art.append(pictureSlot);
const article = make('article', 'pd-content pd-editorial is-zine');
shell.append(close, article);
detailFrame.append(shell);
dialog.append(detailFrame);
document.body.append(dialog);

let returnFocus = null;
let sourceCard = null;
let closing = false;
let motion = null;
let stopEditorialMotion = () => {};
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const reducedPreview = new URLSearchParams(location.search).get('motion') === 'reduce';
const expandEase = 'cubic-bezier(.22,.75,.24,1)';
const contractEase = 'cubic-bezier(.35,0,.42,1)';
const fullArtwork = 'inset(0% 0% 0% 0%)';

function canAnimate() {
  return !reducedMotion.matches && !reducedPreview && typeof shell.animate === 'function';
}

function cardPose(card) {
  if (!(card instanceof HTMLElement) || !card.isConnected) return null;
  const rect = card.getBoundingClientRect();
  if (!rect.width || !rect.height || rect.right < 0 || rect.left > innerWidth
    || rect.bottom < 0 || rect.top > innerHeight) return null;
  const style = getComputedStyle(card);
  const transform = style.transform;
  const view = card.querySelector('.char-pop > .artwork-viewport');
  const image = view?.querySelector('img.artwork-image');
  const artwork = !card.classList.contains('summary-up') && image?.naturalWidth ? {
    transform,
    depth: getComputedStyle(view.parentElement).transform,
    filter: getComputedStyle(view).filter,
    clip: fullArtwork,
    image,
  } : null;
  return {
    transform,
    artwork,
    width: parseFloat(style.width),
    height: parseFloat(style.height),
    radius: parseFloat(getComputedStyle(card.querySelector('.card-face') ?? card).borderTopLeftRadius),
  };
}

function holdSource(card) {
  if (sourceCard === card) return;
  sourceCard?.classList.remove('pd-origin-hidden');
  sourceCard = card;
  sourceCard?.classList.add('pd-origin-hidden');
}

function stopMotion() {
  const running = motion;
  motion = null;
  running?.animations.forEach(animation => animation.cancel());
  running?.flight?.root.remove();
  picture?.classList.remove('pd-art-in-flight');
  delete dialog.dataset.transition;
  dialog.style.removeProperty('--pd-motion-ms');
  dialog.style.removeProperty('--pd-backdrop-start');
}

function finishMotion() {
  const kind = dialog.dataset.transition;
  stopMotion();
  if (kind === 'closing') closeDialog();
}

function startMotion(kind, duration) {
  dialog.dataset.transition = kind;
  dialog.style.setProperty('--pd-motion-ms', `${duration}ms`);
  return { duration, fill: 'both' };
}

function watchMotion(animations, flight = null) {
  const next = { animations, flight };
  motion = next;
  animations[0].finished.then(() => {
    if (motion === next) finishMotion();
  }, () => {});
}

function frameAtCard(card, panel) {
  const scaleX = card.width / panel.width;
  const scaleY = card.height / panel.height;
  const x = innerWidth / 2 - panel.left - panel.width / 2;
  const y = innerHeight / 2 - panel.top - panel.height / 2;
  return {
    transform: `translate3d(${x}px, ${y}px, 0) ${card.transform === 'none' ? '' : card.transform} scale(${scaleX}, ${scaleY})`,
    borderRadius: `${card.radius / scaleX}px / ${card.radius / scaleY}px`,
  };
}

function detailArtwork(source) {
  const targetImage = picture?.querySelector('img.artwork-image');
  if (!source || (source.image.currentSrc || source.image.src) !== targetImage?.src) return null;
  const { left, top, width, height } = picture.getBoundingClientRect();
  if (!width || !height) return null;
  const aside = art.getBoundingClientRect();
  const clipBox = shell.getBoundingClientRect();
  const insetTop = Math.max(0, aside.top - top, clipBox.top - top);
  const insetRight = Math.max(0, left + width - aside.right, left + width - clipBox.right);
  const insetBottom = Math.max(0, top + height - aside.bottom, top + height - clipBox.bottom);
  const insetLeft = Math.max(0, aside.left - left, clipBox.left - left);
  if (insetTop + insetBottom >= height || insetLeft + insetRight >= width) return null;
  const clip = `inset(${insetTop / height * 100}% ${insetRight / width * 100}% ${insetBottom / height * 100}% ${insetLeft / width * 100}%)`;
  return { left, top, width, height, clip, filter: getComputedStyle(picture).filter };
}

function moveArtworkToOwnLayer(root, cover, source) {
  const destination = detailArtwork(source);
  const pop = cover.querySelector('.char-pop');
  if (!destination || !pop) return null;

  const carrier = cover.cloneNode(false);
  carrier.classList.add('pd-transition-art');
  carrier.style.zIndex = '3';
  carrier.style.transform = 'none';
  pop.style.transition = 'none';
  pop.style.transform = 'none';
  carrier.append(pop);
  root.append(carrier);

  const view = pop.querySelector('.artwork-viewport');
  const base = view.getBoundingClientRect();
  if (!base.width || !base.height) {
    pop.style.removeProperty('transition');
    pop.style.removeProperty('transform');
    cover.append(pop);
    carrier.remove();
    return null;
  }
  const card = carrier.getBoundingClientRect();
  const centerX = card.left + card.width / 2;
  const centerY = card.top + card.height / 2;
  const scaleX = destination.width / base.width;
  const scaleY = destination.height / base.height;
  const x = destination.left + destination.width / 2 - centerX - (base.left + base.width / 2 - centerX) * scaleX;
  const y = destination.top + destination.height / 2 - centerY - (base.top + base.height / 2 - centerY) * scaleY;
  const transform = `translate3d(${x}px, ${y}px, 0px) scale(${scaleX}, ${scaleY})`;
  const filter = destination.filter.replace(/-?[\d.]+px/g, length => `${parseFloat(length) / scaleY}px`);
  picture.classList.add('pd-art-in-flight');
  return { carrier, pop, view, landing: { transform, depth: 'none', filter, clip: destination.clip } };
}

function currentArtwork(artwork) {
  if (!artwork) return null;
  const style = getComputedStyle(artwork.view);
  return {
    transform: getComputedStyle(artwork.carrier).transform,
    depth: getComputedStyle(artwork.pop).transform,
    clip: style.clipPath,
    filter: style.filter,
  };
}

function artworkAnimations(artwork, start, end, options) {
  if (!artwork) return [];
  const { carrier, pop, view } = artwork;
  return [
    carrier.animate([{ transform: start.transform }, { transform: end.transform }], options),
    pop.animate([{ transform: start.depth }, { transform: end.depth }], options),
    view.animate([{ clipPath: start.clip, filter: start.filter }, { clipPath: end.clip, filter: end.filter }], options),
  ];
}

function buildFlight(card, panel, pose) {
  const root = make('div', 'pd-transition');
  root.setAttribute('aria-hidden', 'true');
  root.inert = true;
  const frame = make('div', 'pd-transition-frame');
  Object.assign(frame.style, {
    left: `${panel.left}px`,
    top: `${panel.top}px`,
    width: `${panel.width}px`,
    height: `${panel.height}px`,
  });
  const surface = make('div', 'pd-frame-surface');
  const cover = card.cloneNode(true);
  cover.classList.remove('pd-origin-hidden');
  cover.classList.add('pd-transition-card');
  const rotor = cover.querySelector('.profile-rotor');
  if (rotor) {
    if (cover.classList.contains('summary-up')) {
      const back = rotor.querySelector('.card-back');
      back.style.transform = 'none';
      cover.replaceChildren(back);
    } else {
      rotor.replaceWith(...rotor.childNodes);
    }
  }
  for (const attr of ['role', 'tabindex', 'aria-current', 'aria-label', 'data-card-id']) {
    cover.removeAttribute(attr);
  }
  cover.style.zIndex = '0';
  frame.append(surface, cover);
  root.append(frame);
  dialog.append(root);
  const artwork = moveArtworkToOwnLayer(root, cover, pose.artwork);
  cover.classList.add('pd-frame-skin');
  cover.classList.toggle('pd-art-detached', Boolean(artwork));
  Object.assign(cover.style, {
    width: `${pose.width}px`,
    height: `${pose.height}px`,
    borderRadius: `${pose.radius}px`,
    transform: `scale(${panel.width / pose.width}, ${panel.height / pose.height})`,
  });
  return { root, frame, cover, surface, artwork, scrollTop: article.scrollTop };
}

function flyOpen(initial) {
  const panel = detailFrame.getBoundingClientRect();
  const flight = buildFlight(sourceCard, panel, initial);
  const { frame, cover, surface, artwork } = flight;
  const options = startMotion('opening', 420);
  const geometry = { ...options, easing: expandEase };
  const panelRadius = getComputedStyle(detailFrame).borderRadius;
  const initialRim = frameAtCard(initial, panel);
  watchMotion([
    shell.animate([{ opacity: 0 }, { opacity: 0, offset: 0.38 }, { opacity: 1, offset: 0.86 }, { opacity: 1 }], options),
    frame.animate([initialRim, { transform: 'none', borderRadius: panelRadius }], geometry),
    surface.animate([{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0, offset: 0.88 }, { opacity: 0 }], options),
    cover.animate([{ opacity: 1 }, { opacity: 0, offset: 0.34 }, { opacity: 0 }], options),
    ...artworkAnimations(artwork, initial.artwork, artwork?.landing, geometry),
  ], flight);
}

function flyClose(target, from) {
  const panel = detailFrame.getBoundingClientRect();
  const flight = buildFlight(sourceCard, panel, target);
  const { frame, cover, surface, artwork } = flight;
  const options = startMotion('closing', 270);
  const geometry = { ...options, easing: contractEase };
  dialog.style.setProperty('--pd-backdrop-start', from.backdropOpacity);
  watchMotion([
    shell.animate([{ opacity: from.shellOpacity }, { opacity: 0, offset: 0.52 }, { opacity: 0 }], options),
    frame.animate([from.rim, frameAtCard(target, panel)], geometry),
    surface.animate([{ opacity: from.surfaceOpacity }, { opacity: 1, offset: 0.45 }, { opacity: 1 }], options),
    cover.animate([{ opacity: from.coverOpacity }, { opacity: from.coverOpacity, offset: 0.38 }, { opacity: 1 }], options),
    ...artworkAnimations(artwork, from.artwork ?? artwork?.landing, target.artwork, geometry),
  ], flight);
}

function show({ source = null, origin = null } = {}) {
  const initial = canAnimate() ? cardPose(source) : null;
  returnFocus = origin || document.activeElement;
  dialog.showModal();
  window.dispatchEvent(new CustomEvent('portfolio:detail', { detail: { open: true } }));
  holdSource(source);
  article.scrollTop = 0;
  article.querySelector('#personalDetailTitle')?.focus({ preventScroll: true });
  if (!canAnimate()) return;
  if (initial) {
    flyOpen(initial);
  } else {
    const options = startMotion('opening', 240);
    watchMotion([shell.animate([{ opacity: 0 }, { opacity: 1 }], { ...options, easing: expandEase })]);
  }
}

function requestClose() {
  if (!dialog.open || closing) return;
  closing = true;
  if (!canAnimate()) {
    stopMotion();
    closeDialog();
    return;
  }
  const target = cardPose(sourceCard);
  const flight = motion?.flight;
  const frameStyle = getComputedStyle(flight?.frame ?? detailFrame);
  const from = {
    shellOpacity: Number(getComputedStyle(shell).opacity),
    backdropOpacity: getComputedStyle(dialog, '::backdrop').opacity,
    rim: { transform: frameStyle.transform, borderRadius: frameStyle.borderRadius },
    surfaceOpacity: flight ? Number(getComputedStyle(flight.surface).opacity) : 0,
    coverOpacity: flight ? Number(getComputedStyle(flight.cover).opacity) : 0,
    artwork: currentArtwork(flight?.artwork),
  };
  stopMotion();
  if (target) {
    flyClose(target, from);
  } else {
    const options = startMotion('closing', 180);
    dialog.style.setProperty('--pd-backdrop-start', from.backdropOpacity);
    watchMotion([detailFrame.animate([{ opacity: 1 }, { opacity: 0 }], options)]);
  }
}

function openPrototype(directory, title) {
  const player = make('dialog', 'pd-player');
  player.setAttribute('aria-label', title);
  const toolbar = make('header', 'pd-player-bar');
  const back = make('button', 'pd-player-back', '← 返回作品');
  back.type = 'button';
  back.autofocus = true;
  back.addEventListener('click', () => player.close());
  toolbar.append(back);
  const frame = make('iframe', 'pd-player-screen');
  frame.title = title;
  frame.src = `${directory}/index.html`;
  frame.addEventListener('load', () => {
    frame.contentDocument?.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        player.close();
      }
    });
  });
  player.addEventListener('close', () => player.remove(), { once: true });
  player.append(toolbar, frame);
  document.body.append(player);
  player.showModal();
}

function populatePage(card) {
  const pageSpec = DETAIL_PAGES[card.id];
  if (!pageSpec) return () => {};

  const editorial = card.editorial ?? {};
  article.dataset.layout = card.id;
  article.style.setProperty('--pd-accent', editorial.color ?? card.print?.paper ?? card.accent);

  picture = pageSpec.art ? createArtwork(card.art, card.artCrop) : null;
  pictureSlot.replaceChildren(...(picture ? [picture] : []));

  const { nav, mountSpy } = renderZineNav({
    card,
    cards: content.cards,
    toc: pageSpec.toc,
    onNavigate: switchCard,
    onClose: requestClose,
    article,
  });

  const body = pageSpec.render({
    card,
    cards: content.cards,
    art,
    article,
    onNavigate: switchCard,
    onClose: requestClose,
    onOpenPrototype: openPrototype,
  });

  const footer = renderZineFooter({
    card,
    cards: content.cards,
    onNavigate: switchCard,
    onClose: requestClose,
  });

  const mist = make('div', 'zine-bottom-mist');
  mist.setAttribute('aria-hidden', 'true');

  article.replaceChildren(nav, body, footer, mist);
  return mountSpy;
}

function mountPageEffects(cardId, mountSpy) {
  const stopSpy = mountSpy();
  const stopScroll = mountScrollEffects(article, reducedMotion, reducedPreview);
  stopEditorialMotion = () => {
    stopSpy();
    stopScroll();
  };
}

function switchCard(targetId) {
  if (closing || !dialog.open) return;
  const card = content.cards.find(item => item.id === targetId);
  if (!card) return;

  stopEditorialMotion();
  stopMotion();

  // Sync background orbit so closing flies back to the currently-viewed card.
  window.dispatchEvent(new CustomEvent('portfolio:select', { detail: { id: targetId } }));
  const nextSource = document.querySelector(`.card[data-card-id="${CSS.escape(targetId)}"]`);
  if (nextSource) {
    holdSource(nextSource);
    returnFocus = nextSource;
  }

  const mountSpy = populatePage(card);
  article.scrollTop = 0;
  article.querySelector('#personalDetailTitle')?.focus({ preventScroll: true });

  if (canAnimate()) {
    article.animate([{ opacity: 0.45 }, { opacity: 1 }], { duration: 190, easing: expandEase });
  }
  mountPageEffects(card.id, mountSpy);
}

function showCard({ id, source, returnFocus: origin }) {
  if (closing || dialog.open) return;
  const card = content.cards.find(item => item.id === id);
  if (!card) return;

  stopMotion();
  const mountSpy = populatePage(card);
  show({ source, origin });
  mountPageEffects(card.id, mountSpy);
}

close.addEventListener('click', requestClose);
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  requestClose();
});

function restoreFocusAfterClose() {
  if (dialog.open || (!returnFocus && !closing)) return;
  stopEditorialMotion();
  stopMotion();
  holdSource(null);
  const invoker = returnFocus;
  returnFocus = null;
  closing = false;
  window.dispatchEvent(new CustomEvent('portfolio:detail', { detail: { open: false } }));
  if (invoker?.isConnected) invoker.focus({ preventScroll: true });
}

function closeDialog() {
  if (!dialog.open) return;
  dialog.close();
  restoreFocusAfterClose();
}

dialog.addEventListener('close', restoreFocusAfterClose);
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) requestClose();
});
window.addEventListener('resize', finishMotion);
article.addEventListener('scroll', () => {
  const flight = motion?.flight;
  if (flight?.artwork && article.scrollTop !== flight.scrollTop) finishMotion();
});
reducedMotion.addEventListener?.('change', finishMotion);
window.addEventListener('portfolio:open', event => showCard(event.detail));

if (content.site?.name && content.site.name !== '你的名字') {
  document.title = `${content.site.name} — ${content.site.role || '个人闪卡档案'}`;
  if (content.site.tagline) document.querySelector('meta[name="description"]')?.setAttribute('content', content.site.tagline);
}

export function make(tag, className = '', text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function safeUrl(raw) {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'mailto:') return parsed;
  } catch {
    return null;
  }
  return null;
}

export function createSectionHead({ number, kicker, title, accent = false }) {
  const head = make('header', 'zine-sec-head');
  const meta = make('div', 'zine-sec-meta');
  if (number) {
    const num = make('span', 'zine-sec-num', `(${number})`);
    num.lang = 'en';
    meta.append(num);
  }
  if (kicker) {
    const tag = make('span', 'zine-sec-kicker', kicker);
    tag.lang = 'en';
    meta.append(tag);
  }
  if (meta.childElementCount) head.append(meta);
  if (title) {
    const h = make('h3', accent ? 'zine-sec-title is-accent' : 'zine-sec-title', title);
    head.append(h);
  }
  return head;
}

export function createPrototypeButton({ prototype, title, onOpenPrototype }) {
  const btn = make('button', 'zine-pill-btn is-primary zine-proto-btn');
  btn.type = 'button';
  btn.setAttribute('aria-label', `体验交互原型 · ${title}`);
  btn.setAttribute('aria-haspopup', 'dialog');
  const icon = make('span', 'zine-proto-play', '▶');
  icon.setAttribute('aria-hidden', 'true');
  btn.append(icon, make('span', '', '体验交互原型'));
  btn.addEventListener('click', () => onOpenPrototype(prototype, title));
  return btn;
}

export function createCardJumpButton(label, targetId, onNavigate, variant = 'secondary') {
  const btn = make('button', `zine-pill-btn is-${variant}`);
  btn.type = 'button';
  btn.append(make('span', '', label), make('span', 'zine-btn-arrow', '→'));
  btn.addEventListener('click', () => onNavigate(targetId));
  return btn;
}

export function createSvgMarkup(svgString, className = '') {
  const wrap = make('span', className);
  wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = svgString;
  return wrap;
}

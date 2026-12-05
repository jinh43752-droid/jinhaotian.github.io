import { make } from './utils.js';

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
const clamp01 = v => clamp(v, 0, 1);
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0 || 1e-6));
  return t * t * (3 - 2 * t);
};
const wrap = (min, max, v) => {
  const range = max - min;
  if (!range) return min;
  return ((((v - min) % range) + range) % range) + min;
};

/**
 * Builder: React Bits ScrollVelocity kinetic marquee ribbon styled as a Collector's Zine tape band.
 */
export function createVelocityRibbon({ texts = [], tone = 'paper', speed = 58, skew = 7 } = {}) {
  const band = make('div', `rb-velocity-band is-${tone}`);
  band.dataset.rbVelocity = '';
  band.dataset.speed = String(speed);
  band.dataset.skew = String(skew);
  band.setAttribute('aria-hidden', 'true');

  texts.forEach((line, rowIdx) => {
    const row = make('div', rowIdx % 2 === 1 ? 'rb-velocity-row is-outline' : 'rb-velocity-row');
    row.dataset.dir = rowIdx % 2 === 1 ? '-1' : '1';
    const track = make('div', 'rb-velocity-track');
    for (let i = 0; i < 6; i += 1) {
      const span = make('span', 'rb-velocity-copy', `${line} `);
      track.append(span);
    }
    row.append(track);
    band.append(row);
  });

  return band;
}

/**
 * Builder: React Bits ScrollExpand sticky rounded frame that grows cleanly to full-width on scroll.
 */
export function createScrollExpandBand({
  src,
  alt,
  title = '',
  kicker = '',
  caption = '',
  startWidth = 66,
  startHeight = 72,
  startRadius = 26,
  mediaZoom = 1.24,
  id = '',
} = {}) {
  const wrapEl = make('section', 'rb-expand-section');
  if (id) wrapEl.id = id;
  wrapEl.dataset.rbExpand = '';
  wrapEl.dataset.startWidth = String(startWidth);
  wrapEl.dataset.startHeight = String(startHeight);
  wrapEl.dataset.startRadius = String(startRadius);
  wrapEl.dataset.mediaZoom = String(mediaZoom);

  const track = make('div', 'rb-expand-track');
  const stage = make('div', 'rb-expand-stage');
  const frame = make('div', 'rb-expand-frame');

  const img = make('img', 'rb-expand-media');
  img.src = src;
  img.alt = alt || title;
  img.decoding = 'async';
  img.draggable = false;

  frame.append(img);

  if (kicker || title || caption) {
    const scrim = make('div', 'rb-expand-scrim');
    scrim.setAttribute('aria-hidden', 'true');
    const overlay = make('div', title || caption ? 'rb-expand-overlay' : 'rb-expand-overlay is-badge-only');
    if (kicker) {
      const k = make('span', 'rb-expand-kicker', kicker);
      k.lang = 'en';
      overlay.append(k);
    }
    if (title) overlay.append(make('h3', 'rb-expand-title', title));
    if (caption) overlay.append(make('p', 'rb-expand-caption', caption));
    if (title || caption) frame.append(scrim);
    frame.append(overlay);
  }

  const hint = make('span', 'rb-expand-hint', '向下滚动展开画幅 ↓');
  hint.setAttribute('aria-hidden', 'true');

  stage.append(frame, hint);
  track.append(stage);
  wrapEl.append(track);
  return wrapEl;
}

/**
 * Split heading text into individual character spans for ScrollFloat while keeping accessible text.
 */
function prepareScrollFloat(article) {
  const nodes = [...article.querySelectorAll('.zine-sec-title, [data-rb-float]')];
  const items = [];

  for (const el of nodes) {
    if (el.dataset.rbFloatReady) continue;
    const raw = (el.textContent || '').trim();
    if (!raw || raw.length > 36) continue;
    el.dataset.rbFloatReady = '1';
    el.dataset.rbFloatOriginal = raw;
    el.classList.add('rb-float-heading');

    const sr = make('span', 'sr-only', raw);
    const vis = make('span', 'rb-float-vis');
    vis.setAttribute('aria-hidden', 'true');

    const chars = [];
    for (const ch of Array.from(raw)) {
      if (ch === ' ') {
        vis.append(document.createTextNode(' '));
        continue;
      }
      const span = make('span', 'rb-float-char', ch);
      vis.append(span);
      chars.push(span);
    }

    el.replaceChildren(sr, vis);
    items.push({ el, chars, lastP: -1 });
  }

  return items;
}

/**
 * Split editorial text into word/character chunks for React Bits ScrollReveal unblur scrub.
 */
function prepareScrollReveal(article) {
  const nodes = [...article.querySelectorAll('[data-rb-reveal]')];
  const items = [];

  for (const el of nodes) {
    if (el.dataset.rbRevealReady) continue;
    const raw = (el.textContent || '').trim();
    if (!raw) continue;
    el.dataset.rbRevealReady = '1';
    el.dataset.rbRevealOriginal = raw;
    el.classList.add('rb-reveal-text');

    const sr = make('span', 'sr-only', raw);
    const vis = make('span', 'rb-reveal-vis');
    vis.setAttribute('aria-hidden', 'true');

    // Group Latin words together, CJK characters in tiny 1-2 char clusters for silky scrubbing.
    const tokens = raw.match(/[A-Za-z0-9./+-]+|\s+|[^\sA-Za-z0-9]/g) || [raw];
    const pieces = [];
    for (const token of tokens) {
      if (/^\s+$/.test(token)) {
        vis.append(document.createTextNode(token));
        continue;
      }
      const span = make('span', 'rb-reveal-piece', token);
      vis.append(span);
      pieces.push(span);
    }

    el.replaceChildren(sr, vis);
    items.push({ el, pieces, lastP: -1 });
  }

  return items;
}

/**
 * Mount all React Bits scroll effects inside the scrollable <article> container.
 */
export function mountScrollEffects(article, reducedMotion, reducedPreview) {
  const reduced = reducedMotion?.matches || reducedPreview;

  // 1. Reading Progress Bar embedded along the bottom edge of sticky .zine-nav
  const nav = article.querySelector('.zine-nav');
  let progressFill = nav?.querySelector('.zine-progress-fill') || null;
  if (nav && !progressFill) {
    const rail = make('div', 'zine-progress-rail');
    rail.setAttribute('aria-hidden', 'true');
    progressFill = make('div', 'zine-progress-fill');
    rail.append(progressFill);
    nav.append(rail);
  }

  const updateProgress = () => {
    if (!progressFill) return;
    const max = Math.max(1, article.scrollHeight - article.clientHeight);
    const ratio = clamp01(article.scrollTop / max);
    progressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
  };

  if (reduced) {
    article.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
    return () => {
      article.removeEventListener('scroll', updateProgress);
    };
  }

  // 2. AnimatedContent: springy staggered card & section entrances
  const animatedTargets = [
    ...article.querySelectorAll('[data-reveal], [data-rb-animate]'),
  ];
  const staggerGroups = [...article.querySelectorAll('[data-rb-stagger]')];
  const staggerChildren = [];
  for (const group of staggerGroups) {
    const kids = [...group.children];
    kids.forEach((child, idx) => {
      child.style.setProperty('--rb-delay', `${Math.min(idx, 6) * 42}ms`);
      staggerChildren.push(child);
    });
  }

  const allAnimate = [...new Set([...animatedTargets, ...staggerChildren])];
  const viewRect = article.getBoundingClientRect();

  const io = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-rb-visible');
          entry.target.classList.remove('is-rb-pending');
          entry.target.removeAttribute('data-editorial-pending');
          io.unobserve(entry.target);
        }
      }, { root: article, rootMargin: '0px 0px 40px 0px', threshold: 0 })
    : null;

  if (io) {
    for (const el of allAnimate) {
      const rect = el.getBoundingClientRect();
      if (rect.top < viewRect.bottom - 18) {
        el.classList.add('is-rb-visible');
      } else {
        el.classList.add('is-rb-pending');
        io.observe(el);
      }
    }
  }

  // Hero subtle spring entrance
  const hero = article.querySelector('.zine-hero');
  const heroAnim = hero?.animate?.(
    [
      { opacity: 0, transform: 'translateY(16px) scale(0.99)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 420, delay: 70, easing: 'cubic-bezier(.22, .75, .24, 1)', fill: 'backwards' },
  );

  // 3. ScrollFloat section titles + ScrollReveal editorial prose
  const isCompactMobile = matchMedia('(pointer: coarse)').matches || article.clientWidth < 780;
  const floatItems = isCompactMobile ? [] : prepareScrollFloat(article);
  const revealItems = isCompactMobile ? [] : prepareScrollReveal(article);

  // 4. ScrollStack card containers (sticky card stacking with scale + dim)
  const stackContainers = [...article.querySelectorAll('[data-rb-stack]')];
  const stacks = stackContainers.map(container => {
    container.classList.add('rb-stack');
    const cards = [...container.children].filter(el => el.nodeType === 1);
    cards.forEach((card, idx) => {
      card.classList.add('rb-stack-card');
      card.style.setProperty('--rb-stack-idx', String(idx));
      if (!card.querySelector('.rb-stack-shade')) {
        const shade = make('span', 'rb-stack-shade');
        shade.setAttribute('aria-hidden', 'true');
        card.append(shade);
      }
    });
    return { container, cards };
  });

  // 5. ScrollExpand stages (clip-path inset expansion + media zoom)
  const expandNodes = [...article.querySelectorAll('[data-rb-expand]')];
  const expands = expandNodes.map(node => ({
    node,
    track: node.querySelector('.rb-expand-track'),
    stage: node.querySelector('.rb-expand-stage'),
    frame: node.querySelector('.rb-expand-frame'),
    media: node.querySelector('.rb-expand-media'),
    scrim: node.querySelector('.rb-expand-scrim'),
    overlay: node.querySelector('.rb-expand-overlay'),
    hint: node.querySelector('.rb-expand-hint'),
    startWidth: Number(node.dataset.startWidth) || 66,
    startHeight: Number(node.dataset.startHeight) || 72,
    startRadius: Number(node.dataset.startRadius) || 26,
    mediaZoom: Number(node.dataset.mediaZoom) || 1.24,
    current: 0,
    target: 0,
  }));

  // 6. ScrollVelocity kinetic ribbons
  const velocityBands = [...article.querySelectorAll('[data-rb-velocity]')];
  const velocities = velocityBands.map(band => {
    let hovered = false;
    const onEnter = () => { hovered = true; };
    const onLeave = () => { hovered = false; };
    band.addEventListener('pointerenter', onEnter);
    band.addEventListener('pointerleave', onLeave);

    const rows = [...band.querySelectorAll('.rb-velocity-row')].map(row => {
      const track = row.querySelector('.rb-velocity-track');
      const firstCopy = track?.querySelector('.rb-velocity-copy');
      return {
        row,
        track,
        firstCopy,
        dir: Number(row.dataset.dir) || 1,
        x: 0,
        skew: 0,
        copyWidth: firstCopy?.offsetWidth || 320,
      };
    });

    return {
      band,
      rows,
      speed: Number(band.dataset.speed) || 58,
      skewMax: Number(band.dataset.skew) || 7,
      isHovered: () => hovered,
      cleanup: () => {
        band.removeEventListener('pointerenter', onEnter);
        band.removeEventListener('pointerleave', onLeave);
      },
    };
  });

  // Shared scroll velocity tracker + unified 60fps RAF loop
  let lastScrollTop = article.scrollTop;
  let lastScrollTime = performance.now();
  let smoothVelocity = 0;
  let scrollDirection = 1;
  let rafId = 0;
  let lastFrameTime = performance.now();
  let stopped = false;

  const measureExpands = () => {
    const navH = nav?.offsetHeight || 62;
    const stageH = Math.max(360, article.clientHeight - navH);
    for (const exp of expands) {
      if (!exp.stage || !exp.track) continue;
      exp.stage.style.top = `${navH}px`;
      exp.stage.style.height = `${stageH}px`;
      exp.track.style.height = `${Math.round(stageH * 1.48)}px`;
    }
    for (const vel of velocities) {
      for (const r of vel.rows) {
        if (r.firstCopy?.offsetWidth) r.copyWidth = r.firstCopy.offsetWidth;
      }
    }
  };

  const applyScrollDriven = () => {
    const rootRect = article.getBoundingClientRect();
    const viewH = article.clientHeight || window.innerHeight;
    const navH = nav?.offsetHeight || 62;

    // Progress bar
    updateProgress();

    // Belt-and-suspenders reveal check so tall sections can never stay hidden on scroll
    for (const el of allAnimate) {
      if (!el.classList.contains('is-rb-pending')) continue;
      if (el.getBoundingClientRect().top < rootRect.bottom - 8) {
        el.classList.add('is-rb-visible');
        el.classList.remove('is-rb-pending');
        io?.unobserve(el);
      }
    }

    // ScrollFloat section titles (snappy architectural drift so visible titles are always solid)
    for (const item of floatItems) {
      const rect = item.el.getBoundingClientRect();
      const relTop = rect.top - rootRect.top;
      const p = clamp01((viewH * 1.02 - relTop) / (viewH * 0.22));
      if (Math.abs(p - item.lastP) < 0.002) continue;
      item.lastP = p;
      const total = item.chars.length;
      const span = 0.62;
      const staggerTotal = 1 - span;
      item.chars.forEach((ch, idx) => {
        const delay = total > 1 ? (idx / (total - 1)) * staggerTotal : 0;
        const local = clamp01((p - delay) / span);
        if (local >= 0.999) {
          ch.style.opacity = '';
          ch.style.transform = '';
          return;
        }
        const e = smoothstep(0, 1, local);
        const y = (1 - e) * 18;
        ch.style.opacity = String((0.35 + 0.65 * e).toFixed(3));
        ch.style.transform = `translate3d(0, ${y.toFixed(1)}%, 0)`;
      });
    }

    // ScrollReveal prose subtle luminance sweep (crisp before reaching reading zone)
    for (const item of revealItems) {
      const rect = item.el.getBoundingClientRect();
      const relTop = rect.top - rootRect.top;
      const p = clamp01((viewH * 1.02 - relTop) / (viewH * 0.26));
      if (Math.abs(p - item.lastP) < 0.002) continue;
      item.lastP = p;
      const total = item.pieces.length;
      const span = 0.48;
      const staggerTotal = 1 - span;
      item.pieces.forEach((piece, idx) => {
        const delay = total > 1 ? (idx / (total - 1)) * staggerTotal : 0;
        const local = clamp01((p - delay) / span);
        if (local >= 0.999) {
          piece.style.opacity = '';
          piece.style.filter = '';
          piece.style.transform = '';
          return;
        }
        const eased = smoothstep(0, 1, local);
        piece.style.opacity = (0.38 + 0.62 * eased).toFixed(3);
        piece.style.filter = eased < 0.96 ? `blur(${((1 - eased) * 1.4).toFixed(2)}px)` : '';
        piece.style.transform = eased < 0.96 ? `translateY(${((1 - eased) * 4).toFixed(1)}px)` : '';
      });
    }

    // ScrollStack cards (sticky card depth scale + subtle dim)
    const isDesktopStack = article.clientWidth >= 780;
    for (const stack of stacks) {
      const cards = stack.cards;
      if (!isDesktopStack || cards.length < 2) {
        cards.forEach(card => {
          card.style.transform = '';
          card.style.removeProperty('--rb-stack-dim');
        });
        continue;
      }
      const rects = cards.map(c => c.getBoundingClientRect());
      for (let i = 0; i < cards.length; i += 1) {
        const card = cards[i];
        const nextRect = rects[i + 1];
        if (!nextRect) {
          card.style.transform = '';
          card.style.setProperty('--rb-stack-dim', '0');
          continue;
        }
        const pinTop = rootRect.top + navH + 24 + i * 16;
        const dist = nextRect.top - pinTop;
        const coverSpan = Math.max(180, rects[i].height * 0.72);
        const depth = clamp01(1 - dist / coverSpan);
        const scale = 1 - depth * 0.038;
        const lift = -depth * 6;
        card.style.transform = depth > 0.002 ? `translate3d(0, ${lift.toFixed(1)}px, 0) scale(${scale.toFixed(4)})` : '';
        card.style.filter = depth > 0.02 ? `blur(${(depth * 1.3).toFixed(2)}px)` : '';
        card.style.setProperty('--rb-stack-dim', (depth * 0.32).toFixed(3));
      }
    }

    // ScrollExpand target calculation
    for (const exp of expands) {
      if (!exp.track || !exp.stage) continue;
      const trackRect = exp.track.getBoundingClientRect();
      const span = Math.max(1, exp.track.offsetHeight - exp.stage.offsetHeight);
      const passed = (rootRect.top + navH) - trackRect.top;
      exp.target = clamp01(passed / span);
    }
  };

  const applyExpandFrame = (exp, p) => {
    const e = smoothstep(0, 1, p);
    const w = exp.startWidth + (100 - exp.startWidth) * e;
    const h = exp.startHeight + (100 - exp.startHeight) * e;
    const ix = Math.max(0, (100 - w) / 2);
    const iy = Math.max(0, (100 - h) / 2);
    const r = exp.startRadius * (1 - e) + 18 * e;
    exp.frame.style.clipPath = `inset(${iy.toFixed(2)}% ${ix.toFixed(2)}% ${iy.toFixed(2)}% ${ix.toFixed(2)}% round ${r.toFixed(1)}px)`;
    exp.frame.style.setProperty('--clip-x', `${ix.toFixed(2)}%`);
    exp.frame.style.setProperty('--clip-y', `${iy.toFixed(2)}%`);
    if (exp.media) {
      const zoom = exp.mediaZoom + (1 - exp.mediaZoom) * e;
      exp.media.style.transform = `scale(${zoom.toFixed(4)})`;
    }
    if (exp.scrim) {
      exp.scrim.style.opacity = (0.35 + 0.35 * e).toFixed(3);
    }
    if (exp.overlay) {
      const isBadge = exp.overlay.classList.contains('is-badge-only');
      const inn = isBadge ? smoothstep(0.08, 0.48, p) : smoothstep(0.28, 0.88, p);
      exp.overlay.style.opacity = inn.toFixed(3);
      exp.overlay.style.transform = `translate3d(0, ${((1 - inn) * 14).toFixed(1)}px, 0)`;
    }
    if (exp.hint) {
      const gone = smoothstep(0, 0.24, p);
      exp.hint.style.opacity = (1 - gone).toFixed(3);
    }
  };

  let rafActive = false;

  const wakeLoop = () => {
    if (stopped || rafActive) return;
    rafActive = true;
    lastFrameTime = performance.now();
    rafId = requestAnimationFrame(tick);
  };

  const onScroll = () => {
    const now = performance.now();
    const dt = Math.max(8, now - lastScrollTime);
    const dy = article.scrollTop - lastScrollTop;
    lastScrollTop = article.scrollTop;
    lastScrollTime = now;
    const instV = (dy / dt) * 1000;
    smoothVelocity += (instV - smoothVelocity) * 0.35;
    if (Math.abs(dy) > 0.5) scrollDirection = dy >= 0 ? 1 : -1;
    applyScrollDriven();
    wakeLoop();
  };

  const tick = now => {
    if (stopped) return;
    const dt = Math.min(48, Math.max(4, now - lastFrameTime));
    lastFrameTime = now;
    const sec = dt / 1000;
    let needsNext = false;

    // Decay scroll velocity smoothly back toward 0 when idle
    smoothVelocity *= Math.exp(-dt / 140);
    if (Math.abs(smoothVelocity) < 2) smoothVelocity = 0;
    else needsNext = true;

    // Smoothly interpolate ScrollExpand frames (skipped on compact mobile where frame is static)
    if (!isCompactMobile) {
      const expandK = 1 - Math.exp(-dt / 95);
      for (const exp of expands) {
        if (Math.abs(exp.target - exp.current) > 0.0005) {
          exp.current += (exp.target - exp.current) * expandK;
          applyExpandFrame(exp, exp.current);
          needsNext = true;
        }
      }
    }

    // Drive ScrollVelocity ribbons only when a band is actually near the viewport
    if (velocities.length) {
      const rootRect = article.getBoundingClientRect();
      const velBoost = Math.min(4.2, Math.abs(smoothVelocity) / 420);
      const surge = Math.tanh(Math.abs(smoothVelocity) / 1100);

      for (const vel of velocities) {
        const bRect = vel.band.getBoundingClientRect();
        if (bRect.bottom < rootRect.top - 120 || bRect.top > rootRect.bottom + 120) continue;
        needsNext = true;
        const hoverFactor = vel.isHovered() ? 0.18 : 1;
        for (const r of vel.rows) {
          if (!r.track || !r.copyWidth) continue;
          const direction = r.dir * scrollDirection;
          const step = direction * vel.speed * (1 + velBoost) * hoverFactor * sec;
          r.x = wrap(-r.copyWidth, 0, r.x - step);
          const targetSkew = isCompactMobile ? 0 : -direction * vel.skewMax * surge * hoverFactor;
          r.skew += (targetSkew - r.skew) * (1 - Math.exp(-dt / 100));
          r.track.style.transform = isCompactMobile
            ? `translate3d(${r.x.toFixed(1)}px, 0, 0)`
            : `translate3d(${r.x.toFixed(2)}px, 0, 0) skewX(${r.skew.toFixed(2)}deg)`;
        }
      }
    }

    if (needsNext) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafActive = false;
      rafId = 0;
    }
  };

  const onResize = () => {
    measureExpands();
    applyScrollDriven();
    for (const exp of expands) {
      exp.current = exp.target;
      applyExpandFrame(exp, exp.current);
    }
    wakeLoop();
  };

  measureExpands();
  applyScrollDriven();
  for (const exp of expands) {
    exp.current = exp.target;
    applyExpandFrame(exp, exp.current);
  }

  article.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measureExpands) : null;
  ro?.observe(article);
  wakeLoop();

  // Cursor-tracked ambient spotlight & subtle magnetic pull on fine pointers
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const interactionCleanups = [];

  if (finePointer) {
    const spotCards = [...article.querySelectorAll('.zine-card')];
    for (const card of spotCards) {
      if (card.classList.contains('zine-longscroll-frame') || card.classList.contains('p2-cover')) continue;
      card.dataset.spotlight = '';
      const onMove = event => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(event.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(event.clientY - rect.top).toFixed(1)}px`);
        card.style.setProperty('--spot-opacity', '1');
      };
      const onLeave = () => {
        card.style.setProperty('--spot-opacity', '0');
      };
      card.addEventListener('pointermove', onMove, { passive: true });
      card.addEventListener('pointerleave', onLeave);
      interactionCleanups.push(() => {
        card.removeEventListener('pointermove', onMove);
        card.removeEventListener('pointerleave', onLeave);
      });
    }

    const magneticTargets = [...article.querySelectorAll('.zine-pill-btn, .zine-nav-step')];
    for (const btn of magneticTargets) {
      const onMove = event => {
        const rect = btn.getBoundingClientRect();
        const dx = clamp((event.clientX - (rect.left + rect.width / 2)) * 0.16, -4.5, 4.5);
        const dy = clamp((event.clientY - (rect.top + rect.height / 2)) * 0.2, -3.5, 3.5);
        btn.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
      };
      const onLeave = () => {
        btn.style.transform = '';
      };
      btn.addEventListener('pointermove', onMove, { passive: true });
      btn.addEventListener('pointerleave', onLeave);
      interactionCleanups.push(() => {
        btn.removeEventListener('pointermove', onMove);
        btn.removeEventListener('pointerleave', onLeave);
        btn.style.transform = '';
      });
    }
  }

  // Instant reveal helper when user clicks a TOC link or jumps programmatically
  const onRevealAll = () => {
    for (const el of allAnimate) {
      el.classList.add('is-rb-visible');
      el.classList.remove('is-rb-pending');
    }
    applyScrollDriven();
  };
  article.addEventListener('zine:reveal-all', onRevealAll);

  return () => {
    stopped = true;
    cancelAnimationFrame(rafId);
    heroAnim?.cancel();
    io?.disconnect();
    ro?.disconnect();
    article.removeEventListener('scroll', onScroll);
    article.removeEventListener('zine:reveal-all', onRevealAll);
    window.removeEventListener('resize', onResize);
    velocities.forEach(v => v.cleanup());
    interactionCleanups.forEach(fn => fn());
  };
}

const htmlEntities = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => htmlEntities[character]);
}

export function createArtwork(src, crop) {
  const viewport = document.createElement('span');
  viewport.className = 'artwork-viewport';

  const image = document.createElement('img');
  image.className = 'artwork-image';
  image.alt = '';
  image.decoding = 'async';
  image.draggable = false;
  image.src = src;

  if (crop) {
    const { x, y, width, height, sourceWidth, sourceHeight } = crop;
    viewport.style.setProperty('--art-ratio', String(width / height));
    Object.assign(image.style, {
      width: `${100 * sourceWidth / width}%`,
      height: `${100 * sourceHeight / height}%`,
      left: `${-100 * x / width}%`,
      top: `${-100 * y / height}%`,
    });
  } else {
    viewport.style.setProperty('--art-ratio', '1');
  }

  viewport.append(image);
  return viewport;
}

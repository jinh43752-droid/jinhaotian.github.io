// The artwork and its tap targets share a 375px design grid.
function fitDevice() {
  const scale = Math.min(window.innerWidth / 375, 1.1);
  document.documentElement.style.setProperty('--device-scale', scale);
  document.documentElement.style.setProperty('--device-height', `${window.innerHeight / scale}px`);
}

fitDevice();
window.addEventListener('resize', fitDevice);

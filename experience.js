const snapshot = document.querySelector('.hero-poster');
const stage = document.getElementById('hero-stage');
const header = document.querySelector('.top');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let vehicle;
let framePending = false;
let userRotating = false;

function updateStage() {
  framePending = false;
  const distance = Math.max(0, window.scrollY);
  header.classList.toggle('scrolled', distance > 28);
  if (reducedMotion.matches || distance > stage.parentElement.offsetHeight) return;
  const progress = Math.min(1, distance / Math.max(1, stage.parentElement.offsetHeight));
  if (vehicle?.loaded && !userRotating) {
    vehicle.cameraOrbit = (-38 + progress * 30) + 'deg ' + (76 - progress * 8) + 'deg 94%';
  } else if (!vehicle?.loaded) {
    snapshot.style.transform = 'scale(' + (1 + progress * .045) + ')';
  }
}
addEventListener('scroll', () => {
  if (!framePending) {
    framePending = true;
    requestAnimationFrame(updateStage);
  }
}, {passive: true});
updateStage();

async function loadCar() {
  const constrained = navigator.connection?.saveData || ['slow-2g','2g'].includes(navigator.connection?.effectiveType);
  if (constrained || reducedMotion.matches || !('WebGL2RenderingContext' in window)) return;
  try {
    await import('./studio/viewer.min.js');
    vehicle = document.createElement('model-viewer');
    const attributes = {
      alt: 'Carro-conceito vermelho em 3D. Arraste para girar o veículo.',
      'camera-controls': '', 'disable-zoom': '', 'disable-pan': '',
      'interaction-prompt': 'none', 'camera-orbit': '-38deg 76deg 94%',
      'min-camera-orbit': 'auto 55deg 94%', 'max-camera-orbit': 'auto 86deg 94%',
      'field-of-view': '28deg', exposure: '0.96', 'shadow-intensity': '1.3',
      'shadow-softness': '.85', 'environment-image': new URL('./studio/estudio.hdr',import.meta.url).href, 'touch-action': 'pan-y'
    };
    for (const [key, value] of Object.entries(attributes)) vehicle.setAttribute(key, value);
    vehicle.addEventListener('camera-change', event => {
      if (event.detail.source === 'user-interaction') userRotating = true;
    });
    vehicle.addEventListener('load', () => {
      stage.classList.add('is-live');
      snapshot.alt = '';
      updateStage();
    }, {once: true});
    vehicle.addEventListener('error', () => {
      stage.classList.remove('is-live');
      snapshot.alt = 'Esportivo vermelho em estúdio';
      vehicle.remove();
      vehicle = null;
    }, {once: true});
    vehicle.src = new URL('./studio/conceito.glb', import.meta.url).href;
    stage.append(vehicle);
  } catch {
    stage.classList.remove('is-live');
  }
}
const stageObserver = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  stageObserver.disconnect();
  snapshot.decode().catch(() => {}).then(() => {
    if ('requestIdleCallback' in window) requestIdleCallback(loadCar, {timeout: 2800});
    else setTimeout(loadCar, 450);
  });
});
stageObserver.observe(stage);

const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    reveal.unobserve(entry.target);
    if (!reducedMotion.matches) entry.target.animate(
      [{opacity: .55, transform: 'translateY(12px)'}, {opacity: 1, transform: 'none'}],
      {duration: 460, easing: 'cubic-bezier(.2,.6,.3,1)'}
    );
  }
}, {threshold: .12});
document.querySelectorAll('.section-head,.about-head,.ledger,.inspect-copy,.booking-intro').forEach(el => reveal.observe(el));

export function enlargeMedia(media, title, trigger) {
  const dialog = document.getElementById('media-dialog');
  const marker = document.createComment('posição da mídia');
  media.before(marker);
  document.getElementById('media-title').textContent = title;
  document.getElementById('media-stage').append(media);
  dialog.addEventListener('close', () => {
    marker.replaceWith(media);
    trigger.focus();
  }, {once: true});
  dialog.showModal();
}
document.getElementById('close-media').onclick = () => document.getElementById('media-dialog').close();

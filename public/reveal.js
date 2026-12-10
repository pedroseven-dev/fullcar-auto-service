const preference = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width: 820px)');
const saveData = navigator.connection?.saveData;
const seen = new WeakSet();
const effects = new Map();
const recipes = {
  fade: { duration: 640 },
  rise: { y: 24, duration: 740 },
  side: { x: 26, duration: 780 },
  image: { y: 18, scale: .97, duration: 880 },
  stage: { scale: .985, opacity: .35, duration: 900 }
};

function enter(element, name, order, opening) {
  if (preference.matches || element.contains(document.activeElement)) return;
  const { x = 0, y = 0, scale = 1, opacity = 0, duration } = recipes[name];
  const light = compact.matches || saveData;
  const offsetX = light ? 0 : x;
  const offsetY = light ? Math.min(y, 12) : y;
  const animation = element.animate(
    [
      { opacity: opening ? Math.max(.24, opacity) : opacity, translate: offsetX + 'px ' + offsetY + 'px', scale: light ? 1 : scale },
      { opacity: 1, translate: '0px 0px', scale: 1 }
    ],
    {
      duration: light ? Math.min(duration, 650) : duration,
      delay: Math.min(order, 3) * (light ? 55 : 90),
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'backwards'
    }
  );
  effects.set(element, animation);
  const clear = () => effects.delete(element);
  animation.onfinish = clear;
  animation.oncancel = clear;
}

const options = new WeakMap();
const observer = 'IntersectionObserver' in window && typeof Element.prototype.animate === 'function' &&
  new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      enter(target, ...options.get(target));
    }
  }, { threshold: 0 });

export function reveal(selector, type = 'rise', step = 0, { stagger = false, opening = false } = {}) {
  if (!observer || preference.matches) return;
  document.querySelectorAll(selector).forEach((element, index) => {
    if (seen.has(element)) return;
    seen.add(element);
    options.set(element, [type, step + (stagger ? index : 0), opening]);
    observer.observe(element);
  });
}

function revealFocused(event) {
  for (const [element, effect] of effects) {
    if (element.contains(event.target)) effect.cancel();
  }
}
document.addEventListener('focusin', event => {
  if (event.target.matches?.(':focus-visible')) revealFocused(event);
});
document.addEventListener('click', revealFocused, { capture: true, passive: true });
preference.addEventListener?.('change', () => {
  if (preference.matches) for (const effect of effects.values()) effect.cancel();
});

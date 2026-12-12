const criticalSelectors = [
  '.intro img',
  '.destination img',
  '[data-building-journey] img',
  '.location .map-fallback img',
  '.arrival img',
  '.residence img',
];
const slideSelectors = ['[data-cinematic-slide] img'];

function prepareImage(image, { eager = false, priority = 'auto' } = {}) {
  image.decoding = 'async';
  if (eager) image.loading = 'eager';
  image.fetchPriority = priority;
  if (typeof image.decode === 'function') return image.decode().catch(() => undefined);
  if (image.complete && image.naturalWidth) return Promise.resolve();
  return new Promise((resolve) => {
    image.addEventListener('load', resolve, { once: true });
    image.addEventListener('error', resolve, { once: true });
  });
}

export function warmJourneyAssets() {
  const critical = [
    ...new Set(criticalSelectors.flatMap((selector) => [...document.querySelectorAll(selector)])),
  ];
  const criticalSet = new Set(critical);
  const later = [...document.images].filter((image) => !criticalSet.has(image));

  const criticalReady = Promise.all(
    critical.map((image) => prepareImage(image, { eager: true, priority: 'high' }))
  );

  const warmLater = () => {
    later.forEach((image) => prepareImage(image, { eager: true, priority: 'low' }));
  };
  criticalReady.then(() => {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(warmLater, { timeout: 1800 });
    } else {
      window.setTimeout(warmLater, 700);
    }
  });

  return criticalReady;
}

export function warmSlideAssets() {
  const images = [
    ...new Set(slideSelectors.flatMap((selector) => [...document.querySelectorAll(selector)])),
  ];
  return Promise.all(images.map((image) => prepareImage(image, { eager: true, priority: 'high' })));
}

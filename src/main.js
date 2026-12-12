import './style.css';
import { warmJourneyAssets, warmSlideAssets } from './js/assets.js';
import { buildBuildingMotion, setupBuildingInteractions } from './js/building.js';
import { setupForm } from './js/form.js';
import { setupProjectMap } from './js/map.js';
import {
  buildOpeningMotion,
  buildSceneMotion,
  prepareOpening,
  waitForImages,
} from './js/motion.js';
import {
  setupActiveNavigation,
  setupAnchors,
  setupHeaderState,
  setupMenu,
} from './js/navigation.js';
import { ScrollTrigger, getLenis, startSmoothScroll } from './js/runtime.js';
import { setupCinematicSlides } from './js/slides.js';

async function init() {
  const seen = prepareOpening();
  const slideAssetsReady = warmSlideAssets();
  const journeyAssetsReady = warmJourneyAssets();
  setupMenu();
  setupAnchors();
  setupActiveNavigation();
  setupHeaderState();
  setupBuildingInteractions();
  setupProjectMap();
  setupForm();

  await document.fonts.ready;
  if (!seen) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  startSmoothScroll();
  if (!seen) getLenis()?.scrollTo(0, { immediate: true, force: true });
  buildOpeningMotion({ seen });
  buildSceneMotion();
  setupCinematicSlides({ assetsReady: slideAssetsReady });
  await journeyAssetsReady;
  buildBuildingMotion();

  let refreshTimer = null;
  let refreshOnScrollEnd = false;
  const refreshWhenSettled = () => {
    if (ScrollTrigger.isScrolling()) {
      if (!refreshOnScrollEnd) {
        refreshOnScrollEnd = true;
        ScrollTrigger.addEventListener('scrollEnd', refreshWhenSettled);
      }
      return;
    }
    if (refreshOnScrollEnd) {
      refreshOnScrollEnd = false;
      ScrollTrigger.removeEventListener('scrollEnd', refreshWhenSettled);
    }
    ScrollTrigger.refresh();
  };
  document.querySelectorAll('img[loading="lazy"]').forEach((image) => {
    image.addEventListener('load', () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(refreshWhenSettled, 120);
    });
  });

  await waitForImages();
  refreshWhenSettled();

  if (seen && window.location.hash && window.location.hash !== '#intro') {
    const target = document.querySelector(window.location.hash);
    if (target) {
      const destination = target.getBoundingClientRect().top + window.scrollY - 96;
      getLenis()?.scrollTo(destination, { immediate: true, force: true });
      if (!getLenis()) window.scrollTo({ top: destination, behavior: 'instant' });
    }
  }
}

init();

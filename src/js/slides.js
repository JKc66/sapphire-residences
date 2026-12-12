import { ScrollTrigger, getLenis, setScrollInputInterceptor } from './runtime.js';

const SLIDE_SELECTOR = '[data-cinematic-slide]';
const EXIT_SELECTOR = '[data-cinematic-exit]';
const INTERACTIVE_SELECTOR = 'a, button, input, textarea, select, [contenteditable="true"]';
const MAP_SELECTOR = '[data-map-shell]';
const INTERNAL_WHEEL_THRESHOLD = 4;
const DEFAULT_WHEEL_THRESHOLD = 24;
const TOUCH_THRESHOLD = 34;
const NEW_GESTURE_GAP = 180;
const DEFINITE_NEW_GESTURE_GAP = 420;
const RENEWED_MAGNITUDE_RATIO = 0.9;

function elementTop(element) {
  let top = 0;
  let current = element;
  while (current) {
    top += current.offsetTop;
    current = current.offsetParent;
  }
  return top;
}

function nearestIndex(values, target) {
  return values.reduce(
    (closest, value, index) =>
      Math.abs(value - target) < Math.abs(values[closest] - target) ? index : closest,
    0
  );
}

function easeSlide(progress) {
  return progress < 0.5
    ? 4 * progress * progress * progress
    : 1 - Math.pow(-2 * progress + 2, 3) / 2;
}

export function setupCinematicSlides({ assetsReady = Promise.resolve() } = {}) {
  const slides = [...document.querySelectorAll(SLIDE_SELECTOR)].filter(
    (slide) => getComputedStyle(slide).display !== 'none'
  );
  const exit = document.querySelector(EXIT_SELECTOR);
  if (slides.length < 2 || !exit) return;

  let isTransitioning = false;
  let gestureLatched = false;
  let touchActive = false;
  let accumulator = 0;
  let accumulatedDirection = 0;
  let accumulatorTimer = null;
  let gestureSequence = 0;
  let currentGestureId = 0;
  let latchedGestureId = 0;
  let lastWheelAt = Number.NEGATIVE_INFINITY;
  let lastWheelDirection = 0;
  let lastWheelMagnitude = 0;
  let queuedDirection = 0;
  let queuedGestureId = 0;
  const isMobile = window.matchMedia('(max-width: 767px)').matches;

  assetsReady.catch(() => undefined);

  const slideTops = () => slides.map(elementTop);
  const exitTop = () => elementTop(exit);
  const firstTop = () => elementTop(slides[0]);

  const resetAccumulator = () => {
    accumulator = 0;
    accumulatedDirection = 0;
    window.clearTimeout(accumulatorTimer);
  };

  const releaseGesture = () => {
    gestureLatched = false;
    resetAccumulator();
  };

  const releaseGestureWhenReady = () => {
    if (!isTransitioning && !touchActive) releaseGesture();
  };

  const currentStep = (direction) => {
    const scroll = window.scrollY;
    const finalTop = exitTop();
    const exitThreshold = Math.min(180, window.innerHeight * 0.24);
    if (scroll >= finalTop - 2) return slides.length;
    if (direction < 0 && scroll > finalTop - exitThreshold) return slides.length;
    return nearestIndex(slideTops(), scroll);
  };

  const finishTransition = (index) => {
    slides.forEach((slide, slideIndex) => {
      slide.toggleAttribute('data-slide-active', slideIndex === index);
    });
    exit.toggleAttribute('data-slide-active', index === slides.length);
    document.documentElement.classList.remove('is-slide-transitioning');
    document.dispatchEvent(
      new CustomEvent('cinematic-slide-settled', {
        detail: { slide: index === slides.length ? exit : slides[index], index },
      })
    );
    isTransitioning = false;
    releaseGestureWhenReady();
    const direction = queuedDirection;
    const gestureId = queuedGestureId;
    queuedDirection = 0;
    queuedGestureId = 0;
    if (!direction) return;
    gestureLatched = true;
    latchedGestureId = gestureId;
    if (!move(direction)) releaseGestureWhenReady();
  };

  const goToStep = (index) => {
    if (isTransitioning) return;
    const boundedIndex = Math.max(0, Math.min(slides.length, index));
    const currentIndex = nearestIndex([...slideTops(), exitTop()], window.scrollY);
    const isMobileIdeaAbha =
      isMobile &&
      ((currentIndex === 2 && boundedIndex === 3) || (currentIndex === 3 && boundedIndex === 2));
    const target = boundedIndex === slides.length ? exitTop() : slideTops()[boundedIndex];
    const lenis = getLenis();
    isTransitioning = true;
    resetAccumulator();
    document.documentElement.classList.add('is-slide-transitioning');

    if (!lenis) {
      window.scrollTo({ top: target, behavior: 'smooth' });
      window.setTimeout(() => finishTransition(boundedIndex), 900);
      return;
    }

    lenis.scrollTo(target, {
      duration: isMobileIdeaAbha ? 0.66 : 0.92,
      easing: easeSlide,
      lock: true,
      force: true,
      onComplete: () => finishTransition(boundedIndex),
    });
  };

  const isWithinDeck = () => {
    const scroll = window.scrollY;
    return scroll >= firstTop() - 2 && scroll <= exitTop() + 2;
  };

  window.addEventListener(
    'wheel',
    (event) => {
      if (
        !event.deltaY ||
        event.ctrlKey ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
        (event.target instanceof Element && event.target.closest(MAP_SELECTOR))
      ) {
        return;
      }
      const now = performance.now();
      const gap = now - lastWheelAt;
      const direction = Math.sign(event.deltaY);
      const magnitude = Math.abs(event.deltaY);
      const renewedMagnitude = magnitude >= lastWheelMagnitude * RENEWED_MAGNITUDE_RATIO;
      const startsNewGesture =
        gap > DEFINITE_NEW_GESTURE_GAP ||
        (gap > NEW_GESTURE_GAP && (direction !== lastWheelDirection || renewedMagnitude));
      if (startsNewGesture) {
        gestureSequence += 1;
        currentGestureId = gestureSequence;
      }
      lastWheelAt = now;
      lastWheelDirection = direction;
      lastWheelMagnitude = magnitude;
    },
    { capture: true, passive: true }
  );

  const move = (direction) => {
    const step = currentStep(direction);
    const target = step + direction;
    if (target < 0 || target > slides.length) return false;
    goToStep(target);
    return true;
  };

  setScrollInputInterceptor(({ deltaX, deltaY, event }) => {
    if (
      !isWithinDeck() ||
      event.ctrlKey ||
      Math.abs(deltaX) > Math.abs(deltaY) ||
      (event.target instanceof Element && event.target.closest(MAP_SELECTOR))
    ) {
      return false;
    }

    if (event.type === 'touchstart') {
      touchActive = true;
      gestureSequence += 1;
      currentGestureId = gestureSequence;
      return false;
    }

    if (event.type === 'touchend' || event.type === 'touchcancel') {
      touchActive = false;
      resetAccumulator();
      releaseGestureWhenReady();
      return false;
    }

    const direction = Math.sign(deltaY);
    if (!direction) return false;
    const step = currentStep(direction);
    const target = step + direction;
    const isInternalSlideMove =
      step >= 0 && step < slides.length && target >= 0 && target < slides.length;
    if ((step === 0 && direction < 0) || (step === slides.length && direction > 0)) {
      return false;
    }

    event.preventDefault();
    const startsNewGesture = currentGestureId !== latchedGestureId;
    if (gestureLatched && startsNewGesture && !isTransitioning && isInternalSlideMove) {
      releaseGesture();
    }
    if (isTransitioning || gestureLatched) {
      if (isTransitioning && startsNewGesture && isInternalSlideMove) {
        queuedDirection = direction;
        queuedGestureId = currentGestureId;
        latchedGestureId = currentGestureId;
      }
      return true;
    }
    if (!startsNewGesture) return false;

    if (direction !== accumulatedDirection) {
      accumulator = 0;
      accumulatedDirection = direction;
    }
    accumulator += Math.abs(deltaY);
    window.clearTimeout(accumulatorTimer);
    accumulatorTimer = window.setTimeout(resetAccumulator, 160);

    const threshold = event.type.startsWith('touch')
      ? TOUCH_THRESHOLD
      : isInternalSlideMove
        ? INTERNAL_WHEEL_THRESHOLD
        : DEFAULT_WHEEL_THRESHOLD;
    if (accumulator >= threshold && move(direction)) {
      gestureLatched = true;
      latchedGestureId = currentGestureId;
    }
    return true;
  });

  document.addEventListener('keydown', (event) => {
    if (
      !isWithinDeck() ||
      (event.target instanceof Element && event.target.closest(INTERACTIVE_SELECTOR))
    ) {
      return;
    }
    if (event.repeat) {
      event.preventDefault();
      return;
    }
    const direction =
      event.key === 'ArrowDown' || event.key === 'PageDown' || event.key === ' '
        ? 1
        : event.key === 'ArrowUp' || event.key === 'PageUp'
          ? -1
          : 0;
    if (!direction || (event.key === ' ' && event.shiftKey && direction > 0)) {
      if (event.key === ' ' && event.shiftKey) {
        event.preventDefault();
        move(-1);
      }
      return;
    }
    if (move(direction)) event.preventDefault();
  });

  ScrollTrigger.addEventListener('scrollEnd', () => {
    if (isTransitioning) return;
    const scroll = window.scrollY;
    const start = firstTop();
    const end = exitTop();
    if (scroll <= start + 4 || scroll >= end - 4) return;
    const tops = slideTops();
    const index = nearestIndex(tops, scroll);
    if (Math.abs(tops[index] - scroll) > 4) goToStep(index);
  });

  const initialIndex = nearestIndex(slideTops(), window.scrollY);
  slides[initialIndex]?.toggleAttribute('data-slide-active', true);
  document.documentElement.classList.add('cinematic-slides-ready');
}

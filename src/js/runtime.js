import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

let lenis = null;
let scrollInputInterceptor = null;

export function startSmoothScroll() {
  lenis = new Lenis({
    duration: 0.75,
    smoothWheel: true,
    wheelMultiplier: 0.55,
    touchMultiplier: 1,
    syncTouch: false,
    virtualScroll: ({ deltaX, deltaY, event }) => {
      if (!scrollInputInterceptor) return true;
      return !scrollInputInterceptor({ deltaX, deltaY, event });
    },
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export function getLenis() {
  return lenis;
}

export function setScrollInputInterceptor(interceptor) {
  scrollInputInterceptor = interceptor;
}

export { gsap, ScrollTrigger };

import { gsap, ScrollTrigger } from './runtime.js';

export function prepareOpening() {
  const directSection = window.location.hash && window.location.hash !== '#intro';
  const navigation = performance.getEntriesByType('navigation')[0];
  const isReload = navigation?.type === 'reload';
  const isHistoryNavigation = navigation?.type === 'back_forward';
  const seen = (Boolean(directSection) || isHistoryNavigation) && !isReload;
  if (isHistoryNavigation) history.scrollRestoration = 'auto';
  if ((!directSection && !isHistoryNavigation) || isReload) {
    history.scrollRestoration = 'manual';
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }
  if (seen) document.documentElement.classList.add('intro-seen');
  return seen;
}

function getTravel(source, target, mark) {
  const currentTransform = source.style.transform;
  source.style.transform = 'none';
  const from = source.getBoundingClientRect();
  source.style.transform = currentTransform;
  const to = target.getBoundingClientRect();
  const scale = Math.min(
    to.width / (from.width * mark.width),
    to.height / (from.height * mark.height)
  );
  const sourceCenter = {
    x: from.left + from.width / 2,
    y: from.top + from.height / 2,
  };
  const markCenter = {
    x: from.left + from.width * mark.centerX,
    y: from.top + from.height * mark.centerY,
  };
  return {
    x: to.left + to.width / 2 - sourceCenter.x - scale * (markCenter.x - sourceCenter.x),
    y: to.top + to.height / 2 - sourceCenter.y - scale * (markCenter.y - sourceCenter.y),
    scale,
  };
}

function getTravelValue(source, target, mark, property) {
  return () => getTravel(source, target, mark)[property];
}

export function buildOpeningMotion({ seen }) {
  const intro = document.querySelector('[data-intro]');
  const header = document.querySelector('[data-header]');
  if (!intro || !header) return;

  if (seen) {
    header.classList.add('is-visible');
    return;
  }

  const sapphire = intro.querySelector('[data-intro-sapphire]');
  const shahm = intro.querySelector('[data-intro-shahm]');
  const sapphireTarget = header.querySelector('.nav__sapphire img');
  const shahmTarget = header.querySelector('.nav__shahm img');
  const cue = intro.querySelector('.scroll-cue');

  gsap.set([sapphire, shahm, cue], { autoAlpha: 0 });
  gsap.set(header, { autoAlpha: 0 });
  gsap
    .timeline({ defaults: { ease: 'power3.out' } })
    .fromTo(
      sapphire,
      { autoAlpha: 0, y: 34, scale: 0.92, filter: 'blur(9px)' },
      { autoAlpha: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 1.05 },
      0.08
    )
    .fromTo(
      shahm,
      { autoAlpha: 0, y: 28, scale: 0.94, filter: 'blur(7px)' },
      { autoAlpha: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 0.9 },
      0.34
    )
    .fromTo(cue, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.55 }, 0.92);

  const buildTimeline = () => {
    const sapphireMark = {
      centerX: 0.5,
      centerY: 0.25,
      width: 0.245,
      height: 0.5,
    };
    const shahmMark = {
      centerX: 0.5,
      centerY: 0.35,
      width: 0.58,
      height: 0.7,
    };
    const timeline = gsap.timeline({ defaults: { ease: 'none' } });
    timeline
      .to(cue, { autoAlpha: 0, y: 16, duration: 0.16 }, 0)
      .to(
        sapphire,
        {
          x: getTravelValue(sapphire, sapphireTarget, sapphireMark, 'x'),
          y: getTravelValue(sapphire, sapphireTarget, sapphireMark, 'y'),
          scale: getTravelValue(sapphire, sapphireTarget, sapphireMark, 'scale'),
          duration: 0.76,
          ease: 'power2.inOut',
        },
        0.08
      )
      .to(
        shahm,
        {
          x: getTravelValue(shahm, shahmTarget, shahmMark, 'x'),
          y: getTravelValue(shahm, shahmTarget, shahmMark, 'y'),
          scale: getTravelValue(shahm, shahmTarget, shahmMark, 'scale'),
          duration: 0.76,
          ease: 'power2.inOut',
        },
        0.08
      )
      .to('.intro__ambient', { autoAlpha: 0, duration: 0.45 }, 0.32)
      .to(header, { autoAlpha: 1, duration: 0.18 }, 0.75)
      .to([sapphire, shahm], { autoAlpha: 0, duration: 0.1 }, 0.82)
      .to(intro, { autoAlpha: 0, duration: 0.15 }, 0.85);

    return ScrollTrigger.create({
      trigger: intro,
      start: 'top top',
      end: '+=100%',
      pin: true,
      scrub: 0.75,
      animation: timeline,
      invalidateOnRefresh: true,
      onUpdate: (self) => header.classList.toggle('is-visible', self.progress > 0.72),
      onLeave: () => {
        header.classList.add('is-visible');
      },
      onEnterBack: () => header.classList.add('is-visible'),
      onLeaveBack: () => header.classList.remove('is-visible'),
    });
  };

  buildTimeline();
}

function reveal(selector, trigger, options = {}) {
  const targets = document.querySelectorAll(selector);
  if (!targets.length) return;
  gsap.from(targets, {
    y: 38,
    autoAlpha: 0,
    stagger: 0.08,
    duration: 0.75,
    ease: 'power3.out',
    ...options,
    scrollTrigger: { trigger, start: 'top 78%', once: true },
  });
}

function buildCinematicSceneMotion() {
  const isMobile = window.matchMedia('(max-width: 767px)').matches;
  const sceneConfigs = [
    ['.hero', '.hero__content'],
    ['.manifesto', '.manifesto__copy'],
    ['.destination', '.destination__copy'],
    ['.location', '.location__copy'],
    ['.arrival', '.arrival__copy'],
    ['.residence', '.residence__copy'],
    ['.features', '.features__intro'],
    ['.warranties', '.warranties__intro'],
    ['.partners', '.partners__intro'],
    ['.contact', '.contact__copy'],
  ];

  sceneConfigs.forEach(([sceneSelector, copySelector]) => {
    const scene = document.querySelector(sceneSelector);
    const copy = scene?.querySelector(copySelector);
    if (!scene) return;
    const useLightweightReveal = isMobile && scene.matches('[data-cinematic-slide]');

    if (!useLightweightReveal) {
      gsap.fromTo(
        scene,
        { clipPath: 'inset(6% 0 6%)', y: 52, scale: 0.975 },
        {
          clipPath: 'inset(0% 0 0%)',
          scale: 1,
          y: 0,
          ease: 'none',
          immediateRender: false,
          scrollTrigger: {
            trigger: scene,
            start: 'top 96%',
            end: 'top 14%',
            scrub: 0.8,
            invalidateOnRefresh: true,
          },
        }
      );
    }

    if (!copy) return;
    gsap.to(copy, {
      y: -44,
      autoAlpha: 0.28,
      ease: 'none',
      scrollTrigger: {
        trigger: scene,
        start: 'bottom 18%',
        end: 'bottom top',
        scrub: 0.8,
      },
    });
  });
}

export function buildSceneMotion() {
  gsap.context(() => {
    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    const header = document.querySelector('[data-header]');
    const toggleHeader = (hidden) => header?.classList.toggle('is-scene-hidden', hidden);
    ScrollTrigger.create({
      trigger: '.destination',
      start: 'top 35%',
      end: 'bottom 35%',
      onEnter: () => toggleHeader(true),
      onLeave: () => toggleHeader(false),
      onEnterBack: () => toggleHeader(true),
      onLeaveBack: () => toggleHeader(false),
    });
    ScrollTrigger.create({
      trigger: '.building-journey',
      endTrigger: '.contact',
      start: 'top 35%',
      end: 'top 55%',
      onEnter: () => toggleHeader(true),
      onLeave: () => toggleHeader(false),
      onEnterBack: () => toggleHeader(true),
      onLeaveBack: () => toggleHeader(false),
    });
    ScrollTrigger.create({
      trigger: '.contact',
      start: 'top 55%',
      onEnter: () => toggleHeader(false),
      onEnterBack: () => toggleHeader(false),
      onLeaveBack: () => toggleHeader(true),
    });

    buildCinematicSceneMotion();

    gsap
      .timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: { trigger: '.hero', start: 'top 70%', once: true },
      })
      .from('.hero__media', { clipPath: 'inset(0 0 100%)', duration: 1.05, ease: 'power3.inOut' })
      .from('.hero h1 span', { yPercent: 115, autoAlpha: 0, duration: 0.72, stagger: 0.07 }, 0.28)
      .from(
        '.hero__summary,.hero__actions,.hero__facts div,.hero .scene-label',
        { y: 18, autoAlpha: 0, duration: 0.52, stagger: 0.06 },
        0.4
      );

    gsap.to('.hero__media img', {
      yPercent: 5,
      scale: 1.04,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top bottom', end: 'bottom top', scrub: 1 },
    });

    gsap
      .timeline({ scrollTrigger: { trigger: '.manifesto', start: 'top 72%', once: true } })
      .from('.manifesto__copy > *', {
        y: 40,
        autoAlpha: 0,
        stagger: 0.09,
        duration: 0.75,
        ease: 'power3.out',
      });

    if (!isMobile) {
      gsap.from('.destination__media', {
        clipPath: 'inset(44% 0 44%)',
        duration: 1.15,
        ease: 'power3.inOut',
        scrollTrigger: { trigger: '.destination', start: 'top 82%', once: true },
      });
    }
    reveal('.destination__copy > *', '.destination__copy');
    gsap.from('.location__map-wrap', {
      clipPath: 'inset(0 100% 0 0)',
      duration: 1.1,
      ease: 'power3.inOut',
      scrollTrigger: { trigger: '.location', start: 'top 76%', once: true },
    });
    reveal('.location__copy > *', '.location', { x: 26, y: 0 });

    gsap
      .timeline({
        scrollTrigger: { trigger: '.arrival', start: 'top 88%', end: 'top 16%', scrub: 0.9 },
      })
      .fromTo(
        '.arrival__facade',
        { clipPath: 'inset(0 0 100%)', autoAlpha: 0.5 },
        { clipPath: 'inset(0%)', autoAlpha: 1, ease: 'none', duration: 1 }
      )
      .fromTo('.arrival__facade img', { scale: 1.1 }, { scale: 1.02, ease: 'none', duration: 1 }, 0)
      .fromTo(
        '.arrival__entrance',
        { clipPath: 'inset(0 100% 0 0)', autoAlpha: 0 },
        { clipPath: 'inset(0%)', autoAlpha: 1, ease: 'none', duration: 0.9 },
        0.16
      )
      .fromTo(
        '.arrival__copy > *',
        { y: 36, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, stagger: 0.08, ease: 'power2.out', duration: 0.6 },
        0.3
      );

    gsap.from('.residence__media', {
      clipPath: 'inset(0 100% 0 0)',
      duration: 1.05,
      ease: 'power3.inOut',
      scrollTrigger: { trigger: '.residence', start: 'top 75%', once: true },
    });
    reveal('.residence__copy > *', '.residence');
    reveal('.feature', '.feature-grid', { y: 0, scale: 0.985, stagger: 0.055 });
    reveal('.warranties__intro > *', '.warranties', { y: 26, stagger: 0.08 });
    reveal('.warranty-list article', '.warranty-list', { x: 24, y: 0, stagger: 0.06 });
    reveal('.partners__intro > *', '.partners__intro', { y: 24, stagger: 0.08 });
    const partnerTrack = document.querySelector('.partner-marquee__track');
    const partnerGroup = partnerTrack?.querySelector('.partner-marquee__group');
    if (partnerTrack && partnerGroup && partnerTrack.children.length === 1) {
      const partnerClone = partnerGroup.cloneNode(true);
      partnerClone.setAttribute('aria-hidden', 'true');
      partnerClone.querySelectorAll('img').forEach((logo) => {
        logo.alt = '';
      });
      partnerTrack.append(partnerClone);
    }
    gsap.to(partnerTrack, {
      xPercent: -50,
      duration: 32,
      ease: 'none',
      repeat: -1,
    });
    reveal('.contact__copy > *,.contact__form > *', '.contact__inner', { y: 30, stagger: 0.06 });
    gsap.fromTo(
      '.contact__texture',
      { autoAlpha: 0, scale: 0.74, rotate: -22 },
      {
        autoAlpha: 0.42,
        scale: 1,
        rotate: -10,
        duration: 1.1,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.contact', start: 'top 78%', once: true },
      }
    );
    gsap.to('.contact__texture', {
      yPercent: -8,
      ease: 'none',
      scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom top', scrub: 1 },
    });
  }, document.body);
}

export function waitForImages() {
  const pending = [...document.images].filter(
    (image) => !image.complete && image.loading !== 'lazy'
  );
  const settled = Promise.all(
    pending.map(
      (image) =>
        new Promise((resolve) => {
          image.addEventListener('load', resolve, { once: true });
          image.addEventListener('error', resolve, { once: true });
        })
    )
  );
  const timeout = new Promise((resolve) => window.setTimeout(resolve, 2400));
  return Promise.race([settled, timeout]);
}

import { gsap, ScrollTrigger, getLenis } from './runtime.js';

let buildingTrigger = null;
let stackedMode = false;

function positionPlanMarkers(
  plan,
  markerSelector,
  { xProperty, yProperty, widthProperty, heightProperty }
) {
  const image = plan.querySelector('img');
  const markers = [...plan.querySelectorAll(markerSelector)];
  if (!image || !markers.length) return;

  const position = () => {
    if (!image.naturalWidth || !image.clientWidth || !image.clientHeight) return;
    const scale = Math.min(
      image.clientWidth / image.naturalWidth,
      image.clientHeight / image.naturalHeight
    );
    const renderedWidth = image.naturalWidth * scale;
    const renderedHeight = image.naturalHeight * scale;
    const left = image.offsetLeft + (image.clientWidth - renderedWidth) / 2;
    const top = image.offsetTop + (image.clientHeight - renderedHeight) / 2;

    markers.forEach((marker) => {
      const x = Number.parseFloat(marker.style.getPropertyValue(xProperty));
      const y = Number.parseFloat(marker.style.getPropertyValue(yProperty));
      marker.style.setProperty('--marker-left', `${left + (renderedWidth * x) / 100}px`);
      marker.style.setProperty('--marker-top', `${top + (renderedHeight * y) / 100}px`);
      if (widthProperty) {
        const width = Number.parseFloat(marker.style.getPropertyValue(widthProperty));
        marker.style.setProperty('--marker-width', `${(renderedWidth * width) / 100}px`);
      }
      if (heightProperty) {
        const height = Number.parseFloat(marker.style.getPropertyValue(heightProperty));
        marker.style.setProperty('--marker-height', `${(renderedHeight * height) / 100}px`);
      }
    });
  };

  if (image.complete) position();
  else image.addEventListener('load', position, { once: true });
  new ResizeObserver(position).observe(plan);
}

function setActive(index) {
  const panels = [...document.querySelectorAll('[data-building-panel]')];
  const safeIndex = Math.max(0, Math.min(index, panels.length - 1));
  panels.forEach((panel, panelIndex) => {
    const active = panelIndex === safeIndex;
    panel.classList.toggle('is-active', active);
    panel.setAttribute('aria-hidden', String(stackedMode ? false : !active));
  });
  const counter = document.querySelector('[data-building-index]');
  const meta = counter?.closest('p');
  if (counter) counter.textContent = String(safeIndex + 1);
  if (meta) meta.setAttribute('aria-label', `المشهد ${safeIndex + 1} من ${panels.length}`);
  document.querySelectorAll('[data-model-choice]').forEach((choice) => {
    const active = Number(choice.dataset.buildingGo) === safeIndex;
    choice.classList.toggle('is-selected', active);
    if (active) choice.setAttribute('aria-current', 'true');
    else choice.removeAttribute('aria-current');
  });
}

function goToPanel(index) {
  const panels = [...document.querySelectorAll('[data-building-panel]')];
  const safeIndex = Math.max(0, Math.min(index, panels.length - 1));
  if (buildingTrigger) {
    const progress = (safeIndex + 0.36) / panels.length;
    const destination =
      buildingTrigger.start + (buildingTrigger.end - buildingTrigger.start) * progress;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(destination, { duration: 1.05 });
    else window.scrollTo({ top: destination, behavior: 'smooth' });
  } else {
    panels[safeIndex]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

export function setupBuildingInteractions() {
  document.querySelectorAll('[data-building-go]').forEach((button) => {
    button.addEventListener('click', () => goToPanel(Number(button.dataset.buildingGo)));
  });

  const tabs = [...document.querySelectorAll('.model-tabs button')];
  tabs.forEach((tab, index) => {
    tab.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      let next = index;
      if (event.key === 'ArrowLeft') next = Math.min(index + 1, tabs.length - 1);
      if (event.key === 'ArrowRight') next = Math.max(index - 1, 0);
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      tabs[next].focus();
      goToPanel(Number(tabs[next].dataset.buildingGo));
    });
  });

  document.querySelectorAll('[data-model-choice]').forEach((choice) => {
    const setPreview = (active) => {
      document
        .querySelectorAll(`[data-model-choice="${choice.dataset.modelChoice}"]`)
        .forEach((match) => match.classList.toggle('is-previewing', active));
    };
    choice.addEventListener('pointerenter', () => setPreview(true));
    choice.addEventListener('pointerleave', () => setPreview(false));
    choice.addEventListener('focus', () => setPreview(true));
    choice.addEventListener('blur', () => setPreview(false));
  });

  document.querySelectorAll('.plan-canvas--overview').forEach((plan) => {
    positionPlanMarkers(plan, '.overview-hotspot', {
      xProperty: '--unit-x',
      yProperty: '--unit-y',
      widthProperty: '--unit-w',
      heightProperty: '--unit-h',
    });
  });

  document.querySelectorAll('.amenity-plan').forEach((plan) => {
    const hotspots = [...plan.querySelectorAll('.plan-hotspot')];
    const caption = plan.querySelector('figcaption');
    if (!hotspots.length) return;

    positionPlanMarkers(plan, '.plan-hotspot', {
      xProperty: '--hotspot-x',
      yProperty: '--hotspot-y',
    });
    const clear = () => {
      hotspots.forEach((hotspot) => hotspot.setAttribute('aria-pressed', 'false'));
      plan.classList.remove('has-active-hotspot');
      if (caption) caption.textContent = 'اختر علامة على المخطط لاستكشاف المرفق.';
    };
    hotspots.forEach((hotspot) => {
      hotspot.addEventListener('click', () => {
        const activate = hotspot.getAttribute('aria-pressed') !== 'true';
        clear();
        if (!activate) return;
        hotspot.setAttribute('aria-pressed', 'true');
        plan.classList.add('has-active-hotspot');
        if (caption) caption.textContent = hotspot.getAttribute('aria-label');
      });
      hotspot.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') clear();
      });
    });
  });
}

function buildPinnedMotion(sequence, stage, panels, progressBar) {
  stackedMode = false;
  sequence.classList.remove('is-stacked');
  stage.classList.remove('is-stacked');

  gsap.set(panels, { autoAlpha: 0 });
  gsap.set(panels[0], { autoAlpha: 1 });
  setActive(0);

  const timeline = gsap.timeline({ defaults: { ease: 'none' } });
  timeline
    .to({}, { duration: 0.32 })
    .fromTo(
      '.floor-links button',
      { autoAlpha: 0, x: 18 },
      { autoAlpha: 1, x: 0, duration: 0.3, stagger: 0.045, ease: 'power3.out' },
      0.08
    )
    .fromTo(
      '.floor-links button em',
      { scale: 0, rotate: -35 },
      { scale: 1, rotate: 0, duration: 0.24, stagger: 0.045, ease: 'back.out(1.5)' },
      0.14
    )
    .to({}, { duration: 0.4 });
  panels.slice(1).forEach((panel, index) => {
    const outgoing = panels[index];
    const beat = index + 1;
    timeline
      .to(outgoing, { autoAlpha: 0, scale: 0.985, duration: 0.2, ease: 'power2.in' }, beat - 0.2)
      .fromTo(
        panel,
        { autoAlpha: 0, scale: 1.018 },
        { autoAlpha: 1, scale: 1, duration: 0.28, ease: 'power2.out' },
        beat - 0.04
      )
      .fromTo(
        panel.querySelector('.building-panel__copy'),
        { x: 24, autoAlpha: 0 },
        { x: 0, autoAlpha: 1, duration: 0.28, ease: 'power2.out' },
        beat
      )
      .fromTo(
        panel.querySelector('.plan-canvas,.skeleton-map'),
        { clipPath: 'inset(0 0 10%)' },
        { clipPath: 'inset(0)', duration: 0.34, ease: 'power2.out' },
        beat - 0.02
      );

    const locator = panel.querySelector('.plan-locator-card');
    if (locator) {
      timeline.fromTo(
        locator,
        { autoAlpha: 0, x: -22, clipPath: 'inset(0 0 100% 0)' },
        {
          autoAlpha: 1,
          x: 0,
          clipPath: 'inset(0)',
          duration: 0.34,
          ease: 'power3.out',
        },
        beat + 0.04
      );
    }
  });
  timeline.to({}, { duration: 0.72 });

  const getTop = () => Number.parseFloat(getComputedStyle(stage).top) || 0;
  const getDistance = () => Math.max(1, sequence.offsetHeight - stage.offsetHeight);
  const sync = (self) => {
    const index = Math.min(Math.floor(self.progress * panels.length), panels.length - 1);
    setActive(index);
    if (progressBar) gsap.set(progressBar, { scaleX: self.progress });
  };

  buildingTrigger = ScrollTrigger.create({
    trigger: sequence,
    start: () => `top ${getTop()}px`,
    end: () => `+=${getDistance()}`,
    animation: timeline,
    scrub: 0.7,
    invalidateOnRefresh: true,
    onUpdate: sync,
    onEnter: sync,
    onLeave: sync,
    onEnterBack: sync,
    onLeaveBack: sync,
  });

  return () => {
    buildingTrigger?.kill();
    buildingTrigger = null;
    timeline.kill();
  };
}

function buildStackedMotion(sequence, stage, panels, progressBar) {
  stackedMode = true;
  buildingTrigger = null;
  sequence.classList.add('is-stacked');
  stage.classList.add('is-stacked');
  gsap.set(panels, { clearProps: 'all' });
  panels.forEach((panel) => panel.setAttribute('aria-hidden', 'false'));
  if (progressBar) gsap.set(progressBar, { clearProps: 'all' });

  const triggers = panels.map((panel, index) => {
    const copy = panel.querySelector('.building-panel__copy');
    const visual = panel.querySelector('.plan-canvas,.skeleton-map');
    const timeline = gsap
      .timeline({ paused: true })
      .fromTo(
        copy,
        { autoAlpha: 0, y: 28 },
        { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power3.out' }
      )
      .fromTo(
        visual,
        { autoAlpha: 0, y: 24, clipPath: 'inset(0 0 12%)' },
        {
          autoAlpha: 1,
          y: 0,
          clipPath: 'inset(0)',
          duration: 0.62,
          ease: 'power3.out',
        },
        0.08
      );
    return ScrollTrigger.create({
      trigger: panel,
      start: 'top 76%',
      end: 'bottom 32%',
      onEnter: () => {
        setActive(index);
        timeline.play();
      },
      onEnterBack: () => setActive(index),
    });
  });

  return () => {
    triggers.forEach((trigger) => trigger.kill());
    sequence.classList.remove('is-stacked');
    stage.classList.remove('is-stacked');
    gsap.set(panels, { clearProps: 'all' });
  };
}

export function buildBuildingMotion() {
  const sequence = document.querySelector('[data-building-sequence]');
  const stage = document.querySelector('[data-building-stage]');
  const panels = gsap.utils.toArray('[data-building-panel]');
  const progressBar = document.querySelector('[data-building-progress]');
  if (!sequence || !stage || !panels.length) return;

  const media = gsap.matchMedia();
  media.add('(min-width: 1025px)', () => buildPinnedMotion(sequence, stage, panels, progressBar));
  media.add('(min-width: 768px) and (max-width: 1024px)', () =>
    buildStackedMotion(sequence, stage, panels, progressBar)
  );
  media.add('(max-width: 767px)', () => buildPinnedMotion(sequence, stage, panels, progressBar));
}

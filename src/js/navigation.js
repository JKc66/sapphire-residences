import { ScrollTrigger, getLenis } from './runtime.js';

export function setupMenu() {
  const header = document.querySelector('[data-header]');
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.querySelector('.site-menu');
  if (!header || !toggle || !menu) return;

  const focusable = [...menu.querySelectorAll('a[href]')];
  const trapped = [toggle, ...focusable];
  const background = [document.querySelector('main'), document.querySelector('footer')].filter(
    Boolean
  );
  let previousFocus = null;
  let lockedScroll = 0;

  const close = ({ restoreFocus = true } = {}) => {
    if (!header.classList.contains('is-open')) return;
    header.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'فتح قائمة التنقل');
    menu.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('menu-open');
    document.body.classList.remove('menu-open');
    background.forEach((element) => {
      element.inert = false;
    });
    window.scrollTo({ top: lockedScroll, left: 0, behavior: 'instant' });
    getLenis()?.scrollTo(lockedScroll, { immediate: true, force: true });
    getLenis()?.start();
    if (restoreFocus) (previousFocus || toggle).focus();
  };

  const open = () => {
    previousFocus = document.activeElement;
    lockedScroll = window.scrollY;
    header.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'إغلاق قائمة التنقل');
    menu.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('menu-open');
    document.body.classList.add('menu-open');
    background.forEach((element) => {
      element.inert = true;
    });
    getLenis()?.stop();
    focusable[0]?.focus();
  };

  toggle.addEventListener('click', () => {
    if (header.classList.contains('is-open')) close();
    else open();
  });

  focusable.forEach((link) => link.addEventListener('click', () => close({ restoreFocus: false })));

  document.addEventListener('keydown', (event) => {
    if (!header.classList.contains('is-open')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== 'Tab' || !trapped.length) return;
    const firstLink = focusable[0];
    const lastLink = focusable.at(-1);
    if (event.shiftKey && document.activeElement === toggle) {
      event.preventDefault();
      lastLink.focus();
    } else if (!event.shiftKey && document.activeElement === toggle) {
      event.preventDefault();
      firstLink.focus();
    } else if (event.shiftKey && document.activeElement === firstLink) {
      event.preventDefault();
      toggle.focus();
    } else if (!event.shiftKey && document.activeElement === lastLink) {
      event.preventDefault();
      toggle.focus();
    }
  });
}

export function setupAnchors() {
  const scrollToHash = (selector, { updateHistory = false } = {}) => {
    const target = selector && selector !== '#' ? document.querySelector(selector) : null;
    const topTarget = !target || selector === '#intro';
    const lenis = getLenis();
    if (topTarget) {
      if (lenis) lenis.scrollTo(0, { duration: 1.05 });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (lenis) {
      const headerHeight =
        parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header')) || 78;
      const rect = target.getBoundingClientRect();
      const vh = window.innerHeight;
      let top;
      if (rect.height < vh * 0.7) {
        top = rect.top + window.scrollY - (vh - rect.height) / 2;
      } else {
        top = rect.top + window.scrollY - headerHeight;
      }
      lenis.scrollTo(top, { duration: 1.05 });
    } else {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (updateHistory && window.location.hash !== selector) history.pushState(null, '', selector);
  };

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
      const selector = anchor.getAttribute('href');
      if (!selector || selector === '#') return;
      const target = document.querySelector(selector);
      if (!target) return;
      event.preventDefault();
      scrollToHash(selector, { updateHistory: true });
    });
  });

  window.addEventListener('popstate', () => {
    window.requestAnimationFrame(() => scrollToHash(window.location.hash || '#intro'));
  });
}

export function setupHeaderState() {
  const header = document.querySelector('[data-header]');
  if (!header) return;
  let frame = null;
  const sync = () => {
    frame = null;
    header?.classList.toggle('is-scrolled', window.scrollY > 100);
  };
  const requestSync = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(sync);
  };
  window.addEventListener('scroll', requestSync, { passive: true });
  window.addEventListener('resize', requestSync, { passive: true });
  sync();
}

export function setupActiveNavigation() {
  const links = [...document.querySelectorAll('[data-nav-link]')];
  const targets = links
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);
  if (!targets.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      links.forEach((link) => {
        const active = link.getAttribute('href') === `#${visible.target.id}`;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    },
    { rootMargin: '-30% 0px -55%', threshold: [0, 0.15, 0.4] }
  );
  targets.forEach((target) => observer.observe(target));

  ScrollTrigger.addEventListener('refresh', () => observer.takeRecords());
}

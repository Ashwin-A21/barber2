import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let activeLenis: Lenis | null = null;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function initLenisScroll(): () => void {
  if (typeof window === 'undefined' || prefersReducedMotion()) {
    return () => {};
  }

  const lenis = new Lenis({
    duration: 1.05,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.5,
  });

  activeLenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);

  const onTick = (time: number) => {
    lenis.raf(time * 1000);
  };
  gsap.ticker.add(onTick);
  gsap.ticker.lagSmoothing(0);

  // Route in-page hash anchor clicks through Lenis smoothly with sticky header offset
  const onClickAnchor = (e: MouseEvent) => {
    const target = (e.target as HTMLElement | null)?.closest('a[href^="#"]') as
      | HTMLAnchorElement
      | null;
    if (!target) return;
    const href = target.getAttribute('href');
    if (!href || href === '#') return;
    const el = document.querySelector(href) as HTMLElement | null;
    if (!el) return;
    e.preventDefault();
    lenis.scrollTo(el, { offset: href === '#top' ? 0 : -68, duration: 1.05 });
  };
  document.addEventListener('click', onClickAnchor);

  return () => {
    document.removeEventListener('click', onClickAnchor);
    gsap.ticker.remove(onTick);
    lenis.destroy();
    activeLenis = null;
  };
}

export function setLenisPaused(paused: boolean): void {
  if (!activeLenis) return;
  if (paused) {
    activeLenis.stop();
  } else {
    activeLenis.start();
  }
}

export { gsap, ScrollTrigger };

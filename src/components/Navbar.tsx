import { useEffect, useRef, useState } from 'react';
import { animate, stagger } from 'animejs';
import { Calendar, Menu, X } from 'lucide-react';
import { gsap, prefersReducedMotion } from '../lib/motion';
import { BrandLogo } from './BrandLogo';
import { MagneticWrap } from './MotionEffects';

interface NavbarProps {
  studioName: string;
  studioAddress: string;
  activeBookingsCount: number;
  pendingCount: number;
  onOpenBookingModal: () => void;
  onOpenBookingsDrawer: () => void;
  onOpenAdmin: () => void;
}

const NAV_LINKS = [
  { label: 'Services', href: '#services' },
  { label: 'Barbers', href: '#barbers' },
  { label: 'Lookbook', href: '#lookbook' },
  { label: 'Visit', href: '#visit' },
];

export function Navbar({
  studioName,
  studioAddress,
  activeBookingsCount,
  pendingCount,
  onOpenBookingModal,
  onOpenBookingsDrawer,
  onOpenAdmin,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Anime.js staggered entrance + GSAP ScrollTrigger reading progress line
  useEffect(() => {
    if (prefersReducedMotion()) return;
    if (headerRef.current) {
      const items = headerRef.current.querySelectorAll('.nav-item-stagger');
      animate(items, {
        y: [10, 0],
        opacity: [0, 1],
        delay: stagger(45, { start: 120 }),
        duration: 500,
        ease: 'outCubic',
      });
    }

    if (!progressRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        progressRef.current,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: document.documentElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.15,
          },
        },
      );
    });
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  return (
    <>
      <header
        ref={headerRef}
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'border-b border-line bg-white/92 backdrop-blur-md'
            : 'border-b border-transparent bg-white'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-8">
          <a href="#top" className="min-w-0 shrink-0" aria-label={`${studioName} home`}>
            <BrandLogo name={studioName} size="md" showSub />
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="nav-item-stagger rounded-full px-3.5 py-2 text-[13px] font-medium text-ink-soft transition-colors hover:bg-surface hover:text-ink"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenAdmin}
              className="nav-item-stagger hidden rounded-full px-3 py-2 text-[12px] font-medium text-ink-muted transition-colors hover:bg-surface hover:text-ink cursor-pointer lg:inline-flex items-center gap-1.5"
            >
              Admin
              {pendingCount > 0 && (
                <span className="h-1.5 w-1.5 rounded-full bg-amber-warm" />
              )}
            </button>

            <MagneticWrap strength={0.18}>
              <button
                type="button"
                onClick={onOpenBookingsDrawer}
                className="btn-jelly-light inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium cursor-pointer"
                aria-label={`My bookings (${activeBookingsCount})`}
              >
                <Calendar className="h-3.5 w-3.5 text-ink-muted" />
                <span className="hidden sm:inline">Bookings</span>
                {activeBookingsCount > 0 && (
                  <span className="tabular-nums-clean flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-[10px] font-semibold text-white">
                    {activeBookingsCount}
                  </span>
                )}
              </button>
            </MagneticWrap>

            <span className="hidden sm:inline-flex">
              <MagneticWrap strength={0.2}>
                <button
                  type="button"
                  onClick={onOpenBookingModal}
                  className="btn-jelly-dark inline-flex h-10 items-center justify-center rounded-full px-5 text-[13px] font-medium whitespace-nowrap cursor-pointer"
                >
                  Book a chair
                </button>
              </MagneticWrap>
            </span>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="btn-jelly-light inline-flex h-10 w-10 items-center justify-center rounded-full md:hidden cursor-pointer"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Hairline GSAP scroll progress bar */}
        <div
          ref={progressRef}
          aria-hidden="true"
          className="h-[2px] w-full origin-left bg-gradient-to-r from-ink via-[#8C6239] to-ink will-change-transform"
          style={{ transform: 'scaleX(0)' }}
        />
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="animate-gentle-in absolute inset-0 bg-ink/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <nav
            aria-label="Mobile navigation"
            className="animate-sheet-in absolute right-0 top-0 flex h-full w-[min(84vw,320px)] flex-col justify-between bg-white p-6 safe-bottom shadow-2xl"
          >
            <div>
              <div className="flex items-center justify-between border-b border-line pb-4">
                <BrandLogo name={studioName} size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="btn-jelly-light flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
                  aria-label="Close navigation menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-5 flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3.5 py-3.5 text-[16px] font-medium text-ink transition-colors active:bg-surface hover:bg-surface"
                  >
                    {link.label}
                  </a>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAdmin();
                  }}
                  className="flex items-center justify-between rounded-xl px-3.5 py-3.5 text-left text-[16px] font-medium text-ink-soft hover:bg-surface hover:text-ink cursor-pointer"
                >
                  <span>Admin panel</span>
                  {pendingCount > 0 && (
                    <span className="tabular-nums-clean rounded-full bg-amber-soft px-2 py-0.5 text-[11px] font-semibold text-amber-warm">
                      {pendingCount} pending
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-3 border-t border-line pt-5">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenBookingModal();
                }}
                className="btn-jelly-dark flex h-12 w-full items-center justify-center rounded-full text-sm font-medium cursor-pointer"
              >
                Book a chair
              </button>
              <p className="text-xs text-ink-muted">{studioAddress}</p>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}

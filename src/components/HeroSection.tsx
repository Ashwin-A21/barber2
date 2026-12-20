import { useEffect, useRef } from 'react';
import { ArrowRight, ArrowUpRight, Clock, Star } from 'lucide-react';
import type { StudioConfig } from '../types';
import { gsap, prefersReducedMotion } from '../lib/motion';
import { AnimatedNumber, MagneticWrap, SplitText } from './MotionEffects';

interface HeroSectionProps {
  config: StudioConfig;
  onOpenBookingModal: () => void;
  onQuickBookBarber: (barberId: string) => void;
}

export function HeroSection({
  config,
  onOpenBookingModal,
  onQuickBookBarber,
}: HeroSectionProps) {
  const firstBarber = config.barbers[0];
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.from('.split-word', {
        yPercent: 120,
        opacity: 0,
        rotate: 1.5,
        duration: 0.9,
        stagger: 0.05,
        ease: 'power4.out',
      })
        .from(
          '.hero-fade',
          {
            y: 22,
            opacity: 0,
            duration: 0.72,
            stagger: 0.08,
            ease: 'power3.out',
          },
          '-=0.52',
        )
        .from(
          '.hero-photo',
          {
            clipPath: 'inset(100% 0% 0% 0% round 16px)',
            scale: 1.09,
            duration: 1.05,
            stagger: 0.12,
            ease: 'power4.inOut',
          },
          '-=0.82',
        );

      // Gentle continuous scroll-linked parallax inside collage
      gsap.to('.hero-parallax-main', {
        yPercent: -6,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });

      gsap.to('.hero-parallax-side', {
        yPercent: 6,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="top"
      ref={sectionRef}
      className="bg-white pt-4 pb-12 sm:pt-10 sm:pb-24 overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="grid items-center gap-7 sm:gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Clean copy with word-by-word masked reveal & magnetic jelly CTAs */}
          <div className="lg:col-span-5">
            <h1 className="font-display text-[clamp(2.2rem,5.2vw,4.35rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-ink">
              <SplitText
                text={config.info.heroHeadline || 'Better cuts, without the barbershop chaos.'}
              />
            </h1>

            <p className="hero-fade mt-5 max-w-md text-[15px] leading-[1.62] text-ink-soft sm:text-[16px]">
              {config.info.heroSubheadline ||
                'A calm second-floor studio on Mercer Street with four master barbers, full 45-minute appointments, and effortless online booking.'}
            </p>

            <div className="hero-fade mt-8 flex flex-wrap items-center gap-3.5 sm:mt-9">
              <MagneticWrap strength={0.22}>
                <button
                  type="button"
                  onClick={onOpenBookingModal}
                  className="btn-jelly-dark group inline-flex h-12 items-center gap-2 rounded-full px-7 text-[14px] font-medium cursor-pointer"
                >
                  Reserve a chair
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </MagneticWrap>

              <MagneticWrap strength={0.18}>
                <a
                  href="#services"
                  className="btn-jelly-light inline-flex h-12 items-center rounded-full px-7 text-[14px] font-medium"
                >
                  View menu
                </a>
              </MagneticWrap>
            </div>

            {/* Real barber portrait stack + Anime.js animated counters */}
            <div className="hero-fade mt-10 flex items-center gap-4 border-t border-line pt-6 sm:mt-11">
              <div className="flex -space-x-2.5">
                {config.barbers.slice(0, 4).map((barber) => (
                  <img
                    key={barber.id}
                    src={barber.image}
                    alt={barber.name}
                    className="h-9 w-9 rounded-full object-cover object-top ring-2 ring-white transition-transform hover:scale-110 hover:z-10"
                  />
                ))}
              </div>
              <div className="text-[13px]">
                <p className="flex items-center gap-1 font-semibold text-ink">
                  <Star className="h-3.5 w-3.5 fill-amber-warm text-amber-warm" />
                  <AnimatedNumber value={config.info.rating} decimals={1} duration={850} />
                  <span className="font-normal text-ink-muted">
                    (<AnimatedNumber value={config.info.reviewCount} duration={950} /> reviews)
                  </span>
                </p>
                <p className="text-[12px] text-ink-muted">{config.info.address} · Walk-ins welcome</p>
              </div>
            </div>
          </div>

          {/* Right: Full-Color 3-Photo Editorial Collage with GSAP scrub parallax */}
          <div className="min-w-0 lg:col-span-7">
            <div className="grid grid-cols-12 gap-3 sm:gap-4">
              <div className="hero-photo relative col-span-7 overflow-hidden rounded-2xl bg-surface">
                <img
                  src="/images/light-hero.jpg"
                  alt="Barber finishing a clean scissor cut in natural light"
                  className="hero-parallax-main aspect-[3/4] h-full w-full object-cover object-center sm:h-[540px] sm:aspect-auto"
                />
              </div>

              <div className="col-span-5 flex min-w-0 flex-col gap-3 sm:gap-4">
                <div className="hero-photo overflow-hidden rounded-2xl bg-surface">
                  <img
                    src="/images/light-studio-interior.jpg"
                    alt="Sunlit Mercer Street loft interior"
                    className="hero-parallax-side aspect-[4/3] w-full object-cover sm:h-[212px] sm:aspect-auto"
                  />
                </div>

                <div className="hero-photo relative flex-1 overflow-hidden rounded-2xl bg-surface">
                  <img
                    src="/images/look-fade.jpg"
                    alt="Crisp textured crop and skin fade"
                    className="aspect-[4/5] h-full w-full object-cover object-center sm:min-h-[168px] sm:aspect-auto"
                  />
                  {/* Floating card shown over photo on sm+ only so mobile never squishes */}
                  <button
                    type="button"
                    onClick={() => firstBarber && onQuickBookBarber(firstBarber.id)}
                    className="group absolute inset-x-3 bottom-3 hidden items-center justify-between gap-2 rounded-xl bg-white/95 p-3.5 text-left shadow-lg backdrop-blur-sm transition-transform hover:scale-[1.02] active:scale-[0.97] cursor-pointer sm:flex"
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-amber-warm">
                        <Clock className="h-3 w-3 shrink-0" />
                        Next open
                      </p>
                      <p className="tabular-nums-clean truncate text-[13px] font-semibold text-ink">
                        {firstBarber
                          ? `${firstBarber.nextSlot} · ${firstBarber.name.split(' ')[0]}`
                          : 'Book online'}
                      </p>
                    </div>
                    <span className="btn-jelly-dark flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Clean full-width mobile shortcut card below collage */}
            <button
              type="button"
              onClick={() => firstBarber && onQuickBookBarber(firstBarber.id)}
              className="mt-3 flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3.5 text-left active:scale-[0.99] transition-transform cursor-pointer sm:hidden"
            >
              <div className="min-w-0">
                <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-amber-warm">
                  <Clock className="h-3 w-3 shrink-0" />
                  Next open chair
                </p>
                <p className="tabular-nums-clean truncate text-[13px] font-semibold text-ink">
                  {firstBarber
                    ? `${firstBarber.nextSlot} · ${firstBarber.name.split(' ')[0]}`
                    : 'Book online'}
                </p>
              </div>
              <span className="btn-jelly-dark flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

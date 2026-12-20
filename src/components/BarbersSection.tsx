import { useEffect, useRef } from 'react';
import { ArrowUpRight, Star } from 'lucide-react';
import { gsap, prefersReducedMotion } from '../lib/motion';
import type { Barber } from '../types';
import { MagneticWrap, SplitText, updatePointerSheen } from './MotionEffects';

interface BarbersSectionProps {
  barbers: Barber[];
  onBookBarber: (barberId: string) => void;
}

export function BarbersSection({ barbers, onBookBarber }: BarbersSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.barbers-title-word', {
        yPercent: 110,
        opacity: 0,
        duration: 0.7,
        stagger: 0.05,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 80%',
          once: true,
        },
      });

      gsap.from('.barber-card', {
        y: 28,
        opacity: 0,
        duration: 0.75,
        stagger: 0.09,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.barbers-grid',
          start: 'top 82%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section id="barbers" ref={sectionRef} className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
              <SplitText text="Meet the barbers" wordClassName="barbers-title-word" />
            </h2>
            <p className="mt-2 text-[15px] text-ink-soft">
              Four independent specialists. Book directly by name or pick first available.
            </p>
          </div>
          <p className="text-[12px] text-ink-muted sm:hidden">Swipe to view all →</p>
        </div>

        <div className="barbers-grid no-scrollbar -mx-4 mt-9 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {barbers.map((barber) => (
            <article
              key={barber.id}
              onPointerMove={updatePointerSheen}
              className="barber-card spot-card group flex w-[80vw] max-w-[296px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-line bg-white sm:w-auto sm:max-w-none"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-surface-alt">
                <img
                  src={barber.image}
                  alt={barber.name}
                  className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  loading="lazy"
                />
                <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-1 text-[12px] font-semibold text-ink shadow-xs backdrop-blur-xs">
                  <Star className="h-3 w-3 fill-amber-warm text-amber-warm" />
                  <span className="tabular-nums-clean">{barber.rating.toFixed(1)}</span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-[18px] font-semibold text-ink">
                      {barber.name}
                    </h3>
                    <span className="tabular-nums-clean text-[11px] font-medium text-ink-muted">
                      {barber.experienceYears} yrs
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] font-medium text-amber-warm">
                    {barber.specialty}
                  </p>
                  <p className="mt-2.5 text-[13px] leading-relaxed text-ink-soft">
                    {barber.bio}
                  </p>
                </div>

                <div className="mt-5 space-y-3 border-t border-line pt-4">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-ink-muted">Next open</span>
                    <span className="tabular-nums-clean font-medium text-ink">
                      {barber.nextSlot}
                    </span>
                  </div>
                  <MagneticWrap strength={0.16} className="w-full">
                    <button
                      type="button"
                      onClick={() => onBookBarber(barber.id)}
                      className="btn-jelly-dark flex h-10 w-full items-center justify-center gap-1.5 rounded-full text-[13px] font-medium cursor-pointer"
                    >
                      Book {barber.name.split(' ')[0]}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </MagneticWrap>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

import { useEffect, useRef } from 'react';
import { ArrowUpRight, CalendarClock, Star } from 'lucide-react';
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
        duration: 0.72,
        stagger: 0.05,
        ease: 'power4.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 82%',
          once: true,
        },
      });

      gsap.from('.barber-card', {
        y: 26,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.barbers-grid',
          start: 'top 84%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="barbers"
      ref={sectionRef}
      className="w-full overflow-x-clip bg-white py-14 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
              <SplitText text="Meet the barbers" wordClassName="barbers-title-word" />
            </h2>
            <p className="mt-2 max-w-lg text-[14px] text-ink-soft sm:text-[15px]">
              Four specialists dedicated to clean structure, fades, and sharp finishing. Pick
              whoever fits your style.
            </p>
          </div>
        </div>

        {/* Zero-gap responsive layout: clean horizontal profile cards on mobile, elevated portrait cards on sm+/lg */}
        <div className="barbers-grid mt-8 grid grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {barbers.map((barber) => (
            <article
              key={barber.id}
              onPointerMove={updatePointerSheen}
              className="barber-card spot-card group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all duration-300 hover:border-line-strong hover:shadow-md"
            >
              {/* MOBILE LAYOUT (< sm): Sleek zero-bleed horizontal card */}
              <div className="flex gap-3.5 p-3.5 sm:hidden">
                <div className="relative h-32 w-24 shrink-0 overflow-hidden rounded-xl bg-surface-alt">
                  <img
                    src={barber.image}
                    alt={barber.name}
                    className="h-full w-full object-cover object-top"
                    loading="lazy"
                  />
                  <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full bg-white/92 px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                    <Star className="h-2.5 w-2.5 fill-amber-warm text-amber-warm" />
                    {barber.rating.toFixed(1)}
                  </span>
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display truncate text-[16px] font-semibold text-ink">
                        {barber.name}
                      </h3>
                      <span className="tabular-nums-clean shrink-0 text-[11px] text-ink-muted">
                        {barber.experienceYears}y
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[12px] font-medium text-amber-warm">
                      {barber.specialty}
                    </p>
                    <p className="mt-1.5 line-clamp-2 text-[12px] leading-snug text-ink-soft">
                      {barber.bio}
                    </p>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {barber.tags.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-medium text-ink-soft"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-line bg-surface/65 px-3.5 py-2.5 sm:hidden">
                <span className="tabular-nums-clean inline-flex min-w-0 items-center gap-1.5 truncate text-[11px] font-medium text-ink-soft">
                  <CalendarClock className="h-3.5 w-3.5 shrink-0 text-amber-warm" />
                  <span className="truncate">{barber.nextSlot}</span>
                </span>
                <button
                  type="button"
                  onClick={() => onBookBarber(barber.id)}
                  className="btn-jelly-dark inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-4 text-[12px] font-medium cursor-pointer"
                >
                  Book
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* TABLET & DESKTOP LAYOUT (sm+): Elevated full-bleed portrait card */}
              <div className="relative hidden aspect-[3/4] w-full overflow-hidden bg-surface-alt sm:block">
                <img
                  src={barber.image}
                  alt={barber.name}
                  className="h-full w-full object-cover object-top transition-transform duration-600 ease-out group-hover:scale-[1.05]"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/15 to-transparent" />

                <div className="absolute left-3.5 top-3.5 inline-flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-1 text-[12px] font-semibold text-ink shadow-xs backdrop-blur-xs">
                  <Star className="h-3 w-3 fill-amber-warm text-amber-warm" />
                  <span className="tabular-nums-clean">{barber.rating.toFixed(1)}</span>
                </div>

                <div className="absolute inset-x-4 bottom-4 text-white">
                  <p className="tabular-nums-clean text-[11px] font-medium text-white/75">
                    {barber.role} · {barber.experienceYears} yrs
                  </p>
                  <h3 className="font-display mt-0.5 text-[20px] font-semibold leading-tight">
                    {barber.name}
                  </h3>
                  <p className="mt-0.5 text-[12px] font-medium text-[#F0C692]">
                    {barber.specialty}
                  </p>
                </div>
              </div>

              <div className="hidden flex-1 flex-col justify-between p-5 sm:flex">
                <div>
                  <p className="text-[13px] leading-relaxed text-ink-soft">{barber.bio}</p>
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {barber.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink-soft"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 space-y-3 border-t border-line pt-4">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="inline-flex items-center gap-1 text-ink-muted">
                      <CalendarClock className="h-3.5 w-3.5 text-amber-warm" />
                      Next open
                    </span>
                    <span className="tabular-nums-clean font-semibold text-ink">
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

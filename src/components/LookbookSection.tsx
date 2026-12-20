import { useEffect, useRef, useState } from 'react';
import { animate, stagger } from 'animejs';
import { ArrowRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { gsap, prefersReducedMotion } from '../lib/motion';
import type { Barber, LookbookItem, ServiceItem } from '../types';
import { MagneticWrap, SplitText } from './MotionEffects';

interface LookbookSectionProps {
  lookbook: LookbookItem[];
  barbers: Barber[];
  services: ServiceItem[];
  onBookLook: (serviceId: string, barberId: string) => void;
}

const FILTERS: ('All' | LookbookItem['category'])[] = [
  'All',
  'Fade',
  'Scissor',
  'Beard',
  'Architectural',
];

export function LookbookSection({
  lookbook,
  barbers,
  services,
  onBookLook,
}: LookbookSectionProps) {
  const [filter, setFilter] = useState<'All' | LookbookItem['category']>('All');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const items = filter === 'All' ? lookbook : lookbook.filter((i) => i.category === filter);
  const activeItem = activeIndex !== null ? items[activeIndex] ?? null : null;

  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.lookbook-title-word', {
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

      gsap.utils.toArray<HTMLElement>('.lookbook-parallax-img').forEach((img) => {
        gsap.fromTo(
          img,
          { scale: 1.08, yPercent: -3 },
          {
            scale: 1,
            yPercent: 3,
            ease: 'none',
            scrollTrigger: {
              trigger: img.parentElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          },
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [filter]);

  useEffect(() => {
    if (prefersReducedMotion() || !gridRef.current) return;
    const cards = gridRef.current.querySelectorAll('.lookbook-tile');
    animate(cards, {
      y: [18, 0],
      opacity: [0, 1],
      scale: [0.97, 1],
      delay: stagger(65),
      duration: 480,
      ease: 'outCubic',
    });
  }, [filter]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % items.length));
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev === null ? null : (prev - 1 + items.length) % items.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, items.length]);

  const activeBarber = activeItem
    ? barbers.find((b) => b.id === activeItem.barberId)
    : undefined;
  const activeService = activeItem
    ? services.find((s) => s.id === activeItem.serviceId)
    : undefined;

  return (
    <section id="lookbook" ref={sectionRef} className="bg-surface py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
              <SplitText text="Lookbook" wordClassName="lookbook-title-word" />
            </h2>
            <p className="mt-2 text-[15px] text-ink-soft">
              Recent work from the chair. Tap any look to book the exact cut.
            </p>
          </div>

          <div className="no-scrollbar flex w-full max-w-full gap-2 overflow-x-auto pb-1.5 sm:w-auto" role="tablist">
            {FILTERS.map((f) => {
              const active = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setFilter(f);
                    setActiveIndex(null);
                  }}
                  className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-medium cursor-pointer ${
                    active ? 'jelly-tab-active' : 'jelly-tab-idle'
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </div>
        </div>

        <div ref={gridRef} className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
          {items.map((item, idx) => {
            const barber = barbers.find((b) => b.id === item.barberId);
            const colSpan =
              items.length === 4
                ? idx === 0 || idx === 3
                  ? 'lg:col-span-7'
                  : 'lg:col-span-5'
                : 'lg:col-span-6';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`lookbook-tile group relative overflow-hidden rounded-2xl bg-ink text-left cursor-pointer ${colSpan}`}
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="lookbook-parallax-img aspect-[4/3] w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04] lg:h-[360px] lg:aspect-auto"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/78 via-black/15 to-transparent" />

                <span className="absolute left-4 top-4 rounded-full bg-white/92 px-3 py-1 text-[11px] font-semibold text-ink backdrop-blur-xs">
                  {item.category}
                </span>

                <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 text-white">
                  <div>
                    <h3 className="font-display text-xl font-semibold">{item.title}</h3>
                    <p className="mt-0.5 text-[13px] text-white/80">
                      {barber?.name} · {item.finishProduct}
                    </p>
                  </div>
                  <span className="btn-jelly-light flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:translate-x-0.5">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {activeItem && activeIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs sm:p-6"
          onClick={() => setActiveIndex(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-gentle-in relative grid w-full max-w-4xl overflow-hidden rounded-2xl bg-white md:grid-cols-12"
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              aria-label="Close lookbook viewer"
              className="btn-jelly-light absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative bg-ink md:col-span-7">
              <img
                src={activeItem.image}
                alt={activeItem.title}
                className="aspect-[4/3] h-full w-full object-cover"
              />
              {items.length > 1 && (
                <div className="absolute bottom-4 left-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((activeIndex - 1 + items.length) % items.length)
                    }
                    aria-label="Previous look"
                    className="btn-jelly-light flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((activeIndex + 1) % items.length)}
                    aria-label="Next look"
                    className="btn-jelly-light flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-5">
              <div>
                <span className="inline-block rounded-full bg-amber-soft px-3 py-1 text-[11px] font-semibold text-amber-warm">
                  {activeItem.category}
                </span>
                <h3 className="font-display mt-3 text-2xl font-semibold text-ink">
                  {activeItem.title}
                </h3>
                <p className="mt-3 text-[14px] leading-relaxed text-ink-soft">
                  {activeItem.notes}
                </p>

                <dl className="mt-6 space-y-2.5 border-t border-line pt-4 text-[13px]">
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-muted">Barber</dt>
                    <dd className="font-medium text-ink">{activeBarber?.name}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-muted">Service</dt>
                    <dd className="font-medium text-ink">{activeService?.name}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-muted">Finished with</dt>
                    <dd className="font-medium text-ink">{activeItem.finishProduct}</dd>
                  </div>
                </dl>
              </div>

              <MagneticWrap strength={0.16} className="mt-8 w-full">
                <button
                  type="button"
                  onClick={() => {
                    onBookLook(activeItem.serviceId, activeItem.barberId);
                    setActiveIndex(null);
                  }}
                  className="btn-jelly-dark flex h-12 w-full items-center justify-center gap-2 rounded-full text-[14px] font-medium cursor-pointer"
                >
                  Book this style
                  <ArrowRight className="h-4 w-4" />
                </button>
              </MagneticWrap>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

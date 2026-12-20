import { useEffect, useRef } from 'react';
import { animate, stagger } from 'animejs';
import { ArrowRight, Check, Clock, Plus } from 'lucide-react';
import { gsap, prefersReducedMotion } from '../lib/motion';
import type { AddonItem, ServiceCategory, ServiceItem } from '../types';
import { formatDuration } from '../utils/booking';
import { AnimatedNumber, MagneticWrap, SplitText, updatePointerSheen } from './MotionEffects';

interface ServicesSectionProps {
  services: ServiceItem[];
  addons: AddonItem[];
  activeCategory: 'All' | ServiceCategory;
  onChangeCategory: (cat: 'All' | ServiceCategory) => void;
  selectedServiceId: string | null;
  selectedAddonIds: string[];
  onPickService: (serviceId: string) => void;
  onToggleAddon: (addonId: string) => void;
  onProceedToSchedule: () => void;
}

const CATEGORIES: ('All' | ServiceCategory)[] = [
  'All',
  'Haircuts',
  'Beard & Shave',
  'Rituals',
  'Packages',
];

export function ServicesSection({
  services,
  addons,
  activeCategory,
  onChangeCategory,
  selectedServiceId,
  selectedAddonIds,
  onPickService,
  onToggleAddon,
  onProceedToSchedule,
}: ServicesSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const filtered =
    activeCategory === 'All'
      ? services
      : services.filter((s) => s.category === activeCategory);

  const chosenService = services.find((s) => s.id === selectedServiceId) ?? null;
  const chosenAddons = addons.filter((a) => selectedAddonIds.includes(a.id));
  const total =
    (chosenService?.price ?? 0) + chosenAddons.reduce((sum, a) => sum + a.price, 0);
  const duration =
    (chosenService?.durationMin ?? 0) +
    chosenAddons.reduce((sum, a) => sum + a.durationMin, 0);

  // GSAP ScrollTrigger reveal for heading
  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.services-title-word', {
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

      gsap.from('.services-summary-card', {
        y: 26,
        opacity: 0,
        duration: 0.75,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 76%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  // Anime.js staggered spring ripple whenever category filter changes
  useEffect(() => {
    if (prefersReducedMotion() || !listRef.current) return;
    const cards = listRef.current.querySelectorAll('.service-card-item');
    animate(cards, {
      y: [14, 0],
      opacity: [0, 1],
      scale: [0.985, 1],
      delay: stagger(38),
      duration: 420,
      ease: 'outCubic',
    });
  }, [activeCategory]);

  return (
    <section id="services" ref={sectionRef} className="bg-surface py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
              <SplitText text="Services & pricing" wordClassName="services-title-word" />
            </h2>
            <p className="mt-2 text-[15px] text-ink-soft">
              Choose a service and any extras to build your visit.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter services"
            className="no-scrollbar flex w-full max-w-full gap-2 overflow-x-auto pb-1.5 sm:w-auto"
          >
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => onChangeCategory(category)}
                  className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-medium cursor-pointer ${
                    active ? 'jelly-tab-active' : 'jelly-tab-idle'
                  }`}
                >
                  {category === 'Rituals' ? 'Care' : category === 'Packages' ? 'Combos' : category}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-9 grid gap-7 lg:grid-cols-12 lg:items-start lg:gap-8">
          <div ref={listRef} className="space-y-3 lg:col-span-8">
            {filtered.map((service) => {
              const selected = selectedServiceId === service.id;
              return (
                <button
                  key={service.id}
                  type="button"
                  onPointerMove={updatePointerSheen}
                  onClick={() => onPickService(service.id)}
                  className={`service-card-item spot-card group flex w-full flex-col justify-between gap-4 rounded-2xl border p-5 text-left transition-all sm:flex-row sm:items-center cursor-pointer ${
                    selected
                      ? 'border-ink bg-white shadow-sm'
                      : 'border-line bg-white hover:border-line-strong'
                  }`}
                >
                  <div className="max-w-xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-[17px] font-semibold text-ink">
                        {service.name}
                      </h3>
                      <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink-soft">
                        {service.category === 'Rituals'
                          ? 'Care'
                          : service.category === 'Packages'
                            ? 'Combo'
                            : service.category}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
                      {service.description}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[12px] text-ink-muted">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDuration(service.durationMin)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <span className="font-display tabular-nums-clean text-xl font-semibold text-ink">
                      ₹{service.price.toLocaleString('en-IN')}
                    </span>
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
                        selected
                          ? 'btn-jelly-dark border-transparent'
                          : 'border-line bg-white text-ink-muted group-hover:border-ink group-hover:text-ink'
                      }`}
                    >
                      {selected ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </span>
                  </div>
                </button>
              );
            })}

            <div className="pt-6">
              <p className="text-[13px] font-semibold text-ink">Add-ons</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {addons.map((addon) => {
                  const active = selectedAddonIds.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onPointerMove={updatePointerSheen}
                      onClick={() => onToggleAddon(addon.id)}
                      className={`spot-card flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-ink bg-white shadow-xs'
                          : 'border-line bg-white/80 hover:border-line-strong hover:bg-white'
                      }`}
                    >
                      <div>
                        <p className="text-[13px] font-medium text-ink">{addon.name}</p>
                        <p className="tabular-nums-clean text-[12px] text-ink-muted">
                          +₹{addon.price.toLocaleString('en-IN')} · {addon.durationMin}m
                        </p>
                      </div>
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all ${
                          active
                            ? 'border-ink bg-ink text-white'
                            : 'border-line text-ink-muted'
                        }`}
                      >
                        {active ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <aside className="services-summary-card rounded-2xl border border-line bg-white p-6 lg:sticky lg:top-24 lg:col-span-4">
            <p className="font-display text-[17px] font-semibold text-ink">Your visit</p>
            <p className="mt-1 text-[12px] text-ink-muted">
              No card required today. Pay in studio.
            </p>

            <div className="mt-5 space-y-3 border-t border-line pt-5 text-[14px]">
              {chosenService ? (
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-ink">{chosenService.name}</p>
                    <p className="text-[12px] text-ink-muted">
                      {formatDuration(chosenService.durationMin)}
                    </p>
                  </div>
                  <span className="tabular-nums-clean font-medium text-ink">
                    ₹{chosenService.price.toLocaleString('en-IN')}
                  </span>
                </div>
              ) : (
                <p className="text-[13px] text-ink-muted">Select a service on the left.</p>
              )}

              {chosenAddons.map((addon) => (
                <div
                  key={addon.id}
                  className="flex items-start justify-between gap-3 text-[13px] text-ink-soft"
                >
                  <span>{addon.name}</span>
                  <span className="tabular-nums-clean">+₹{addon.price.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>

            <div className="mt-5 border-t border-line pt-4">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] text-ink-soft">Estimated total</span>
                <AnimatedNumber
                  value={total}
                  prefix="₹"
                  className="font-display text-2xl font-semibold text-ink"
                  duration={420}
                />
              </div>
              <p className="tabular-nums-clean mt-0.5 text-right text-[12px] text-ink-muted">
                <AnimatedNumber value={duration} suffix=" min" duration={420} /> total
              </p>
            </div>

            <MagneticWrap strength={0.18} className="mt-6 w-full">
              <button
                type="button"
                disabled={!chosenService}
                onClick={onProceedToSchedule}
                className="btn-jelly-dark flex h-12 w-full items-center justify-center gap-2 rounded-full text-[14px] font-medium cursor-pointer"
              >
                Choose date &amp; time
                <ArrowRight className="h-4 w-4" />
              </button>
            </MagneticWrap>
          </aside>
        </div>
      </div>
    </section>
  );
}

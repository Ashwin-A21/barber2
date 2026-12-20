import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Copy, ExternalLink, MapPin, Star } from 'lucide-react';
import { gsap, prefersReducedMotion } from '../lib/motion';
import type { ReviewItem, StudioInfo } from '../types';
import { isStudioOpenNow } from '../utils/booking';
import { AnimatedNumber, MagneticWrap, SplitText, updatePointerSheen } from './MotionEffects';

interface ReviewsAndFooterProps {
  info: StudioInfo;
  reviews: ReviewItem[];
  onOpenBookingModal: () => void;
  onOpenAdmin: () => void;
}

export function ReviewsAndFooter({
  info,
  reviews,
  onOpenBookingModal,
  onOpenAdmin,
}: ReviewsAndFooterProps) {
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const reviewsRef = useRef<HTMLElement | null>(null);
  const visitRef = useRef<HTMLElement | null>(null);
  const todayIdx = new Date().getDay();
  const studioStatus = isStudioOpenNow(info);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      if (reviewsRef.current) {
        gsap.from('.reviews-title-word', {
          yPercent: 110,
          opacity: 0,
          duration: 0.7,
          stagger: 0.05,
          ease: 'power3.out',
          scrollTrigger: { trigger: reviewsRef.current, start: 'top 80%', once: true },
        });
        gsap.from('.review-card', {
          y: 26,
          opacity: 0,
          duration: 0.7,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.reviews-grid', start: 'top 82%', once: true },
        });
      }

      if (visitRef.current) {
        gsap.to('.visit-banner-bg', {
          yPercent: 10,
          scale: 1.06,
          ease: 'none',
          scrollTrigger: {
            trigger: visitRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    });
    return () => ctx.revert();
  }, []);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(`${info.address}, ${info.city}`);
      setCopiedAddress(true);
      setTimeout(() => setCopiedAddress(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <>
      <section ref={reviewsRef} className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
              <SplitText text="Loved by regulars" wordClassName="reviews-title-word" />
            </h2>
            <p className="inline-flex items-center gap-1.5 text-[14px] text-ink-soft">
              <Star className="h-4 w-4 fill-amber-warm text-amber-warm" />
              <AnimatedNumber
                value={info.rating}
                decimals={1}
                className="font-semibold text-ink"
              />
              average across <AnimatedNumber value={info.reviewCount} /> reviews
            </p>
          </div>

          <div className="reviews-grid mt-9 grid gap-5 md:grid-cols-3">
            {reviews.map((review) => (
              <blockquote
                key={review.id}
                onPointerMove={updatePointerSheen}
                className="review-card spot-card flex flex-col justify-between rounded-2xl border border-line bg-surface p-6"
              >
                <div>
                  <div className="flex gap-0.5">
                    {Array.from({ length: review.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-amber-warm text-amber-warm" />
                    ))}
                  </div>
                  <p className="mt-4 text-[15px] leading-[1.6] text-ink">“{review.quote}”</p>
                </div>
                <footer className="mt-6 border-t border-line pt-4 text-[13px]">
                  <p className="font-semibold text-ink">{review.author}</p>
                  <p className="mt-0.5 text-[12px] text-ink-muted">
                    {review.service} · {review.barberName}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      <section id="visit" ref={visitRef} className="bg-white pb-16 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-ink text-white">
            <img
              src="/images/light-studio-interior.jpg"
              alt="Interior of barber on Mercer Street"
              className="visit-banner-bg absolute inset-0 h-full w-full object-cover opacity-35"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/72 to-black/60" />

            <div className="relative z-10 grid gap-10 p-6 sm:p-12 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6">
                <p className="inline-flex items-center gap-1.5 text-[12px] font-medium text-white/80">
                  <MapPin className="h-3.5 w-3.5" />
                  SoHo Flagship Studio
                </p>
                <h2 className="font-display mt-3 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
                  {info.address}
                </h2>
                <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/80">
                  Buzz suite #2B on arrival and take the elevator upstairs. Two minutes south of
                  Prince Street station ({info.subway}).
                </p>

                <div className="mt-7 flex flex-wrap gap-3">
                  <MagneticWrap strength={0.18}>
                    <button
                      type="button"
                      onClick={onOpenBookingModal}
                      className="btn-jelly-light inline-flex h-11 items-center gap-2 rounded-full px-6 text-[13px] font-semibold cursor-pointer"
                    >
                      Reserve a chair
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </MagneticWrap>
                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="btn-jelly-glass inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-[13px] font-medium cursor-pointer"
                  >
                    {copiedAddress ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy address
                      </>
                    )}
                  </button>
                  <a
                    href="https://maps.google.com/?q=418+Mercer+Street+New+York+NY"
                    target="_blank"
                    rel="noreferrer"
                    className="btn-jelly-glass inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-[13px] font-medium"
                  >
                    Directions
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              <div className="rounded-2xl border border-white/15 bg-black/45 p-5 backdrop-blur-md sm:p-6 lg:col-span-6">
                <div className="flex items-center justify-between border-b border-white/15 pb-3 text-[13px]">
                  <span className="font-semibold text-white">Opening hours</span>
                  <span className="text-white/80">{studioStatus.label}</span>
                </div>
                <ul className="mt-2 divide-y divide-white/10 text-[13px]">
                  {info.hours.map((h) => {
                    const isToday = h.dayIndex === todayIdx;
                    return (
                      <li
                        key={h.day}
                        className={`flex items-center justify-between py-2.5 ${
                          isToday ? 'font-semibold text-white' : 'text-white/70'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {h.day}
                          {isToday && (
                            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-ink">
                              Today
                            </span>
                          )}
                        </span>
                        <span className="tabular-nums-clean">{h.display}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-line bg-surface py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div>
              <p className="font-display text-2xl font-bold lowercase tracking-[-0.04em] text-ink">
                {info.name}
              </p>
              <p className="mt-1.5 text-[13px] text-ink-soft">
                {info.phone} · {info.email}
              </p>
              <div className="mt-4 flex flex-wrap gap-5 text-[13px] text-ink-muted">
                <a href="#services" className="hover:text-ink">Services</a>
                <a href="#barbers" className="hover:text-ink">Barbers</a>
                <a href="#lookbook" className="hover:text-ink">Lookbook</a>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="hover:text-ink cursor-pointer"
                >
                  Admin
                </button>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-ink"
                >
                  {info.instagram}
                </a>
              </div>
            </div>

            <div className="w-full max-w-xs">
              <p className="text-[13px] font-medium text-ink">Weekend openings</p>
              <p className="mt-0.5 text-[12px] text-ink-muted">
                Get a note when last-minute chairs open up.
              </p>
              {subscribed ? (
                <p className="mt-3 text-[13px] font-medium text-ok">
                  Thanks — you’re on the list.
                </p>
              ) : (
                <form onSubmit={handleSubscribe} className="mt-3 flex gap-2">
                  <label htmlFor="newsletter-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="newsletter-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-10 flex-1 rounded-full border border-line bg-white px-4 text-[13px] text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="btn-jelly-dark h-10 shrink-0 rounded-full px-5 text-[13px] font-medium cursor-pointer"
                  >
                    Join
                  </button>
                </form>
              )}
            </div>
          </div>

          <p className="mt-8 border-t border-line pt-6 text-[12px] text-ink-muted">
            © {new Date().getFullYear()} {info.name} · {info.address}, {info.city}
          </p>
        </div>
      </footer>
    </>
  );
}

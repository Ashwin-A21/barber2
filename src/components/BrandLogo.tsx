import { useRef } from 'react';
import { animate, createSpring } from 'animejs';
import { prefersReducedMotion } from '../lib/motion';

interface BrandLogoProps {
  name?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showSub?: boolean;
}

export function BrandLogo({
  name = 'barber',
  size = 'md',
  className = '',
  showSub = false,
}: BrandLogoProps) {
  const markRef = useRef<HTMLSpanElement | null>(null);

  const handleEnter = () => {
    if (prefersReducedMotion() || !markRef.current) return;
    animate(markRef.current, {
      rotate: [0, -14, 0],
      scale: [1, 1.08, 1],
      ease: createSpring({ stiffness: 320, damping: 14, mass: 0.7 }),
    });
  };

  const iconBox =
    size === 'sm' ? 'h-7 w-7 rounded-lg' : size === 'lg' ? 'h-10 w-10 rounded-xl' : 'h-8.5 w-8.5 rounded-[10px]';
  const iconSvg = size === 'sm' ? 14 : size === 'lg' ? 20 : 17;
  const wordSize =
    size === 'sm'
      ? 'text-[16px] tracking-[0.16em]'
      : size === 'lg'
        ? 'text-[24px] tracking-[0.18em]'
        : 'text-[19px] tracking-[0.18em]';

  return (
    <span
      onMouseEnter={handleEnter}
      className={`group inline-flex items-center gap-2.5 select-none ${className}`}
    >
      {/* Glossy obsidian jelly monogram mark with minimalist precision blade/shear geometry */}
      <span
        ref={markRef}
        className={`relative flex shrink-0 items-center justify-center bg-gradient-to-b from-[#2B2B31] to-[#101013] text-white shadow-[inset_0_1.5px_0_rgba(255,255,255,0.28),0_6px_14px_-4px_rgba(17,17,19,0.4)] will-change-transform ${iconBox}`}
      >
        <svg
          width={iconSvg}
          height={iconSvg}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          {/* Minimalist crossed precision shears / barber pole diamond */}
          <path
            d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="6.2" cy="17.8" r="2.1" stroke="#D9A36A" strokeWidth="1.8" />
          <circle cx="17.8" cy="17.8" r="2.1" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="1.25" fill="#D9A36A" />
        </svg>
      </span>

      <span className="flex flex-col leading-none">
        <span
          className={`font-brand font-semibold uppercase text-ink ${wordSize}`}
        >
          {name}
        </span>
        {showSub && (
          <span className="mt-1 hidden text-[9px] font-medium uppercase tracking-[0.26em] text-ink-muted sm:block">
            Grooming Studio
          </span>
        )}
      </span>
    </span>
  );
}

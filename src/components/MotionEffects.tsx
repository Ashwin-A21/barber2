import { useEffect, useRef, useState } from 'react';
import { animate, createSpring } from 'animejs';
import { prefersReducedMotion } from '../lib/motion';

interface SplitTextProps {
  text: string;
  className?: string;
  wordClassName?: string;
}

export function SplitText({ text, className = '', wordClassName = '' }: SplitTextProps) {
  const words = text.split(' ');
  return (
    <span className={className}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden align-top pb-[0.06em] -mb-[0.06em]"
        >
          <span className={`split-word inline-block will-change-transform ${wordClassName}`}>
            {word}
            {idx < words.length - 1 ? '\u00A0' : ''}
          </span>
        </span>
      ))}
    </span>
  );
}

interface MagneticWrapProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

export function MagneticWrap({
  children,
  className = '',
  strength = 0.24,
}: MagneticWrapProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    animate(el, {
      x: dx,
      y: dy,
      duration: 240,
      ease: 'outQuad',
    });
  };

  const handleLeave = () => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    animate(el, {
      x: 0,
      y: 0,
      ease: createSpring({ stiffness: 260, damping: 16, mass: 0.7 }),
    });
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`inline-block will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  duration?: number;
}

export function AnimatedNumber({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  className = '',
  duration = 520,
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState<number>(value);
  const currentRef = useRef<{ val: number }>({ val: value });

  useEffect(() => {
    if (prefersReducedMotion()) {
      currentRef.current.val = value;
      setDisplay(value);
      return;
    }

    const anim = animate(currentRef.current, {
      val: value,
      duration,
      ease: 'outExpo',
      onUpdate: () => {
        setDisplay(currentRef.current.val);
      },
    });

    return () => {
      anim.pause();
    };
  }, [value, duration]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString('en-IN');

  return (
    <span className={`tabular-nums-clean ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export function updatePointerSheen(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return;
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  el.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

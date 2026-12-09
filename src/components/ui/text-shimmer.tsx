import React, { useMemo, useRef, type JSX } from 'react';
import {
  motion,
  useInView,
  useReducedMotion,
} from 'motion/react';
import { cn } from '@/lib/utils';
import { EASE } from '@/lib/motion'

export type TextShimmerProps = {
  children: string;
  as?: React.ElementType;
  className?: string;
  duration?: number;
  spread?: number;
};

function TextShimmerComponent({
  children,
  as: Component = 'p',
  className,
  duration = 2,
  spread = 2,
}: TextShimmerProps) {
  // Created once per element type: motion.create() in render makes a new
  // component every render, which remounts the text.
  const MotionComponent = useMemo(
    // Typed as a span: the union of every tag's props is too wide for TS, and the
    // ref only feeds IntersectionObserver.
    () => motion.create(Component as keyof JSX.IntrinsicElements) as unknown as typeof motion.span,
    [Component]
  );
  // The shimmer repaints a gradient every frame: run it only while on screen.
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { margin: '100px' });

  // backgroundPosition isn't a transform, so the root <MotionConfig reducedMotion>
  // leaves this loop running. Under reduced motion the text renders static.
  const reduceMotion = useReducedMotion();
  const dynamicSpread = useMemo(() => {
    return children.length * spread;
  }, [children, spread]);

  return (
    <MotionComponent
      className={cn(
        'relative inline-block bg-[length:250%_100%,auto] bg-clip-text',
        'text-transparent [--base-color:#a1a1aa] [--base-gradient-color:#000]',
        '[background-repeat:no-repeat,padding-box] [--bg:linear-gradient(90deg,#0000_calc(50%-var(--spread)),var(--base-gradient-color),#0000_calc(50%+var(--spread)))]',
        'dark:[--base-color:#71717a] dark:[--base-gradient-color:#ffffff] dark:[--bg:linear-gradient(90deg,#0000_calc(50%-var(--spread)),var(--base-gradient-color),#0000_calc(50%+var(--spread)))]',
        className
      )}
      initial={reduceMotion ? false : { backgroundPosition: '100% center' }}
      ref={ref}
      animate={
        reduceMotion
          ? { backgroundPosition: '100% center' }
          : inView
            ? { backgroundPosition: '0% center' }
            : // An explicit rest target stops the loop; `undefined` would leave it running.
              { backgroundPosition: '100% center', transition: { duration: 0 } }
      }
      transition={
        reduceMotion
          ? { duration: 0 }
          : { repeat: Infinity, duration, ease: EASE.linear }
      }
      style={
        {
          '--spread': `${dynamicSpread}px`,
          backgroundImage: `var(--bg), linear-gradient(var(--base-color), var(--base-color))`,
        } as React.CSSProperties
      }
    >
      {children}
    </MotionComponent>
  );
}

export const TextShimmer = React.memo(TextShimmerComponent);

import { useRef } from 'react';
import { cn } from '@/lib/utils';
import {
  motion,
  type Transition,
  useInView,
  useReducedMotion,
} from 'motion/react';
import { EASE } from '@/lib/motion';

export type BorderTrailProps = {
  className?: string;
  size?: number;
  transition?: Transition;
  onAnimationComplete?: () => void;
  style?: React.CSSProperties;
};

export function BorderTrail({
  className,
  size = 60,
  transition,
  onAnimationComplete,
  style,
}: BorderTrailProps) {
  // offsetDistance isn't a transform, so the root <MotionConfig reducedMotion> leaves
  // it looping. The trail is decoration only, so under reduced motion it isn't drawn.
  const reduceMotion = useReducedMotion();
  // Loops only while on screen.
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: '100px' });
  if (reduceMotion) return null;

  const defaultTransition: Transition = {
    repeat: Infinity,
    duration: 5,
    ease: EASE.linear,
  };

  return (
    <div ref={ref} className='pointer-events-none absolute inset-0 rounded-[inherit] border border-transparent [mask-clip:padding-box,border-box] [mask-composite:intersect] [mask-image:linear-gradient(transparent,transparent),linear-gradient(#000,#000)]'>
      <motion.div
        className={cn('absolute aspect-square bg-neutral-500', className)}
        style={{
          width: size,
          offsetPath: `rect(0 auto auto 0 round ${size}px)`,
          ...style,
        }}
        animate={inView ? { offsetDistance: ['0%', '100%'] } : { offsetDistance: '0%', transition: { duration: 0 } }}
        transition={transition || defaultTransition}
        onAnimationComplete={onAnimationComplete}
      />
    </div>
  );
}

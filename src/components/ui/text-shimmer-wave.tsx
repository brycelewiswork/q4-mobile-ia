import { useMemo, useRef, type JSX } from 'react';
import {
  motion,
  useInView,
  useReducedMotion,
  type Transition,
} from 'motion/react';
import { cn } from '@/lib/utils';
import { EASE } from '@/lib/motion'

export type TextShimmerWaveProps = {
  children: string;
  as?: React.ElementType;
  className?: string;
  duration?: number;
  zDistance?: number;
  xDistance?: number;
  yDistance?: number;
  spread?: number;
  scaleDistance?: number;
  rotateYDistance?: number;
  transition?: Transition;
};

export function TextShimmerWave({
  children,
  as: Component = 'p',
  className,
  duration = 1,
  zDistance = 10,
  xDistance = 2,
  yDistance = -2,
  spread = 1,
  scaleDistance = 1.1,
  rotateYDistance = 10,
  transition,
}: TextShimmerWaveProps) {
  // The loop animates `color` as well as transforms; the root <MotionConfig
  // reducedMotion> only strips the transforms, so the color wave would keep cycling.
  const reduceMotion = useReducedMotion();
  // Created once per element type: motion.create() in render makes a new
  // component every render, which remounts the text.
  const MotionComponent = useMemo(
    // Typed as a span: the union of every tag's props is too wide for TS, and the
    // ref only feeds IntersectionObserver.
    () => motion.create(Component as keyof JSX.IntrinsicElements) as unknown as typeof motion.span,
    [Component]
  );
  // Every character repaints its color each frame: run only while on screen.
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { margin: '100px' });
  const looping = !reduceMotion && inView;

  return (
    <MotionComponent
      ref={ref}
      className={cn(
        'relative inline-block [perspective:500px]',
        '[--base-color:#a1a1aa] [--base-gradient-color:#000]',
        'dark:[--base-color:#71717a] dark:[--base-gradient-color:#ffffff]',
        className
      )}
      style={{ color: 'var(--base-color)' }}
    >
      {/* Read the text once, whole — the per-character spans below are presentation. */}
      <span className='sr-only'>{children}</span>
      {children.split('').map((char, i) => {
        const delay = (i * duration * (1 / spread)) / children.length;

        return (
          <motion.span
            key={i}
            aria-hidden='true'
            className={cn(
              'inline-block whitespace-pre [transform-style:preserve-3d]'
            )}
            initial={reduceMotion ? false : {
              translateZ: 0,
              scale: 1,
              rotateY: 0,
              color: 'var(--base-color)',
            }}
            // Off screen, an explicit rest target stops the loop (`undefined` would
            // leave it running).
            animate={!looping ? {
              translateZ: 0,
              translateX: 0,
              translateY: 0,
              scale: 1,
              rotateY: 0,
              color: 'var(--base-color)',
              transition: { duration: 0 },
            } : {
              translateZ: [0, zDistance, 0],
              translateX: [0, xDistance, 0],
              translateY: [0, yDistance, 0],
              scale: [1, scaleDistance, 1],
              rotateY: [0, rotateYDistance, 0],
              color: [
                'var(--base-color)',
                'var(--base-gradient-color)',
                'var(--base-color)',
              ],
            }}
            transition={{
              duration: duration,
              repeat: Infinity,
              repeatDelay: (children.length * 0.05) / spread,
              delay,
              ease: EASE.easeInOut,
              ...transition,
            }}
          >
            {char}
          </motion.span>
        );
      })}
    </MotionComponent>
  );
}

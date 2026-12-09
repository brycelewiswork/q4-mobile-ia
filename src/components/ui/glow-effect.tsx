import { cn } from '@/lib/utils';
import { useRef } from 'react';
import {
  motion,
  type Transition,
  useInView,
  useReducedMotion,
} from 'motion/react';
import { EASE } from '@/lib/motion';

export type GlowEffectProps = {
  className?: string;
  style?: React.CSSProperties;
  colors?: string[];
  mode?:
    | 'rotate'
    | 'pulse'
    | 'breathe'
    | 'colorShift'
    | 'flowHorizontal'
    | 'static';
  blur?:
    | number
    | 'softest'
    | 'soft'
    | 'medium'
    | 'strong'
    | 'stronger'
    | 'strongest'
    | 'none';
  transition?: Transition;
  scale?: number;
  duration?: number;
};

const CENTER = 'translate(-50%, -50%)';

export function GlowEffect({
  className,
  style,
  colors = ['#FF5733', '#33FF57', '#3357FF', '#F1C40F'],
  mode = 'rotate',
  blur = 'medium',
  transition,
  scale = 1,
  duration = 5,
}: GlowEffectProps) {
  // Several modes loop opacity/background, which the root <MotionConfig reducedMotion>
  // doesn't stop. Under reduced motion fall back to the component's own `static` mode.
  const reduceMotion = useReducedMotion();
  // Loops only run while the glow is on screen (IntersectionObserver).
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: '100px' });
  const BASE_TRANSITION = {
    repeat: Infinity,
    duration: duration,
    ease: EASE.linear,
  };

  const animations = {
    pulse: {
      background: colors.map(
        (color) =>
          `radial-gradient(circle at 50% 50%, ${color} 0%, transparent 100%)`
      ),
      scale: [1 * scale, 1.1 * scale, 1 * scale],
      opacity: [0.5, 0.8, 0.5],
      transition: {
        ...(transition ?? {
          ...BASE_TRANSITION,
          repeatType: 'mirror',
        }),
      },
    },
    breathe: {
      background: [
        ...colors.map(
          (color) =>
            `radial-gradient(circle at 50% 50%, ${color} 0%, transparent 100%)`
        ),
      ],
      scale: [1 * scale, 1.05 * scale, 1 * scale],
      transition: {
        ...(transition ?? {
          ...BASE_TRANSITION,
          repeatType: 'mirror',
        }),
      },
    },
    colorShift: {
      background: colors.map((color, index) => {
        const nextColor = colors[(index + 1) % colors.length];
        return `conic-gradient(from 0deg at 50% 50%, ${color} 0%, ${nextColor} 50%, ${color} 100%)`;
      }),
      transition: {
        ...(transition ?? {
          ...BASE_TRANSITION,
          repeatType: 'mirror',
        }),
      },
    },
    flowHorizontal: {
      background: colors.map((color) => {
        const nextColor = colors[(colors.indexOf(color) + 1) % colors.length];
        return `linear-gradient(to right, ${color}, ${nextColor})`;
      }),
      transition: {
        ...(transition ?? {
          ...BASE_TRANSITION,
          repeatType: 'mirror',
        }),
      },
    },
    static: {
      background: `linear-gradient(to right, ${colors.join(', ')})`,
    },
  };

  // Numbers go inline: a class built at runtime (`blur-[${n}px]`) is never generated.
  const blurPresets = {
    softest: 'blur-xs',
    soft: 'blur-sm',
    medium: 'blur-md',
    strong: 'blur-lg',
    stronger: 'blur-xl',
    strongest: 'blur-xl',
    none: 'blur-none',
  };
  const blurClass = typeof blur === 'number' ? undefined : blurPresets[blur];
  const blurStyle = typeof blur === 'number' ? { filter: `blur(${blur}px)` } : undefined;

  // Rotate: the gradient is drawn once on a square big enough to cover the box
  // at any angle, and the square spins with `rotate`, a compositor-only
  // transform. (Animating the conic-gradient's angle repaints it every frame.)
  // The outer box clips it to its own shape before the blur, as before.
  if (mode === 'rotate' && !reduceMotion) {
    return (
      <div
        ref={ref}
        style={{ ...style, containerType: 'size', ...blurStyle, transform: `scale(${scale})` }}
        className={cn(
          'pointer-events-none absolute inset-0 h-full w-full overflow-hidden rounded-[inherit]',
          blurClass,
          className
        )}
      >
        <motion.div
          style={{
            transform: CENTER,
            width: 'calc(100cqw + 100cqh)',
            background: `conic-gradient(from 0deg at 50% 50%, ${colors.join(', ')})`,
          }}
          // The whole `transform` string, not x/y/rotate: Motion hands a full
          // transform to the browser's compositor, but composes independent
          // transforms itself on the main thread.
          animate={
            inView
              ? { transform: [`${CENTER} rotate(0deg)`, `${CENTER} rotate(360deg)`] }
              : { transform: CENTER, transition: { duration: 0 } }
          }
          transition={transition ?? BASE_TRANSITION}
          className='absolute top-1/2 left-1/2 aspect-square'
        />
      </div>
    );
  }

  // Reduced motion shows `static`. Off screen it rests on `static` too: an
  // explicit target stops the loop, where `undefined` would leave it running.
  const animate = reduceMotion
    ? animations.static
    : inView
      ? animations[mode as Exclude<typeof mode, 'rotate'>]
      : { ...animations.static, transition: { duration: 0 } };
  return (
    <motion.div
      ref={ref}
      style={
        {
          ...style,
          ...blurStyle,
          '--scale': scale,
        } as React.CSSProperties
      }
      animate={animate}
      className={cn(
        'pointer-events-none absolute inset-0 h-full w-full',
        'scale-[var(--scale)]',
        blurClass,
        className
      )}
    />
  );
}

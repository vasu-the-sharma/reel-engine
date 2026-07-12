import type { CSSProperties, ReactNode } from 'react';
import { clamp, easeInOutCubic, mulberry32 } from './effects';

/**
 * Shot-to-shot transitions.
 *
 * The film stage renders one shot at a time (MotionFilmStage), so transitions
 * are modeled as per-shot ENTER / EXIT animations driven by the shot's local
 * frame: shot B enters with a wipe/slide/zoom as shot A cuts away. Pure
 * functions of `frame` -> identical in the viewer and the Remotion render.
 */

export type TransitionKind =
  | 'fade'
  | 'slide-left'
  | 'slide-right'
  | 'slide-up'
  | 'slide-down'
  | 'zoom-in'
  | 'zoom-out'
  | 'wipe-left'
  | 'wipe-right'
  | 'iris'
  | 'blur'
  | 'glitch-cut'
  | 'rotate';

export const TRANSITIONS: TransitionKind[] = [
  'fade',
  'slide-left',
  'slide-right',
  'slide-up',
  'slide-down',
  'zoom-in',
  'zoom-out',
  'wipe-left',
  'wipe-right',
  'iris',
  'blur',
  'glitch-cut',
  'rotate',
];

/** Style for a transition at presence `p` (0 = off-stage/hidden, 1 = fully present). */
export const transitionStyle = (kind: TransitionKind, p: number, frame = 0): CSSProperties => {
  const e = easeInOutCubic(p);
  switch (kind) {
    case 'fade':
      return { opacity: e };
    case 'slide-left':
      return { opacity: e, transform: `translateX(${(1 - e) * -900}px)` };
    case 'slide-right':
      return { opacity: e, transform: `translateX(${(1 - e) * 900}px)` };
    case 'slide-up':
      return { opacity: e, transform: `translateY(${(1 - e) * 600}px)` };
    case 'slide-down':
      return { opacity: e, transform: `translateY(${(1 - e) * -600}px)` };
    case 'zoom-in':
      return { opacity: e, transform: `scale(${0.6 + e * 0.4})` };
    case 'zoom-out':
      return { opacity: e, transform: `scale(${1.5 - e * 0.5})` };
    case 'wipe-left':
      return { clipPath: `inset(0 ${(1 - e) * 100}% 0 0)` };
    case 'wipe-right':
      return { clipPath: `inset(0 0 0 ${(1 - e) * 100}%)` };
    case 'iris':
      return { clipPath: `circle(${e * 75}% at 50% 50%)` };
    case 'blur':
      return { opacity: e, filter: `blur(${(1 - e) * 32}px)` };
    case 'rotate':
      return {
        opacity: e,
        transform: `perspective(1600px) rotateY(${(1 - e) * 72}deg)`,
        transformOrigin: 'left center',
      };
    case 'glitch-cut': {
      const rnd = mulberry32(Math.floor(frame) >>> 0);
      const jitter = p > 0.02 && p < 0.98 ? (rnd() * 2 - 1) * 36 * (1 - e) : 0;
      return { opacity: p < 0.04 ? 0 : 1, transform: `translateX(${jitter}px) scale(${1 + (1 - e) * 0.05})` };
    }
    default:
      return { opacity: e };
  }
};

const TransitionBox = ({
  children,
  presence,
  type,
  frame,
  style,
}: {
  children: ReactNode;
  presence: number;
  type: TransitionKind;
  frame: number;
  style?: CSSProperties;
}) => <div style={{ ...transitionStyle(type, presence, frame), ...style }}>{children}</div>;

/** Animate content IN over [start, start+duration]. */
export const ShotEnter = ({
  children,
  frame,
  type = 'fade',
  start = 0,
  duration = 14,
  style,
}: {
  children: ReactNode;
  frame: number;
  type?: TransitionKind;
  start?: number;
  duration?: number;
  style?: CSSProperties;
}) => (
  <TransitionBox
    presence={clamp((frame - start) / Math.max(1, duration))}
    type={type}
    frame={frame}
    style={style}
  >
    {children}
  </TransitionBox>
);

/** Animate content OUT over [start, start+duration]. */
export const ShotExit = ({
  children,
  frame,
  type = 'fade',
  start = 0,
  duration = 14,
  style,
}: {
  children: ReactNode;
  frame: number;
  type?: TransitionKind;
  start?: number;
  duration?: number;
  style?: CSSProperties;
}) => (
  <TransitionBox
    presence={1 - clamp((frame - start) / Math.max(1, duration))}
    type={type}
    frame={frame}
    style={style}
  >
    {children}
  </TransitionBox>
);

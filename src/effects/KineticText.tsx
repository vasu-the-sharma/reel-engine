import type { CSSProperties } from 'react';
import { clamp, easeOutBack, easeOutCubic, mulberry32 } from './effects';

/**
 * Kinetic typography — animates each character (or word) with a staggered
 * entrance. Pure function of `frame` (authored 30fps). Compose with Glow /
 * Chromatic / Shader for crazy titles.
 */

export type KineticPreset = 'rise' | 'fall' | 'scale' | 'flip' | 'wave' | 'jitter' | 'typewriter' | 'blur';

const charStyle = (
  preset: KineticPreset,
  t: number,
  frame: number,
  startFrame: number,
  index: number,
  amplitude: number,
): CSSProperties => {
  const reveal = easeOutCubic(t);
  switch (preset) {
    case 'rise':
      return { opacity: reveal, transform: `translateY(${(1 - reveal) * 0.32}em)` };
    case 'fall':
      return { opacity: reveal, transform: `translateY(${(1 - reveal) * -0.32}em)` };
    case 'scale':
      return { opacity: reveal, transform: `scale(${easeOutBack(t)})` };
    case 'flip':
      return { opacity: reveal, transform: `rotateX(${(1 - t) * 90}deg)` };
    case 'blur':
      return { opacity: reveal, filter: `blur(${(1 - reveal) * 16}px)` };
    case 'typewriter':
      return { opacity: frame >= startFrame ? 1 : 0 };
    case 'jitter': {
      const rnd = mulberry32(((index + 1) * 9301 + 49297) >>> 0);
      const jx = (rnd() * 2 - 1) * 46 * (1 - t);
      const jy = (rnd() * 2 - 1) * 46 * (1 - t);
      return { opacity: reveal, transform: `translate(${jx}px, ${jy}px)` };
    }
    case 'wave': {
      const y = Math.sin(frame / 6 + index * 0.6) * amplitude * clamp(reveal);
      return { opacity: reveal, transform: `translateY(${y}px)` };
    }
    default:
      return { opacity: reveal };
  }
};

export const KineticText = ({
  text,
  frame,
  start = 0,
  stagger = 2,
  charDuration = 10,
  preset = 'rise',
  unit = 'char',
  amplitude = 18,
  className,
  style,
}: {
  text: string;
  frame: number;
  start?: number;
  stagger?: number;
  charDuration?: number;
  preset?: KineticPreset;
  unit?: 'char' | 'word';
  amplitude?: number;
  className?: string;
  style?: CSSProperties;
}) => {
  const tokens = unit === 'word' ? text.split(/(\s+)/) : Array.from(text);

  return (
    <span
      className={className}
      aria-label={text}
      style={{
        display: 'inline-block',
        whiteSpace: 'pre-wrap',
        perspective: preset === 'flip' ? 1000 : undefined,
        ...style,
      }}
    >
      {tokens.map((token, index) => {
        if (token.trim() === '') return <span key={index}>{token}</span>;
        const tokenStart = start + index * stagger;
        const t = clamp((frame - tokenStart) / Math.max(1, charDuration));
        return (
          <span
            key={index}
            aria-hidden
            style={{ display: 'inline-block', ...charStyle(preset, t, frame, tokenStart, index, amplitude) }}
          >
            {token}
          </span>
        );
      })}
    </span>
  );
};

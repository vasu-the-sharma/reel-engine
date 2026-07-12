import type { CSSProperties, ReactNode } from 'react';

/**
 * Composable motion-graphics effects.
 *
 * Every effect is a PURE function of `frame` (authored 30fps frames, the same
 * units scenes receive in MotionShotCapture). No CSS animations/transitions and
 * no Date.now()/Math.random() at render time, so the result is identical when
 * scrubbed in the viewer and when rendered headlessly by Remotion. Stack them
 * freely: <Glow><Chromatic frame><Glitch frame>...</Glitch></Chromatic></Glow>.
 */

// ---------------------------------------------------------------------------
// math + determinism helpers
// ---------------------------------------------------------------------------

export const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * clamp(t);
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInCubic = (t: number) => Math.pow(clamp(t), 3);
export const easeInOutCubic = (t: number) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const easeOutBack = (t: number) => {
  const x = clamp(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/** Deterministic seeded PRNG. Same seed -> same stream, so visuals never jitter between renders. */
export const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * Synthetic beat envelope (0..1) pulsing at `bpm`. Deterministic per frame.
 * Swap this for real audio: sample the stem spectrograms in
 * src/musicStemSpectrograms.ts at the film frame to drive `intensity` instead.
 */
export const beatAmplitude = (
  frame: number,
  {
    bpm = 120,
    fps = 30,
    attack = 0.08,
    decay = 0.55,
  }: { bpm?: number; fps?: number; attack?: number; decay?: number } = {},
) => {
  const beatFrames = (60 / bpm) * fps;
  const phase = (((frame % beatFrames) + beatFrames) % beatFrames) / beatFrames;
  const env = phase < attack ? phase / attack : Math.max(0, 1 - (phase - attack) / decay);
  return clamp(env);
};

// ---------------------------------------------------------------------------
// Glow / bloom
// ---------------------------------------------------------------------------

export const Glow = ({
  children,
  color = '#7af7ff',
  radius = 28,
  intensity = 1,
  style,
}: {
  children: ReactNode;
  color?: string;
  radius?: number;
  intensity?: number;
  style?: CSSProperties;
}) => {
  const r = Math.max(0, radius * intensity);
  return (
    <div
      style={{
        filter: `drop-shadow(0 0 ${r * 0.4}px ${color}) drop-shadow(0 0 ${r}px ${color}) drop-shadow(0 0 ${r * 2.2}px ${color})`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Chromatic aberration (RGB split) — SVG channel offset filter
// ---------------------------------------------------------------------------

export const Chromatic = ({
  children,
  frame,
  amount = 6,
  pulse = 0,
  id = 'fx-chromatic',
  style,
}: {
  children: ReactNode;
  frame: number;
  amount?: number;
  /** extra split that breathes with this 0..1 value (e.g. a beat) */
  pulse?: number;
  id?: string;
  style?: CSSProperties;
}) => {
  void frame; // kept in the signature for the "every effect takes frame" contract; unused here
  const off = amount + pulse * amount * 3;
  return (
    <div style={{ position: 'relative', ...style }}>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
        <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="r"
          />
          <feOffset in="r" dx={-off} dy={0} result="rO" />
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="g"
          />
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="b"
          />
          <feOffset in="b" dx={off} dy={0} result="bO" />
          <feBlend in="rO" in2="g" mode="screen" result="rg" />
          <feBlend in="rg" in2="bO" mode="screen" />
        </filter>
      </svg>
      <div style={{ filter: `url(#${id})` }}>{children}</div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Glitch — seeded horizontal slice displacement on a frame schedule
// ---------------------------------------------------------------------------

export const Glitch = ({
  children,
  frame,
  intensity = 1,
  active = true,
  slices = 4,
}: {
  children: ReactNode;
  frame: number;
  intensity?: number;
  active?: boolean;
  slices?: number;
}) => {
  const rnd = mulberry32((Math.floor(frame) * 2654435761) >>> 0);
  const fire = active && rnd() < 0.55 * clamp(intensity, 0, 3);

  if (!fire) return <>{children}</>;

  const bands = Array.from({ length: slices }, () => {
    const top = rnd() * 88;
    const height = 4 + rnd() * 14;
    const dx = (rnd() * 2 - 1) * 60 * intensity;
    return { top, height, dx };
  });

  return (
    <div style={{ position: 'relative' }}>
      {children}
      <div style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen', pointerEvents: 'none' }}>
        {bands.map((band, index) => (
          <div
            key={index}
            style={{
              position: 'absolute',
              inset: 0,
              clipPath: `inset(${band.top}% 0 ${Math.max(0, 100 - band.top - band.height)}% 0)`,
              transform: `translateX(${band.dx}px)`,
              opacity: 0.85,
            }}
          >
            {children}
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Film grain — animated SVG turbulence overlay
// ---------------------------------------------------------------------------

export const Grain = ({
  frame,
  opacity = 0.14,
  frequency = 0.9,
  id = 'fx-grain',
  blendMode = 'overlay',
}: {
  frame: number;
  opacity?: number;
  frequency?: number;
  id?: string;
  blendMode?: CSSProperties['mixBlendMode'];
}) => (
  <svg
    aria-hidden
    style={{
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      opacity,
      mixBlendMode: blendMode,
      pointerEvents: 'none',
    }}
  >
    <filter id={id}>
      <feTurbulence
        type="fractalNoise"
        baseFrequency={frequency}
        numOctaves={2}
        seed={Math.floor(frame) % 137}
        stitchTiles="stitch"
      />
    </filter>
    <rect width="100%" height="100%" filter={`url(#${id})`} />
  </svg>
);

// ---------------------------------------------------------------------------
// Particles — seeded radial burst, positions computed from frame
// ---------------------------------------------------------------------------

export const Particles = ({
  frame,
  count = 90,
  startFrame = 0,
  life = 60,
  color = '#7af7ff',
  origin = ['50%', '50%'],
  spread = 1100,
  size = 10,
  gravity = 0,
  seed = 1234,
}: {
  frame: number;
  count?: number;
  startFrame?: number;
  life?: number;
  color?: string;
  origin?: [string, string];
  spread?: number;
  size?: number;
  gravity?: number;
  seed?: number;
}) => {
  const rnd = mulberry32((seed * 97 + count) >>> 0);
  const particles = Array.from({ length: count }, () => ({
    angle: rnd() * Math.PI * 2,
    speed: 0.3 + rnd() * 1,
    size: size * (0.5 + rnd()),
    delay: Math.floor(rnd() * 8),
  }));
  const local = frame - startFrame;

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {particles.map((particle, index) => {
        const t = clamp((local - particle.delay) / life);
        if (t <= 0) return null;
        const dist = easeOutCubic(t) * spread * particle.speed;
        const x = Math.cos(particle.angle) * dist;
        const y = Math.sin(particle.angle) * dist + gravity * t * t * 240;
        return (
          <div
            key={index}
            style={{
              position: 'absolute',
              left: origin[0],
              top: origin[1],
              width: particle.size,
              height: particle.size,
              borderRadius: '50%',
              background: color,
              opacity: 1 - t,
              transform: `translate(${x}px, ${y}px)`,
              boxShadow: `0 0 ${particle.size * 2.5}px ${color}`,
            }}
          />
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------------------
// PathDraw — SVG stroke draw-on
// ---------------------------------------------------------------------------

export const PathDraw = ({
  d,
  frame,
  start = 0,
  duration = 30,
  stroke = '#7af7ff',
  width = 8,
  length = 4000,
  glow = true,
  viewBox = '0 0 3840 2160',
  style,
}: {
  d: string;
  frame: number;
  start?: number;
  duration?: number;
  stroke?: string;
  width?: number;
  length?: number;
  glow?: boolean;
  viewBox?: string;
  style?: CSSProperties;
}) => {
  const progress = easeInOutCubic((frame - start) / duration);
  return (
    <svg
      viewBox={viewBox}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        ...style,
      }}
    >
      <path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth={width}
        strokeLinecap="round"
        strokeDasharray={length}
        strokeDashoffset={length * (1 - progress)}
        style={glow ? { filter: `drop-shadow(0 0 14px ${stroke})` } : undefined}
      />
    </svg>
  );
};

// ---------------------------------------------------------------------------
// Wipe / reveal — clip-path enter transition (compose for shot-to-shot too)
// ---------------------------------------------------------------------------

export const Wipe = ({
  children,
  frame,
  start = 0,
  duration = 18,
  from = 'left',
}: {
  children: ReactNode;
  frame: number;
  start?: number;
  duration?: number;
  from?: 'left' | 'right' | 'up' | 'down';
}) => {
  const p = easeInOutCubic((frame - start) / duration) * 100;
  const clip = {
    left: `inset(0 ${100 - p}% 0 0)`,
    right: `inset(0 0 0 ${100 - p}%)`,
    up: `inset(${100 - p}% 0 0 0)`,
    down: `inset(0 0 ${100 - p}% 0)`,
  }[from];
  return <div style={{ clipPath: clip }}>{children}</div>;
};

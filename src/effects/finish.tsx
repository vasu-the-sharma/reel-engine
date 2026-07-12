import type { CSSProperties } from 'react';

/**
 * Cinematic finishing layer — a subtle global grade applied over every shot:
 * a warm vignette + fine film grain. Static (no per-frame input) so it can wrap
 * any scene, and identical in the viewer and the render.
 */

/** Warm off-white stage background — richer than flat #fff. */
export const WARM_STAGE_BG = 'radial-gradient(140% 120% at 50% 32%, #FFFFFF 0%, #FBFAF6 54%, #F2EFE7 100%)';

export const CinematicGrade = ({
  vignette = 0.1,
  grain = 0.045,
  id = 'cine-grain',
  zIndex = 60,
}: {
  vignette?: number;
  grain?: number;
  id?: string;
  zIndex?: number;
}) => {
  const layer: CSSProperties = { position: 'absolute', inset: 0, pointerEvents: 'none', zIndex };
  return (
    <>
      <div
        aria-hidden
        style={{
          ...layer,
          background: `radial-gradient(120% 100% at 50% 42%, rgba(0,0,0,0) 54%, rgba(28,20,6,${vignette}) 100%)`,
          mixBlendMode: 'multiply',
        }}
      />
      <svg
        aria-hidden
        style={{ ...layer, width: '100%', height: '100%', opacity: grain, mixBlendMode: 'overlay' }}
      >
        <filter id={id}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${id})`} />
      </svg>
    </>
  );
};

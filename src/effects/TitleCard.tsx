import { fontCss } from '../fonts';
import { clamp, easeOutCubic } from './effects';

type TitleCardProps = {
  frame: number;
  kicker?: string;
  text: string;
};

/** A restrained fade/rise title card for cold opens, act breaks, and end cards. */
export const TitleCard = ({ frame, kicker, text }: TitleCardProps) => {
  const bodyProgress = easeOutCubic((frame - 6) / 20);
  const kickerProgress = easeOutCubic((frame - 0) / 16);

  return (
    <div
      className="scene-root title-card-scene"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        background: '#ffffff',
      }}
    >
      <style>{fontCss}</style>
      <div
        style={{
          display: 'grid',
          gap: 18,
          width: 'min(1200px, 82vw)',
          textAlign: 'center',
          justifyItems: 'center',
        }}
      >
        {kicker ? (
          <span
            style={{
              fontFamily: 'var(--reel-font-mono)',
              fontSize: 22,
              letterSpacing: '0.3em',
              textTransform: 'uppercase',
              color: '#6b6b70',
              opacity: clamp(kickerProgress),
            }}
          >
            {kicker}
          </span>
        ) : null}
        <h1
          style={{
            margin: 0,
            fontFamily: 'var(--reel-font-display)',
            fontWeight: 400,
            fontSize: 'clamp(44px, 6vw, 104px)',
            lineHeight: 1.04,
            color: '#111111',
            opacity: clamp(bodyProgress),
            transform: `translateY(${(1 - clamp(bodyProgress)) * 18}px)`,
          }}
        >
          {text}
        </h1>
      </div>
    </div>
  );
};

import type { CSSProperties } from 'react';
import { fontCss as launchFontCss } from '../fonts';
import {
  beatAmplitude,
  Chromatic,
  clamp,
  easeOutBack,
  easeOutCubic,
  Glitch,
  Glow,
  Grain,
  Particles,
  PathDraw,
  Wipe,
} from './effects';

const CYAN = '#5cf2ff';
const MAGENTA = '#ff4d9d';

/**
 * A showcase that stacks the effect primitives on one headline. Everything is a
 * pure function of `frame` (authored 30fps), so it scrubs in the viewer and
 * renders identically through Remotion. Swap KICKER/HEADLINE for your own copy.
 */
const KICKER = 'motion-graphics engine';
const HEADLINE = 'OVERDRIVE';

export const CrazyEffectsScene = ({ frame }: { frame: number }) => {
  // A synthetic beat drives the "alive" feel. Replace with real audio amplitude
  // (src/musicStemSpectrograms.ts) sampled at the film frame for true sync.
  const beat = beatAmplitude(frame, { bpm: 120, fps: 30 });

  const enter = easeOutBack((frame - 2) / 20);
  const headlineScale = 0.9 + enter * 0.1 + beat * 0.04;
  const kickerOpacity = easeOutCubic((frame - 14) / 12);

  const bgHighlight = 30 + Math.sin(frame / 18) * 14;

  const headlineStyle: CSSProperties = {
    margin: 0,
    fontFamily: 'var(--launch-font-display)',
    fontSize: 460,
    fontWeight: 800,
    letterSpacing: '-0.02em',
    lineHeight: 0.9,
    color: '#ffffff',
    transform: `scale(${headlineScale.toFixed(4)})`,
    transformOrigin: '50% 50%',
  };

  return (
    <div
      className="scene-root crazy-effects-scene"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        background: `radial-gradient(120% 90% at 50% ${bgHighlight}%, #122544 0%, #070b18 55%, #03050c 100%)`,
        display: 'grid',
        placeItems: 'center',
      }}
    >
      <style>{launchFontCss}</style>

      {/* particle bursts on the downbeats */}
      <Particles frame={frame} startFrame={10} count={110} color={CYAN} spread={1500} size={12} seed={11} />
      <Particles frame={frame} startFrame={70} count={90} color={MAGENTA} spread={1300} size={10} seed={42} />
      <Particles frame={frame} startFrame={130} count={120} color={CYAN} spread={1700} size={12} seed={77} />

      {/* drawn underline */}
      <PathDraw
        frame={frame}
        d="M 1180 1330 C 1700 1280, 2140 1380, 2660 1330"
        start={12}
        duration={26}
        stroke={CYAN}
        width={12}
        length={1800}
      />

      {/* the headline: wipe-in -> chromatic split -> intermittent glitch -> bloom, all beat-driven */}
      <div style={{ display: 'grid', justifyItems: 'center', gap: 36, zIndex: 2 }}>
        <span
          style={{
            fontFamily: 'var(--launch-font-mono)',
            fontSize: 64,
            letterSpacing: '0.42em',
            textTransform: 'uppercase',
            color: CYAN,
            opacity: clamp(kickerOpacity),
            paddingLeft: '0.42em',
          }}
        >
          {KICKER}
        </span>

        <Wipe frame={frame} start={2} duration={18} from="left">
          <Glow color={CYAN} radius={34} intensity={0.7 + beat * 1.4}>
            <Glitch frame={frame} intensity={0.6 + beat * 1.6} slices={5}>
              <Chromatic frame={frame} amount={5} pulse={beat}>
                <h1 aria-label={HEADLINE} style={headlineStyle}>
                  {HEADLINE}
                </h1>
              </Chromatic>
            </Glitch>
          </Glow>
        </Wipe>
      </div>

      {/* grain sits on top of everything */}
      <Grain frame={frame} opacity={0.12} />
    </div>
  );
};

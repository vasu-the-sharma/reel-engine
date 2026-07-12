import { fontCss as launchFontCss } from '../fonts';
import { Glow, Grain } from './effects';
import { KineticText } from './KineticText';
import { Shader } from './Shader';

/** Kinetic per-character typography over an animated aurora shader. */
export const KineticTypeScene = ({ frame }: { frame: number }) => (
  <div
    className="scene-root kinetic-type-scene"
    style={{
      position: 'absolute',
      inset: 0,
      overflow: 'hidden',
      background: '#03050c',
      display: 'grid',
      placeItems: 'center',
    }}
  >
    <style>{launchFontCss}</style>

    <Shader frame={frame} preset="aurora" opacity={0.9} />
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'radial-gradient(120% 100% at 50% 50%, transparent 40%, rgba(3,5,12,0.7) 100%)',
      }}
    />

    <div style={{ display: 'grid', justifyItems: 'center', gap: 30, zIndex: 2 }}>
      <Glow color="#bdfcff" radius={26} intensity={0.6}>
        <KineticText
          text="KINETIC"
          frame={frame}
          preset="scale"
          start={2}
          stagger={3}
          charDuration={12}
          style={{
            fontFamily: 'var(--launch-font-display)',
            fontSize: 440,
            fontWeight: 800,
            letterSpacing: '-0.02em',
            color: '#ffffff',
            lineHeight: 0.9,
          }}
        />
      </Glow>
      <KineticText
        text="type in motion"
        frame={frame}
        preset="wave"
        start={26}
        stagger={1.5}
        charDuration={10}
        amplitude={16}
        style={{
          fontFamily: 'var(--launch-font-mono)',
          fontSize: 96,
          letterSpacing: '0.18em',
          color: '#5cf2ff',
        }}
      />
    </div>

    <Grain frame={frame} opacity={0.1} />
  </div>
);

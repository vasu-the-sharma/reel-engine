import { fontCss as launchFontCss } from '../fonts';
import { Glow, Grain } from './effects';
import { KineticText } from './KineticText';
import { Scene3D } from './Scene3D';
import { Shader } from './Shader';

/** Frame-driven 3D (react-three-fiber) over a warp shader, with a kinetic title. */
export const ThreeDScene = ({ frame }: { frame: number }) => (
  <div
    className="scene-root three-d-scene"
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

    <Shader frame={frame} preset="warp" opacity={0.5} />
    <Scene3D frame={frame} color="#5cf2ff" emissive="#1b4cff" />

    <div style={{ position: 'absolute', top: 200, left: 0, right: 0, textAlign: 'center', zIndex: 3 }}>
      <Glow color="#5cf2ff" radius={24} intensity={0.6}>
        <KineticText
          text="DIMENSION"
          frame={frame}
          preset="flip"
          start={4}
          stagger={3}
          charDuration={12}
          style={{
            fontFamily: 'var(--launch-font-display)',
            fontSize: 280,
            fontWeight: 800,
            letterSpacing: '0.04em',
            color: '#ffffff',
          }}
        />
      </Glow>
    </div>

    <Grain frame={frame} opacity={0.09} />
  </div>
);

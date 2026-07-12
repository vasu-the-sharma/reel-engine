import { fontCss as launchFontCss } from '../fonts';
import { Glow, Grain } from './effects';
import { ShotEnter, type TransitionKind } from './transitions';

const KINDS: TransitionKind[] = [
  'slide-left',
  'slide-up',
  'wipe-right',
  'iris',
  'zoom-in',
  'rotate',
  'blur',
  'glitch-cut',
];
const SEGMENT = 26; // authored frames per transition
const ENTER = 13;
export const TRANSITIONS_DEMO_FRAMES = KINDS.length * SEGMENT; // authored

const PALETTE = ['#5cf2ff', '#ff4d9d', '#ffd166', '#8b5cff', '#39ffa0', '#ff7a45', '#56c2ff', '#ff3d6e'];

/** Cycles each transition preset as its own "shot" entering on a dark stage. */
export const TransitionsDemoScene = ({ frame }: { frame: number }) => {
  const index = Math.min(KINDS.length - 1, Math.floor(frame / SEGMENT));
  const local = frame - index * SEGMENT;
  const kind = KINDS[index];
  const color = PALETTE[index % PALETTE.length];

  return (
    <div
      className="scene-root transitions-demo-scene"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        background: 'radial-gradient(120% 90% at 50% 28%, #16203a 0%, #070b18 60%, #03050c 100%)',
        display: 'grid',
        placeItems: 'center',
      }}
    >
      <style>{launchFontCss}</style>

      <span
        style={{
          position: 'absolute',
          top: 150,
          left: 0,
          right: 0,
          textAlign: 'center',
          fontFamily: 'var(--launch-font-mono)',
          fontSize: 52,
          letterSpacing: '0.5em',
          textTransform: 'uppercase',
          color: '#7f8aa6',
          paddingLeft: '0.5em',
        }}
      >
        transitions
      </span>

      <ShotEnter key={index} frame={local} type={kind} start={0} duration={ENTER}>
        <Glow color={color} radius={30} intensity={0.7}>
          <div
            style={{
              padding: '90px 160px',
              borderRadius: 40,
              background: 'rgba(255,255,255,0.04)',
              border: `3px solid ${color}`,
              fontFamily: 'var(--launch-font-display)',
              fontSize: 280,
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: '#ffffff',
              whiteSpace: 'nowrap',
            }}
          >
            {kind.replace('-', ' ')}
          </div>
        </Glow>
      </ShotEnter>

      <Grain frame={frame} opacity={0.1} />
    </div>
  );
};

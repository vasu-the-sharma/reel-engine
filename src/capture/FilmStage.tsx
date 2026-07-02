import type { CSSProperties, ReactElement } from 'react';
import { CrazyEffectsScene } from '../effects/CrazyEffectsScene';
import { KineticTypeScene } from '../effects/KineticTypeScene';
import { ThreeDScene } from '../effects/ThreeDScene';
import { TitleCard } from '../effects/TitleCard';
import { TransitionsDemoScene } from '../effects/TransitionsDemoScene';
import { type EffectSceneId, type Shot, shotAtFrame, SHOTS } from '../shotlist';

const EFFECT_SCENES: Record<EffectSceneId, (props: { frame: number }) => ReactElement> = {
  'kinetic-type': KineticTypeScene,
  transitions: TransitionsDemoScene,
  'three-d': ThreeDScene,
  'crazy-effects': CrazyEffectsScene,
};

const stageStyle: CSSProperties = {
  position: 'relative',
  width: '100%',
  height: '100%',
  overflow: 'hidden',
  background: '#000000',
};

export const renderShot = (shot: Shot, localFrame: number) => {
  if (shot.surfaceId === 'effect' && shot.sceneId) {
    const Scene = EFFECT_SCENES[shot.sceneId];
    return <Scene frame={localFrame} />;
  }

  if (shot.surfaceId === 'typography') {
    return <TitleCard frame={localFrame} kicker={shot.copy?.kicker} text={shot.copy?.text ?? ''} />;
  }

  return null;
};

export const renderShotById = (shotId: string, localFrame: number) => {
  const shot = SHOTS.find((candidate) => candidate.id === shotId);
  return shot ? renderShot(shot, localFrame) : null;
};

/** Renders the whole film at an absolute frame. Used by the Remotion composition root. */
export const FilmStage = ({ frame }: { frame: number }) => {
  const shot = shotAtFrame(frame);
  if (!shot) return null;

  return <div style={stageStyle}>{renderShot(shot, frame - shot.startFrame)}</div>;
};

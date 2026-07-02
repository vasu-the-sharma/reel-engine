import { TRANSITIONS_DEMO_FRAMES } from './effects/TransitionsDemoScene';

export const FPS = 30;

export type EffectSceneId = 'kinetic-type' | 'transitions' | 'crazy-effects' | 'three-d';

export type Shot = {
  id: string;
  number: string;
  title: string;
  beat: string;
  startFrame: number;
  durationFrames: number;
  targetState: string;
  surfaceId: 'effect' | 'typography';
  sceneId?: EffectSceneId;
  copy?: { kicker?: string; text: string };
};

type ShotInput = Omit<Shot, 'startFrame' | 'number'>;

const layoutShots = (shots: ShotInput[]): Shot[] => {
  let cursor = 0;

  return shots.map((shot, index) => {
    const startFrame = cursor;
    cursor += shot.durationFrames;

    return {
      ...shot,
      number: String(index + 1).padStart(2, '0'),
      startFrame,
    };
  });
};

// This is a self-contained demo timeline that exercises every surface in the
// engine (typography cards + each effects-library demo scene). Swap this array
// for your own shots — everything downstream (DirectorBoard, the Remotion root,
// the capture routes) is driven entirely by this file.
export const SHOTS: Shot[] = layoutShots([
  {
    id: 'title-card',
    title: 'Title card',
    beat: 'Cold open',
    durationFrames: 75,
    targetState: 'Kicker + headline fade/rise on a white plate',
    surfaceId: 'typography',
    copy: { kicker: 'reelengine', text: "A deterministic motion-graphics\nrender pipeline." },
  },
  {
    id: 'kinetic-type',
    title: 'Kinetic type',
    beat: 'Typography showcase',
    durationFrames: 90,
    targetState: 'Per-character kinetic text over an animated shader',
    surfaceId: 'effect',
    sceneId: 'kinetic-type',
  },
  {
    id: 'transitions',
    title: 'Transitions',
    beat: 'Transition preset gallery',
    durationFrames: TRANSITIONS_DEMO_FRAMES,
    targetState: 'Cycles every ShotEnter transition preset',
    surfaceId: 'effect',
    sceneId: 'transitions',
  },
  {
    id: 'three-d',
    title: 'Three D',
    beat: 'react-three-fiber showcase',
    durationFrames: 150,
    targetState: 'Frame-driven 3D scene composited under kinetic type',
    surfaceId: 'effect',
    sceneId: 'three-d',
  },
  {
    id: 'crazy-effects',
    title: 'Crazy effects',
    beat: 'Effect primitive stack',
    durationFrames: 180,
    targetState: 'Particles, glitch, chromatic split, glow, and grain stacked on one headline',
    surfaceId: 'effect',
    sceneId: 'crazy-effects',
  },
  {
    id: 'end-card',
    title: 'End card',
    beat: 'Close',
    durationFrames: 75,
    targetState: 'Closing line on a white plate',
    surfaceId: 'typography',
    copy: { text: 'Bring your own shots.' },
  },
]);

export const TOTAL_FRAMES = SHOTS.reduce((sum, shot) => sum + shot.durationFrames, 0);

export const shotById = new Map(SHOTS.map((shot) => [shot.id, shot]));

export const frameEnd = (shot: Shot) => shot.startFrame + shot.durationFrames - 1;

export const frameRange = (shot: Shot) => `${shot.startFrame}-${frameEnd(shot)}`;

export const shotAtFrame = (frame: number): Shot | undefined =>
  SHOTS.find((shot) => frame >= shot.startFrame && frame <= frameEnd(shot)) ?? SHOTS[SHOTS.length - 1];

export const timecode = (frame: number) => {
  const totalSeconds = Math.max(0, frame) / FPS;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const frames = Math.round(frame % FPS);
  return `${minutes}:${seconds.toString().padStart(2, '0')}:${frames.toString().padStart(2, '0')}`;
};

export const secondsLabel = (frames: number) => `${(frames / FPS).toFixed(1)}s`;

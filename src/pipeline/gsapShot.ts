import { gsap } from 'gsap';
import type { ShotRuntime } from './types';

type RegisterShotTimelineOptions = {
  fps: number;
  durationFrames: number;
  timeline: gsap.core.Timeline;
  onFrame?: (frame: number) => void;
};

const clampFrame = (frame: number, durationFrames: number) => {
  if (!Number.isFinite(frame)) return 0;
  return Math.max(0, Math.min(durationFrames - 1, Math.round(frame)));
};

// Drives a GSAP timeline deterministically by frame instead of wall-clock time,
// so a headless capture pass can scrub to any frame and get a stable paint.
export const registerShotTimeline = ({
  fps,
  durationFrames,
  timeline,
  onFrame,
}: RegisterShotTimelineOptions): ShotRuntime => {
  gsap.ticker.fps(fps);
  timeline.pause(0);

  const runtime: ShotRuntime = {
    fps,
    durationFrames,
    setFrame(frame) {
      const nextFrame = clampFrame(frame, durationFrames);
      timeline.time(nextFrame / fps, false);
      onFrame?.(nextFrame);
    },
    seekSeconds(seconds) {
      runtime.setFrame(seconds * fps);
    },
    setLoop(loop, repeatDelay = 0) {
      timeline.repeat(loop ? -1 : 0);
      timeline.repeatDelay(loop ? repeatDelay : 0);
    },
    play() {
      timeline.play();
    },
    pause() {
      timeline.pause();
    },
  };

  window.reelShot = runtime;
  runtime.setFrame(0);

  return runtime;
};

export { gsap };

export type ShotRuntime = {
  fps: number;
  durationFrames: number;
  setFrame: (frame: number) => void;
  seekSeconds: (seconds: number) => void;
  setLoop: (loop: boolean, repeatDelay?: number) => void;
  play: () => void;
  pause: () => void;
};

export type FilmRuntime = {
  fps: number;
  durationFrames: number;
  setFrame: (frame: number) => void;
};

declare global {
  interface Window {
    reelFilm?: FilmRuntime;
    reelShot?: ShotRuntime;
  }
}

export {};

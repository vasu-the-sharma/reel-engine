import { useEffect, useRef, useState } from 'react';
import { FPS, shotById } from '../shotlist';
import { renderShot } from './FilmStage';

const getParams = () => new URLSearchParams(window.location.search);

const readShot = () => {
  const id = getParams().get('id') ?? '';
  return shotById.get(id);
};

const readInitialFrame = () => {
  const raw = getParams().get('frame');
  const parsed = raw !== null ? Number(raw) : NaN;
  return Number.isFinite(parsed) ? parsed : 0;
};

/**
 * Isolated single-shot capture surface: `/capture/shot?id=<shotId>&frame=<f>`.
 *
 * With an explicit `frame` param it paints one static frame (what a headless
 * screenshot pass or a shot thumbnail wants). With `autoplay=1` it free-runs at
 * the film's frame rate and answers `reel-preview-transport` postMessage
 * commands, which is what the DirectorBoard preview iframe uses.
 */
export const ShotCapture = () => {
  const shot = readShot();
  const isAutoplay = getParams().get('autoplay') === '1';
  const [frame, setFrame] = useState(readInitialFrame);
  const [isPlaying, setIsPlaying] = useState(isAutoplay);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isPlaying || !shot) return undefined;

    const tick = (now: number) => {
      const last = lastTickRef.current ?? now;
      const deltaFrames = ((now - last) / 1000) * FPS;
      lastTickRef.current = now;

      setFrame((current) => {
        const next = current + deltaFrames;
        return next >= shot.durationFrames ? 0 : next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastTickRef.current = null;
    };
  }, [isPlaying, shot]);

  useEffect(() => {
    window.parent?.postMessage(
      { type: 'reel-preview-state', isPlaying, currentTimeSeconds: frame / FPS },
      window.location.origin,
    );
  }, [frame, isPlaying]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const message = event.data as { type?: unknown; command?: unknown; seconds?: unknown };
      if (message?.type !== 'reel-preview-transport' || !shot) return;

      if (message.command === 'play') setIsPlaying(true);
      if (message.command === 'pause') setIsPlaying(false);
      if (message.command === 'seekToSeconds' && typeof message.seconds === 'number') {
        setFrame(Math.max(0, Math.min(shot.durationFrames - 1, message.seconds * FPS)));
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [shot]);

  if (!shot) {
    return <div style={{ padding: 40, fontFamily: 'monospace' }}>Unknown shot id.</div>;
  }

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: '#000' }}
      data-shot-id={shot.id}
      data-frame={Math.round(frame)}
    >
      {renderShot(shot, Math.round(frame))}
    </div>
  );
};

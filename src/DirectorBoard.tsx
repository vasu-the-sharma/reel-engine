import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FPS, frameEnd, frameRange, secondsLabel, SHOTS, timecode, TOTAL_FRAMES } from './shotlist';

type PipelineActionId = 'render-1080' | 'render-4k' | 'export-gif';

type PipelineJob = {
  action: PipelineActionId;
  completedAt?: string;
  downloadUrl?: string;
  id: string;
  label: string;
  logs: string[];
  outputName?: string;
  startedAt: string;
  status: 'running' | 'completed' | 'failed' | 'canceled';
  stepLabel?: string;
};

const ACTIVE_SHOT_STORAGE_KEY = 'reelengine.director.activeShotId';
const shotIds = new Set(SHOTS.map((shot) => shot.id));
const FILM_SECONDS = TOTAL_FRAMES / FPS;

const isValidShotId = (shotId: string | null): shotId is string => Boolean(shotId && shotIds.has(shotId));

const readInitialShotId = () => {
  const shotFromUrl = new URLSearchParams(window.location.search).get('shot');
  if (isValidShotId(shotFromUrl)) return shotFromUrl;

  try {
    const shotFromSession = window.sessionStorage.getItem(ACTIVE_SHOT_STORAGE_KEY);
    if (isValidShotId(shotFromSession)) return shotFromSession;
  } catch {
    // Ignore storage access failures; the first shot is the stable fallback.
  }

  return SHOTS[0].id;
};

const previewSrc = (shotId: string) => `/capture/shot?id=${shotId}&autoplay=1`;
const thumbnailSrc = (shotId: string) => `/capture/shot?id=${shotId}&frame=0`;

const formatElapsed = (startedAt: string, completedAt: string | undefined, now: number) => {
  const start = Date.parse(startedAt);
  const end = completedAt ? Date.parse(completedAt) : now;
  if (!Number.isFinite(start) || !Number.isFinite(end)) return '0:00';

  const seconds = Math.max(0, Math.floor((end - start) / 1000));
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
};

export const DirectorBoard = () => {
  const [activeShotId, setActiveShotId] = useState(readInitialShotId);
  const activeShot = useMemo(
    () => SHOTS.find((shot) => shot.id === activeShotId) ?? SHOTS[0],
    [activeShotId],
  );
  const activeEndFrame = frameEnd(activeShot);
  const [pipelineJob, setPipelineJob] = useState<PipelineJob | null>(null);
  const [pipelineError, setPipelineError] = useState('');
  const [pipelineNow, setPipelineNow] = useState(() => Date.now());
  const previewFrameRef = useRef<HTMLIFrameElement>(null);
  const [previewIsPlaying, setPreviewIsPlaying] = useState(true);
  const [previewPlaybackSeconds, setPreviewPlaybackSeconds] = useState(0);
  const pipelineIsRunning = pipelineJob?.status === 'running';
  const pipelineStatusLabel = pipelineJob
    ? pipelineIsRunning
      ? pipelineJob.stepLabel || pipelineJob.status
      : pipelineJob.status
    : 'idle';
  const pipelineElapsed = pipelineJob
    ? formatElapsed(pipelineJob.startedAt, pipelineJob.completedAt, pipelineNow)
    : '0:00';

  const refreshPipelineStatus = useCallback(async () => {
    try {
      const response = await fetch('/__reel-pipeline/status', { cache: 'no-store' });
      if (!response.ok) return;

      const payload = (await response.json()) as { job: PipelineJob | null };
      setPipelineJob(payload.job);
    } catch {
      // The pipeline API only exists in local dev.
    }
  }, []);

  const startPipelineJob = useCallback(async (action: PipelineActionId) => {
    setPipelineError('');

    try {
      const response = await fetch('/__reel-pipeline/run', {
        body: JSON.stringify({ action }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      });
      const payload = (await response.json()) as { error?: string; job?: PipelineJob };

      if (!response.ok) {
        setPipelineError(payload.error || 'Pipeline job could not start.');
        if (payload.job) setPipelineJob(payload.job);
        return;
      }

      setPipelineJob(payload.job ?? null);
    } catch {
      setPipelineError('Pipeline controls are unavailable.');
    }
  }, []);

  const cancelPipelineJob = useCallback(async () => {
    setPipelineError('');

    try {
      const response = await fetch('/__reel-pipeline/cancel', { method: 'POST' });
      const payload = (await response.json()) as { error?: string; job?: PipelineJob };

      if (!response.ok) {
        setPipelineError(payload.error || 'Pipeline job could not be canceled.');
        return;
      }

      setPipelineJob(payload.job ?? null);
    } catch {
      setPipelineError('Pipeline controls are unavailable.');
    }
  }, []);

  const sendPreviewTransportCommand = useCallback(
    (command: 'pause' | 'play' | 'seekToSeconds', payload: { seconds?: number } = {}) => {
      previewFrameRef.current?.contentWindow?.postMessage(
        {
          command,
          ...payload,
          type: 'reel-preview-transport',
        },
        window.location.origin,
      );
    },
    [],
  );

  const togglePreviewPlayback = useCallback(() => {
    const nextIsPlaying = !previewIsPlaying;
    setPreviewIsPlaying(nextIsPlaying);
    sendPreviewTransportCommand(nextIsPlaying ? 'play' : 'pause');
  }, [previewIsPlaying, sendPreviewTransportCommand]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(ACTIVE_SHOT_STORAGE_KEY, activeShotId);
    } catch {
      // Session storage is just a refresh convenience; URL state still preserves the shot.
    }

    const url = new URL(window.location.href);
    if (url.searchParams.get('shot') === activeShotId) return;

    url.searchParams.set('shot', activeShotId);
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }, [activeShotId]);

  useEffect(() => {
    void refreshPipelineStatus();
  }, [refreshPipelineStatus]);

  useEffect(() => {
    if (!pipelineIsRunning) return undefined;

    const interval = window.setInterval(() => {
      setPipelineNow(Date.now());
      void refreshPipelineStatus();
    }, 1000);

    return () => window.clearInterval(interval);
  }, [pipelineIsRunning, refreshPipelineStatus]);

  useEffect(() => {
    setPreviewIsPlaying(true);
    setPreviewPlaybackSeconds(0);
  }, [activeShotId]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!event.data || typeof event.data !== 'object') return;

      const message = event.data as { currentTimeSeconds?: unknown; isPlaying?: unknown; type?: unknown };
      if (message.type !== 'reel-preview-state' || typeof message.isPlaying !== 'boolean') return;

      setPreviewIsPlaying(message.isPlaying);
      if (typeof message.currentTimeSeconds === 'number' && Number.isFinite(message.currentTimeSeconds)) {
        setPreviewPlaybackSeconds(Math.max(0, Math.min(FILM_SECONDS, message.currentTimeSeconds)));
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return (
    <main className="director-app">
      <section className="preview-pane">
        <div className="preview-topbar">
          <div>
            <span className="eyebrow">
              shot {activeShot.number} / {frameRange(activeShot)}
            </span>
            <h1>{activeShot.title}</h1>
          </div>
          <button type="button" onClick={togglePreviewPlayback}>
            {previewIsPlaying ? 'Pause' : 'Play'}
          </button>
        </div>
        <section className="shot-inspector" aria-label="Selected shot overview">
          <div className="inspector-primary">
            <span className="eyebrow">target state</span>
            <strong>{activeShot.targetState}</strong>
            <small>{activeShot.beat}</small>
          </div>
          <dl className="inspector-facts">
            <div>
              <dt>Duration</dt>
              <dd>{secondsLabel(activeShot.durationFrames)}</dd>
            </div>
            <div>
              <dt>Frames</dt>
              <dd>{frameRange(activeShot)}</dd>
            </div>
            <div>
              <dt>Timecode</dt>
              <dd>
                {timecode(activeShot.startFrame)} - {timecode(activeEndFrame)}
              </dd>
            </div>
            <div>
              <dt>Playback</dt>
              <dd>{previewPlaybackSeconds.toFixed(1)}s</dd>
            </div>
          </dl>
        </section>
        <div className="iframe-shell">
          <iframe
            allow="autoplay"
            ref={previewFrameRef}
            title={activeShot.title}
            src={previewSrc(activeShot.id)}
          />
        </div>
      </section>
      <aside className="director-rail">
        <div className="director-head">
          <span>reelengine demo film</span>
          <small>
            {secondsLabel(TOTAL_FRAMES)} / {FPS}fps
          </small>
        </div>
        <section className="pipeline-panel" aria-label="Render pipeline" aria-busy={pipelineIsRunning}>
          <div className="pipeline-head">
            <span>Export</span>
            <small>
              {pipelineStatusLabel} / {pipelineElapsed}
            </small>
          </div>
          <div className="pipeline-actions export-grid">
            <button
              className="pipeline-primary"
              type="button"
              disabled={pipelineIsRunning}
              onClick={() => void startPipelineJob('render-1080')}
            >
              MP4 1080p
            </button>
            <button
              type="button"
              disabled={pipelineIsRunning}
              onClick={() => void startPipelineJob('render-4k')}
            >
              MP4 4K
            </button>
            <button
              type="button"
              disabled={pipelineIsRunning}
              onClick={() => void startPipelineJob('export-gif')}
            >
              GIF
            </button>
            {pipelineIsRunning ? (
              <button className="pipeline-cancel" type="button" onClick={() => void cancelPipelineJob()}>
                Cancel
              </button>
            ) : null}
          </div>
          {pipelineJob?.status === 'completed' && pipelineJob.downloadUrl ? (
            <a className="pipeline-download" href={pipelineJob.downloadUrl}>
              Download {pipelineJob.outputName || 'export'}
            </a>
          ) : null}
          {pipelineError ? <p className="pipeline-error">{pipelineError}</p> : null}
          {pipelineJob ? (
            <pre className={`pipeline-log is-${pipelineJob.status}`}>
              {pipelineJob.logs.slice(-90).join('\n')}
            </pre>
          ) : null}
        </section>
        <div className="timeline" aria-label="Timeline">
          {SHOTS.map((shot) => (
            <button
              key={shot.id}
              className={activeShot.id === shot.id ? 'timeline-segment active' : 'timeline-segment'}
              style={{ flexGrow: shot.durationFrames }}
              type="button"
              aria-label={`Jump to shot ${shot.number}`}
              onClick={() => setActiveShotId(shot.id)}
            />
          ))}
        </div>
        <div className="shot-list" aria-label="Shot list">
          {SHOTS.map((shot) => (
            <article
              key={shot.id}
              className={activeShot.id === shot.id ? 'shot-card active' : 'shot-card'}
              role="button"
              tabIndex={0}
              aria-label={`Jump to shot ${shot.number}: ${shot.title}`}
              onClick={() => setActiveShotId(shot.id)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                setActiveShotId(shot.id);
              }}
            >
              <span className="shot-card-meta">
                <span>{shot.number}</span>
                <span>{frameRange(shot)}</span>
              </span>
              <strong>{shot.title}</strong>
              <span className="shot-card-preview" aria-hidden="true">
                <iframe title="" src={thumbnailSrc(shot.id)} tabIndex={-1} loading="lazy" />
              </span>
              <span>{shot.beat}</span>
            </article>
          ))}
        </div>
      </aside>
    </main>
  );
};

import react from '@vitejs/plugin-react';
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import {
  isPipelineActionId,
  PIPELINE_ACTIONS,
  type PipelineActionId,
  type PipelineStep,
} from './scripts/pipeline-actions';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = __dirname;

const contentType = (filePath: string) => {
  if (filePath.endsWith('.html')) return 'text/html; charset=utf-8';
  if (filePath.endsWith('.js')) return 'text/javascript; charset=utf-8';
  if (filePath.endsWith('.css')) return 'text/css; charset=utf-8';
  if (filePath.endsWith('.svg')) return 'image/svg+xml';
  if (filePath.endsWith('.png')) return 'image/png';
  if (filePath.endsWith('.jpg') || filePath.endsWith('.jpeg')) return 'image/jpeg';
  if (filePath.endsWith('.mp3')) return 'audio/mpeg';
  if (filePath.endsWith('.wav')) return 'audio/wav';
  return 'application/octet-stream';
};

const publicRoot = path.resolve(projectRoot, 'public');

const noStoreHeaders = (res: ServerResponse) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
};

// Audio needs range-request support (byte-range seeking) and no-store caching
// so edits to a music/SFX file are picked up on refresh during editing.
const audioNoStorePlugin = (): Plugin => ({
  name: 'reelengine-audio-no-store',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const rawUrl = req.url || '/';
      const url = new URL(rawUrl, 'http://reelengine.local');

      if (!url.pathname.startsWith('/audio/')) {
        next();
        return;
      }

      const relativePath = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
      const filePath = path.resolve(publicRoot, relativePath);

      if (!filePath.startsWith(`${publicRoot}${path.sep}`)) {
        res.statusCode = 403;
        res.end('Forbidden');
        return;
      }

      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        next();
        return;
      }

      const stat = fs.statSync(filePath);
      const range = req.headers.range;

      res.setHeader('Content-Type', contentType(filePath));
      res.setHeader('Accept-Ranges', 'bytes');
      noStoreHeaders(res);

      if (!range) {
        res.statusCode = 200;
        res.setHeader('Content-Length', stat.size);

        if (req.method === 'HEAD') {
          res.end();
          return;
        }

        fs.createReadStream(filePath).pipe(res);
        return;
      }

      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match) {
        res.statusCode = 416;
        res.setHeader('Content-Range', `bytes */${stat.size}`);
        res.end();
        return;
      }

      const [, startValue, endValue] = match;
      const suffixLength = startValue === '' ? Number(endValue) : Number.NaN;
      const start = startValue === '' ? Math.max(0, stat.size - suffixLength) : Number(startValue);
      const end = endValue === '' || startValue === '' ? stat.size - 1 : Number(endValue);

      if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        start < 0 ||
        end < start ||
        start >= stat.size
      ) {
        res.statusCode = 416;
        res.setHeader('Content-Range', `bytes */${stat.size}`);
        res.end();
        return;
      }

      const boundedEnd = Math.min(end, stat.size - 1);
      res.statusCode = 206;
      res.setHeader('Content-Range', `bytes ${start}-${boundedEnd}/${stat.size}`);
      res.setHeader('Content-Length', boundedEnd - start + 1);

      if (req.method === 'HEAD') {
        res.end();
        return;
      }

      fs.createReadStream(filePath, { start, end: boundedEnd }).pipe(res);
    });
  },
});

type PipelineJobStatus = 'running' | 'completed' | 'failed' | 'canceled';

type PipelineJob = {
  action: PipelineActionId;
  completedAt?: string;
  exitCode?: number | null;
  id: string;
  label: string;
  logs: string[];
  outputPath?: string;
  startedAt: string;
  status: PipelineJobStatus;
  stepLabel?: string;
};

const MAX_PIPELINE_LOG_LINES = 500;
const renderOutputRoot = path.resolve(projectRoot, 'renders');

const serializePipelineJob = (job: PipelineJob | null) =>
  job
    ? {
        action: job.action,
        completedAt: job.completedAt,
        exitCode: job.exitCode,
        id: job.id,
        label: job.label,
        logs: job.logs,
        downloadUrl: job.status === 'completed' && job.outputPath ? '/__reel-pipeline/download' : undefined,
        outputName: job.outputPath ? path.basename(job.outputPath) : undefined,
        startedAt: job.startedAt,
        status: job.status,
        stepLabel: job.stepLabel,
      }
    : null;

// eslint-disable-next-line no-control-regex -- \x1B is the ANSI escape byte we're stripping
const stripAnsi = (value: string) => value.replace(/\x1B\[[0-?]*[ -/]*[@-~]/g, '');

const appendPipelineLog = (job: PipelineJob, chunk: string) => {
  const lines = stripAnsi(chunk)
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .filter(Boolean);

  job.logs.push(...lines);
  if (job.logs.length > MAX_PIPELINE_LOG_LINES) {
    job.logs.splice(0, job.logs.length - MAX_PIPELINE_LOG_LINES);
  }
};

const isLocalPipelineRequest = (req: IncomingMessage) => {
  const address = req.socket.remoteAddress || '';
  return (
    address === '127.0.0.1' ||
    address === '::1' ||
    address === '::ffff:127.0.0.1' ||
    address.startsWith('::ffff:127.')
  );
};

const readRequestBody = async (req: IncomingMessage) => {
  const chunks: Buffer[] = [];

  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  return Buffer.concat(chunks).toString('utf8');
};

const sendJson = (res: ServerResponse, statusCode: number, value: unknown) => {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(`${JSON.stringify(value)}\n`);
};

const sendRenderDownload = async (res: ServerResponse, job: PipelineJob | null) => {
  if (!job || job.status !== 'completed' || !job.outputPath) {
    sendJson(res, 404, { error: 'No completed export is ready.' });
    return;
  }

  const outputPath = path.resolve(projectRoot, job.outputPath);
  if (!outputPath.startsWith(renderOutputRoot)) {
    sendJson(res, 403, { error: 'Invalid export path.' });
    return;
  }

  try {
    await fs.promises.access(outputPath);
  } catch {
    sendJson(res, 404, { error: 'Export file is missing.' });
    return;
  }

  res.statusCode = 200;
  const ext = path.extname(outputPath).toLowerCase();
  const mimeType = ext === '.gif' ? 'image/gif' : 'video/mp4';
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${path.basename(outputPath)}"`);
  res.setHeader('Cache-Control', 'no-store');
  fs.createReadStream(outputPath).pipe(res);
};

// Runs `npm run render:*` / ffmpeg as child processes and exposes job status +
// streamed logs over a tiny local-only REST API, so DirectorBoard can trigger
// exports without leaving the browser.
const reelPipelinePlugin = (): Plugin => {
  let currentJob: PipelineJob | null = null;
  let activeChild: ChildProcess | null = null;
  let cancelRequested = false;

  const runStep = async (job: PipelineJob, step: PipelineStep) => {
    job.stepLabel = step.label;
    appendPipelineLog(job, `==> ${step.label}`);
    appendPipelineLog(job, `$ ${[step.command, ...step.args].join(' ')}`);

    await new Promise<void>((resolve, reject) => {
      const child = spawn(step.command, step.args, {
        cwd: projectRoot,
        env: {
          ...process.env,
          FORCE_COLOR: '0',
          NO_COLOR: '1',
        },
        shell: process.platform === 'win32',
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      activeChild = child;
      child.stdout.on('data', (chunk) => appendPipelineLog(job, chunk.toString()));
      child.stderr.on('data', (chunk) => appendPipelineLog(job, chunk.toString()));
      child.on('error', reject);
      child.on('exit', (code, signal) => {
        activeChild = null;

        if (cancelRequested) {
          reject(new Error('Pipeline canceled.'));
          return;
        }

        if (code === 0) {
          resolve();
          return;
        }

        reject(new Error(`${step.label} failed${signal ? ` with ${signal}` : ` with exit code ${code}`}.`));
      });
    });
  };

  const startJob = (actionId: PipelineActionId) => {
    const action = PIPELINE_ACTIONS[actionId];
    const job: PipelineJob = {
      action: action.id,
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      label: action.label,
      logs: [],
      outputPath: action.outputPath,
      startedAt: new Date().toISOString(),
      status: 'running',
    };

    currentJob = job;
    cancelRequested = false;
    appendPipelineLog(job, `Pipeline: ${action.label}`);

    void (async () => {
      try {
        for (const step of action.steps) {
          await runStep(job, step);
        }

        job.status = 'completed';
        job.stepLabel = undefined;
        appendPipelineLog(job, `Pipeline complete: ${action.label}`);
      } catch (error) {
        job.status = cancelRequested ? 'canceled' : 'failed';
        appendPipelineLog(job, error instanceof Error ? error.message : String(error));
      } finally {
        job.completedAt = new Date().toISOString();
        activeChild = null;
      }
    })();

    return job;
  };

  const cancelJob = () => {
    if (!currentJob || currentJob.status !== 'running') return false;

    cancelRequested = true;
    currentJob.status = 'canceled';
    currentJob.completedAt = new Date().toISOString();
    appendPipelineLog(currentJob, 'Cancel requested.');
    activeChild?.kill('SIGTERM');
    return true;
  };

  return {
    name: 'reelengine-pipeline',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || '/';
        const url = new URL(rawUrl, 'http://reelengine.local');

        if (!url.pathname.startsWith('/__reel-pipeline')) {
          next();
          return;
        }

        if (!isLocalPipelineRequest(req)) {
          sendJson(res, 403, { error: 'Pipeline controls are local-only.' });
          return;
        }

        if (req.method === 'GET' && url.pathname === '/__reel-pipeline/status') {
          sendJson(res, 200, {
            actions: Object.values(PIPELINE_ACTIONS).map((action) => ({
              id: action.id,
              label: action.label,
            })),
            job: serializePipelineJob(currentJob),
          });
          return;
        }

        if (req.method === 'GET' && url.pathname === '/__reel-pipeline/download') {
          await sendRenderDownload(res, currentJob);
          return;
        }

        if (req.method === 'POST' && url.pathname === '/__reel-pipeline/run') {
          if (currentJob?.status === 'running') {
            sendJson(res, 409, {
              error: `${currentJob.label} is already running.`,
              job: serializePipelineJob(currentJob),
            });
            return;
          }

          const body = await readRequestBody(req);
          const parsed = body ? (JSON.parse(body) as { action?: string }) : {};
          const actionId = parsed.action;

          if (!actionId || !isPipelineActionId(actionId)) {
            sendJson(res, 400, { error: 'Unknown pipeline action.' });
            return;
          }

          sendJson(res, 202, { job: serializePipelineJob(startJob(actionId)) });
          return;
        }

        if (req.method === 'POST' && url.pathname === '/__reel-pipeline/cancel') {
          if (!cancelJob()) {
            sendJson(res, 409, { error: 'No running pipeline job.' });
            return;
          }

          sendJson(res, 202, { job: serializePipelineJob(currentJob) });
          return;
        }

        sendJson(res, 404, { error: 'Unknown pipeline endpoint.' });
      });
    },
  };
};

export default defineConfig({
  plugins: [reelPipelinePlugin(), audioNoStorePlugin(), react()],
  server: {
    host: '0.0.0.0',
    port: 5174,
    fs: {
      allow: [projectRoot],
    },
  },
  build: {
    outDir: 'dist',
  },
});

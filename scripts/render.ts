import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AUDIO_SAMPLE_RATE } from '../src/soundDesign';
import { type RenderProfile } from '../src/remotion/Film';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

type ExportSize = '1080' | '4k';

type RenderOptions = {
  concurrency: number;
  frameRange: [number, number] | null;
  output?: string;
  sampleSeconds: number | null;
  size: ExportSize;
};

const usage = [
  'Usage: tsx scripts/render.ts --size=1080',
  '       tsx scripts/render.ts --size=4k',
  '       tsx scripts/render.ts --size=4k --sample=10',
  '',
  'Options:',
  '  --output renders/file.mp4',
  '  --frames 0-599',
  '  --concurrency 6',
].join('\n');

const defaultConcurrency = () => Math.max(2, Math.min(8, os.cpus().length - 2));

const parseFrameRange = (value: string): [number, number] => {
  const match = value.match(/^(\d+)-(\d+)$/);
  if (!match) throw new Error(`Invalid --frames value "${value}". Expected "start-end".\n\n${usage}`);

  const start = Number(match[1]);
  const end = Number(match[2]);
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start) {
    throw new Error(
      `Invalid --frames value "${value}". Expected non-negative ascending frame numbers.\n\n${usage}`,
    );
  }

  return [start, end];
};

const parseOptions = (): RenderOptions => {
  const args = process.argv.slice(2);
  const options: RenderOptions = {
    concurrency: defaultConcurrency(),
    frameRange: null,
    sampleSeconds: null,
    size: '4k',
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === '--size') {
      const size = args[++index];
      if (size !== '1080' && size !== '4k') throw new Error(`Unsupported size "${size}".\n\n${usage}`);
      options.size = size;
    } else if (arg.startsWith('--size=')) {
      const size = arg.slice('--size='.length);
      if (size !== '1080' && size !== '4k') throw new Error(`Unsupported size "${size}".\n\n${usage}`);
      options.size = size;
    } else if (arg === '--output') {
      options.output = args[++index];
    } else if (arg.startsWith('--output=')) {
      options.output = arg.slice('--output='.length);
    } else if (arg === '--frames') {
      options.frameRange = parseFrameRange(args[++index]);
    } else if (arg.startsWith('--frames=')) {
      options.frameRange = parseFrameRange(arg.slice('--frames='.length));
    } else if (arg === '--sample') {
      options.sampleSeconds = Number(args[++index]);
    } else if (arg.startsWith('--sample=')) {
      options.sampleSeconds = Number(arg.slice('--sample='.length));
    } else if (arg === '--concurrency') {
      options.concurrency = Number(args[++index]);
    } else if (arg.startsWith('--concurrency=')) {
      options.concurrency = Number(arg.slice('--concurrency='.length));
    } else if (arg === '--help' || arg === '-h') {
      console.log(usage);
      process.exit(0);
    } else {
      throw new Error(`Unknown argument "${arg}".\n\n${usage}`);
    }
  }

  if (!Number.isInteger(options.concurrency) || options.concurrency < 1) {
    throw new Error(`Invalid --concurrency value "${options.concurrency}".\n\n${usage}`);
  }

  if (
    options.sampleSeconds !== null &&
    (!Number.isFinite(options.sampleSeconds) || options.sampleSeconds <= 0)
  ) {
    throw new Error(`Invalid --sample value "${options.sampleSeconds}".\n\n${usage}`);
  }

  return options;
};

const renderProfileForSize = (size: ExportSize): RenderProfile => (size === '4k' ? '4k' : '1080p');

const fpsForSize = () => 30;

const outputPathForSize = (size: ExportSize, sampleSeconds: number | null) => {
  if (sampleSeconds !== null) {
    const suffix = `${sampleSeconds.toString().replace('.', '_')}s`;
    return `renders/reelengine-${size === '4k' ? '4k' : '1080p'}-sample-${suffix}.mp4`;
  }

  return `renders/reelengine-${size === '4k' ? '4k' : '1080p'}.mp4`;
};

const main = async () => {
  const options = parseOptions();
  const renderProfile = renderProfileForSize(options.size);
  const compositionFps = fpsForSize();
  const frameRange: [number, number] | null =
    options.frameRange ??
    (options.sampleSeconds === null
      ? null
      : [0, Math.max(0, Math.round(options.sampleSeconds * compositionFps) - 1)]);
  const outputLocation = path.resolve(
    projectRoot,
    options.output ?? outputPathForSize(options.size, options.sampleSeconds),
  );
  const entryPoint = path.join(projectRoot, 'src', 'remotion', 'index.ts');

  await fs.mkdir(path.dirname(outputLocation), { recursive: true });

  console.log(`Rendering reelengine demo: ${options.size === '4k' ? '4K' : '1080p'} H.264 MP4`);
  console.log(`Output: ${path.relative(projectRoot, outputLocation)}`);
  if (frameRange) console.log(`Frame range: ${frameRange[0]}-${frameRange[1]}`);
  console.log(`Concurrency: ${options.concurrency}`);

  const serveUrl = await bundle({
    entryPoint,
    onProgress: (progress) => {
      const percent = Math.round(progress <= 1 ? progress * 100 : progress);
      if (percent % 10 === 0) console.log(`Bundle ${percent}%`);
    },
    publicDir: path.join(projectRoot, 'public'),
    rootDir: projectRoot,
  });

  const inputProps = { renderProfile };

  const composition = await selectComposition({
    id: 'ReelengineDemo',
    inputProps,
    serveUrl,
  });

  let lastReportedProgress = -1;

  await renderMedia({
    audioBitrate: '320K',
    audioCodec: 'aac',
    // 'angle' gives headless Chrome a real (Metal-backed on macOS) WebGL context
    // so the react-three-fiber shot renders. Without it Remotion's default
    // SwiftShader backend fails to create a GL context for three.js.
    chromiumOptions: { gl: 'angle' },
    codec: 'h264',
    colorSpace: 'bt709',
    composition,
    concurrency: options.concurrency,
    crf: options.size === '4k' ? 12 : 14,
    frameRange,
    inputProps,
    outputLocation,
    overwrite: true,
    pixelFormat: 'yuv420p',
    sampleRate: AUDIO_SAMPLE_RATE,
    serveUrl,
    x264Preset: 'slow',
    onProgress: ({ progress, renderedFrames, encodedFrames }) => {
      const percent = Math.floor(progress * 100);
      if (percent !== lastReportedProgress) {
        lastReportedProgress = percent;
        process.stdout.write(`\rRender ${percent}% (${renderedFrames} rendered, ${encodedFrames} encoded)`);
      }
    },
  });

  process.stdout.write('\n');
  console.log(`Done: ${outputLocation}`);
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

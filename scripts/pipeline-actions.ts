export type PipelineActionId = 'render-1080' | 'render-4k' | 'export-gif';

export type PipelineStep = {
  args: string[];
  command: string;
  label: string;
};

export type PipelineAction = {
  id: PipelineActionId;
  label: string;
  outputPath?: string;
  steps: PipelineStep[];
};

export const PIPELINE_ACTIONS: Record<PipelineActionId, PipelineAction> = {
  'render-1080': {
    id: 'render-1080',
    label: 'Export 1080p',
    outputPath: 'renders/reelengine-1080p.mp4',
    steps: [{ command: 'npm', args: ['run', 'render:1080'], label: 'Render 1080p' }],
  },
  'render-4k': {
    id: 'render-4k',
    label: 'Export 4K',
    outputPath: 'renders/reelengine-4k.mp4',
    steps: [{ command: 'npm', args: ['run', 'render:4k'], label: 'Render 4K' }],
  },
  'export-gif': {
    id: 'export-gif',
    label: 'Export GIF',
    outputPath: 'renders/reelengine.gif',
    steps: [
      { command: 'npm', args: ['run', 'render:1080'], label: 'Render 1080p source for GIF' },
      {
        command: 'ffmpeg',
        args: [
          '-y',
          '-i',
          'renders/reelengine-1080p.mp4',
          '-vf',
          'fps=15,scale=960:-1:flags=lanczos,palettegen=max_colors=256:stats_mode=diff',
          'renders/reelengine-palette.png',
        ],
        label: 'Generate GIF palette',
      },
      {
        command: 'ffmpeg',
        args: [
          '-y',
          '-i',
          'renders/reelengine-1080p.mp4',
          '-i',
          'renders/reelengine-palette.png',
          '-filter_complex',
          'fps=15,scale=960:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle',
          'renders/reelengine.gif',
        ],
        label: 'Encode GIF with dithering',
      },
    ],
  },
};

export const pipelineActionIds = Object.keys(PIPELINE_ACTIONS) as PipelineActionId[];

export const isPipelineActionId = (value: string): value is PipelineActionId =>
  pipelineActionIds.includes(value as PipelineActionId);

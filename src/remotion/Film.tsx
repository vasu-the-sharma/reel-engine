import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { FilmStage } from '../capture/FilmStage';
import { SoundDesign } from './SoundDesign';

export type RenderProfile = '1080p' | '4k';

export type FilmProps = {
  renderProfile?: RenderProfile;
};

export const Film = (_props: FilmProps) => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ background: '#000000' }}>
      <FilmStage frame={frame} />
      <SoundDesign />
    </AbsoluteFill>
  );
};

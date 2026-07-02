import { Composition, type CalculateMetadataFunction } from 'remotion';
import { FPS, TOTAL_FRAMES } from '../shotlist';
import { Film, type FilmProps } from './Film';

const defaultProps: FilmProps = {
  renderProfile: '4k',
};

// Both profiles share the same frame rate as the shot list (FPS) so shot timing
// never has to be rescaled — only the output resolution changes.
const calculateMetadata: CalculateMetadataFunction<FilmProps> = ({ props }) => {
  const renderProfile = props.renderProfile ?? defaultProps.renderProfile;

  if (renderProfile === '1080p') {
    return {
      durationInFrames: TOTAL_FRAMES,
      fps: FPS,
      height: 1080,
      props: { ...props, renderProfile },
      width: 1920,
    };
  }

  return {
    durationInFrames: TOTAL_FRAMES,
    fps: FPS,
    height: 2160,
    props: { ...props, renderProfile: '4k' },
    width: 3840,
  };
};

export const RemotionRoot = () => {
  return (
    <Composition
      id="ReelengineDemo"
      component={Film}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={3840}
      height={2160}
      defaultProps={defaultProps}
      calculateMetadata={calculateMetadata}
    />
  );
};

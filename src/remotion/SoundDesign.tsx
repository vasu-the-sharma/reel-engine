import { Audio, Sequence, staticFile } from 'remotion';
import { SOUND_DESIGN_CUES, sfxPath } from '../soundDesign';

// No music bed ships by default (see README) — once you've added a file under
// public/audio/music/, wire it in here with an <Audio> Sequence covering
// [0, TOTAL_FRAMES) the same way the SFX cues below are wired.
export const SoundDesign = () => (
  <>
    {SOUND_DESIGN_CUES.map((cue) => (
      <Sequence key={`${cue.description}-${cue.frame}`} from={cue.frame} layout="none">
        <Audio
          name={cue.description}
          src={staticFile(sfxPath(cue.asset).replace(/^\//, ''))}
          volume={cue.volume}
        />
      </Sequence>
    ))}
  </>
);

import { he } from '../i18n/he';
import cheeringRaw from '../assets/mascot/bear/cheering.svg?raw';
import explainingRaw from '../assets/mascot/bear/explaining.svg?raw';
import happyRaw from '../assets/mascot/bear/happy.svg?raw';
import sleepyRaw from '../assets/mascot/bear/sleepy.svg?raw';
import thinkingRaw from '../assets/mascot/bear/thinking.svg?raw';

export type MascotName = 'bear';
export type MascotMood = 'happy' | 'thinking' | 'cheering' | 'explaining' | 'sleepy';

const BEAR_SVGS: Record<MascotMood, string> = {
  happy: happyRaw,
  thinking: thinkingRaw,
  cheering: cheeringRaw,
  explaining: explainingRaw,
  sleepy: sleepyRaw,
};

interface MascotProps {
  name?: MascotName;
  mood?: MascotMood;
  /** Animates the mouth open/closed while narration is speaking. */
  talking?: boolean;
  className?: string;
}

/**
 * The site mascot (bear). Single shared component; pose art lives in
 * `src/assets/mascot/bear/*.svg` and is inlined so it animates with CSS.
 */
export default function Mascot({
  name = 'bear',
  mood = 'happy',
  talking = false,
  className,
}: MascotProps) {
  const svg = BEAR_SVGS[mood];
  void name;
  return (
    <span
      className={`mascot${talking ? ' mascot-talking' : ''}${className ? ` ${className}` : ''}`}
      role="img"
      aria-label={he.common.mascotAlt}
      data-name={name}
      data-pose={mood}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

import { he } from '../i18n/he';
import { getBearOutfit } from '../lib/storage';
import { BearAccessoryLayers, furOf } from './BearLayers';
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
  outfit,
}: MascotProps & { outfit?: import('../lib/storage').BearOutfit }) {
  const svg = BEAR_SVGS[mood];
  void name;
  const active = outfit ?? getBearOutfit();
  const fur = furOf(active);
  const inner = svg
    .replaceAll('#8b5e3c', fur.dark)
    .replaceAll('#a06a42', fur.main)
    .replaceAll('#f3d9b8', fur.light)
    .replaceAll('#d9a066', fur.dark);
  const body = inner.replace(
    '</svg>',
    '<g class="bear-body-extra"><ellipse cx="78" cy="252" rx="17" ry="11" fill="#8b5e3c"/><ellipse cx="122" cy="252" rx="17" ry="11" fill="#8b5e3c"/><ellipse cx="78" cy="256" rx="10" ry="6" fill="#f3d9b8"/><ellipse cx="122" cy="256" rx="10" ry="6" fill="#f3d9b8"/></g></svg>',
  );
  return (
    <span
      className={`mascot${talking ? ' mascot-talking' : ''}${className ? ` ${className}` : ''}`}
      role="img"
      aria-label={he.common.mascotAlt}
      data-name={name}
      data-pose={mood}
      data-fullbody="true"
      data-character={active.character ?? 'bear'}
      data-fur={active.fur}
      data-hat={active.hat}
      data-accessory={active.accessory}
      data-shirt={active.shirt}
      data-pants={active.pants}
      data-shoes={active.shoes ?? 'classic'}
    >
      <span dangerouslySetInnerHTML={{ __html: body }} />
      <svg
        className="bear-overlay"
        viewBox="0 0 200 200"
        aria-hidden="true"
        focusable="false"
      >
        <BearAccessoryLayers outfit={active} />
      </svg>
    </span>
  );
}

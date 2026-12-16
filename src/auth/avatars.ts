import bear01 from '../assets/avatars/bear-01.svg';
import bear02 from '../assets/avatars/bear-02.svg';
import bear03 from '../assets/avatars/bear-03.svg';
import bear04 from '../assets/avatars/bear-04.svg';
import bear05 from '../assets/avatars/bear-05.svg';
import bear06 from '../assets/avatars/bear-06.svg';
import bear07 from '../assets/avatars/bear-07.svg';
import bear08 from '../assets/avatars/bear-08.svg';
import bear09 from '../assets/avatars/bear-09.svg';
import bear10 from '../assets/avatars/bear-10.svg';
import bear11 from '../assets/avatars/bear-11.svg';
import bear12 from '../assets/avatars/bear-12.svg';

/**
 * The avatar set (§23.6): adding an avatar = one new SVG file in
 * src/assets/avatars/ + one entry here.
 */
export interface AvatarDef {
  id: string;
  src: string;
}

export const AVATARS: AvatarDef[] = [
  { id: 'bear-01', src: bear01 },
  { id: 'bear-02', src: bear02 },
  { id: 'bear-03', src: bear03 },
  { id: 'bear-04', src: bear04 },
  { id: 'bear-05', src: bear05 },
  { id: 'bear-06', src: bear06 },
  { id: 'bear-07', src: bear07 },
  { id: 'bear-08', src: bear08 },
  { id: 'bear-09', src: bear09 },
  { id: 'bear-10', src: bear10 },
  { id: 'bear-11', src: bear11 },
  { id: 'bear-12', src: bear12 },
];

export function avatarById(id: string | null | undefined): AvatarDef {
  return AVATARS.find((a) => a.id === id) ?? AVATARS[0];
}

import type { BearOutfit, CharacterId } from '../lib/storage';

/**
 * §74 original inline-SVG layers over the FULL-BODY bear (§74.1).
 * Fur recoloring happens in Mascot.tsx; layers here draw pants first
 * (below the torso), then shirt, face accessories and hat.
 *
 * §66.4: every item also names the model part it attaches to, and
 * (optionally) the characters it fits. The 3D preview uses the same
 * metadata so an item can never attach to a missing part.
 */

export type ClothingPart = 'head' | 'torso' | 'legs' | 'feet';

export interface DressupItemDef {
  id: string;
  labelHe: string;
  starCost: number;
  part: ClothingPart;
  /** Characters this item fits; undefined = all characters. */
  fits?: CharacterId[];
}

export const FUR_CHARACTERS: CharacterId[] = ['bear', 'fox'];

export interface FurDef extends DressupItemDef {
  main: string;
  dark: string;
  light: string;
}

export const FUR_COLORS: FurDef[] = [
  { id: 'brown', labelHe: 'חום קלאסי', main: '#a06a42', dark: '#8b5e3c', light: '#f3d9b8', starCost: 0, part: 'head', fits: FUR_CHARACTERS },
  { id: 'honey', labelHe: 'דבש זהוב', main: '#d9a441', dark: '#b97f26', light: '#f7e3b0', starCost: 0, part: 'head', fits: FUR_CHARACTERS },
  { id: 'polar', labelHe: 'קוטב לבן', main: '#eef2f5', dark: '#c3cedb', light: '#ffffff', starCost: 5, part: 'head', fits: FUR_CHARACTERS },
  { id: 'caramel', labelHe: 'קרמל', main: '#b07a4a', dark: '#8a5a34', light: '#ecd3ae', starCost: 5, part: 'head', fits: FUR_CHARACTERS },
  { id: 'chocolate', labelHe: 'שוקולד מריר', main: '#5d3a22', dark: '#432818', light: '#a9805c', starCost: 15, part: 'head', fits: FUR_CHARACTERS },
  { id: 'lavender', labelHe: 'סגול בהיר', main: '#a78bca', dark: '#8563ad', light: '#e6dcf7', starCost: 15, part: 'head', fits: FUR_CHARACTERS },
  { id: 'sky', labelHe: 'שמיים כחולים', main: '#7db8dd', dark: '#5593bd', light: '#d8eefb', starCost: 30, part: 'head', fits: FUR_CHARACTERS },
  { id: 'mint', labelHe: 'מנטה ירוקה', main: '#7fd1ae', dark: '#4fae87', light: '#d9f5e8', starCost: 30, part: 'head', fits: FUR_CHARACTERS },
  { id: 'coral', labelHe: 'ורוד אלמוג', main: '#f49ac1', dark: '#d96f9e', light: '#fde3ef', starCost: 50, part: 'head', fits: FUR_CHARACTERS },
  { id: 'slate', labelHe: 'אפור צפחה', main: '#8d99ae', dark: '#6b778f', light: '#dde3ec', starCost: 50, part: 'head', fits: FUR_CHARACTERS },
  { id: 'none', labelHe: 'בלי צבע', main: '#a06a42', dark: '#8b5e3c', light: '#f3d9b8', starCost: 0, part: 'head', fits: FUR_CHARACTERS },
];

export const HATS: DressupItemDef[] = [
  { id: 'none', labelHe: 'בלי כובע', starCost: 0, part: 'head' },
  { id: 'graduation', labelHe: 'כובע בוגרים', starCost: 5, part: 'head' },
  { id: 'explorer', labelHe: 'כובע חוקרים', starCost: 15, part: 'head' },
  { id: 'crown', labelHe: 'כתר זהב', starCost: 30, part: 'head' },
  { id: 'astronaut', labelHe: 'קסדת חלל', starCost: 50, part: 'head' },
  { id: 'propeller', labelHe: 'כובע מדחף', starCost: 15, part: 'head' },
  { id: 'wizard', labelHe: 'כובע קוסמים', starCost: 15, part: 'head' },
  { id: 'chef', labelHe: 'כובע שף', starCost: 30, part: 'head' },
  { id: 'visor', labelHe: 'מצחייה', starCost: 5, part: 'head' },
  { id: 'beanie', labelHe: 'כובע צמר', starCost: 5, part: 'head' },
];

export const ACCESSORIES: DressupItemDef[] = [
  { id: 'none', labelHe: 'בלי אביזר', starCost: 0, part: 'head' },
  { id: 'smart', labelHe: 'משקפיים עגולים', starCost: 0, part: 'head' },
  { id: 'star', labelHe: 'משקפי כוכבים', starCost: 5, part: 'head' },
  { id: 'pixel', labelHe: 'משקפי פיקסל', starCost: 15, part: 'head' },
  { id: 'bowtie', labelHe: 'עניבת פרפר', starCost: 0, part: 'torso' },
  { id: 'tie', labelHe: 'עניבה אדומה', starCost: 5, part: 'torso' },
  { id: 'cape', labelHe: 'גלימת גיבורים', starCost: 30, part: 'torso' },
  { id: 'scarf', labelHe: 'צעיף', starCost: 15, part: 'torso' },
  { id: 'medal', labelHe: 'מדליית זהב', starCost: 30, part: 'torso' },
  { id: 'backpack', labelHe: 'תיק גב', starCost: 15, part: 'torso' },
];

/** Back-compat alias for §72 imports. */
export const GLASSES = ACCESSORIES;

export const SHIRTS: DressupItemDef[] = [
  { id: 'classic', labelHe: 'חולצה קלאסית', starCost: 0, part: 'torso' },
  { id: 'royal-kit', labelHe: 'חולצת כדורגל מלכותית', starCost: 0, part: 'torso' },
  { id: 'lab', labelHe: 'חלוק מדענים', starCost: 15, part: 'torso' },
  { id: 'space', labelHe: 'חולצת אסטרונאוט', starCost: 50, part: 'torso' },
  { id: 'hero', labelHe: 'חולצת גיבורים', starCost: 30, part: 'torso' },
  { id: 'sailor', labelHe: 'חולצת פסים', starCost: 5, part: 'torso' },
  { id: 'hoodie', labelHe: 'קפוצ׳ון', starCost: 15, part: 'torso' },
  { id: 'explorer', labelHe: 'אפוד חוקרים', starCost: 30, part: 'torso' },
  { id: 'tuxedo', labelHe: 'מקטורן חגיגי', starCost: 30, part: 'torso' },
  { id: 'tiedye', labelHe: 'חולצה צבעונית', starCost: 15, part: 'torso' },
  { id: 'none', labelHe: 'בלי חולצה', starCost: 0, part: 'torso' },
];

export const PANTS: DressupItemDef[] = [
  { id: 'classic', labelHe: 'מכנסיים קלאסיים', starCost: 0, part: 'legs' },
  { id: 'royal-kit', labelHe: 'מכנסי כדורגל מלכותיים', starCost: 0, part: 'legs' },
  { id: 'jeans', labelHe: 'מכנסי ג׳ינס', starCost: 5, part: 'legs' },
  { id: 'space', labelHe: 'מכנסי אסטרונאוט', starCost: 50, part: 'legs' },
  { id: 'cargo', labelHe: 'מכנסי חוקרים', starCost: 15, part: 'legs' },
  { id: 'sport', labelHe: 'מכנסי ספורט', starCost: 5, part: 'legs' },
  { id: 'scientist', labelHe: 'מכנסי מדענים', starCost: 15, part: 'legs' },
  { id: 'tuxedo', labelHe: 'מכנסיים חגיגיים', starCost: 30, part: 'legs' },
  { id: 'pajama', labelHe: 'מכנסי כוכבים', starCost: 15, part: 'legs' },
  { id: 'rainbow', labelHe: 'מכנסי קשת', starCost: 30, part: 'legs' },
  { id: 'none', labelHe: 'בלי מכנסיים', starCost: 0, part: 'legs' },
];

export function furOf(outfit: BearOutfit) {
  return FUR_COLORS.find((f) => f.id === outfit.fur) ?? FUR_COLORS[0]!;
}

/** §65.1: characters whose clothing templates an item fits. */
export const SHOES: DressupItemDef[] = [
  { id: 'classic', labelHe: 'נעליים קלאסיות', starCost: 0, part: 'feet' },
  { id: 'sport', labelHe: 'נעלי ספורט', starCost: 0, part: 'feet' },
  { id: 'boots', labelHe: 'מגפיים', starCost: 5, part: 'feet' },
  { id: 'sneakers', labelHe: 'סניקרס צבעוניות', starCost: 15, part: 'feet' },
  { id: 'sandals', labelHe: 'סנדלים', starCost: 5, part: 'feet' },
  { id: 'none', labelHe: 'בלי נעליים', starCost: 0, part: 'feet' },
];

function ShoesLayer({ shoes }: { shoes: string }) {
  switch (shoes) {
    case 'sport':
      return (
        <g data-accessory="shoes-sport">
          <ellipse cx="76" cy="244" rx="18" ry="8" fill="#e63946" />
          <ellipse cx="124" cy="244" rx="18" ry="8" fill="#e63946" />
        </g>
      );
    case 'boots':
      return (
        <g data-accessory="shoes-boots">
          <rect x="64" y="228" width="22" height="18" rx="4" fill="#7a4a21" />
          <rect x="114" y="228" width="22" height="18" rx="4" fill="#7a4a21" />
        </g>
      );
    case 'sneakers':
      return (
        <g data-accessory="shoes-sneakers">
          <ellipse cx="76" cy="244" rx="18" ry="8" fill="#3ec1d3" />
          <ellipse cx="124" cy="244" rx="18" ry="8" fill="#ff8fab" />
        </g>
      );
    case 'sandals':
      return (
        <g data-accessory="shoes-sandals">
          <ellipse cx="76" cy="244" rx="16" ry="7" fill="#c99a5b" />
          <ellipse cx="124" cy="244" rx="16" ry="7" fill="#c99a5b" />
        </g>
      );
    case 'none':
      return null;
    case 'classic':
    default:
      return (
        <g data-accessory="shoes-classic">
          <ellipse cx="76" cy="244" rx="16" ry="7" fill="#8b5e3c" />
          <ellipse cx="124" cy="244" rx="16" ry="7" fill="#8b5e3c" />
        </g>
      );
  }
}

function CrownEmblem({ cx, cy, s = 1 }: { cx: number; cy: number; s?: number }) {
  return (
    <g
      transform={`translate(${cx} ${cy}) scale(${s})`}
      fill="#d4af37"
      stroke="#8a6d1f"
      strokeWidth="0.8"
    >
      <polygon points="-7,4 -5,-4 -2,0 0,-6 2,0 5,-4 7,4" />
      <circle cx="0" cy="-6" r="1.4" />
    </g>
  );
}

function HatLayer({ hat }: { hat: string }) {
  switch (hat) {
    case 'graduation':
      return (
        <g data-accessory="hat-graduation">
          <polygon points="100,8 158,30 100,52 42,30" fill="#241d4f" />
          <rect x="78" y="34" width="44" height="18" rx="4" fill="#241d4f" />
          <line x1="150" y1="32" x2="150" y2="58" stroke="#f5a623" strokeWidth="4" strokeLinecap="round" />
          <circle cx="150" cy="62" r="5" fill="#f5a623" />
        </g>
      );
    case 'explorer':
      return (
        <g data-accessory="hat-explorer">
          <ellipse cx="100" cy="44" rx="62" ry="13" fill="#c99a5b" />
          <path d="M70 44 Q100 18 130 44" fill="#b07a3f" />
          <rect x="72" y="36" width="56" height="8" fill="#7a4a21" />
        </g>
      );
    case 'crown':
      return (
        <g data-accessory="hat-crown">
          <polygon points="62,52 70,24 88,42 100,18 112,42 130,24 138,52" fill="#ffd166" stroke="#b8860b" strokeWidth="3" />
          <circle cx="100" cy="44" r="5" fill="#ff5d8f" />
          <circle cx="74" cy="46" r="4" fill="#7db8dd" />
          <circle cx="126" cy="46" r="4" fill="#7bf1a8" />
        </g>
      );
    case 'astronaut':
      return (
        <g data-accessory="hat-astronaut">
          <circle cx="100" cy="84" r="58" fill="none" stroke="#dfe6ee" strokeWidth="9" />
          <circle cx="100" cy="84" r="48" fill="#bfe3ff" opacity="0.35" />
        </g>
      );
    case 'propeller':
      return (
        <g data-accessory="hat-propeller">
          <path d="M96 30 Q100 10 104 30" fill="#ff5d8f" />
          <g className="propeller-spin">
            <ellipse cx="82" cy="12" rx="20" ry="5" fill="#f5a623" />
            <ellipse cx="118" cy="12" rx="20" ry="5" fill="#7db8dd" />
          </g>
          <circle cx="100" cy="14" r="5" fill="#241d4f" />
        </g>
      );
    case 'wizard':
      return (
        <g data-accessory="hat-wizard">
          <polygon points="100,2 128,58 72,58" fill="#5b4bdb" />
          <ellipse cx="100" cy="60" rx="44" ry="9" fill="#4a3ec2" />
          <circle cx="96" cy="34" r="4" fill="#ffd166" />
          <circle cx="108" cy="46" r="3" fill="#ffd166" />
        </g>
      );
    case 'chef':
      return (
        <g data-accessory="hat-chef">
          <ellipse cx="100" cy="30" rx="34" ry="20" fill="#ffffff" stroke="#c9c2dd" strokeWidth="2" />
          <rect x="72" y="42" width="56" height="14" rx="4" fill="#ffffff" stroke="#c9c2dd" strokeWidth="2" />
        </g>
      );
    case 'visor':
      return (
        <g data-accessory="hat-visor">
          <path d="M64 52 Q100 30 136 52" fill="none" stroke="#e63946" strokeWidth="9" strokeLinecap="round" />
          <ellipse cx="100" cy="56" rx="40" ry="7" fill="#e63946" />
        </g>
      );
    case 'beanie':
      return (
        <g data-accessory="hat-beanie">
          <path d="M64 56 Q100 22 136 56" fill="#3ec1d3" />
          <rect x="62" y="52" width="76" height="12" rx="6" fill="#2a9db1" />
          <circle cx="100" cy="26" r="9" fill="#ffffff" />
        </g>
      );
    default:
      return null;
  }
}

function FaceLayer({ accessory }: { accessory: string }) {
  switch (accessory) {
    case 'smart':
      return (
        <g data-accessory="glasses-smart" fill="none" stroke="#241d4f" strokeWidth="4">
          <circle cx="72" cy="96" r="17" />
          <circle cx="128" cy="96" r="17" />
          <line x1="89" y1="96" x2="111" y2="96" />
          <line x1="55" y1="92" x2="40" y2="86" />
          <line x1="145" y1="92" x2="160" y2="86" />
        </g>
      );
    case 'star':
      return (
        <g data-accessory="glasses-star">
          <path d="M72 78 L77 90 L90 90 L80 98 L84 110 L72 103 L60 110 L64 98 L54 90 L67 90 Z" fill="#ffd166" stroke="#b8860b" strokeWidth="2" />
          <path d="M128 78 L133 90 L146 90 L136 98 L140 110 L128 103 L116 110 L120 98 L110 90 L123 90 Z" fill="#ffd166" stroke="#b8860b" strokeWidth="2" />
        </g>
      );
    case 'pixel':
      return (
        <g data-accessory="glasses-pixel" fill="#241d4f">
          <rect x="52" y="84" width="38" height="16" rx="3" />
          <rect x="110" y="84" width="38" height="16" rx="3" />
          <rect x="90" y="88" width="20" height="5" />
        </g>
      );
    case 'bowtie':
      return (
        <g data-accessory="glasses-bowtie">
          <polygon points="100,152 76,140 76,164" fill="#ff5d8f" />
          <polygon points="100,152 124,140 124,164" fill="#ff5d8f" />
          <circle cx="100" cy="152" r="6" fill="#c2185b" />
        </g>
      );
    case 'tie':
      return (
        <g data-accessory="glasses-tie">
          <polygon points="94,148 102,148 104,158 98,176 92,158" fill="#e63946" />
          <rect x="93" y="142" width="10" height="8" rx="2" fill="#b81f2d" />
        </g>
      );
    case 'cape':
      return (
        <g data-accessory="glasses-cape">
          <path d="M52 120 Q20 160 34 196 L100 178 L166 196 Q180 160 148 120 Q100 138 52 120Z" fill="#e63946" opacity="0.9" />
        </g>
      );
    case 'scarf':
      return (
        <g data-accessory="glasses-scarf">
          <path d="M62 138 Q100 156 138 138 L134 158 Q100 172 66 158Z" fill="#3ec1d3" />
          <rect x="122" y="150" width="14" height="30" rx="5" fill="#3ec1d3" transform="rotate(12 129 165)" />
        </g>
      );
    case 'medal':
      return (
        <g data-accessory="glasses-medal">
          <path d="M92 150 L100 168 L108 150" fill="none" stroke="#3ec1d3" strokeWidth="4" />
          <circle cx="100" cy="176" r="10" fill="#ffd166" stroke="#b8860b" strokeWidth="2" />
          <text x="100" y="180" textAnchor="middle" fontSize="11" fill="#8a6d1f">★</text>
        </g>
      );
    case 'backpack':
      return (
        <g data-accessory="glasses-backpack">
          <rect x="138" y="120" width="34" height="44" rx="8" fill="#7db8dd" stroke="#5593bd" strokeWidth="3" />
          <rect x="146" y="132" width="18" height="14" rx="3" fill="#5593bd" />
          <path d="M146 120 Q155 108 164 120" fill="none" stroke="#5593bd" strokeWidth="4" />
        </g>
      );
    default:
      return null;
  }
}

function ShirtLayer({ shirt }: { shirt: string }) {
  switch (shirt) {
    case 'royal-kit':
      return (
        <g data-accessory="shirt-royal-kit">
          <path d="M64 142 L136 142 L148 196 L116 196 L112 172 L88 172 L84 196 L52 196Z" fill="#ffffff" stroke="#c9c2dd" strokeWidth="2" />
          <polygon points="88,142 112,142 104,156 96,156" fill="#14532d" />
          <rect x="52" y="150" width="18" height="9" fill="#14532d" transform="rotate(-24 61 155)" />
          <rect x="130" y="150" width="18" height="9" fill="#14532d" transform="rotate(24 139 155)" />
          <line x1="66" y1="146" x2="58" y2="172" stroke="#8e2a3c" strokeWidth="4" />
          <line x1="72" y1="146" x2="64" y2="172" stroke="#8e2a3c" strokeWidth="4" />
          <line x1="78" y1="146" x2="70" y2="172" stroke="#8e2a3c" strokeWidth="4" />
          <line x1="134" y1="146" x2="142" y2="172" stroke="#8e2a3c" strokeWidth="4" />
          <line x1="128" y1="146" x2="136" y2="172" stroke="#8e2a3c" strokeWidth="4" />
          <line x1="122" y1="146" x2="130" y2="172" stroke="#8e2a3c" strokeWidth="4" />
          <CrownEmblem cx={118} cy={162} s={0.9} />
        </g>
      );
    case 'lab':
      return (
        <g data-accessory="outfit-lab">
          <path d="M72 148 L128 148 L140 196 L60 196Z" fill="#ffffff" stroke="#b9c4d6" strokeWidth="3" />
          <line x1="100" y1="150" x2="100" y2="194" stroke="#b9c4d6" strokeWidth="3" />
          <rect x="106" y="164" width="20" height="14" rx="2" fill="#e8eef7" stroke="#b9c4d6" strokeWidth="2" />
        </g>
      );
    case 'space':
      return (
        <g data-accessory="outfit-space">
          <path d="M66 146 L134 146 L142 196 L58 196Z" fill="#dfe6ee" stroke="#93a5bb" strokeWidth="3" />
          <rect x="84" y="156" width="32" height="22" rx="4" fill="#7db8dd" />
          <circle cx="92" cy="163" r="3.5" fill="#e63946" />
          <circle cx="103" cy="163" r="3.5" fill="#ffd166" />
          <circle cx="92" cy="172" r="3.5" fill="#3ec1d3" />
        </g>
      );
    case 'hero':
      return (
        <g data-accessory="shirt-hero">
          <path d="M64 144 L136 144 L146 196 L54 196Z" fill="#3b6fe0" />
          <polygon points="100,152 112,168 100,184 88,168" fill="#ffd166" />
        </g>
      );
    case 'sailor':
      return (
        <g data-accessory="shirt-sailor">
          <path d="M64 144 L136 144 L144 196 L56 196Z" fill="#ffffff" />
          <rect x="62" y="152" width="76" height="8" fill="#2f6fb2" />
          <rect x="60" y="168" width="80" height="8" fill="#2f6fb2" />
          <rect x="58" y="184" width="84" height="8" fill="#2f6fb2" />
        </g>
      );
    case 'hoodie':
      return (
        <g data-accessory="shirt-hoodie">
          <path d="M66 144 L134 144 L142 196 L58 196Z" fill="#7a5fd0" />
          <path d="M82 144 Q100 158 118 144" fill="none" stroke="#5b4bdb" strokeWidth="5" />
          <rect x="84" y="170" width="32" height="18" rx="5" fill="#5b4bdb" />
        </g>
      );
    case 'explorer':
      return (
        <g data-accessory="outfit-explorer">
          <path d="M66 146 L134 146 L140 196 L60 196Z" fill="#8a6d3b" />
          <rect x="78" y="162" width="18" height="16" rx="3" fill="#6d5228" />
          <rect x="104" y="162" width="18" height="16" rx="3" fill="#6d5228" />
          <line x1="100" y1="148" x2="100" y2="194" stroke="#5d4522" strokeWidth="3" />
        </g>
      );
    case 'tuxedo':
      return (
        <g data-accessory="shirt-tuxedo">
          <path d="M64 144 L136 144 L144 196 L56 196Z" fill="#241d4f" />
          <polygon points="100,146 112,160 100,176 88,160" fill="#ffffff" />
          <circle cx="100" cy="158" r="3" fill="#241d4f" />
          <circle cx="100" cy="168" r="3" fill="#241d4f" />
        </g>
      );
    case 'tiedye':
      return (
        <g data-accessory="shirt-tiedye">
          <path d="M64 144 L136 144 L144 196 L56 196Z" fill="#ff8fab" />
          <circle cx="84" cy="162" r="11" fill="#ffd166" opacity="0.85" />
          <circle cx="116" cy="178" r="13" fill="#7bf1a8" opacity="0.85" />
          <circle cx="100" cy="186" r="9" fill="#7db8dd" opacity="0.85" />
        </g>
      );
    case 'none':
      return null;
    case 'classic':
    default:
      return (
        <g data-accessory="shirt-classic">
          <path d="M66 146 L134 146 L140 196 L60 196Z" fill="#e8dcc3" opacity="0.9" />
        </g>
      );
  }
}

function PantsLayer({ pants }: { pants: string }) {
  switch (pants) {
    case 'royal-kit':
      return (
        <g data-accessory="pants-royal-kit">
          <path d="M64 196 L80 226 L98 226 L100 204 L102 226 L120 226 L136 196Z" fill="#ffffff" stroke="#c9c2dd" strokeWidth="2" />
          <rect x="64" y="196" width="72" height="8" fill="#8e2a3c" />
          <line x1="70" y1="206" x2="76" y2="224" stroke="#8e2a3c" strokeWidth="4" />
          <line x1="76" y1="206" x2="82" y2="224" stroke="#8e2a3c" strokeWidth="4" />
          <line x1="124" y1="206" x2="118" y2="224" stroke="#8e2a3c" strokeWidth="4" />
          <line x1="130" y1="206" x2="124" y2="224" stroke="#8e2a3c" strokeWidth="4" />
          <rect x="78" y="220" width="22" height="6" fill="#14532d" />
          <rect x="100" y="220" width="22" height="6" fill="#14532d" />
          <CrownEmblem cx={114} cy={214} s={0.7} />
        </g>
      );
    case 'jeans':
      return (
        <g data-accessory="pants-jeans">
          <path d="M64 196 L84 196 L86 232 L74 232 L70 212 L66 232 L54 232Z" fill="#3b6ea5" />
          <path d="M116 196 L136 196 L146 232 L134 232 L130 212 L126 232 L114 232Z" fill="#3b6ea5" />
        </g>
      );
    case 'space':
      return (
        <g data-accessory="pants-space">
          <path d="M64 196 L136 196 L140 234 L60 234Z" fill="#b9c4d6" stroke="#93a5bb" strokeWidth="2" />
          <circle cx="84" cy="212" r="5" fill="#7db8dd" />
          <circle cx="116" cy="212" r="5" fill="#ffd166" />
        </g>
      );
    case 'cargo':
      return (
        <g data-accessory="pants-cargo">
          <path d="M64 196 L136 196 L138 230 L104 230 L100 210 L96 230 L62 230Z" fill="#8a6d3b" />
          <rect x="66" y="208" width="16" height="14" rx="3" fill="#6d5228" />
          <rect x="118" y="208" width="16" height="14" rx="3" fill="#6d5228" />
        </g>
      );
    case 'sport':
      return (
        <g data-accessory="pants-sport">
          <path d="M64 196 L136 196 L138 232 L104 232 L100 214 L96 232 L62 232Z" fill="#5b4bdb" />
          <line x1="72" y1="200" x2="76" y2="230" stroke="#ffffff" strokeWidth="4" />
          <line x1="128" y1="200" x2="124" y2="230" stroke="#ffffff" strokeWidth="4" />
        </g>
      );
    case 'scientist':
      return (
        <g data-accessory="pants-scientist">
          <path d="M66 196 L134 196 L136 232 L104 232 L100 212 L96 232 L64 232Z" fill="#d8dee9" stroke="#aab6c8" strokeWidth="2" />
        </g>
      );
    case 'tuxedo':
      return (
        <g data-accessory="pants-tuxedo">
          <path d="M64 196 L136 196 L138 234 L60 234Z" fill="#241d4f" />
          <line x1="100" y1="198" x2="100" y2="232" stroke="#ffffff" strokeWidth="3" />
        </g>
      );
    case 'pajama':
      return (
        <g data-accessory="pants-pajama">
          <path d="M64 196 L136 196 L140 234 L60 234Z" fill="#2f3e7a" />
          <text x="84" y="216" fontSize="12" fill="#ffd166">★</text>
          <text x="104" y="224" fontSize="12" fill="#ffd166">★</text>
          <text x="120" y="212" fontSize="10" fill="#ffffff">★</text>
        </g>
      );
    case 'rainbow':
      return (
        <g data-accessory="pants-rainbow">
          <path d="M64 196 L136 196 L140 232 L60 232Z" fill="#ff8fab" />
          <rect x="64" y="204" width="72" height="7" fill="#ffd166" />
          <rect x="64" y="214" width="72" height="7" fill="#7bf1a8" />
          <rect x="64" y="224" width="72" height="7" fill="#7db8dd" />
        </g>
      );
    case 'none':
      return null;
    case 'classic':
    default:
      return (
        <g data-accessory="pants-classic">
          <path d="M66 196 L134 196 L136 230 L104 230 L100 212 L96 230 L64 230Z" fill="#a06a42" opacity="0.55" />
        </g>
      );
  }
}

/** Layers rendered inside the mascot SVG, above the base bear art. */
/** §65.1: original human/fox/robot full-body templates (SVG, site style). */
export function CharacterBodyLayers({ outfit }: { outfit: BearOutfit }) {
  const character = outfit.character ?? 'bear';
  if (character === 'bear') return null;
  if (character === 'fox') {
    return (
      <g data-character="fox">
        <polygon points="52,44 40,14 74,34" fill="#e07b39" />
        <polygon points="148,44 160,14 126,34" fill="#e07b39" />
        <ellipse cx="100" cy="132" rx="34" ry="24" fill="#ffffff" />
        <path d="M100 108 L112 122 L88 122Z" fill="#241d4f" />
        <path d="M86 206 Q100 226 114 206 L118 236 Q100 248 82 236Z" fill="#e07b39" />
      </g>
    );
  }
  if (character === 'robot') {
    return (
      <g data-character="robot">
        <rect x="52" y="70" width="96" height="64" rx="16" fill="#b9c4d6" stroke="#7d8aa0" strokeWidth="3" />
        <circle cx="82" cy="98" r="8" fill="#3ec1d3" />
        <circle cx="118" cy="98" r="8" fill="#3ec1d3" />
        <line x1="88" y1="118" x2="112" y2="118" stroke="#7d8aa0" strokeWidth="4" strokeLinecap="round" />
        <line x1="100" y1="70" x2="100" y2="52" stroke="#7d8aa0" strokeWidth="4" />
        <circle cx="100" cy="48" r="6" fill="#ff8fab" />
        <rect x="66" y="140" width="68" height="56" rx="10" fill="#d8dee9" stroke="#7d8aa0" strokeWidth="3" />
        <circle cx="100" cy="168" r="10" fill="#ffd166" />
      </g>
    );
  }
  // boy / girl: original simple figures with hair + face.
  const girl = character === 'girl';
  return (
    <g data-character={character}>
      <circle cx="100" cy="96" r="34" fill={girl ? '#f2c79b' : '#f7d9b0'} />
      {girl ? (
        <>
          <path d="M62 92 Q100 44 138 92 L138 138 Q128 120 124 138 L76 138 Q72 120 62 138Z" fill="#6d4226" />
          <circle cx="64" cy="84" r="10" fill="#6d4226" />
          <circle cx="136" cy="84" r="10" fill="#6d4226" />
        </>
      ) : (
        <path d="M66 88 Q100 52 134 88 Q100 70 66 88Z" fill="#3d2c1e" />
      )}
      <circle cx="88" cy="98" r="4" fill="#241d4f" />
      <circle cx="112" cy="98" r="4" fill="#241d4f" />
      <path d="M90 112 Q100 120 110 112" fill="none" stroke="#241d4f" strokeWidth="3" strokeLinecap="round" />
      {girl ? <polygon points="88,146 112,146 124,196 76,196" fill="#ff8fab" /> : null}
    </g>
  );
}

export function BearAccessoryLayers({ outfit }: { outfit: BearOutfit }) {
  return (
    <>
      <CharacterBodyLayers outfit={outfit} />
      <PantsLayer pants={outfit.pants} />
      <ShirtLayer shirt={outfit.shirt} />
      <ShoesLayer shoes={outfit.shoes ?? 'classic'} />
      <FaceLayer accessory={outfit.accessory} />
      <HatLayer hat={outfit.hat} />
    </>
  );
}

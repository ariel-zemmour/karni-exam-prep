import type { BearOutfit } from '../lib/storage';

/**
 * §72 original inline-SVG accessory layers over the bear mascot.
 * No external images; Hebrew-only labels live in the dress-up room.
 */

export const FUR_COLORS: { id: string; labelHe: string; main: string; dark: string; light: string; starCost: number }[] = [
  { id: 'brown', labelHe: 'חום קלאסי', main: '#a06a42', dark: '#8b5e3c', light: '#f3d9b8', starCost: 0 },
  { id: 'honey', labelHe: 'דבש זהוב', main: '#d9a441', dark: '#b97f26', light: '#f7e3b0', starCost: 0 },
  { id: 'polar', labelHe: 'קוטב לבן', main: '#eef2f5', dark: '#c3cedb', light: '#ffffff', starCost: 5 },
  { id: 'caramel', labelHe: 'קרמל', main: '#b07a4a', dark: '#8a5a34', light: '#ecd3ae', starCost: 5 },
  { id: 'lavender', labelHe: 'סגול בהיר', main: '#a78bca', dark: '#8563ad', light: '#e6dcf7', starCost: 15 },
  { id: 'sky', labelHe: 'שמיים כחולים', main: '#7db8dd', dark: '#5593bd', light: '#d8eefb', starCost: 30 },
];

export const HATS: { id: string; labelHe: string; starCost: number }[] = [
  { id: 'none', labelHe: 'בלי כובע', starCost: 0 },
  { id: 'graduation', labelHe: 'כובע בוגרים', starCost: 5 },
  { id: 'explorer', labelHe: 'כובע חוקרים', starCost: 15 },
  { id: 'crown', labelHe: 'כתר', starCost: 30 },
  { id: 'astronaut', labelHe: 'קסדת חלל', starCost: 50 },
  { id: 'propeller', labelHe: 'כובע מדחף', starCost: 15 },
];

export const GLASSES: { id: string; labelHe: string; starCost: number }[] = [
  { id: 'none', labelHe: 'בלי משקפיים', starCost: 0 },
  { id: 'smart', labelHe: 'משקפי חכמים', starCost: 0 },
  { id: 'star', labelHe: 'משקפי כוכבים', starCost: 5 },
  { id: 'bowtie', labelHe: 'עניבת פרפר', starCost: 0 },
  { id: 'cape', labelHe: 'גלימת גיבורים', starCost: 30 },
  { id: 'scarf', labelHe: 'צעיף', starCost: 15 },
];

export const OUTFITS: { id: string; labelHe: string; starCost: number }[] = [
  { id: 'none', labelHe: 'קלאסי', starCost: 0 },
  { id: 'lab', labelHe: 'חלוק מדענים', starCost: 15 },
  { id: 'space', labelHe: 'חליפת אסטרונאוט', starCost: 50 },
  { id: 'race', labelHe: 'חולצת מרוצים', starCost: 5 },
  { id: 'explorer', labelHe: 'אפוד חוקרים', starCost: 30 },
];

export function furOf(outfit: BearOutfit) {
  return FUR_COLORS.find((f) => f.id === outfit.fur) ?? FUR_COLORS[0]!;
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
    default:
      return null;
  }
}

function FaceLayer({ glasses }: { glasses: string }) {
  switch (glasses) {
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
    case 'bowtie':
      return (
        <g data-accessory="glasses-bowtie">
          <polygon points="100,152 76,140 76,164" fill="#ff5d8f" />
          <polygon points="100,152 124,140 124,164" fill="#ff5d8f" />
          <circle cx="100" cy="152" r="6" fill="#c2185b" />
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
    default:
      return null;
  }
}

function OutfitLayer({ outfit }: { outfit: string }) {
  switch (outfit) {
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
    case 'race':
      return (
        <g data-accessory="outfit-race">
          <path d="M68 146 L132 146 L138 196 L62 196Z" fill="#e63946" />
          <rect x="68" y="162" width="64" height="10" fill="#ffffff" />
          <text x="100" y="171" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#241d4f">7</text>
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
    default:
      return null;
  }
}

/** Layers rendered inside the mascot SVG, above the base bear art. */
export function BearAccessoryLayers({ outfit }: { outfit: BearOutfit }) {
  return (
    <>
      <OutfitLayer outfit={outfit.outfit} />
      <FaceLayer glasses={outfit.glasses} />
      <HatLayer hat={outfit.hat} />
    </>
  );
}

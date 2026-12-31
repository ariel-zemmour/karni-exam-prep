import { useMemo, useRef, useState } from 'react';
import DressUp3DPreview from '../components/DressUp3DPreview';
import type { DressUp3DPreviewHandle } from '../components/DressUp3DPreview';
import {
  ACCESSORIES,
  FUR_COLORS,
  HATS,
  PANTS,
  SHIRTS,
  SHOES,
  type DressupItemDef,
} from '../components/BearLayers';
import { he } from '../i18n/he';
import { useStoreVersion } from '../hooks/useStoreVersion';
import {
  getBearOutfit,
  getTotalStarsBothTracks,
  setBearOutfit,
} from '../lib/storage';
import type { BearOutfit } from '../lib/storage';

type Tab = 'fur' | 'hat' | 'accessory' | 'shirt' | 'pants' | 'shoes';

const TABS: { id: Tab; labelHe: string }[] = [
  { id: 'fur', labelHe: 'צבע פרווה' },
  { id: 'hat', labelHe: 'כובעים' },
  { id: 'accessory', labelHe: 'משקפיים ואביזרים' },
  { id: 'shirt', labelHe: 'חולצות' },
  { id: 'pants', labelHe: 'מכנסיים' },
  { id: 'shoes', labelHe: 'נעליים' },
];

type CharacterId = 'bear' | 'boy' | 'girl' | 'fox' | 'robot';

const CHARACTERS: { id: CharacterId; labelHe: string }[] = [
  { id: 'bear', labelHe: 'דובי' },
  { id: 'boy', labelHe: 'ילד' },
  { id: 'girl', labelHe: 'ילדה' },
  { id: 'fox', labelHe: 'שועל' },
  { id: 'robot', labelHe: 'רובוט' },
];

/** §65.1: which characters each category fits (fur = bear/fox only). */
function fitsCharacter(tab: Tab, character: CharacterId): boolean {
  if (tab === 'fur') return character === 'bear' || character === 'fox';
  return true;
}

/** Original outline icons for the vertical category slots (no external assets). */
function SlotIcon({ tab }: { tab: Tab }) {
  switch (tab) {
    case 'fur':
      return (
        <svg className="dressup-slot-icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="13" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="6" cy="6.5" r="2.4" fill="currentColor" />
          <circle cx="12" cy="4.5" r="2.4" fill="currentColor" />
          <circle cx="18" cy="6.5" r="2.4" fill="currentColor" />
        </svg>
      );
    case 'hat':
      return (
        <svg className="dressup-slot-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 15 Q12 5 19 15 Z" fill="currentColor" />
          <rect x="3" y="15" width="18" height="3.5" rx="1.75" fill="currentColor" />
        </svg>
      );
    case 'accessory':
      return (
        <svg className="dressup-slot-icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="7.5" cy="13" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="16.5" cy="13" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="11.5" y1="13" x2="12.5" y2="13" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case 'shirt':
      return (
        <svg className="dressup-slot-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M8 4 L4 7 L6 11 L8 9.5 V20 H16 V9.5 L18 11 L20 7 L16 4 Q12 8 8 4 Z"
            fill="currentColor"
          />
        </svg>
      );
    case 'pants':
      return (
        <svg className="dressup-slot-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 4 H18 L17 20 H13.5 L12 11 L10.5 20 H7 Z" fill="currentColor" />
        </svg>
      );
    case 'shoes':
      return (
        <svg className="dressup-slot-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M4 14 V7 H8 L10 12 L17 14 Q20 15 20 18 H4 Z"
            fill="currentColor"
          />
        </svg>
      );
  }
}

/** §74.2: inline SVG thumbnail for every option card. */
function Thumb({ tab, id }: { tab: Tab; id: string }) {
  if (tab === 'fur') {
    if (id === 'none') {
      return (
        <svg className="dressup-thumb" viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="18" fill="none" stroke="#c9c2dd" strokeWidth="3" strokeDasharray="5 4" />
          <circle cx="24" cy="24" r="7" fill="#a06a42" opacity="0.65" />
        </svg>
      );
    }
    const f = FUR_COLORS.find((x) => x.id === id) ?? FUR_COLORS[0]!;
    return (
      <svg className="dressup-thumb" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="18" fill={f.main} stroke={f.dark} strokeWidth="2" />
        <ellipse cx="24" cy="30" rx="9" ry="7" fill={f.light} />
      </svg>
    );
  }
  if (tab === 'hat') {
    return (
      <svg className="dressup-thumb" viewBox="0 0 48 48" aria-hidden="true">
        {id === 'graduation' ? (
          <>
            <polygon points="24,10 42,20 24,30 6,20" fill="#241d4f" />
            <rect x="16" y="24" width="16" height="10" rx="2" fill="#241d4f" />
            <line x1="38" y1="22" x2="38" y2="32" stroke="#f5a623" strokeWidth="3" />
          </>
        ) : id === 'crown' ? (
          <polygon points="8,34 12,16 20,28 24,12 28,28 36,16 40,34" fill="#ffd166" stroke="#b8860b" strokeWidth="2" />
        ) : id === 'astronaut' ? (
          <>
            <circle cx="24" cy="24" r="16" fill="none" stroke="#dfe6ee" strokeWidth="5" />
            <circle cx="24" cy="24" r="11" fill="#bfe3ff" opacity="0.6" />
          </>
        ) : id === 'propeller' ? (
          <>
            <ellipse cx="14" cy="16" rx="10" ry="3" fill="#f5a623" />
            <ellipse cx="34" cy="16" rx="10" ry="3" fill="#7db8dd" />
            <path d="M20 30 Q24 16 28 30" fill="#ff5d8f" />
          </>
        ) : id === 'wizard' ? (
          <>
            <polygon points="24,6 36,34 12,34" fill="#5b4bdb" />
            <ellipse cx="24" cy="36" rx="16" ry="4" fill="#4a3ec2" />
          </>
        ) : id === 'chef' ? (
          <>
            <ellipse cx="24" cy="18" rx="14" ry="9" fill="#ffffff" stroke="#c9c2dd" strokeWidth="2" />
            <rect x="14" y="24" width="20" height="8" rx="3" fill="#ffffff" stroke="#c9c2dd" strokeWidth="2" />
          </>
        ) : id === 'visor' ? (
          <>
            <path d="M10 26 Q24 14 38 26" fill="none" stroke="#e63946" strokeWidth="6" />
            <ellipse cx="24" cy="28" rx="16" ry="4" fill="#e63946" />
          </>
        ) : id === 'beanie' ? (
          <>
            <path d="M10 30 Q24 12 38 30" fill="#3ec1d3" />
            <rect x="10" y="28" width="28" height="7" rx="3" fill="#2a9db1" />
            <circle cx="24" cy="14" r="5" fill="#ffffff" />
          </>
        ) : id === 'explorer' ? (
          <>
            <ellipse cx="24" cy="28" rx="20" ry="5" fill="#c99a5b" />
            <path d="M14 28 Q24 14 34 28" fill="#b07a3f" />
          </>
        ) : (
          <circle cx="24" cy="24" r="12" fill="none" stroke="#c9c2dd" strokeWidth="3" strokeDasharray="4 4" />
        )}
      </svg>
    );
  }
  if (tab === 'accessory') {
    return (
      <svg className="dressup-thumb" viewBox="0 0 48 48" aria-hidden="true">
        {id === 'smart' ? (
          <>
            <circle cx="15" cy="22" r="8" fill="none" stroke="#241d4f" strokeWidth="3" />
            <circle cx="33" cy="22" r="8" fill="none" stroke="#241d4f" strokeWidth="3" />
            <line x1="23" y1="22" x2="25" y2="22" stroke="#241d4f" strokeWidth="3" />
          </>
        ) : id === 'star' ? (
          <>
            <path d="M15 12 L18 20 L26 20 L20 25 L22 33 L15 28 L8 33 L10 25 L4 20 L12 20 Z" fill="#ffd166" stroke="#b8860b" strokeWidth="1.5" />
            <path d="M33 12 L36 20 L44 20 L38 25 L40 33 L33 28 L26 33 L28 25 L22 20 L30 20 Z" fill="#ffd166" stroke="#b8860b" strokeWidth="1.5" />
          </>
        ) : id === 'pixel' ? (
          <>
            <rect x="6" y="18" width="16" height="8" rx="2" fill="#241d4f" />
            <rect x="26" y="18" width="16" height="8" rx="2" fill="#241d4f" />
          </>
        ) : id === 'bowtie' ? (
          <>
            <polygon points="24,24 10,16 10,32" fill="#ff5d8f" />
            <polygon points="24,24 38,16 38,32" fill="#ff5d8f" />
            <circle cx="24" cy="24" r="4" fill="#c2185b" />
          </>
        ) : id === 'tie' ? (
          <>
            <polygon points="21,10 27,10 28,16 24,30 20,16" fill="#e63946" />
            <rect x="20" y="6" width="8" height="6" rx="2" fill="#b81f2d" />
          </>
        ) : id === 'cape' ? (
          <path d="M10 12 Q24 30 38 12 L34 36 Q24 30 14 36Z" fill="#e63946" />
        ) : id === 'scarf' ? (
          <>
            <path d="M10 20 Q24 28 38 20 L36 28 Q24 34 12 28Z" fill="#3ec1d3" />
            <rect x="30" y="26" width="7" height="14" rx="3" fill="#3ec1d3" />
          </>
        ) : id === 'medal' ? (
          <>
            <path d="M20 8 L24 20 L28 8" fill="none" stroke="#3ec1d3" strokeWidth="3" />
            <circle cx="24" cy="30" r="10" fill="#ffd166" stroke="#b8860b" strokeWidth="2" />
            <text x="24" y="34" textAnchor="middle" fontSize="11" fill="#8a6d1f">★</text>
          </>
        ) : id === 'backpack' ? (
          <>
            <rect x="14" y="12" width="20" height="26" rx="6" fill="#7db8dd" stroke="#5593bd" strokeWidth="2" />
            <rect x="19" y="22" width="10" height="8" rx="2" fill="#5593bd" />
          </>
        ) : (
          <circle cx="24" cy="24" r="12" fill="none" stroke="#c9c2dd" strokeWidth="3" strokeDasharray="4 4" />
        )}
      </svg>
    );
  }
  if (tab === 'shirt') {
    return (
      <svg className="dressup-thumb" viewBox="0 0 48 48" aria-hidden="true">
        {id === 'none' ? (
          <path
            d="M16 10 L32 10 L38 14 L34 20 L33 38 H15 L14 20 L10 14 Z"
            fill="none"
            stroke="#c9c2dd"
            strokeWidth="2.5"
            strokeDasharray="5 4"
          />
        ) : id === 'royal-kit' ? (
          <>
            <path d="M14 10 L34 10 L40 38 L28 38 L26 26 L22 26 L20 38 L8 38Z" fill="#ffffff" stroke="#c9c2dd" strokeWidth="1.5" />
            <polygon points="20,10 28,10 25,16 23,16" fill="#14532d" />
            <line x1="15" y1="12" x2="12" y2="24" stroke="#8e2a3c" strokeWidth="2.5" />
            <line x1="33" y1="12" x2="36" y2="24" stroke="#8e2a3c" strokeWidth="2.5" />
            <g transform="translate(30 20) scale(0.55)" fill="#d4af37" stroke="#8a6d1f" strokeWidth="0.8">
              <polygon points="-7,4 -5,-4 -2,0 0,-6 2,0 5,-4 7,4" />
            </g>
          </>
        ) : id === 'lab' ? (
          <>
            <path d="M16 10 L32 10 L36 38 L12 38Z" fill="#ffffff" stroke="#b9c4d6" strokeWidth="1.5" />
            <line x1="24" y1="12" x2="24" y2="36" stroke="#b9c4d6" strokeWidth="2" />
          </>
        ) : id === 'space' ? (
          <>
            <path d="M16 10 L32 10 L36 38 L12 38Z" fill="#dfe6ee" stroke="#93a5bb" strokeWidth="1.5" />
            <rect x="19" y="18" width="10" height="8" fill="#7db8dd" />
          </>
        ) : id === 'hero' ? (
          <>
            <path d="M16 10 L32 10 L36 38 L12 38Z" fill="#3b6fe0" />
            <polygon points="24,18 28,24 24,30 20,24" fill="#ffd166" />
          </>
        ) : id === 'sailor' ? (
          <>
            <path d="M16 10 L32 10 L36 38 L12 38Z" fill="#ffffff" stroke="#c9c2dd" strokeWidth="1.5" />
            <rect x="15" y="16" width="18" height="4" fill="#2f6fb2" />
            <rect x="14" y="24" width="20" height="4" fill="#2f6fb2" />
            <rect x="13" y="32" width="22" height="4" fill="#2f6fb2" />
          </>
        ) : id === 'hoodie' ? (
          <>
            <path d="M16 12 L32 12 L36 38 L12 38Z" fill="#7a5fd0" />
            <path d="M19 12 Q24 18 29 12" fill="none" stroke="#5b4bdb" strokeWidth="3" />
            <rect x="19" y="26" width="10" height="8" rx="2" fill="#5b4bdb" />
          </>
        ) : id === 'explorer' ? (
          <>
            <path d="M16 10 L32 10 L36 38 L12 38Z" fill="#8a6d3b" />
            <rect x="18" y="22" width="5" height="6" fill="#6d5228" />
            <rect x="25" y="22" width="5" height="6" fill="#6d5228" />
          </>
        ) : id === 'tuxedo' ? (
          <>
            <path d="M16 10 L32 10 L36 38 L12 38Z" fill="#241d4f" />
            <polygon points="24,12 28,18 24,24 20,18" fill="#ffffff" />
          </>
        ) : id === 'tiedye' ? (
          <>
            <path d="M16 10 L32 10 L36 38 L12 38Z" fill="#ff8fab" />
            <circle cx="20" cy="22" r="5" fill="#ffd166" />
            <circle cx="28" cy="30" r="6" fill="#7bf1a8" />
          </>
        ) : (
          <path d="M16 10 L32 10 L36 38 L12 38Z" fill="#e8dcc3" stroke="#c9b896" strokeWidth="1.5" />
        )}
      </svg>
    );
  }
  if (tab === 'shoes') {
    return (
      <svg className="dressup-thumb" viewBox="0 0 48 48" aria-hidden="true">
        {id === 'none' ? (
          <path
            d="M8 32 V20 H17 L22 27 H33 Q40 29 40 35 H8 Z"
            fill="none"
            stroke="#c9c2dd"
            strokeWidth="2.5"
            strokeDasharray="5 4"
          />
        ) : id === 'boots' ? (
          <>
            <path d="M12 10 H22 V28 L34 32 Q38 34 38 38 H12 Z" fill="#7a4a21" />
            <rect x="12" y="35" width="26" height="4" rx="2" fill="#5a3517" />
          </>
        ) : id === 'sneakers' ? (
          <>
            <path d="M8 32 V22 H16 L21 28 H33 Q40 30 40 35 H8 Z" fill="#3ec1d3" />
            <path d="M25 29 H36 Q39 31 39 34 H25 Z" fill="#ff8fab" />
            <rect x="8" y="34" width="32" height="3" rx="1.5" fill="#ffffff" />
          </>
        ) : id === 'sandals' ? (
          <>
            <rect x="8" y="32" width="32" height="5" rx="2.5" fill="#c99a5b" />
            <path d="M16 32 L24 20 L32 32" fill="none" stroke="#a97a3d" strokeWidth="4" strokeLinecap="round" />
          </>
        ) : id === 'sport' ? (
          <>
            <path d="M8 32 V22 H16 L21 28 H33 Q40 30 40 35 H8 Z" fill="#e63946" />
            <rect x="8" y="34" width="32" height="3" rx="1.5" fill="#ffffff" />
          </>
        ) : (
          <>
            <path d="M8 32 V22 H16 L21 28 H33 Q40 30 40 35 H8 Z" fill="#8b5e3c" />
            <rect x="8" y="34" width="32" height="3" rx="1.5" fill="#6d4528" />
          </>
        )}
      </svg>
    );
  }
  // pants
  return (
    <svg className="dressup-thumb" viewBox="0 0 48 48" aria-hidden="true">
      {id === 'none' ? (
        <path
          d="M13 10 H35 L36 38 H27 L24 22 L21 38 H12 Z"
          fill="none"
          stroke="#c9c2dd"
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />
      ) : id === 'royal-kit' ? (
        <>
          <path d="M12 10 L36 10 L38 36 L27 36 L24 22 L21 36 L10 36Z" fill="#ffffff" stroke="#c9c2dd" strokeWidth="1.5" />
          <rect x="12" y="10" width="24" height="4" fill="#8e2a3c" />
          <line x1="15" y1="16" x2="17" y2="34" stroke="#8e2a3c" strokeWidth="2.5" />
          <line x1="33" y1="16" x2="31" y2="34" stroke="#8e2a3c" strokeWidth="2.5" />
          <rect x="19" y="32" width="10" height="4" fill="#14532d" />
          <g transform="translate(30 26) scale(0.5)" fill="#d4af37" stroke="#8a6d1f" strokeWidth="0.8">
            <polygon points="-7,4 -5,-4 -2,0 0,-6 2,0 5,-4 7,4" />
          </g>
        </>
      ) : id === 'jeans' ? (
        <path d="M14 10 L34 10 L36 38 L27 38 L24 24 L21 38 L12 38Z" fill="#3b6ea5" />
      ) : id === 'space' ? (
        <path d="M14 10 L34 10 L36 38 L12 38Z" fill="#b9c4d6" stroke="#93a5bb" strokeWidth="1.5" />
      ) : id === 'cargo' ? (
        <>
          <path d="M14 10 L34 10 L35 36 L13 36Z" fill="#8a6d3b" />
          <rect x="15" y="20" width="7" height="7" fill="#6d5228" />
          <rect x="26" y="20" width="7" height="7" fill="#6d5228" />
        </>
      ) : id === 'sport' ? (
        <path d="M14 10 L34 10 L35 36 L13 36Z" fill="#5b4bdb" />
      ) : id === 'scientist' ? (
        <path d="M14 10 L34 10 L35 36 L13 36Z" fill="#d8dee9" stroke="#aab6c8" strokeWidth="1.5" />
      ) : id === 'tuxedo' ? (
        <path d="M14 10 L34 10 L35 38 L13 38Z" fill="#241d4f" />
      ) : id === 'pajama' ? (
        <>
          <path d="M14 10 L34 10 L35 38 L13 38Z" fill="#2f3e7a" />
          <text x="19" y="24" fontSize="10" fill="#ffd166">★</text>
          <text x="27" y="31" fontSize="9" fill="#ffffff">★</text>
        </>
      ) : id === 'rainbow' ? (
        <>
          <path d="M14 10 L34 10 L35 36 L13 36Z" fill="#ff8fab" />
          <rect x="14" y="18" width="20" height="4" fill="#ffd166" />
          <rect x="14" y="25" width="20" height="4" fill="#7bf1a8" />
        </>
      ) : (
        <path d="M14 10 L34 10 L35 36 L13 36Z" fill="#a06a42" opacity="0.6" />
      )}
    </svg>
  );
}

function categoryDefs(tab: Tab): DressupItemDef[] {
  switch (tab) {
    case 'fur':
      return FUR_COLORS;
    case 'hat':
      return HATS;
    case 'accessory':
      return ACCESSORIES;
    case 'shirt':
      return SHIRTS;
    case 'pants':
      return PANTS;
    case 'shoes':
      return SHOES;
  }
}

/** §65.1 / §66.4: only items compatible with the selected character appear. */
function itemsForCharacter(tab: Tab, character: CharacterId): DressupItemDef[] {
  return categoryDefs(tab).filter(
    (item) => !item.fits || item.fits.includes(character),
  );
}

/**
 * "הדמות שלי" 3D dressing room: two white cards on a purple tone —
 * character preview with vertical category slots, 360° controls and save
 * (right), category chips + item grid + save (left). All clothing is
 * original and Hebrew-named; fur, hat, accessory, shirt, pants and shoes
 * save to karni.v1.bearOutfit.
 */
export default function DressUpPage() {
  useStoreVersion();
  const [draft, setDraft] = useState<BearOutfit>(() => getBearOutfit());
  const [tab, setTab] = useState<Tab>(() => {
    const saved = getBearOutfit();
    return fitsCharacter('fur', saved.character ?? 'bear') ? 'fur' : 'shirt';
  });
  const [rotation, setRotation] = useState(0);
  const [webglReady, setWebglReady] = useState<boolean | null>(null);
  const previewRef = useRef<DressUp3DPreviewHandle | null>(null);
  const stars = useMemo(() => getTotalStarsBothTracks(), []);
  const [saved, setSaved] = useState(false);
  const character: CharacterId = draft.character ?? 'bear';
  const visibleTabs = TABS.filter((t) => fitsCharacter(t.id, character));
  // Fur is hidden for human characters; never show an empty category grid.
  const activeTab: Tab = visibleTabs.some((t) => t.id === tab) ? tab : 'shirt';

  const save = () => {
    setBearOutfit(draft);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  };

  const setField = (
    key: 'fur' | 'hat' | 'accessory' | 'shirt' | 'pants' | 'shoes',
    id: string,
  ) => setDraft((d) => ({ ...d, [key]: id }));

  const selectCharacter = (id: CharacterId) => {
    setDraft((d) => ({ ...d, character: id }));
    if (!fitsCharacter(activeTab, id)) setTab('shirt');
  };

  const rotate = (delta: number) => {
    if (previewRef.current) {
      previewRef.current.rotateBy(delta);
    } else {
      setRotation((r) => (((r + delta) % 360) + 360) % 360);
    }
  };

  const fullTurn = () => {
    if (previewRef.current) {
      previewRef.current.spinFullTurn();
    } else {
      setRotation((r) => (((r + 360) % 360) + 360) % 360);
    }
  };

  return (
    <div className="dressup-page">
      <div className="dressup-head">
        <div>
          <h1 className="page-title">הדמות שלי</h1>
          <p className="page-subtitle">חדר ההלבשה של הדובי</p>
        </div>
        <p className="dressup-stars-pill" aria-label="סך הכוכבים">
          ⭐ <span>{stars}</span>
        </p>
      </div>

      {/* §65.1 character picker */}
      <div className="character-picker" role="group" aria-label="בחירת דמות">
        {CHARACTERS.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`chip-button${character === c.id ? ' active' : ''}`}
            aria-pressed={character === c.id}
            aria-label={c.labelHe}
            onClick={() => selectCharacter(c.id)}
          >
            {c.labelHe}
          </button>
        ))}
      </div>

      <div className="dressup-room">
        <section className="card dressup-preview" aria-label="תצוגה מקדימה של הדמות">
          <div className="dressup-preview-body">
            <div className="dressup-slots" aria-label="אזורי לבוש">
              {visibleTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`dressup-slot${activeTab === t.id ? ' active' : ''}`}
                  aria-label={t.labelHe}
                  aria-pressed={activeTab === t.id}
                  onClick={() => setTab(t.id)}
                >
                  <SlotIcon tab={t.id} />
                  <span>{t.labelHe}</span>
                </button>
              ))}
            </div>

            <div className="dressup-stage-column">
              <div className="dressup-rotate-wrap" data-rotation={rotation}>
                <DressUp3DPreview
                  ref={previewRef}
                  character={character}
                  outfit={draft}
                  onRotationChange={setRotation}
                  onWebglChange={setWebglReady}
                />
              </div>
              {/* §66.6: rotation buttons are hidden when WebGL is unavailable. */}
              {webglReady === true ? (
                <div className="dressup-rotate-controls" aria-label="סיבוב הדמות">
                  <button
                    type="button"
                    className="chip-button dressup-rotate-btn"
                    aria-label="סובב שמאלה"
                    onClick={() => rotate(-45)}
                  >
                    ◀
                  </button>
                  <button
                    type="button"
                    className="dressup-360-btn"
                    aria-label="סיבוב מלא 360°"
                    onClick={fullTurn}
                  >
                    360°
                  </button>
                  <button
                    type="button"
                    className="chip-button dressup-rotate-btn"
                    aria-label="סובב ימינה"
                    onClick={() => rotate(45)}
                  >
                    ▶
                  </button>
                </div>
              ) : null}
            </div>
          </div>
          <div className="dressup-save-row dressup-save-row-preview">
            <button type="button" className="button primary dressup-save-btn" onClick={save}>
              שמור תלבושת
            </button>
          </div>
        </section>

        <section className="card dressup-items-panel" aria-label="בחירת מראה לדמות">
          <div className="dressup-tabs" role="tablist" aria-label="קטגוריות הלבשה">
            {visibleTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                className={activeTab === t.id ? 'chip-button active' : 'chip-button'}
                onClick={() => setTab(t.id)}
              >
                {t.labelHe}
              </button>
            ))}
          </div>
          <div className="dressup-items">
            {itemsForCharacter(activeTab, character).map((item) => {
              const locked = stars < item.starCost;
              const selected = draft[activeTab] === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`dressup-item${selected ? ' selected' : ''}${locked ? ' locked' : ''}`}
                  disabled={locked}
                  aria-label={item.labelHe}
                  aria-pressed={selected}
                  onClick={() => setField(activeTab, item.id)}
                >
                  <Thumb tab={activeTab} id={item.id} />
                  <span>{item.labelHe}</span>
                  {locked ? (
                    <span className="dressup-lock-note">
                      נפתח ב-{item.starCost} כוכבים ⭐
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <div className="dressup-save-row">
            <button type="button" className="button primary dressup-save-btn" onClick={save}>
              שמור תלבושת
            </button>
            {saved ? <span role="status">✓ {he.settings.saved}</span> : null}
          </div>
        </section>
      </div>
    </div>
  );
}

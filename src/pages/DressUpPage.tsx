import { useMemo, useState } from 'react';
import Mascot from '../components/Mascot';
import {
  FUR_COLORS,
  GLASSES,
  HATS,
  OUTFITS,
} from '../components/BearLayers';
import { he } from '../i18n/he';
import { useStoreVersion } from '../hooks/useStoreVersion';
import {
  getBearOutfit,
  getTotalStarsBothTracks,
  setBearOutfit,
} from '../lib/storage';
import type { BearOutfit } from '../lib/storage';

type Tab = 'fur' | 'hat' | 'glasses' | 'outfit';

const TABS: { id: Tab; labelHe: string }[] = [
  { id: 'fur', labelHe: 'צבע פרווה' },
  { id: 'hat', labelHe: 'כובעים' },
  { id: 'glasses', labelHe: 'משקפיים ואביזרים' },
  { id: 'outfit', labelHe: 'בגדים' },
];

function totalStars(): number {
  // §73.2: the bear is shared — stars from BOTH tracks unlock items.
  return getTotalStarsBothTracks();
}

/**
 * §72 "הדמות שלי" dress-up room: live bear preview + tabbed Hebrew
 * customization panel. Special items unlock with stars earned in games.
 */
export default function DressUpPage() {
  useStoreVersion();
  const [tab, setTab] = useState<Tab>('fur');
  const [draft, setDraft] = useState<BearOutfit>(() => getBearOutfit());
  const stars = useMemo(() => totalStars(), []);
  const [saved, setSaved] = useState(false);

  const save = () => {
    setBearOutfit(draft);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  };

  const renderItems = () => {
    if (tab === 'fur') {
      return FUR_COLORS.map((f) => {
        const locked = stars < f.starCost;
        return (
          <button
            key={f.id}
            type="button"
            className={`dressup-item${draft.fur === f.id ? ' selected' : ''}${locked ? ' locked' : ''}`}
            disabled={locked}
            aria-label={f.labelHe}
            onClick={() => setDraft((d) => ({ ...d, fur: f.id }))}
          >
            <span
              className="dressup-swatch"
              style={{ background: f.main }}
              aria-hidden="true"
            />
            <span>{f.labelHe}</span>
            {locked ? (
              <span className="dressup-lock-note">נפתח ב-{f.starCost} כוכבים ⭐</span>
            ) : null}
          </button>
        );
      });
    }
    const defs =
      tab === 'hat' ? HATS : tab === 'glasses' ? GLASSES : OUTFITS;
    const key = tab;
    return defs.map((item) => {
      const locked = stars < item.starCost;
      const selected = draft[key] === item.id;
      return (
        <button
          key={item.id}
          type="button"
          className={`dressup-item${selected ? ' selected' : ''}${locked ? ' locked' : ''}`}
          disabled={locked}
          aria-label={item.labelHe}
          aria-pressed={selected}
          onClick={() => setDraft((d) => ({ ...d, [key]: item.id }))}
        >
          <span>{item.labelHe}</span>
          {locked ? (
            <span className="dressup-lock-note">
              נפתח ב-{item.starCost} כוכבים ⭐
            </span>
          ) : null}
        </button>
      );
    });
  };

  return (
    <div>
      <h1 className="page-title">הדמות שלי</h1>
      <p className="page-subtitle">חדר ההלבשה של הדובי</p>
      <p>⭐ {stars}</p>

      <div className="dressup-room">
        <section className="card dressup-preview" aria-label="תצוגה מקדימה של הדובי">
          <Mascot mood="cheering" outfit={draft} />
        </section>

        <section className="card" aria-label="בחירת מראה לדובי">
          <div className="dressup-tabs" role="tablist" aria-label="קטגוריות הלבשה">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={tab === t.id ? 'chip-button active' : 'chip-button'}
                onClick={() => setTab(t.id)}
              >
                {t.labelHe}
              </button>
            ))}
          </div>
          <div className="dressup-items">{renderItems()}</div>
          <div className="chip-row" style={{ marginTop: 14 }}>
            <button type="button" className="button primary" onClick={save}>
              {he.common.save}
            </button>
            {saved ? (
              <span role="status">✓ {he.settings.saved}</span>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

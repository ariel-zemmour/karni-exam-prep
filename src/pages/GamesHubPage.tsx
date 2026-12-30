import { Link } from 'react-router-dom';
import Mascot from '../components/Mascot';
import GameIcon from '../games/GameIcon';
import { LEVEL_ORDER } from '../games/meta';
import type { GameId as _GameIdUnused } from '../games/meta';
void (null as unknown as _GameIdUnused);
import { useStoreVersion } from '../hooks/useStoreVersion';
import { format, he } from '../i18n/he';
import {
  getCurrentLevel,
  getGameLevelRecord,
  isGameLevelUnlocked,
} from '../lib/storage';
import type { Difficulty } from '../types';
import { isGiftedView } from '../lib/siteTrack';

function buildDifficultyLabels(): Record<Difficulty, string> {
  return {
    1: he.games.easy,
    2: he.games.medium,
    3: he.games.hard,
  };
}

// §69.3: topic tags strictly per active track.
function karniTopicTag(gameId: string): string {
  switch (gameId) {
    case 'series':
      return 'סדרות';
    case 'analogies':
    case 'words':
      return 'מילים';
    case 'memory':
    case 'oddOne':
    case 'shapes':
      return 'צורות';
    case 'ladder':
      return 'משולב';
    case 'mathRace':
    default:
      return 'חשבון';
  }
}

function giftedTopicTag(gameId: string): string {
  switch (gameId) {
    case 'mathRace':
      return 'חשיבה כמותית';
    case 'series':
      return 'סדרות';
    case 'analogies':
      return 'אנלוגיות';
    case 'words':
      return 'חשיבה מילולית';
    case 'memory':
    case 'oddOne':
    case 'shapes':
      return 'חשיבה צורנית';
    case 'ladder':
    default:
      return 'חשיבה כמותית';
  }
}

function Stars({ value }: { value: number }) {
  return (
    <span className="level-stars" aria-label={format(he.games.starsLabel, { n: value })}>
      {'★'.repeat(value)}
      <span className="level-stars-empty">{'★'.repeat(3 - value)}</span>
    </span>
  );
}

export default function GamesHubPage() {
  useStoreVersion();
  const current = getCurrentLevel();
  // §62.3: Gifted games use only Gifted-set items; the hub keeps the
  // same level map (the Gifted bank now has real items).
  const giftedView = isGiftedView();
  void giftedView;

  return (
    <div>
      <div className="videos-head">
        <Mascot className="videos-head-mascot" mood="cheering" />
        <div>
          <h1 className="page-title">{he.games.title}</h1>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>
            {he.games.mapSubtitle}
          </p>
        </div>
      </div>

      {/* §66.4: one unified winding path — rounds of difficulty with
          mechanics alternating; no two consecutive levels share a game. */}
      <div className="level-map">
        <section className="world-section" aria-label={he.games.title}>
          <div className="level-path">
            {LEVEL_ORDER.map(({ gameId, difficulty, number }) => {
                  const unlocked = isGameLevelUnlocked(gameId, difficulty);
                  const record = getGameLevelRecord(gameId, difficulty);
                  const meta = he.games.list[gameId];
                  const isCurrent =
                    current?.gameId === gameId && current?.difficulty === difficulty;
                  const nodeClass = [
                    'level-node',
                    unlocked ? '' : 'locked',
                    isCurrent ? 'current' : '',
                    record.stars > 0 ? 'completed' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  const node = (
                    <>
                      <span className="level-number">{number}</span>
                      <GameIcon gameId={gameId} className="level-icon" />
                      <span className="level-name">{meta.name}</span>
                      <span className="level-difficulty">
                        {he.games.levelWord} {number} · {buildDifficultyLabels()[difficulty]}
                      </span>
                      {/* §69.3: topic tag follows the active track. */}
                      <span className="level-topic-tag">
                        {giftedView ? giftedTopicTag(gameId) : karniTopicTag(gameId)}
                      </span>
                      {unlocked ? (
                        <Stars value={record.stars} />
                      ) : (
                        <span className="level-lock" aria-label={he.games.locked}>
                          🔒 {he.games.locked}
                        </span>
                      )}
                    </>
                  );
                  return (
                    <div key={`${gameId}-${difficulty}`} className="level-stop">
                      {isCurrent ? (
                        <div className="bear-guide">
                          <Mascot className="bear-guide-mascot" mood="explaining" />
                          <div className="speech-bubble bear-guide-bubble">
                            {number === 1
                              ? he.games.bearWelcome
                              : format(he.games.bearNext, { n: number })}
                          </div>
                        </div>
                      ) : null}
                      {unlocked ? (
                        <Link
                          to={`/games/${gameId}?level=${difficulty}`}
                          className={nodeClass}
                          aria-label={`${meta.name}, ${he.games.levelWord} ${number}`}
                        >
                          {node}
                        </Link>
                      ) : (
                        <div
                          className={nodeClass}
                          aria-disabled="true"
                          title={he.games.lockedHint}
                        >
                          {node}
                        </div>
                      )}
                    </div>
                  );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

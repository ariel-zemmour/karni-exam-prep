import { Link } from 'react-router-dom';
import Mascot from '../components/Mascot';
import GameIcon from '../games/GameIcon';
import { levelsForTrack } from '../content/games/levels';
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
  // §70.2: completely separate maps per track (no shared level array).
  const giftedView = isGiftedView();
  const levels = levelsForTrack(giftedView ? 'gifted' : 'karni');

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

      {/* §66.4/§70.3: one winding path per track; mechanics alternate. */}
      <div className="level-map">
        <section className="world-section" aria-label={he.games.title}>
          <div className="level-path">
            {levels.map(({ id, gameId, difficulty, number, title, topicTag }) => {
                  const unlocked = isGameLevelUnlocked(gameId, difficulty);
                  const record = getGameLevelRecord(gameId, difficulty);
                  const meta = { name: title };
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
                      {/* §70.2: topic tag belongs strictly to this track's map. */}
                      <span className="level-topic-tag">{topicTag}</span>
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
                    <div key={`${id}-${difficulty}`} className="level-stop">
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

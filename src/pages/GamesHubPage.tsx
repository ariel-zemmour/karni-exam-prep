import { Link } from 'react-router-dom';
import Mascot from '../components/Mascot';
import GameIcon from '../games/GameIcon';
import { GAME_WORLDS, LEVEL_ORDER, levelIndex } from '../games/meta';
import type { GameId } from '../games/meta';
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
  // §56.3/§56.5: the Gifted set is empty until the owner provides the
  // chapter list, so the Gifted games page shows only the empty state.
  const giftedView = isGiftedView();

  // §61.2: while the view's set is empty, only the title, the neutral
  // empty-state message and the footer disclaimer are shown.
  if (giftedView) {
    return (
      <div>
        <h1 className="page-title">{he.games.title}</h1>
        <p className="empty-state">{he.nav.emptyState}</p>
      </div>
    );
  }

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

      <div className="level-map">
        {GAME_WORLDS.map((world) => (
          <section key={world.id} className="world-section" aria-label={he.games.worlds[world.id]}>
            <h2 className="world-title">{he.games.worlds[world.id]}</h2>
            <div className="level-path">
              {world.gameIds.flatMap((gameId: GameId) =>
                ([1, 2, 3] as Difficulty[]).map((difficulty) => {
                  const unlocked = isGameLevelUnlocked(gameId, difficulty);
                  const record = getGameLevelRecord(gameId, difficulty);
                  const meta = he.games.list[gameId];
                  const number = LEVEL_ORDER[levelIndex(gameId, difficulty)]?.number ?? 0;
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
                            {he.games.currentLevel}: {he.games.guideLines[gameId]}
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
                }),
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

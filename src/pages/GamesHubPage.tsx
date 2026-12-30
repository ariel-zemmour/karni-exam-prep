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

      {/* §71.2: free-choice bar + illustrated adventure path. */}
      <div className="quick-play-bar">
        <a className="button" href="#/games">
          🏃 בחירה חופשית / משחק מהיר
        </a>
        <a className="button primary" href="#/dressup">
          🧸 הדמות שלי
        </a>
      </div>
      <svg
        className="adventure-map-svg"
        viewBox="0 0 800 220"
        role="img"
        aria-label={he.games.title}
        preserveAspectRatio="xMidYMid slice"
      >
        <path
          d="M20 180 C160 90, 260 190, 400 110 C540 30, 640 130, 780 60"
          fill="none"
          stroke="#8a6d3b"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray="2 14"
        />
        <circle cx="70" cy="44" r="18" fill="#ffd166" />
        <ellipse cx="150" cy="36" rx="30" ry="9" fill="#ffffff" opacity="0.8" />
        <ellipse cx="620" cy="30" rx="34" ry="10" fill="#ffffff" opacity="0.8" />
        <path d="M30 200 L70 160 L110 200 Z" fill="#b8e6c9" />
        <path d="M690 200 L730 158 L770 200 Z" fill="#b8e6c9" />
        <rect x="16" y="166" width="14" height="22" fill="#8a6d3b" />
        <path d="M770 44 l16 12 l-16 12 Z" fill="#ff8fab" />
      </svg>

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
                          {isCurrent ? (
                            <span className="start-level-btn">{he.games.startLevel}</span>
                          ) : null}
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

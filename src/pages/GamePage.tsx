import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Mascot from '../components/Mascot';
import Modal from '../components/Modal';
import StepPlayer from '../components/StepPlayer';
import GameIcon from '../games/GameIcon';
import GameReview from '../games/GameReview';
import GenericGame from '../games/GenericGame';
import MemoryGame from '../games/MemoryGame';
import RaceGame from '../games/RaceGame';
import WordsGame from '../games/WordsGame';
import { GAME_IDS } from '../games/meta';
import type { GameEndResult, GameId } from '../games/meta';
import { buildGameQuestions } from '../games/questions';
import { useStoreVersion } from '../hooks/useStoreVersion';
import { format, he } from '../i18n/he';
import {
  generateAnalogy,
  generateArithmetic,
  generateFigureQuestion,
  generateSeries,
} from '../lib/generators';
import type { RawQuestion } from '../lib/generators';
import { buildWalkthroughSteps } from '../lib/explanation';
import { makeRng } from '../lib/rng';
import {
  getGameRecord,
  getNarrationEnabled,
  getSpeechRate,
  getGameFastFeedback,
  isGameLevelUnlocked,
  recordGameLevel,
  setGameFastFeedback,
  recordGameResult,
  setJSON,
} from '../lib/storage';
import { hebrewNarrator } from '../utils/hebrewNarrator';
import type { WalkthroughStep } from '../lib/walkthrough';
import type { Difficulty, Question } from '../types';
import NotFoundPage from './NotFoundPage';

type Phase = 'instructions' | 'playing' | 'ended';

function buildDifficultyKeys() {
  return [
    { value: 1 as Difficulty, label: he.games.easy },
    { value: 2 as Difficulty, label: he.games.medium },
    { value: 3 as Difficulty, label: he.games.hard },
  ];
}

function buildGenericSet(gameId: GameId, difficulty: Difficulty, runId: number): RawQuestion[] {
  // All games draw only from the Karni bank (§19.2), seeded deterministically.
  return buildGameQuestions(gameId, difficulty, runId);
}

const DEMO_INTROS: Record<GameId, string> = {
  memory: 'הופכים שני קלפים בכל תור ומחפשים זוגות זהים.',
  mathRace: 'עונים על תרגילים ומזיזים את הרץ שלכם קדימה על המסלול, לפני שרץ המחשב מגיע לקו הסיום.',
  series: 'מגלים את החוק של הסדרה וממלאים את המספר או הצורה החסרים.',
  oddOne: 'בכל סיבוב מחפשים את הדבר האחד שאינו מתאים לשאר.',
  analogies: 'מגלים את הקשר בין שתי המילים הראשונות ומיישמים אותו בזוג השני.',
  ladder: 'עונים נכון כדי לטפס שלב אחר שלב, ואפשר להשתמש בקווי הצלה.',
  shapes: 'משווים צורות ומחפשים את מה שמשתנה בכל צעד.',
  words: 'מסדרים את האותיות המבולבלות ויוצרים את המילה הנכונה.',
};

function toDemoQuestion(raw: RawQuestion): Question {
  return {
    id: 'demo-question',
    topicId: raw.topicId,
    track: 'stage-b',
    difficulty: raw.difficulty,
    stem: raw.stem,
    passageId: raw.passageId,
    figure: raw.figure,
    options: raw.options,
    correctIndex: raw.correctIndex,
    explanation: raw.explanation,
  };
}

function buildGameDemo(gameId: GameId, difficulty: Difficulty): WalkthroughStep[] {
  if (gameId === 'memory') {
    const card = (symbol: string, state: 'hidden' | 'revealed' | 'matched') => ({ symbol, state });
    const hidden = () => card('?', 'hidden');
    return [
      {
        stepNumber: 1,
        captionHe: 'כל הקלפים מונחים סגורים על השולחן. בכל תור הופכים בדיוק שני קלפים.',
        visualState: {
          kind: 'cards',
          columns: 4,
          cards: [hidden(), hidden(), hidden(), hidden(), hidden(), hidden(), hidden(), hidden()],
        },
      },
      {
        stepNumber: 2,
        captionHe: 'הפכנו את שני הקלפים עם הכוכב, והם זהים. זהו זוג, והוא נשאר גלוי.',
        visualState: {
          kind: 'cards',
          columns: 4,
          cards: [
            card('★', 'matched'),
            hidden(),
            hidden(),
            hidden(),
            card('★', 'matched'),
            hidden(),
            hidden(),
            hidden(),
          ],
        },
      },
      {
        stepNumber: 3,
        captionHe: 'אם שני הקלפים אינם זוג, הם נסגרים חזרה בתום התור. מנסים לזכור היכן כל קלף היה.',
        visualState: {
          kind: 'cards',
          columns: 4,
          cards: [
            card('★', 'matched'),
            card('●', 'revealed'),
            hidden(),
            hidden(),
            card('★', 'matched'),
            card('■', 'revealed'),
            hidden(),
            hidden(),
          ],
        },
      },
      {
        stepNumber: 4,
        captionHe: 'המטרה: למצוא את כל הזוגות בפחות תורות ובזמן קצר יותר.',
        visualState: {
          kind: 'cards',
          columns: 4,
          cards: ['★', '●', '■', '▲', '★', '●', '■', '▲'].map((s) => card(s, 'matched')),
        },
      },
    ];
  }

  if (gameId === 'words') {
    return [
      {
        stepNumber: 1,
        captionHe: 'לפניכם אותיות מבולבלות, ורמז למילה שצריך לבנות. לוחצים על האותיות לפי הסדר.',
        visualState: { kind: 'tiles', tiles: ['פ', 'ס', 'ר'] },
      },
      {
        stepNumber: 2,
        captionHe: 'בוחרים קודם את האות שמתחילה את המילה, ואחר כך ממשיכים אות אחר אות.',
        visualState: { kind: 'tiles', tiles: ['פ', 'ס', 'ר'], built: 'ספ' },
      },
      {
        stepNumber: 3,
        captionHe: 'משלימים את האות האחרונה ובודקים שהמילה שנבנתה תואמת את הרמז.',
        visualState: { kind: 'tiles', tiles: ['פ', 'ס', 'ר'], built: 'ספר' },
      },
      {
        stepNumber: 4,
        captionHe: 'אותיות סופיות, כמו ם או ן, מתקבלות אוטומטית בסוף המילה. לוחצים על בדיקה.',
        visualState: { kind: 'tiles', tiles: ['פ', 'ס', 'ר'], built: 'ספר' },
      },
    ];
  }

  const rng = makeRng(`demo-${gameId}-${difficulty}`);
  let raw: RawQuestion;
  switch (gameId) {
    case 'series':
      raw = generateSeries(rng, difficulty);
      break;
    case 'analogies':
      raw = generateAnalogy(rng, difficulty);
      break;
    case 'shapes':
      raw = generateFigureQuestion(rng, difficulty);
      break;
    case 'oddOne':
      raw = buildGameQuestions('oddOne', difficulty, 5)[0];
      break;
    case 'ladder':
      raw = generateArithmetic(rng, 2);
      break;
    case 'mathRace':
    default:
      raw = generateArithmetic(rng, difficulty);
      break;
  }
  const baseSteps = buildWalkthroughSteps(toDemoQuestion(raw));
  const intro: WalkthroughStep = {
    stepNumber: 1,
    captionHe: DEMO_INTROS[gameId],
    visualState: { kind: 'text', lines: [raw.stem] },
  };
  return [intro, ...baseSteps].map((step, index) => ({ ...step, stepNumber: index + 1 }));
}

export default function GamePage() {
  useStoreVersion();
  const { gameId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const valid = gameId !== undefined && (GAME_IDS as string[]).includes(gameId);
  const id = (valid ? gameId : 'memory') as GameId;
  const meta = he.games.list[id];

  const unlockedDiffs = ([1, 2, 3] as Difficulty[]).filter((d) =>
    isGameLevelUnlocked(id, d),
  );
  const requestedLevel = Number(searchParams.get('level'));
  const initialDifficulty: Difficulty =
    requestedLevel >= 1 &&
    requestedLevel <= 3 &&
    isGameLevelUnlocked(id, requestedLevel as Difficulty)
      ? (requestedLevel as Difficulty)
      : (unlockedDiffs[0] ?? 1);

  const [phase, setPhase] = useState<Phase>('instructions');
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDifficulty);
  const [paused, setPaused] = useState(false);
  const [quitOpen, setQuitOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const demoSteps = useMemo(() => buildGameDemo(id, difficulty), [id, difficulty]);
  const [runId, setRunId] = useState(0);
  const [result, setResult] = useState<GameEndResult | null>(null);
  const [newBest, setNewBest] = useState(false);

  const startGame = () => {
    setResult(null);
    setNewBest(false);
    setPaused(false);
    setQuitOpen(false);
    setRunId((r) => r + 1);
    setPhase('playing');
  };

  const handleEnd = useCallback(
    (endResult: GameEndResult) => {
      setResult(endResult);
      setPhase('ended');
      setPaused(false);
      const record = recordGameResult(id, endResult.score, String(difficulty));
      setNewBest(record.isNewBest);
      const stars = Math.round(
        (endResult.score / Math.max(1, endResult.maxScore)) * 3,
      );
      recordGameLevel(id, difficulty, stars, endResult.score);
      // Persist the end-of-game review for the print summary (§20.3).
      setJSON('lastGameReview', {
        gameName: he.games.list[id].name,
        score: endResult.score,
        stars,
        correct: endResult.correct,
        total: endResult.total,
        entries: endResult.review ?? [],
      });
    },
    [difficulty, id],
  );

  const spokenEndRunRef = useRef<number | null>(null);
  useEffect(() => {
    if (phase !== 'ended' || !result) return;
    if (spokenEndRunRef.current === runId) return;
    spokenEndRunRef.current = runId;
    if (getNarrationEnabled()) {
      hebrewNarrator.speak(
        `כל הכבוד! סיימת את המשחק. התוצאה שלך ${result.score}. ענית נכון על ${result.correct} מתוך ${result.total}.`,
        { rate: getSpeechRate() },
      );
    }
  }, [phase, result, runId]);

  const genericQuestions = useMemo<RawQuestion[]>(() => {
    if (phase !== 'playing') return [];
    if (id === 'memory' || id === 'words') return [];
    return buildGenericSet(id, difficulty, runId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, id, difficulty, runId]);

  if (!valid) return <NotFoundPage />;

  const record = getGameRecord(id);
  const stars = result ? Math.round((result.score / Math.max(1, result.maxScore)) * 3) : 0;
  const clampedStars = Math.max(0, Math.min(3, stars));

  const durationByGame: Partial<Record<GameId, number>> = {
    series: 90,
    oddOne: 60,
    analogies: 90,
    shapes: 90,
  };

  return (
    <div>
      <p>
        <Link to="/games">← {he.common.backToGames}</Link>
      </p>
      <h1 className="page-title">
        <GameIcon gameId={id} className="game-title-icon" /> {meta.name}
      </h1>
      <p className="page-subtitle">{meta.desc}</p>

      {phase === 'playing' ? (
        <>
          <div className="game-shell-head">
            <div className="game-stats">
              <span className="game-stat">
                {he.games.best}: {record.best}
              </span>
            </div>
            <div className="chip-row" style={{ margin: 0 }}>
              <button type="button" className="chip-button" onClick={() => setPaused(true)}>
                ⏸️ {he.games.pause}
              </button>
              <button type="button" className="chip-button" onClick={() => setQuitOpen(true)}>
                ✕ {he.games.quit}
              </button>
            </div>
          </div>

          {id === 'memory' ? (
            <MemoryGame
              key={`memory-${difficulty}-${runId}`}
              difficulty={difficulty}
              seed={runId}
              paused={paused}
              onEnd={handleEnd}
            />
          ) : id === 'words' ? (
            <WordsGame
              key={`words-${difficulty}-${runId}`}
              difficulty={difficulty}
              seed={runId}
              paused={paused}
              onEnd={handleEnd}
            />
          ) : id === 'mathRace' ? (
            <RaceGame
              key={`mathRace-${difficulty}-${runId}`}
              questions={genericQuestions}
              difficulty={difficulty}
              paused={paused}
              onEnd={handleEnd}
            />
          ) : (
            <GenericGame
              key={`${id}-${difficulty}-${runId}`}
              questions={genericQuestions}
              durationSeconds={durationByGame[id]}
              lives={id === 'oddOne' ? 3 : undefined}
              ladder={id === 'ladder'}
              stage={
                id === 'ladder'
                  ? 'ladder'
                  : id === 'shapes'
                    ? 'scanner'
                    : id === 'oddOne'
                      ? 'bubbles'
                      : id === 'analogies'
                        ? 'bridge'
                        : 'factory'
              }
              paused={paused}
              onEnd={handleEnd}
            />
          )}
        </>
      ) : phase === 'ended' && result ? (
        <section className="card results-card" aria-live="polite">
          <Mascot className="ended-mascot" mood="cheering" />
          <h2>{he.games.endTitle}</h2>
          <p className="stars-display" aria-label={format(he.games.starsLabel, { n: clampedStars })}>
            {'★'.repeat(clampedStars)}
            {'☆'.repeat(3 - clampedStars)}
          </p>
          {result.winner === 'child' ? (
            <p className="race-result-win">🏁 {he.games.race.youWin}</p>
          ) : result.winner === 'computer' ? (
            <p className="race-result-lose">🏁 {he.games.race.computerWins}</p>
          ) : null}
          <p>
            {he.games.yourResult}: <strong>{result.score}</strong>
          </p>
          <p>
            {he.games.correct}: {result.correct} {he.common.of} {result.total}
          </p>
          <p>
            {he.games.best}: {record.best}
            {newBest ? ` · 🎉 ${he.games.newBest}` : ''}
          </p>
          <div className="results-actions">
            <button type="button" className="button primary" onClick={startGame}>
              ↻ {he.common.playAgain}
            </button>
            <Link className="button" to="/games">
              ← {he.common.backToGames}
            </Link>
            {result.review && result.review.length > 0 ? (
              <Link className="button" to="/games/print">
                🖨️ {he.games.printSummary}
              </Link>
            ) : null}
          </div>
          {result.review && result.review.length > 0 ? (
            <GameReview entries={result.review} />
          ) : null}
        </section>
      ) : (
        <section className="card">
          <p>
            <span className="chip">
              {he.games.skill}: {meta.skill}
            </span>
          </p>
          {record.plays > 0 ? (
            <p>
              {he.games.best}: <strong>{record.best}</strong>
            </p>
          ) : null}

          <h2>{he.games.instructions}</h2>
          <p>{meta.desc}</p>

          <h3>{he.games.difficulty}</h3>
          <div className="difficulty-row" role="group" aria-label={he.games.difficulty}>
            {buildDifficultyKeys().map((entry) => {
              const unlocked = unlockedDiffs.includes(entry.value);
              return (
                <button
                  key={entry.value}
                  type="button"
                  className={difficulty === entry.value ? 'chip-button active' : 'chip-button'}
                  aria-pressed={difficulty === entry.value}
                  disabled={!unlocked}
                  title={unlocked ? undefined : he.games.lockedHint}
                  onClick={() => unlocked && setDifficulty(entry.value)}
                >
                  {unlocked ? entry.label : `🔒 ${entry.label}`}
                </button>
              );
            })}
          </div>
          {unlockedDiffs.length === 0 ? (
            <p role="status">
              🔒 {he.games.locked}: {he.games.lockedHint}
            </p>
          ) : null}

          <div className="chip-row">
            <button
              type="button"
              className={
                getGameFastFeedback() ? 'chip-button active small-chip' : 'chip-button small-chip'
              }
              aria-pressed={getGameFastFeedback()}
              onClick={() => setGameFastFeedback(!getGameFastFeedback())}
            >
              ⚡ {he.games.fastFeedback}
            </button>
            <span>{he.games.fastFeedbackHint}</span>
          </div>

          <div className="chip-row">
            <button
              type="button"
              className="button primary"
              onClick={startGame}
              disabled={unlockedDiffs.length === 0}
            >
              ▶ {he.games.startGame}
            </button>
            <button type="button" className="button" onClick={() => setDemoOpen(true)}>
              🎬 {he.walkthrough.howToPlay}
            </button>
          </div>
        </section>
      )}

      {paused && phase === 'playing' ? (
        <div className="pause-overlay">
          <section className="card" role="dialog" aria-label={he.games.paused} style={{ maxWidth: 400, width: '100%', textAlign: 'center' }}>
            <h2>⏸️ {he.games.paused}</h2>
            <div className="results-actions">
              <button
                type="button"
                className="button primary"
                onClick={() => setPaused(false)}
                autoFocus
              >
                ▶ {he.games.resume}
              </button>
              <button
                type="button"
                className="button"
                onClick={() => {
                  setPaused(false);
                  setQuitOpen(true);
                }}
              >
                ✕ {he.games.quit}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      <Modal
        open={demoOpen}
        title={he.walkthrough.howToPlay}
        onClose={() => setDemoOpen(false)}
        footer={
          <button type="button" className="button primary" onClick={() => setDemoOpen(false)}>
            {he.common.close}
          </button>
        }
      >
        <StepPlayer key={`${id}-${difficulty}`} steps={demoSteps} title={meta.name} />
      </Modal>

      <Modal
        open={quitOpen}
        title={he.games.quit}
        onClose={() => setQuitOpen(false)}
        footer={
          <>
            <button type="button" className="button primary" onClick={() => setQuitOpen(false)}>
              {he.games.keepPlaying}
            </button>
            <button
              type="button"
              className="button danger"
              onClick={() => {
                setQuitOpen(false);
                setPaused(false);
                navigate('/games');
              }}
            >
              {he.games.quit}
            </button>
          </>
        }
      >
        <p>{he.games.quitConfirm}</p>
      </Modal>
    </div>
  );
}

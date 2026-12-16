import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Modal from '../components/Modal';
import QuestionCard from '../components/QuestionCard';
import VideoPlayer from '../components/VideoPlayer';
import { getAdjacentVideos, getVideo, VIDEO_SERIES } from '../data/videos';
import type { VideoEntry } from '../data/videos';
import { getQuiz, questionById } from '../data/content';
import { useStoreVersion } from '../hooks/useStoreVersion';
import { format, getCurrentLanguageCode, he } from '../i18n/he';
import { countCorrect, percent, scoreBand } from '../lib/scoring';
import {
  getVideoRecord,
  markVideoWatched,
  setVideoPosition,
} from '../lib/storage';
import type { Question } from '../types';
import NotFoundPage from './NotFoundPage';

function MiniQuiz({ video }: { video: VideoEntry }) {
  const questions = useMemo<Question[]>(
    () =>
      video.quizQuestionIds
        .map((id) => questionById.get(id))
        .filter((q): q is Question => Boolean(q)),
    [video.quizQuestionIds],
  );
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (questions.length === 0) return null;

  const answered = questions.filter((q) => answers[q.id] !== undefined).length;
  const unanswered = questions.length - answered;
  const correct = countCorrect(answers, questions);
  const pct = percent(correct, questions.length);

  const doCheck = () => {
    setChecked(true);
    setConfirmOpen(false);
  };

  return (
    <section className="card" aria-label={he.videos.checkYourself}>
      <h2>🎯 {he.videos.checkYourself}</h2>
      {questions.map((question, index) => (
        <QuestionCard
          key={question.id}
          question={question}
          number={index + 1}
          selected={answers[question.id]}
          onSelect={(optionIndex) =>
            setAnswers((prev) => ({ ...prev, [question.id]: optionIndex }))
          }
          locked={checked}
        />
      ))}

      {!checked ? (
        <button
          type="button"
          className="button primary"
          onClick={() => (unanswered > 0 ? setConfirmOpen(true) : doCheck())}
        >
          ✓ {he.quiz.checkAnswers}
        </button>
      ) : (
        <div aria-live="polite">
          <p className="results-percent" style={{ fontSize: '2.4rem' }}>
            {format(he.quiz.percent, { n: pct })}
          </p>
          <p>{format(he.quiz.correctOf, { correct, total: questions.length })}</p>
          <p>
            <strong>{he.quiz.scoreBand[scoreBand(pct)]}</strong>
          </p>
          <button
            type="button"
            className="button"
            onClick={() => {
              setAnswers({});
              setChecked(false);
            }}
          >
            ↻ {he.common.tryAgain}
          </button>
        </div>
      )}

      <Modal
        open={confirmOpen}
        title={he.quiz.unansweredTitle}
        onClose={() => setConfirmOpen(false)}
        footer={
          <>
            <button type="button" className="button primary" onClick={() => setConfirmOpen(false)}>
              {he.quiz.backToComplete}
            </button>
            <button type="button" className="button" onClick={doCheck}>
              {he.quiz.checkAnyway}
            </button>
          </>
        }
      >
        <p>{format(he.quiz.unansweredBody, { n: unanswered })}</p>
      </Modal>
    </section>
  );
}

export default function VideoPage() {
  useStoreVersion();
  const { id } = useParams();
  const video = id ? getVideo(id) : undefined;
  const positionRef = useRef(0);

  useEffect(() => {
    positionRef.current = 0;
  }, [id]);

  useEffect(() => {
    return () => {
      if (video && positionRef.current > 0) {
        setVideoPosition(video.id, positionRef.current, video.durationSeconds);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!video) return <NotFoundPage />;

  const series = VIDEO_SERIES.find((s) => s.id === video.seriesId);
  const record = getVideoRecord(video.id);
  const { prev, next } = getAdjacentVideos(video);
  const initialTime =
    record.position > 3 && record.position < video.durationSeconds - 3 ? record.position : 0;

  const handlePosition = (seconds: number) => {
    positionRef.current = seconds;
    setVideoPosition(video.id, seconds, video.durationSeconds);
  };

  const handleEnded = () => {
    markVideoWatched(video.id, video.durationSeconds, video.durationSeconds);
  };

  return (
    <div>
      <p>
        <Link to="/videos">← {he.videos.backToVideos}</Link>
        {series ? ` · ${series.title}` : ''}
      </p>

      <VideoPlayer
        video={video}
        initialTime={initialTime}
        onPositionChange={handlePosition}
        onEnded={handleEnded}
      />

      {getCurrentLanguageCode() !== 'he' ? (
        <div className="hebrew-captions-note" role="note">
          <p>{he.videos.hebrewCaptionsNotice}</p>
          <button
            type="button"
            className="chip-button small-chip"
            onClick={() => {
              document.querySelector<HTMLElement>('.video-player')?.focus();
            }}
          >
            {he.videos.hebrewCaptionsOnly}
          </button>
        </div>
      ) : null}

      <div className="video-meta-head">
        <div>
          <h1 className="page-title">{video.title}</h1>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>
            {video.description}
          </p>
        </div>
        <div className="video-actions">
          {record.watched ? (
            <span className="chip">✓ {he.videos.watchedDone}</span>
          ) : (
            <button
              type="button"
              className="button"
              onClick={() =>
                markVideoWatched(video.id, positionRef.current, video.durationSeconds)
              }
            >
              ✓ {he.videos.markWatched}
            </button>
          )}
          <Link className="button" to={`/videos/${video.id}/print`}>
            🖨️ {he.videos.printSummary}
          </Link>
        </div>
      </div>

      <section className="card">
        <h2>⭐ {he.videos.whatLearned}</h2>
        <ul>
          {video.takeaways.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      {video.practiceQuizIds.length > 0 ? (
        <section className="card" style={{ marginTop: 18 }}>
          <h2>📚 {he.videos.practice}</h2>
          <p>{he.videos.practiceLinked}</p>
          <div className="chip-row">
            {video.practiceQuizIds.map((quizId) => {
              const quiz = getQuiz(quizId);
              if (!quiz) return null;
              const to = quiz.kind === 'exam' ? `/exams/${quiz.id}` : `/review/${quiz.id}`;
              return (
                <Link key={quizId} className="button small" to={to}>
                  📝 {quiz.title}
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      <div style={{ marginTop: 18 }}>
        <MiniQuiz video={video} />
      </div>

      {video.transcript ? (
        <details className="card transcript-box">
          <summary>
            <strong>📄 {he.videos.transcript}</strong>
          </summary>
          <p className="transcript-text">{video.transcript}</p>
        </details>
      ) : null}

      <nav className="pager-row" aria-label={he.videos.seriesLabel}>
        {prev ? (
          <Link className="button" to={`/videos/${prev.id}`}>
            → {he.videos.prevVideo}: {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link className="button primary" to={`/videos/${next.id}`}>
            {he.videos.nextVideo}: {next.title} ←
          </Link>
        ) : null}
      </nav>
    </div>
  );
}

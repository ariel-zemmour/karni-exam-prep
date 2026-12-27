import { Link } from 'react-router-dom';
import Mascot from '../components/Mascot';
import SiteTourPanel from '../components/SiteTourPanel';
import { getQuiz } from '../data/content';
import { videos } from '../data/videos';
import { useStoreVersion } from '../hooks/useStoreVersion';
import { format, he } from '../i18n/he';
import {
  getAllVideoRecords,
  getName,
  getResume,
  getSiteTrack,
  getSummary,
  setSiteTrack,
} from '../lib/storage';

export default function HomePage() {
  useStoreVersion();
  const name = getName();
  const summary = getSummary();
  const resume = getResume();
  const resumeQuiz = resume ? getQuiz(resume.id) : undefined;
  const videoRecords = getAllVideoRecords();
  const continueVideo = videos
    .filter((video) => {
      const rec = videoRecords[video.id];
      return (
        rec &&
        !rec.watched &&
        rec.position > 3 &&
        video.durationSeconds > 0 &&
        rec.position < video.durationSeconds - 3
      );
    })
    .sort(
      (a, b) =>
        (videoRecords[b.id]?.updatedAt ?? 0) - (videoRecords[a.id]?.updatedAt ?? 0),
    )[0];

  return (
    <div>
      <section className="hero">
        <Mascot className="hero-mascot" mood="happy" />
        {/* §54.1: the greeting line reads exactly this (Hebrew-only). */}
        <h1>{he.home.greetingLev}</h1>
        {name ? <p>{format(he.home.greeting, { name })}</p> : null}
        <p>{he.home.subtitle}</p>
        {/* §54.3: Lev-track switch (stored at karni.v1.settings.track). */}
        <div className="track-switch-row">
          <button
            type="button"
            className={getSiteTrack() === 'lev' ? 'button primary' : 'button'}
            aria-pressed={getSiteTrack() === 'lev'}
            onClick={() => setSiteTrack('lev')}
          >
            {he.home.switchLev}
          </button>
          <button
            type="button"
            className={getSiteTrack() === 'general' ? 'button primary' : 'button'}
            aria-pressed={getSiteTrack() === 'general'}
            onClick={() => setSiteTrack('general')}
          >
            {he.home.backGeneral}
          </button>
        </div>
      </section>

      {/* §54.2: how admission works, in three steps, no promises. */}
      <section className="card process-section">
        <h2>{he.home.processTitle}</h2>
        <ol>
          {he.home.processSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p>{he.home.processNote}</p>
      </section>

      <SiteTourPanel />

      <div className="card resume-banner">
        <div>
          <strong>📅 {he.daily.bannerTitle}</strong>
          <div>{he.daily.bannerText}</div>
        </div>
        <Link className="button primary" to="/daily">
          ▶ {he.daily.bannerCta} ←
        </Link>
      </div>

      {continueVideo ? (
        <div className="card resume-banner">
          <div>
            <strong>🎬 {he.videos.continueWatching}</strong>
            <div>{continueVideo.title}</div>
          </div>
          <Link className="button primary" to={`/videos/${continueVideo.id}`}>
            ▶ {he.common.continue} ←
          </Link>
        </div>
      ) : null}

      {resumeQuiz ? (
        <div className="card resume-banner">
          <div>
            <strong>{he.home.resume}</strong>
            <div>{resumeQuiz.title}</div>
          </div>
          <Link
            className="button primary"
            to={resumeQuiz.kind === 'exam' ? `/exams/${resumeQuiz.id}` : `/review/${resumeQuiz.id}`}
          >
            {he.common.continue} ←
          </Link>
        </div>
      ) : (
        <p>{he.home.resumeEmpty}</p>
      )}

      <h2 className="section-title">{he.home.progressTitle}</h2>
      <div className="progress-summary">
        <div className="card stat">
          <span className="stat-value">{summary.sheetsDone}</span>
          {he.home.sheetsDone}
        </div>
        <div className="card stat">
          <span className="stat-value">
            {summary.bestExam === null ? he.home.noScore : `${summary.bestExam}%`}
          </span>
          {he.home.bestExam}
        </div>
        <div className="card stat">
          <span className="stat-value">{summary.gamesPlayed}</span>
          {he.home.gamesPlayed}
        </div>
        <div className="card stat">
          <span className="stat-value">{summary.videosWatched}</span>
          {he.home.videosWatched}
        </div>
      </div>

      <div className="home-cards">
        <Link to="/exams" className="card home-card">
          <span className="home-icon" aria-hidden="true">📝</span>
          <h2>{he.home.cards.examsTitle}</h2>
          <p>{he.home.cards.examsText}</p>
          <span className="cta">{he.home.cards.examsCta} ←</span>
        </Link>
        <Link to="/games" className="card home-card">
          <span className="home-icon" aria-hidden="true">🎲</span>
          <h2>{he.home.cards.gamesTitle}</h2>
          <p>{he.home.cards.gamesText}</p>
          <span className="cta">{he.home.cards.gamesCta} ←</span>
        </Link>
        <Link to="/review" className="card home-card">
          <span className="home-icon" aria-hidden="true">📚</span>
          <h2>{he.home.cards.reviewTitle}</h2>
          <p>{he.home.cards.reviewText}</p>
          <span className="cta">{he.home.cards.reviewCta} ←</span>
        </Link>
        <Link to="/videos" className="card home-card">
          <span className="home-icon" aria-hidden="true">🎬</span>
          <h2>{he.home.cards.videosTitle}</h2>
          <p>{he.home.cards.videosText}</p>
          <span className="cta">{he.home.cards.videosCta} ←</span>
        </Link>
      </div>
    </div>
  );
}

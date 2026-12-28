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
  getSummary,
  setSiteTrack,
} from '../lib/storage';
import { currentContentSet, isGiftedView } from '../lib/siteTrack';

export default function HomePage() {
  useStoreVersion();
  const name = getName();
  const summary = getSummary();
  const resume = getResume();
  const resumeQuiz = resume ? getQuiz(resume.id) : undefined;
  const videoRecords = getAllVideoRecords();
  // §56.1/§56.5: home banners show only the current view's content set.
  const viewSet = currentContentSet();
  const continueVideo = videos
    .filter((video) => (video.contentTrack ?? 'karni') === viewSet)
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

  const giftedView = isGiftedView();
  const switchBoxText = giftedView ? he.home.switchBoxToKarni : he.home.switchBoxToGifted;

  return (
    <div>
      <section className="hero hero-with-switch">
        {/* §55.1/§55.3: the single switch box, top-left beside the bear. */}
        <div className="card track-switch-box">
          <p>{switchBoxText}</p>
          <button
            type="button"
            className="button primary"
            aria-label={switchBoxText}
            onClick={() => setSiteTrack(giftedView ? 'general' : 'lev')}
          >
            {he.home.switchButton}
          </button>
        </div>
        <Mascot className="hero-mascot" mood="happy" />
        {/* §55.2: middle heading, same in both views, no "אתם". */}
        <h1>{he.home.middleHeading}</h1>
        {name ? <p>{format(he.home.greeting, { name })}</p> : null}
      </section>

      {/* §55.4: the process section appears only in the Gifted view. */}
      {giftedView ? (
        <section className="card process-section">
          <h2>{he.home.processTitle}</h2>
          <ol>
            {he.home.processSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p>{he.home.processNote}</p>
        </section>
      ) : null}

      {giftedView ? (
        <p className="empty-state">{he.nav.emptyState}</p>
      ) : (
        <>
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
        </>
      )}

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

      {resumeQuiz && (resumeQuiz.contentTrack ?? 'karni') === viewSet ? (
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

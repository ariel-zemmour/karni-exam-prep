import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Mascot from '../components/Mascot';
import VideoThumb from '../components/VideoThumb';
import { VIDEO_SERIES, videos } from '../data/videos';
import type { VideoAudience, VideoEntry, VideoTrack } from '../data/videos';
import { useStoreVersion } from '../hooks/useStoreVersion';
import { he } from '../i18n/he';
import { formatClock } from '../lib/scoring';
import { getAllVideoRecords, getVideoRecord } from '../lib/storage';
import { currentContentSet, isGiftedView } from '../lib/siteTrack';

type AudienceFilter = VideoAudience | 'all';
type TrackFilter = VideoTrack | 'all';

function trackLabel(track: VideoTrack): string {
  if (track === 'stage-a') return he.videos.trackReadingMath;
  if (track === 'stage-b') return he.videos.trackThinking;
  return he.videos.trackGeneral;
}

function VideoCard({ video }: { video: VideoEntry }) {
  const series = VIDEO_SERIES.find((s) => s.id === video.seriesId);
  const record = getVideoRecord(video.id);
  const duration = video.durationSeconds;
  const progressPct =
    duration > 0 ? Math.min(100, Math.round((record.position / duration) * 100)) : 0;
  const started = record.position > 3 && !record.watched;

  return (
    <Link to={`/videos/${video.id}`} className="card video-card">
      <div className="video-thumb-wrap">
        <VideoThumb video={video} color={series?.color ?? '#5b4bdb'} />
        <span className="video-duration-badge" dir="ltr">
          {formatClock(duration)}
        </span>
        {record.watched ? <span className="video-watched-badge">✓ {he.videos.watched}</span> : null}
      </div>
      <h3>{video.title}</h3>
      <p>{video.description}</p>
      <div className="chip-row">
        <span className="chip">{series?.title}</span>
        <span className="chip">
          {video.audience === 'parents'
            ? he.videos.parents
            : video.audience === 'teens'
              ? he.videos.teens
              : he.videos.kids}
        </span>
        <span className="chip">{trackLabel(video.track)}</span>
      </div>
      {started ? (
        <div className="progress-track" aria-label={`${he.videos.continueWatching}: ${progressPct}%`}>
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      ) : null}
    </Link>
  );
}

export default function VideosListPage() {
  useStoreVersion();
  const [audience, setAudience] = useState<AudienceFilter>('all');
  const [track, setTrack] = useState<TrackFilter>('all');
  const [search, setSearch] = useState('');

  const records = getAllVideoRecords();

  const continueWatching = useMemo(() => {
    return videos
      .filter((video) => {
        const rec = records[video.id];
        return (
          rec &&
          !rec.watched &&
          rec.position > 3 &&
          video.durationSeconds > 0 &&
          rec.position < video.durationSeconds - 3
        );
      })
      .sort((a, b) => (records[b.id]?.updatedAt ?? 0) - (records[a.id]?.updatedAt ?? 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [records]);

  // §56.1: filter by the video's content set for the current view.
  void isGiftedView();
  const viewSet = currentContentSet();
  const giftedView = isGiftedView();
  const filtered = useMemo(() => {
    const term = search.trim();
    return videos.filter((video) => {
      if ((video.contentTrack ?? 'karni') !== viewSet) return false;
      if (audience !== 'all' && video.audience !== audience) return false;
      if (track !== 'all' && video.track !== track) return false;
      if (term) {
        const series = VIDEO_SERIES.find((s) => s.id === video.seriesId);
        const haystack = `${video.title} ${video.description} ${series?.title ?? ''}`;
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [audience, track, search, viewSet]);

  // §61.2: while the view's set is empty, only the title, the neutral
  // empty-state message and the footer disclaimer are shown.
  if (giftedView && filtered.length === 0) {
    return (
      <div>
        <h1 className="page-title">{he.videos.title}</h1>
        <p className="empty-state">{he.nav.emptyState}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="videos-head">
        <Mascot className="videos-head-mascot" mood="explaining" />
        <div>
          <h1 className="page-title">{he.videos.title}</h1>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>
            {he.videos.intro}
          </p>
        </div>
      </div>

      {continueWatching.length > 0 ? (
        <section aria-label={he.videos.continueWatching}>
          <h2 className="section-title">▶ {he.videos.continueWatching}</h2>
          <div className="grid-cards">
            {continueWatching.map((video) => (
              <VideoCard key={`continue-${video.id}`} video={video} />
            ))}
          </div>
        </section>
      ) : null}

      <div className="filters" style={{ marginTop: 24 }}>
        <label>
          {he.videos.audience}
          <select value={audience} onChange={(e) => setAudience(e.target.value as AudienceFilter)}>
            <option value="all">{he.videos.allAudiences}</option>
            <option value="kids">{he.videos.kids}</option>
            <option value="teens">{he.videos.teens}</option>
            <option value="parents">{he.videos.parents}</option>
          </select>
        </label>
        <label>
          {he.videos.filterTrack}
          <select value={track} onChange={(e) => setTrack(e.target.value as TrackFilter)}>
            <option value="all">{he.videos.allTracks}</option>
            <option value="stage-a">{he.videos.trackReadingMath}</option>
            <option value="stage-b">{he.videos.trackThinking}</option>
            <option value="general">{he.videos.trackGeneral}</option>
          </select>
        </label>
        <label>
          {he.videos.searchLabel}
          <input
            type="search"
            value={search}
            placeholder={he.videos.searchPlaceholder}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>

      {filtered.length === 0 ? <p>{he.videos.noResults}</p> : null}

      {VIDEO_SERIES.map((series) => {
        const list = filtered.filter((v) => v.seriesId === series.id);
        if (list.length === 0) return null;
        return (
          <section key={series.id}>
            <h2 className="section-title">
              <span className="series-dot" style={{ background: series.color }} aria-hidden="true" />
              {series.title}
            </h2>
            <p className="page-subtitle">{series.description}</p>
            <div className="grid-cards">
              {list.map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

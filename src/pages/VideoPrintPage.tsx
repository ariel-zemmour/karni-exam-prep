import { Link, useParams } from 'react-router-dom';
import FigureView from '../components/FigureView';
import Mascot from '../components/Mascot';
import { getVideo } from '../data/videos';
import type { VideoScene } from '../data/videos';
import { he } from '../i18n/he';
import { getName } from '../lib/storage';
import NotFoundPage from './NotFoundPage';

function ExampleBlock({ scene }: { scene: VideoScene }) {
  if (scene.kind === 'example') {
    return (
      <div>
        <ol dir={scene.ltr ? 'ltr' : 'rtl'}>
          {scene.lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
        <p>{scene.caption}</p>
      </div>
    );
  }
  if (scene.kind === 'analogy') {
    return (
      <div>
        <p className="analogy-print" dir="ltr">
          {scene.a} : {scene.b} = {scene.c} : {scene.answer}
        </p>
        <p>{scene.relation}</p>
      </div>
    );
  }
  if (scene.kind === 'figureSeries') {
    return (
      <div>
        <FigureView figure={scene.figure} label={he.videos.workedExample} />
        {scene.nextFigure ? (
          <div className="scene-next-figure">
            <span>{he.games.next}:</span>
            <FigureView figure={scene.nextFigure} className="option-figure" />
          </div>
        ) : null}
        <p>{scene.caption}</p>
      </div>
    );
  }
  return null;
}

export default function VideoPrintPage() {
  const { id } = useParams();
  const video = id ? getVideo(id) : undefined;

  if (!video) return <NotFoundPage />;

  const name = getName();
  const today = new Intl.DateTimeFormat('he-IL').format(new Date());
  const exampleScene = video.scenes.find(
    (s) => s.kind === 'example' || s.kind === 'analogy' || s.kind === 'figureSeries',
  );

  return (
    <div>
      <div className="print-controls no-print">
        <Link to={`/videos/${video.id}`}>← {video.title}</Link>
        <button type="button" className="button primary" onClick={() => window.print()}>
          🖨️ {he.printSheet.printButton}
        </button>
      </div>

      <section className="print-sheet" aria-label={video.title}>
        <div className="print-title-row">
          <Mascot className="print-mascot" mood="explaining" />
          <h1>
            {he.videos.summaryTitle}: {video.title}
          </h1>
        </div>
        <p>{video.description}</p>
        <div className="print-header-fields">
          <span className="print-field">
            {he.printSheet.nameLabel}: <span className="print-field-line">{name || ' '}</span>
          </span>
          <span className="print-field">
            {he.printSheet.dateLabel}: <span className="print-field-line">{today}</span>
          </span>
        </div>

        <h2>⭐ {he.videos.whatLearned}</h2>
        <ul>
          {video.takeaways.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        {exampleScene ? (
          <>
            <h2>✏️ {he.videos.workedExample}</h2>
            <ExampleBlock scene={exampleScene} />
          </>
        ) : null}
      </section>
    </div>
  );
}

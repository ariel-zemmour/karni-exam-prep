import { he } from '../i18n/he';
import type { VideoScene } from '../data/videos';
import FigureView from './FigureView';
import Mascot from './Mascot';

interface VideoScenesProps {
  scene: VideoScene;
  /** Seconds elapsed inside the current scene. */
  localTime: number;
  /** Presenter slide only: no bear inside the slide (bear lives beside it). */
  slideOnly?: boolean;
}

function revealCount(total: number, progress: number): number {
  if (total <= 0) return 0;
  return Math.min(total, 1 + Math.floor(progress * total));
}

function ListItems({
  items,
  progress,
  marker,
}: {
  items: string[];
  progress: number;
  marker: (visible: boolean) => string;
}) {
  const count = revealCount(items.length, progress);
  return (
    <ul className="scene-list">
      {items.map((item, index) => {
        const visible = index < count;
        return (
          <li key={index} className={visible ? 'scene-item visible' : 'scene-item'}>
            <span aria-hidden="true">{marker(visible)}</span> {item}
          </li>
        );
      })}
    </ul>
  );
}

export default function VideoScenes({ scene, localTime, slideOnly = false }: VideoScenesProps) {
  const progress = scene.duration > 0 ? Math.min(1, Math.max(0, localTime / scene.duration)) : 0;

  switch (scene.kind) {
    case 'title':
      return (
        <div className="scene scene-title">
          {slideOnly ? null : <Mascot className="scene-mascot" mood="happy" />}
          <h3>{scene.text}</h3>
          {scene.subtext ? <p>{scene.subtext}</p> : null}
        </div>
      );
    case 'speech':
      return slideOnly ? (
        <div className="scene scene-speech">
          <div className="speech-bubble presenter-slide-text">{scene.text}</div>
        </div>
      ) : (
        <div className="scene scene-speech">
          <Mascot className="scene-mascot-small" mood="explaining" />
          <div className="speech-bubble">{scene.text}</div>
        </div>
      );
    case 'bullets':
      return (
        <div className="scene">
          {scene.title ? <h3>{scene.title}</h3> : null}
          <ListItems items={scene.items} progress={progress} marker={() => '•'} />
        </div>
      );
    case 'checklist':
      return (
        <div className="scene">
          {scene.title ? <h3>{scene.title}</h3> : null}
          <ListItems items={scene.items} progress={progress} marker={(v) => (v ? '☑' : '☐')} />
        </div>
      );
    case 'recap':
      return (
        <div className="scene">
          <h3>⭐ {he.videos.whatLearned}</h3>
          <ListItems items={scene.items} progress={progress} marker={() => '★'} />
        </div>
      );
    case 'example':
      return (
        <div className="scene">
          <h3>✏️ {scene.title ?? he.videos.workedExample}</h3>
          <ol className="scene-list example-lines" dir={scene.ltr ? 'ltr' : 'rtl'}>
            {scene.lines.map((line, index) => {
              const visible = index < revealCount(scene.lines.length, progress);
              return (
                <li key={index} className={visible ? 'scene-item visible' : 'scene-item'}>
                  {line}
                </li>
              );
            })}
          </ol>
        </div>
      );
    case 'analogy': {
      const showRelation = progress > 0.35;
      const showAnswer = scene.revealAnswer !== false && progress > 0.65;
      return (
        <div className="scene scene-analogy">
          <div className="analogy-equation" dir="ltr">
            <span className="analogy-box">{scene.a}</span>
            <span className="analogy-op">:</span>
            <span className="analogy-box">{scene.b}</span>
            <span className="analogy-op">=</span>
            <span className="analogy-box">{scene.c}</span>
            <span className="analogy-op">:</span>
            <span className={showAnswer ? 'analogy-box answer' : 'analogy-box question'}>
              {showAnswer ? scene.answer : '?'}
            </span>
          </div>
          <p className={showRelation ? 'scene-item visible' : 'scene-item'}>🔗 {scene.relation}</p>
        </div>
      );
    }
    case 'figureSeries':
      return (
        <div className="scene scene-figures">
          <FigureView figure={scene.figure} className="scene-figure" />
          {scene.nextFigure && progress > 0.6 ? (
            <div className="scene-next-figure">
              <span>{he.games.next}:</span>
              <FigureView figure={scene.nextFigure} className="option-figure" />
            </div>
          ) : null}
        </div>
      );
    case 'compare':
      return (
        <div className="scene scene-compare">
          <div className="compare-col good">
            <h3>✓ {he.videos.doGood}</h3>
            <ListItems items={scene.good} progress={progress} marker={() => '•'} />
          </div>
          <div className="compare-col bad">
            <h3>✗ {he.videos.doBad}</h3>
            <ListItems items={scene.bad} progress={progress} marker={() => '•'} />
          </div>
        </div>
      );
    case 'clock': {
      const minuteAngle = progress * 360;
      const hourAngle = progress * 30;
      return (
        <div className="scene scene-clock">
          <svg viewBox="0 0 160 160" className="clock-svg" role="img" aria-label={scene.text}>
            <circle cx="80" cy="80" r="70" fill="#ffffff" stroke="#5b4bdb" strokeWidth="6" />
            {Array.from({ length: 12 }, (_, i) => {
              const angle = (i * 30 * Math.PI) / 180;
              const x1 = 80 + 58 * Math.sin(angle);
              const y1 = 80 - 58 * Math.cos(angle);
              const x2 = 80 + 66 * Math.sin(angle);
              const y2 = 80 - 66 * Math.cos(angle);
              return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#241d4f" strokeWidth="3" />;
            })}
            <line
              x1="80"
              y1="80"
              x2="80"
              y2="38"
              stroke="#241d4f"
              strokeWidth="6"
              strokeLinecap="round"
              transform={`rotate(${hourAngle} 80 80)`}
            />
            <line
              x1="80"
              y1="80"
              x2="80"
              y2="24"
              stroke="#5b4bdb"
              strokeWidth="4"
              strokeLinecap="round"
              transform={`rotate(${minuteAngle} 80 80)`}
            />
            <circle cx="80" cy="80" r="6" fill="#f5a623" />
          </svg>
          <p>{scene.text}</p>
        </div>
      );
    }
    case 'workedExample':
      return (
        <div className="scene scene-worked">
          <div className="worked-problem">
            {scene.figure ? (
              <FigureView figure={scene.figure} className="scene-figure" />
            ) : (
              <p>{scene.problem}</p>
            )}
          </div>
          <div className="worked-step">
            <div className="worked-dots" aria-hidden="true">
              {Array.from({ length: scene.stepCount }, (_, i) => (
                <span key={i} className={i <= scene.stepIndex ? 'worked-dot filled' : 'worked-dot'} />
              ))}
            </div>
            <p className="worked-step-label">{scene.stepLabel}</p>
          </div>
        </div>
      );
    case 'eliminate': {
      const letters = ['א', 'ב', 'ג', 'ד'];
      const wrongOrder = scene.options
        .map((_, i) => i)
        .filter((i) => i !== scene.correctIndex);
      const crossedCount =
        progress <= 0
          ? 0
          : Math.min(wrongOrder.length, 1 + Math.floor(progress * wrongOrder.length));
      const crossed = new Set(wrongOrder.slice(0, crossedCount));
      const showCorrect = progress > 0.8;
      return (
        <div className="scene scene-eliminate">
          <h3>🧹 {he.walkthrough.eliminateTitle}</h3>
          <div className="eliminate-list">
            {scene.options.map((option, index) => {
              const isCrossed = crossed.has(index);
              const isCorrectShown = showCorrect && index === scene.correctIndex;
              return (
                <div
                  key={index}
                  className={[
                    'eliminate-row',
                    isCrossed ? 'crossed' : '',
                    isCorrectShown ? 'correct' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <span className="option-letter">{letters[index]}</span>
                  {option.figure ? (
                    <FigureView
                      figure={option.figure}
                      label={`אפשרות ${letters[index]}`}
                      className="option-figure"
                    />
                  ) : (
                    <span className="option-text">{option.text}</span>
                  )}
                  {isCrossed ? <span className="option-mark">✗</span> : null}
                  {isCorrectShown ? <span className="option-mark">✓</span> : null}
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    case 'thinkPause':
      return (
        <div className="scene scene-think">
          <h3>🤔 {he.presenter.thinkPrompt}</h3>
          {scene.figure ? (
            <FigureView figure={scene.figure} className="scene-figure" />
          ) : scene.analogy ? (
            <div className="analogy-equation" dir="ltr">
              <span className="analogy-box">{scene.analogy.a}</span>
              <span className="analogy-op">:</span>
              <span className="analogy-box">{scene.analogy.b}</span>
              <span className="analogy-op">=</span>
              <span className="analogy-box">{scene.analogy.c}</span>
              <span className="analogy-op">:</span>
              <span className="analogy-box question">?</span>
            </div>
          ) : (
            <ol className="scene-list example-lines">
              {(scene.lines ?? []).map((line, index) => (
                <li key={index} className="scene-item visible">
                  {line}
                </li>
              ))}
              {scene.problem ? (
                <li className="scene-item visible">{scene.problem}</li>
              ) : null}
            </ol>
          )}
        </div>
      );
    case 'closing':
      return (
        <div className="scene scene-title">
          {slideOnly ? null : <Mascot className="scene-mascot" mood="cheering" />}
          <p className="scene-closing-text">{scene.text}</p>
        </div>
      );
    default:
      return null;
  }
}

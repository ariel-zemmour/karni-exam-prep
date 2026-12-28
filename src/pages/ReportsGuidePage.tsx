import { useStoreVersion } from '../hooks/useStoreVersion';
import { he } from '../i18n/he';
import { isGiftedView } from '../lib/siteTrack';

/**
 * §54.3/§56.5: תעודות כיתה ה׳ וו׳ guide. The practice sheet was a §54
 * Karni-set item; under §56 it belongs to the Karni set, so the guide
 * links to it only in the Karni view.
 */
export default function ReportsGuidePage() {
  useStoreVersion();
  const karniView = !isGiftedView();
  return (
    <div>
      <h1 className="page-title">{he.reportsGuide.title}</h1>
      <p className="page-subtitle">{he.reportsGuide.intro}</p>

      {he.reportsGuide.sections.map((section) => (
        <section key={section.title} className="card">
          <h2>{section.title}</h2>
          <p>{section.body}</p>
        </section>
      ))}

      {karniView ? (
        <section className="card">
          <h2>{he.reportsGuide.practiceTitle}</h2>
          <p>{he.reportsGuide.practiceBody}</p>
          <a className="button primary" href="#/review/sheet-reports-1/computer">
            {he.lev.reportsPracticeCta}
          </a>
        </section>
      ) : (
        <p className="empty-state">{he.nav.emptyState}</p>
      )}
    </div>
  );
}

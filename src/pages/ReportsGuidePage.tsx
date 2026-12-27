import { Link } from 'react-router-dom';
import { useStoreVersion } from '../hooks/useStoreVersion';
import { he } from '../i18n/he';

/** §54.3: תעודות כיתה ה׳ וו׳ — short guide + link to the practice sheet. */
export default function ReportsGuidePage() {
  useStoreVersion();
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

      <section className="card">
        <h2>{he.reportsGuide.practiceTitle}</h2>
        <p>{he.reportsGuide.practiceBody}</p>
        <Link className="button primary" to="/review/sheet-reports-1/computer">
          {he.lev.reportsPracticeCta}
        </Link>
      </section>
    </div>
  );
}

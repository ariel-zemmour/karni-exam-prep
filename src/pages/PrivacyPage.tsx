import Mascot from '../components/Mascot';
import { he } from '../i18n/he';

export default function PrivacyPage() {
  return (
    <div>
      <div className="videos-head">
        <Mascot className="videos-head-mascot" mood="explaining" />
        <div>
          <h1 className="page-title">{he.profile.privacyPageTitle}</h1>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>
            {he.profile.privacyPageIntro}
          </p>
        </div>
      </div>

      <section className="card settings-section">
        <h2>{he.profile.privacyStoredTitle}</h2>
        <p>{he.profile.privacyStored}</p>
      </section>
      <section className="card settings-section">
        <h2>{he.profile.privacyServerTitle}</h2>
        <p>{he.profile.privacyServer}</p>
        <p>{he.profile.privacyMinistry}</p>
      </section>
      <section className="card settings-section">
        <h2>{he.profile.privacyChildrenTitle}</h2>
        <p>{he.profile.privacyChildren}</p>
      </section>
      <section className="card settings-section">
        <h2>{he.profile.privacyContactTitle}</h2>
        <p>{he.profile.privacyContact}</p>
      </section>
    </div>
  );
}

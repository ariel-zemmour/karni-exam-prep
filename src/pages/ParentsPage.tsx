import { he } from '../i18n/he';

const LINKS = [
  {
    text: he.parents.linkMinistry,
    href: 'https://education.gov.il/gifted',
  },
  {
    text: he.parents.linkStageA,
    href: 'https://meyda.education.gov.il/files/gifted/sinun_b-c_example_heb.pdf',
  },
  {
    text: he.parents.linkStageB,
    href: 'https://meyda.education.gov.il/files/gifted/test-shlav2-description.pdf',
  },
] as const;

export default function ParentsPage() {
  return (
    <div>
      <h1 className="page-title">{he.parents.title}</h1>
      <p className="page-subtitle">{he.parents.intro}</p>

      <section className="card">
        <h2>{he.parents.structureTitle}</h2>
        <p>{he.parents.structureBody}</p>
      </section>

      <section className="card" style={{ marginTop: 18 }}>
        <h2>{he.parents.tipsTitle}</h2>
        <ul>
          {he.parents.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </section>

      <section className="card" style={{ marginTop: 18 }}>
        <h2>{he.parents.linksTitle}</h2>
        <p>{he.parents.linksBody}</p>
        <ul>
          {LINKS.map((link) => (
            <li key={link.href}>
              <a href={link.href} target="_blank" rel="noreferrer">
                {link.text} ↗
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="card" style={{ marginTop: 18 }}>
        <h2>{he.parents.privacyTitle}</h2>
        <p>{he.parents.privacyBody}</p>
        <p>{he.parents.disclaimer}</p>
      </section>
    </div>
  );
}

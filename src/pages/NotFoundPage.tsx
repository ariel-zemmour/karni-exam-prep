import { Link } from 'react-router-dom';
import Mascot from '../components/Mascot';
import { he } from '../i18n/he';

export default function NotFoundPage() {
  return (
    <div className="hero">
      <Mascot className="hero-mascot" mood="sleepy" />
      <h1>{he.notFound.title}</h1>
      <p>{he.notFound.body}</p>
      <p>
        <Link className="button primary" to="/">
          🏠 {he.notFound.home}
        </Link>
      </p>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Mascot from '../components/Mascot';
import { he } from '../i18n/he';
import { authErrorText } from '../auth/errors';
import { confirmEmail } from '../auth/providers/email';
import { authProfileFromServer, setAuthProfile, syncSidebarName } from '../auth/profile';

/** Landing page for the email-confirmation link (§23.4). */
export default function AuthConfirmPage() {
  const [params] = useSearchParams();
  const [state, setState] = useState<'loading' | 'done' | 'error'>('loading');
  const [errorText, setErrorText] = useState<string | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    const token = params.get('token') ?? '';
    if (!token) {
      setState('error');
      setErrorText(he.profile.verifyFailed);
      return;
    }
    confirmEmail(token)
      .then((result) => {
        if (result.profile) {
          const profile = authProfileFromServer(result.profile);
          setAuthProfile(profile);
          syncSidebarName(profile);
        }
        setState('done');
      })
      .catch((err: unknown) => {
        setState('error');
        setErrorText(authErrorText(err));
      });
  }, [params]);

  return (
    <section className="card" style={{ maxWidth: 520, marginInline: 'auto', textAlign: 'center' }}>
      <Mascot className="ended-mascot" mood={state === 'error' ? 'sleepy' : 'happy'} />
      {state === 'loading' ? <p>{he.common.loading}</p> : null}
      {state === 'done' ? <p role="status">✓ {he.profile.verifyDone}</p> : null}
      {state === 'error' ? (
        <p className="field-error" role="alert">
          {errorText}
        </p>
      ) : null}
      <p>
        <Link className="button primary" to="/">
          {he.nav.home}
        </Link>
      </p>
    </section>
  );
}

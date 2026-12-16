import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Modal from '../components/Modal';
import { he } from '../i18n/he';
import { authErrorText } from './errors';
import {
  requestPasswordReset,
  resendVerification,
  signInWithEmail,
  signUpWithEmail,
} from './providers/email';
import { isMinistryConfigured, startMinistrySignIn } from './providers/ministry';
import { passwordStrength } from './profile';
import type { ServerProfile } from './types';

type View = 'options' | 'signin' | 'signup' | 'forgot' | 'verifySent' | 'resetSent';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSignedIn: (serverProfile: ServerProfile) => void;
}

/**
 * Sign-in / sign-up modal (§23.3–23.4). Email accounts require a
 * verified address before sign-in; the Ministry option stays visible
 * but disabled (with a Hebrew notice) until configured via env vars.
 */
export default function AuthModal({ open, onClose, onSignedIn }: AuthModalProps) {
  const [view, setView] = useState<View>('options');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ministryConfigured = isMinistryConfigured();

  useEffect(() => {
    if (open) {
      setView('options');
      setError(null);
      setPassword('');
      setConfirmPassword('');
    }
  }, [open]);

  const fail = (err: unknown) => setError(authErrorText(err));

  const submitSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await signInWithEmail(email.trim(), password);
      if (result.profile) onSignedIn(result.profile);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const submitSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError(he.profile.passwordTooShort);
      return;
    }
    if (password !== confirmPassword) {
      setError(he.profile.passwordsMismatch);
      return;
    }
    setBusy(true);
    try {
      await signUpWithEmail(email.trim(), password);
      setView('verifySent');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const submitForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await requestPasswordReset(email.trim());
      setView('resetSent');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleMinistry = async () => {
    try {
      const url = await startMinistrySignIn();
      window.location.assign(url);
    } catch (err) {
      fail(err);
    }
  };

  const strength = passwordStrength(password);
  const strengthLabels = [he.profile.strengthWeak, he.profile.strengthGood, he.profile.strengthStrong];
  const title =
    view === 'signin' || view === 'signup' || view === 'forgot'
      ? he.profile.signInTitle
      : he.profile.signInTitle;

  return (
    <Modal open={open} title={title} onClose={onClose}>
      {view === 'options' ? (
        <div className="auth-options">
          <button type="button" className="button primary auth-option" onClick={() => { setView('signin'); setError(null); }}>
            ✉️ {he.profile.emailSignIn}
          </button>
          <button type="button" className="button auth-option" onClick={() => { setView('signup'); setError(null); }}>
            📬 {he.profile.emailSignUp}
          </button>
          <button
            type="button"
            className="button auth-option"
            disabled={!ministryConfigured}
            onClick={() => void handleMinistry()}
          >
            🏛️ {he.profile.ministry}
          </button>
          {!ministryConfigured ? (
            <p className="field-hint" role="note">
              {he.profile.ministryNotConfigured}
            </p>
          ) : null}
          <button type="button" className="button auth-option" onClick={onClose}>
            👤 {he.profile.continueWithout}
          </button>
          <p className="field-hint">{he.profile.continueWithoutBody}</p>
          <p className="field-hint">
            {he.profile.privacyNote}{' '}
            <Link to="/privacy" onClick={onClose}>
              {he.profile.privacyLink}
            </Link>
          </p>
        </div>
      ) : view === 'signin' ? (
        <form onSubmit={(e) => void submitSignIn(e)}>
          <label htmlFor="auth-email" className="field-label">{he.profile.email}</label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <label htmlFor="auth-password" className="field-label">{he.profile.password}</label>
          <input
            id="auth-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error ? <p className="field-error" role="alert">{error}</p> : null}
          <div className="chip-row" style={{ marginTop: 12 }}>
            <button type="submit" className="button primary" disabled={busy}>
              {he.profile.signIn}
            </button>
            <button type="button" className="button" onClick={() => setView('options')}>
              {he.profile.backToOptions}
            </button>
          </div>
          <p style={{ marginTop: 10 }}>
            <button type="button" className="link-button" onClick={() => { setView('forgot'); setError(null); }}>
              {he.profile.forgotPassword}
            </button>
          </p>
        </form>
      ) : view === 'signup' ? (
        <form onSubmit={(e) => void submitSignUp(e)}>
          <label htmlFor="auth-email" className="field-label">{he.profile.email}</label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <label htmlFor="auth-password" className="field-label">{he.profile.password}</label>
          <input
            id="auth-password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby="password-strength"
          />
          <p id="password-strength" className="field-hint">
            {he.profile.strengthWeak} / {he.profile.strengthGood} / {he.profile.strengthStrong}:{' '}
            <strong>{strengthLabels[strength]}</strong>
          </p>
          <label htmlFor="auth-confirm" className="field-label">{he.profile.confirmPassword}</label>
          <input
            id="auth-confirm"
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          {error ? <p className="field-error" role="alert">{error}</p> : null}
          <div className="chip-row" style={{ marginTop: 12 }}>
            <button type="submit" className="button primary" disabled={busy}>
              {he.profile.signUp}
            </button>
            <button type="button" className="button" onClick={() => setView('options')}>
              {he.profile.backToOptions}
            </button>
          </div>
          <p className="field-hint" style={{ marginTop: 10 }}>
            {he.profile.privacyNote}{' '}
            <Link to="/privacy" onClick={onClose}>
              {he.profile.privacyLink}
            </Link>
          </p>
        </form>
      ) : view === 'forgot' ? (
        <form onSubmit={(e) => void submitForgot(e)}>
          <label htmlFor="auth-email" className="field-label">{he.profile.email}</label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {error ? <p className="field-error" role="alert">{error}</p> : null}
          <div className="chip-row" style={{ marginTop: 12 }}>
            <button type="submit" className="button primary" disabled={busy}>
              {he.profile.forgotPassword}
            </button>
            <button type="button" className="button" onClick={() => setView('signin')}>
              {he.profile.backToOptions}
            </button>
          </div>
        </form>
      ) : view === 'verifySent' ? (
        <div role="status">
          <p>✉️ {he.profile.verifySent}</p>
          {error ? <p className="field-error" role="alert">{error}</p> : null}
          <div className="chip-row" style={{ marginTop: 12 }}>
            <button
              type="button"
              className="button"
              disabled={busy}
              onClick={() => {
                setBusy(true);
                void resendVerification(email.trim())
                  .then(() => setError(null))
                  .catch((err: unknown) => setError(authErrorText(err)))
                  .finally(() => setBusy(false));
              }}
            >
              {he.profile.emailSignUp} ✉️
            </button>
            <button type="button" className="button" onClick={() => setView('signin')}>
              {he.profile.signIn}
            </button>
          </div>
        </div>
      ) : (
        <div role="status">
          <p>✉️ {he.profile.resetSent}</p>
          <div className="chip-row" style={{ marginTop: 12 }}>
            <button type="button" className="button primary" onClick={() => setView('signin')}>
              {he.profile.signIn}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

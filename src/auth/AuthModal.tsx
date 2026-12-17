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
  verifyTwoFactor,
} from './providers/email';
import { startMinistryRedirect } from './providers/ministry';
import { passwordStrength } from './profile';
import type { ServerProfile } from './types';

type View =
  | 'options'
  | 'signin'
  | 'signup'
  | 'forgot'
  | 'verifySent'
  | 'resetSent'
  | 'twofactor';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSignedIn: (serverProfile: ServerProfile) => void;
  /** Message shown on the options view (e.g. failed Ministry sign-in, §28.2). */
  initialError?: string | null;
}

/**
 * Sign-in / sign-up modal (§23.3–23.4, §28). Email accounts require a
 * verified address before sign-in. The Ministry option is always
 * visible and redirects (same tab) to the official Ministry login.
 */
export default function AuthModal({ open, onClose, onSignedIn, initialError }: AuthModalProps) {
  const [view, setView] = useState<View>('options');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setView('options');
      setError(null);
      setPassword('');
      setConfirmPassword('');
      setCode('');
    }
  }, [open]);

  const fail = (err: unknown) => setError(authErrorText(err));

  const submitSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await signInWithEmail(email.trim(), password);
      // §29.1: default sign-in needs no code; only an account with
      // two-step verification on, on a new device, lands here.
      if (result.needsSecondFactor) {
        setView('twofactor');
        return;
      }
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

  const submitTwoFactor = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await verifyTwoFactor(email.trim(), code.trim());
      if (result.profile) onSignedIn(result.profile);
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

  const handleMinistry = () => {
    window.location.assign(startMinistryRedirect());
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
          {error ?? initialError ? (
            <p className="field-error" role="alert">
              {error ?? initialError}
            </p>
          ) : null}
          <button type="button" className="button primary auth-option" onClick={() => { setView('signin'); setError(null); }}>
            ✉️ {he.profile.emailSignIn}
          </button>
          <button type="button" className="button auth-option" onClick={() => { setView('signup'); setError(null); }}>
            📬 {he.profile.emailSignUp}
          </button>
          <button
            type="button"
            className="button auth-option"
            onClick={handleMinistry}
          >
            🏛️ {he.profile.ministry}
          </button>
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
      ) : view === 'twofactor' ? (
        <form onSubmit={(e) => void submitTwoFactor(e)}>
          <p className="field-hint">{he.profile.twoFactorPrompt}</p>
          <label htmlFor="auth-code" className="field-label">{he.profile.twoFactorCode}</label>
          <input
            id="auth-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^\d]/g, ''))}
          />
          {error ? <p className="field-error" role="alert">{error}</p> : null}
          <div className="chip-row" style={{ marginTop: 12 }}>
            <button type="submit" className="button primary" disabled={busy || code.length < 6}>
              {he.profile.twoFactorVerify}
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

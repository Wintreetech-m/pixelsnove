import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { logout, requestPasswordReset, resetPassword } from './services/platform.js';

export default function PasswordRecovery({ mode, onUser }) {
  const location = useLocation();
  const resetting = mode === 'reset';
  const [token] = useState(() => new URLSearchParams(location.hash.slice(1)).get('token'));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (resetting && token && window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
  }, [resetting, token]);

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    if (resetting && fields.get('password') !== fields.get('confirmPassword')) {
      setError('The passwords do not match.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = resetting
        ? await resetPassword(token, fields.get('password'))
        : await requestPasswordReset(fields.get('email'));
      if (resetting) {
        logout();
        onUser(null);
      }
      setMessage(result.message);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <main className="layout-width">
    <section className="panel auth-panel">
      <h1>{resetting ? 'Choose a new password' : 'Forgot your password?'}</h1>
      {message && <p className="notice" role="status">{message}</p>}
      {resetting && !token && <p>Open the link from your reset email, or <Link to="/forgot-password">request a new one</Link>.</p>}
      {!message && (!resetting || token) && <form onSubmit={submit}>
        {resetting ? <>
          <label>New password<input type="password" name="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
          <label>Confirm password<input type="password" name="confirmPassword" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
        </> : <label>Account email<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>}
        {error && <p className="error-msg" role="alert">{error}</p>}
        <button className="button button-primary" disabled={busy}>{resetting ? 'Save new password' : 'Send reset link'}</button>
      </form>}
      <p className="form-switch"><Link to="/login">Back to sign in</Link>{resetting && token && !message && <> · <Link to="/forgot-password">Request a new link</Link></>}</p>
    </section>
  </main>;
}

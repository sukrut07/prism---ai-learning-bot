import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { api } from './api';
import { ResumeScanner } from './ResumeQR';
import './login.css';

export default function Login() {
  const [register, setRegister] = useState(false),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const [options, setOptions] = useState({}),
    [firebase, switchProvider] = useState(false);
  const navigate = useNavigate();
  const target = useLocation().state?.returnTo;
  const destination = /^\/(workspace|notebooks)([/?#]|$)/.test(target) ? target : '/workspace';
  useEffect(() => {
    api('/auth/options')
      .then(setOptions)
      .catch(() => setOptions({}));
  }, []);
  async function authenticate(path, body) {
    setBusy(true);
    setError('');
    try {
      await api(path, 'POST', body);
      navigate(destination, { replace: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function submit(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    const action = register ? 'register' : 'login';
    authenticate(firebase ? '/auth/firebase' : '/' + action, firebase ? { ...fields, action } : fields);
  }
  return (
    <main className="auth sign-in">
      <Link to="/" className="brand">
        <img src="/prism.svg" alt="" />
        prism.
      </Link>
      <div className="login-grid">
        <form className="panel" onSubmit={submit}>
          <h1>{register ? 'Create an account' : 'Welcome back.'}</h1>
          <p>Keep your notebooks, source documents and study progress together.</p>
          <div className="provider-switch">
            {['Local', 'Firebase'].map((name, i) => (
              <button
                type="button"
                key={name}
                disabled={busy}
                aria-pressed={firebase === !!i}
                onClick={() => {
                  switchProvider(!!i);
                  setError('');
                }}
              >
                {name}
              </button>
            ))}
          </div>
          {firebase && !options.firebase ? (
            <p>
              Firebase needs a project ID and API key on the server. Use local sign-in or try a demo below.
            </p>
          ) : (
            <fieldset key={String(firebase)} disabled={busy}>
              {firebase ? (
                <label>
                  Email
                  <input name="email" type="email" autoComplete="email" required maxLength="254" />
                </label>
              ) : (
                <label>
                  Username
                  <input
                    name="name"
                    autoComplete="username"
                    required
                    minLength="3"
                    maxLength="80"
                    pattern="[a-zA-Z0-9_.\-]+"
                  />
                </label>
              )}
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  autoComplete={register ? 'new-password' : 'current-password'}
                  minLength={firebase ? 6 : 10}
                  maxLength="128"
                  required
                />
              </label>
              <button className="action" disabled={busy}>
                {register ? 'Create account' : 'Sign in'}
              </button>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setRegister(!register);
                  setError('');
                }}
              >
                {register ? 'Use existing account' : 'Create an account'}
              </button>
            </fieldset>
          )}
          {error && <p role="alert">{error}</p>}
        </form>
        <div className="demo-panel">
          {options.demos && (
            <>
              <div className="eyebrow">PRISM / DEMO</div>
              <h2>Try a learner profile</h2>
              <p>Each visit starts a private copy with sample progress. Signing out ends your access.</p>
              {['Maya', 'Leo', 'Ira'].map((name, i) => (
                <button
                  className="demo-person"
                  key={name}
                  disabled={busy}
                  onClick={() => authenticate('/auth/demo/' + name.toLowerCase())}
                >
                  <span aria-hidden="true">{name[0]}</span>
                  <strong>
                    {name}
                    <small>{['AI/ML Engineer Intern', 'Backend Engineer', 'Data Analyst'][i]}</small>
                  </strong>
                  <ArrowUpRight size={20} />
                </button>
              ))}
            </>
          )}
          <ResumeScanner />
        </div>
      </div>
      <Link to="/local/library">Continue with local recall →</Link>
    </main>
  );
}

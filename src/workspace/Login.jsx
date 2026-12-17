import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { api } from './api';
import { ResumeScanner } from './ResumeQR';
import Stepper from './Stepper';
import './login.css';

const pages = {
  'Study desk': '/workspace',
  Notebooks: '/workspace?view=library',
  'AI Academy': '/workspace?view=academy',
  'Daily planner': '/workspace?view=daily',
};

export default function Login() {
  const [register, setRegister] = useState(false),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const [options, setOptions] = useState({}),
    [firebase, switchProvider] = useState(false);
  const [step, setStep] = useState(0),
    [page, setPage] = useState('Study desk'),
    [handle, setHandle] = useState('');
  const form = React.useRef(null);
  function go(next) {
    if (next > 0 && !step) {
      if (firebase && !options.firebase) {
        setError('Choose an available sign-in method.');
        return;
      }
      if (!form.current.reportValidity()) return;
      setHandle(new FormData(form.current).get(firebase ? 'email' : 'name'));
    }
    setError('');
    setStep(next);
  }
  const navigate = useNavigate();
  const target = useLocation().state?.returnTo;
  const returning = /^\/(workspace|notebooks)([/?#]|$)/.test(target);
  const destination = returning ? target : pages[page];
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
      setStep(0);
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function submit(e) {
    e.preventDefault();
    if (step === 1) {
      go(2);
      return;
    }
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    delete fields.startPage;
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
        <form ref={form} className="panel" onSubmit={submit}>
          <h1>{register ? 'Create an account' : 'Welcome back.'}</h1>
          <Stepper step={step} go={go} disabled={busy} />
          <div className="step-body" hidden={step !== 0}>
            <p>Go straight to your desk or choose where to start.</p>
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
                <button type="button" className="text-button" onClick={() => go(1)}>
                  Continue to setup →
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
          </div>
          {step > 0 && (
            <div className="step-body" key={step}>
              {step === 1 ? (
                <>
                  <h2>Where would you like to start?</h2>
                  {returning ? (
                    <p>PRISM will return you to the page you requested.</p>
                  ) : (
                    Object.keys(pages).map((name) => (
                      <label className="start-choice" key={name}>
                        <input type="radio" name="startPage" checked={page === name} onChange={() => setPage(name)} /> {name}
                      </label>
                    ))
                  )}
                </>
              ) : (
                <>
                  <h2>Ready to study?</h2>
                  <p>
                    {firebase ? 'Firebase' : 'Local'} · {handle}
                  </p>
                  <p>Opening {returning ? 'your requested page' : page}.</p>
                </>
              )}
              <button type="button" className="text-button" disabled={busy} onClick={() => go(step - 1)}>
                Back
              </button>
              <button className="action" disabled={busy}>
                {step === 1 ? 'Continue' : register ? 'Create account' : 'Sign in'}
              </button>
            </div>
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

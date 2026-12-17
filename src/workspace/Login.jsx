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
  const [needsProfile, setNeedsProfile] = useState(false);
  const [reviewProfile, setReviewProfile] = useState(null);
  const showProfile = register || (firebase && needsProfile);
  const form = React.useRef(null);
  const confirmation = React.useRef(null);

  function readAccount() {
    const fields = Object.fromEntries(new FormData(form.current));
    delete fields.startPage;
    if (showProfile) {
      fields.profile = { preferred_name: fields.preferred_name.trim(), focus_goal: Number(fields.focus_goal) };
      delete fields.preferred_name;
      delete fields.focus_goal;
    }
    return fields;
  }

  function validateAccount() {
    if (confirmation.current) {
      const matches = confirmation.current.value === form.current.elements.password.value;
      confirmation.current.setCustomValidity(matches ? '' : 'Passwords must match.');
    }
    return form.current.reportValidity();
  }

  function go(next) {
    if (next > 0 && !step) {
      if (firebase && !options.firebase) {
        setError('Choose an available sign-in method.');
        return;
      }
      if (!validateAccount()) return;
      const fields = readAccount();
      setHandle(firebase ? fields.email : fields.name);
      setReviewProfile(fields.profile);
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
      if (path === '/auth/firebase' && e.status === 428) setNeedsProfile(true);
      setStep(0);
      setError(path === '/login' && e.status === 401
        ? 'Incorrect username or password. Check your username and Caps Lock. If you first used PRISM on another server, create an account here.'
        : e.message);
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
    if (!step && !validateAccount()) return;
    const fields = readAccount();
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
        <form ref={form} className="panel" onSubmit={submit} onInput={() => confirmation.current?.setCustomValidity('')}>
          <h1>{register ? 'Create an account' : 'Welcome back.'}</h1>
          <Stepper step={step} go={go} disabled={busy} />
          <div className="step-body" hidden={step !== 0}>
            <p>{showProfile
              ? 'Choose a name for your private menu and a daily focus goal. You can adjust your goal later.'
              : firebase
                ? 'Use the email and password for your Firebase account.'
                : 'Use the username you registered on this site. First visit? Choose Create an account.'}</p>
            <div className="provider-switch">
              {['Local', 'Firebase'].map((name, i) => (
                <button
                  type="button"
                  key={name}
                  disabled={busy}
                  aria-pressed={firebase === !!i}
                  onClick={() => {
                    switchProvider(!!i);
                    setNeedsProfile(false);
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
                {showProfile && (
                  <div className="signup-profile">
                    <label>
                      Preferred name
                      <input name="preferred_name" required autoComplete="nickname" maxLength={60}
                        pattern=".*\S.*" placeholder="Alex" />
                    </label>
                    <label>
                      Daily focus goal (min)
                      <input name="focus_goal" required type="number" min={5} max={480}
                        placeholder="5–480" />
                    </label>
                  </div>
                )}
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
                      autoCapitalize="none"
                      spellCheck={false}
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
                    placeholder={register ? 'At least ' + (firebase ? 6 : 10) + ' characters' : undefined}
                    type="password"
                    autoComplete={register ? 'new-password' : 'current-password'}
                    minLength={firebase ? 6 : 10}
                    maxLength="128"
                    required
                  />
                </label>
                {register && (
                  <label>
                    Confirm password
                    <input ref={confirmation} required type="password" autoComplete="new-password" maxLength={128} />
                  </label>
                )}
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
                    form.current.elements.password.value = '';
                    setRegister(!register);
                    setNeedsProfile(false);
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
                  {reviewProfile && <p>{reviewProfile.preferred_name} · {reviewProfile.focus_goal} minutes per day</p>}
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

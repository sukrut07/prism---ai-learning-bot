import React, {lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter, Routes, Route, Link, Navigate, useNavigate, useLocation} from 'react-router-dom';
import '@fontsource-variable/unbounded/index.css';
import '@fontsource-variable/dm-sans/index.css';
import './style.css';
import './workspace/workspace.css';
import Hero from './Hero';
import { ThemeProvider, ThemeSwitch } from './shared/Theme';
import { PageHead } from './seo/metadata';

const Sample = lazy(() => import('./features/academy/Sample'));
const Legacy = lazy(() => import('./Legacy'));
const Workspace = lazy(() => import('./workspace/Workspace'));
const Capture = lazy(() => import('./workspace/Capture'));
const Login = lazy(() => import('./workspace/Login'));

const old = {
  workspace: '/workspace',
  library: '/local/library',
  practice: '/local/practice',
  progress: '/local/progress',
  home: '/',
};
const section = location.hash.slice(1);
if (location.pathname === '/' && Object.hasOwn(old, section)) {
  history.replaceState(null, '', old[section]);
}

function Landing() {
  const navigate = useNavigate();
  return (
    <div className="landing">
      <header>
        <Link to="/" className="brand"><img src="/prism.svg" alt="" />prism.</Link>
        <nav>
          <Link to="/sample">Explore sample notebook</Link>
          <Link to="/workspace">Workspace</Link>
          <Link to="/local/library">Local recall</Link>
        </nav>
        <ThemeSwitch />
      </header>
      <main><Hero start={() => navigate('/workspace')} /></main>
      <footer><b>prism.</b><span>Learn what matters.</span></footer>
    </div>
  );
}

function RouteMetadata() {
  const { pathname } = useLocation();
  return <PageHead path={pathname} origin={import.meta.env.PUBLIC_SITE_URL} />;
}

document.head.querySelectorAll('.prerendered').forEach(tag => tag.remove());
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <ThemeProvider>
      <RouteMetadata />
      <Suspense fallback={<main>Opening workspace…</main>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/sample" element={<Sample />} />
          <Route path="/capture" element={<Capture />} />
          <Route path="/login" element={<Login />} />
          {['practice', 'library', 'progress'].map(page => (
            <Route key={page} path={'/local/' + page} element={<Legacy />} />
          ))}
          {['/workspace', '/notebooks', '/notebooks/:id', '/notebooks/:id/:studio'].map(path => (
            <Route key={path} path={path} element={<Workspace />} />
          ))}
          <Route path="*" element={<Navigate to="/workspace" replace />} />
        </Routes>
      </Suspense>
    </ThemeProvider>
  </BrowserRouter>
);

import CareerMap from './landing/career-map/CareerMap';
import Workflow from './landing/tour/Workflow';
import Showcase from './landing/tour/Showcase';
import React, {lazy, Suspense, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation} from 'react-router-dom';
import '@fontsource-variable/unbounded/index.css';
import '@fontsource-variable/dm-sans/index.css';
import './style.css';
import './workspace/workspace.css';
import Hero from './landing/optics/Hero';
import LandingHeader from './landing/LandingHeader';
import { ThemeProvider } from './shared/Theme';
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
  const [grid, setGrid] = useState(() => {
    try { return localStorage.getItem('prism.homeGrid') !== 'hidden'; }
    catch { return true; }
  });
  function toggleGrid() {
    setGrid(!grid);
    try { localStorage.setItem('prism.homeGrid', grid ? 'hidden' : 'visible'); }
    catch { /* The preference still applies until navigation. */ }
  }

  return (
    <div className="landing">
      <div className="landing-cover">
        <LandingHeader grid={grid} toggleGrid={toggleGrid} />
        <main>
          <Hero grid={grid} start={() => navigate('/workspace?view=launchpad&tab=plan')} />
          <div className="tour-divider" aria-hidden="true" />
        </main>
      </div>
      <CareerMap />
      <Workflow />
      <Showcase />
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

import React, { lazy, Suspense, useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Moon, Search, Sun } from 'lucide-react';
import { api } from './api';
import DeskBackdrop from './DeskBackdrop';
import NotebookPicker from './NotebookPicker';
import DashboardPage from '../features/dashboard/DashboardPage';
import '../layouts/desk.css';

const NotebookPage = lazy(() => import('../layouts/NotebookPage'));

class ErrorBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main role="alert">
        Couldn’t open this view. <a href="/workspace">Return to Study Desk</a>
      </main>
    ) : (
      this.props.children
    );
  }
}

export default function Workspace() {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false, staleTime: 15000 } },
      }),
  );
  return (
    <ErrorBoundary>
      <QueryClientProvider client={client}>
        <Shell client={client} />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

function Shell({ client }) {
  const navigate = useNavigate(),
    location = useLocation(),
    legacy = useParams();
  const [params] = useSearchParams();
  const id = params.get('book') || legacy.id;
  const [palette, setPalette] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dark, setDark] = useState(() => localStorage.getItem('prism.theme') === 'dark');
  const { data: account, error: authError } = useQuery({ queryKey: ['me'], queryFn: () => api('/me') });
  const library = useQuery({
    queryKey: ['books'],
    queryFn: () => api('/notebooks'),
    enabled: !!account && palette,
  });
  useEffect(() => {
    if (authError?.status === 401) navigate('/login', { replace: true });
    const key = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((v) => !v);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [authError, navigate]);
  function open(book, feature, initial = {}) {
    if (book !== id) {
      client.invalidateQueries({ queryKey: ['book', book],refetchType:'none' });
      client.invalidateQueries({ queryKey: ['learning', book],refetchType:'none' });
    }
    client.invalidateQueries({ queryKey: ['books'],refetchType:'none' });
    client.invalidateQueries({ queryKey: ['dashboard'], refetchType: 'none' });
    setPalette(false);
    setError('');
    const next = new URLSearchParams({ book });
    if(initial.key)next.set('entry',initial.key)
    if(initial.tab==='Document')next.set('passage',initial.position||'0')
    if (feature) next.set('feature', feature);
    navigate('/workspace?' + next, { state: initial });
    window.scrollTo(0, 0);
  }
  async function run(operation) {
    setError('');
    setBusy(true);
    try {
      await operation();
    } catch (e) {
      if (e.status === 401) navigate('/login');
      else setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const personal = async (feature) => open((await api('/notebooks/default', 'POST')).id, feature);
  const props = { account, open, busy, run, client, picker: () => setPalette(true) };
  return (
    <div className={'academic feature-dashboard ' + (dark ? 'night' : '')}>
      <DeskBackdrop />
      <header>
        <Link className="brand" to="/">
          <img src="/prism.svg" alt="" />
          prism.
        </Link>
        {id && (
          <Link
            to="/workspace"
            onClick={() => {
              setError('');
              client.invalidateQueries({ queryKey: ['dashboard'] });
            }}
          >
            Study desk
          </Link>
        )}
        <button onClick={props.picker}>
          <Search size={16} /> {id ? 'Switch notebook' : 'Find'} ⌘K
        </button>
        <button
          aria-label={dark ? 'Light theme' : 'Dark theme'}
          onClick={() => {
            setDark(!dark);
            localStorage.setItem('prism.theme', dark ? 'light' : 'dark');
          }}
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        {account && (
          <details className="profile-menu">
            <summary>{account.name}</summary>
            <button
              onClick={() =>
                run(async () => {
                  await api('/logout', 'POST');
                  client.clear();
                  navigate('/login');
                })
              }
            >
              Sign out
            </button>
          </details>
        )}
      </header>
      {account && palette && (
        <NotebookPicker
          books={library.data || []}
          selected={id}
          busy={busy || library.isLoading}
          error={error || library.error?.message}
          onResult={open}
          onSelect={(book) => open(book)}
          onTool={(feature) => (id ? open(id, feature) : run(() => personal(feature)))}
          onCreate={(title, demo) =>
            run(async () => {
              const b = await api('/notebooks' + (demo ? '/demo' : ''), 'POST', demo ? undefined : { title });
              open(b.id);
            })
          }
          onDefault={() => run(() => personal('aid'))}
          onCancel={() => setPalette(false)}
        />
      )}
      <div className="desk unified">
        <main aria-busy={busy}>
          {(error || authError) && (
            <p className="notice" role="alert">
              {error || authError.message} <button onClick={() => window.location.reload()}>Reload</button>
            </p>
          )}
          {busy && <p role="status">Processing…</p>}
          <Suspense fallback={<p>Opening notebook…</p>}>
            {account &&
              (id ? (
                <NotebookPage
                  key={id}
                  {...props}
                  id={id}
                  feature={params.get('feature') || legacy.studio}
                  initial={location.state || {key:params.get('entry'),position:params.get('passage'),tab:params.has('passage')?'Document':undefined}}
                />
              ) : (
                <DashboardPage {...props} />
              ))}
          </Suspense>
        </main>
      </div>
    </div>
  );
}

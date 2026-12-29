import WorkspaceMenu from './WorkspaceMenu';
import React, { lazy, Suspense, useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Bell, Search } from 'lucide-react';
import { ThemeSwitch } from '../shared/Theme';
import { api } from './api';
import { loadDashboard } from '../shared/study';
import { dashboards } from './navigation';
import DeskBackdrop from './DeskBackdrop';
import { SharedNotebook } from './NotebookSharing';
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
        defaultOptions: {
          queries: {
            retry: false,
            refetchOnWindowFocus: false,
            staleTime: 15000,
          },
        },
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

function Notifications({ account, open }) {
  const [visible, setVisible] = useState(false);
  const { data, error } = useQuery({
    queryKey: ['dashboard', account.name, 0],
    queryFn: () => loadDashboard(0),
    enabled: visible,
  });
  return (
    <details className="notifications" onToggle={(e) => setVisible(e.currentTarget.open)}>
      <summary aria-label="Notifications">
        <Bell size={18} />
      </summary>
      <div className="desk-panel">
        <strong>Updates</strong>
        {error && <p role="alert">{error.message}</p>}
        {visible && data && (
          <>
            {data.alerts.map((a, i) => (
              <button key={i} onClick={() => open(a.book, 'activity')}>
                Smart Canvas · {a.error || a.state}
              </button>
            ))}
            {data.assignments.map((a) => (
              <p key={a.id}>
                {a.title} · {a.due}
              </p>
            ))}
            {data.queue.map((q, i) => (
              <button key={i} onClick={() => open(q.book, q.feature || (q.concept ? 'learn' : 'planner'), q)}>
                {q.kind} · {q.title}
              </button>
            ))}
            {!data.alerts.length && !data.queue.length && !data.assignments.length && <p>All caught up.</p>}
          </>
        )}
      </div>
    </details>
  );
}

function Shell({ client }) {
  const navigate = useNavigate(),
    location = useLocation(),
    legacy = useParams();
  const [params] = useSearchParams();
  const id = params.get('book') || legacy.id;
  const invite = new URLSearchParams(location.hash.slice(1)).get('join');
  const [palette, setPalette] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const showPicker = palette || !!invite;
  const shared = params.get('feature') === 'shared';
  function closePicker() {
    setPalette(false);
    setError('');
    if (invite) navigate(location.pathname + location.search, { replace: true });
  }
  const { data: account, error: authError } = useQuery({
    queryKey: ['me'],
    queryFn: () => api('/session'),
  });
  useEffect(() => {
    if (!account) return;
    let date = new Date().toDateString();
    async function refreshDay() {
      const next = new Date().toDateString();
      if (document.hidden || date === next) return;
      date = next;
      await client.invalidateQueries({ queryKey: ['me'] });
      await client.invalidateQueries({ queryKey: ['dashboard'] });
    }
    const interval = setInterval(refreshDay, 60000);
    document.addEventListener('visibilitychange', refreshDay);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', refreshDay);
    };
  }, [account, client]);
  const library = useQuery({
    queryKey: ['books'],
    queryFn: () => api('/notebooks'),
    enabled: !!account && showPicker,
  });
  useEffect(() => {
    if (account === null || authError?.status === 401)
      navigate('/login', {
        replace: true,
        state: {
          returnTo: location.pathname + location.search + location.hash,
        },
      });
  }, [account, authError, navigate, location]);
  useEffect(() => {
    const key = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (showPicker) closePicker();
        else setPalette(true);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [showPicker, invite, navigate, location]);
  function open(book, feature, initial = {}) {
    if (book !== id) {
      client.invalidateQueries({
        queryKey: ['book', book],
        refetchType: 'none',
      });
      client.invalidateQueries({
        queryKey: ['learning', book],
        refetchType: 'none',
      });
    }
    client.invalidateQueries({ queryKey: ['books'], refetchType: 'none' });
    client.invalidateQueries({ queryKey: ['dashboard'], refetchType: 'none' });
    setPalette(false);
    setError('');
    const next = new URLSearchParams({ book });
    if (initial.key) next.set('entry', initial.key);
    if (initial.tab === 'Document') next.set('passage', initial.position || '0');
    if (feature) next.set('feature', feature);
    navigate('/workspace?' + next, { state: initial, replace: !!invite });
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
  const requested =
    params.get('view') || { '#smart-start': 'start', '#productivity-hub': 'daily' }[location.hash];
  const view = Object.hasOwn(dashboards, requested) ? requested : 'home';
  const context = id && !shared ? id : params.get('context') || '';
  function visit(page, selected = context, replace = false) {
    const next = new URLSearchParams();
    if (page !== 'home') next.set('view', page);
    if (selected) next.set('context', selected);
    setError('');
    navigate('/workspace' + (next.size ? '?' + next : ''), { replace });
  }
  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector('.desk.unified main')?.focus({ preventScroll: true });
  }, [location.pathname, location.search]);
  const props = {
    view,
    visit,
    context,
    account,
    open,
    busy,
    run,
    client,
    picker: () => setPalette(true),
  };
  return (
    <div className="academic feature-dashboard">
      <DeskBackdrop />
        {account && (
          <WorkspaceMenu context={context}
            visit={visit}
            onTool={(feature) => (context ? open(context, feature) : run(() => personal(feature)))}
          />
        )}
      <header>
        {account && <span className="menu-space" aria-hidden="true" />}
        <Link className="brand" to="/">
          <img src="/prism.svg" alt="" />
          prism.
        </Link>
        {id && (
          <Link
            to={context ? '/workspace?context=' + encodeURIComponent(context) : '/workspace'}
            onClick={() => {
              setError('');
              client.invalidateQueries({ queryKey: ['dashboard'] });
            }}
          >
            Study desk
          </Link>
        )}
        {account && <Notifications account={account} open={open} />}
        <button onClick={props.picker}>
          <Search size={16} /> {id ? 'Switch notebook' : 'Find'} ⌘K
        </button>
        <ThemeSwitch compact />
        {account && (
          <details className="profile-menu">
            <summary title={account.name}>{account.preferred_name || account.name}</summary>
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
      {account && showPicker && (
        <NotebookPicker
          key={invite || 'picker'}
          invite={invite}
          books={library.data || []}
          selected={id}
          busy={busy || library.isLoading}
          error={error || library.error?.message}
          onResult={open}
          onSelect={(book) => open(book.id, book.shared ? 'shared' : undefined)}
          onJoin={async (code) => {
            const result = await api('/notebooks/join', 'POST', { code });
            open(result.id, result.shared ? 'shared' : undefined);
          }}
          onTool={(feature) => (context ? open(context, feature) : run(() => personal(feature)))}
          onCreate={(title, demo) =>
            run(async () => {
              const b = await api('/notebooks' + (demo ? '/demo' : ''), 'POST', demo ? undefined : { title });
              open(b.id);
            })
          }
          onDefault={() => run(() => personal('aid'))}
          onCancel={closePicker}
        />
      )}
      <div className="desk unified">
        <main tabIndex={-1} aria-busy={busy}>
          {(error || authError) && (
            <p className="notice" role="alert">
              {error || authError.message} <button onClick={() => window.location.reload()}>Reload</button>
            </p>
          )}
          {busy && <p role="status">Processing…</p>}
          <Suspense fallback={<p>Opening notebook…</p>}>
            {account &&
              (id && shared ? (
                <SharedNotebook id={id} key={id} />
              ) : id ? (
                <NotebookPage
                  key={id}
                  {...props}
                  id={id}
                  feature={params.get('feature') || legacy.studio}
                  initial={
                    location.state || {
                      key: params.get('entry'),
                      position: params.get('passage'),
                      tab: params.has('passage') ? 'Document' : undefined,
                    }
                  }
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

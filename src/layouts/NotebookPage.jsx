import NotebookDashboard from '../features/dashboard/NotebookDashboard';
import React, { lazy, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../workspace/api';
import { updateLearning } from '../shared/study';
import { aidLinks } from '../workspace/navigation';
import FeaturePanel, { features } from '../workspace/FeaturePanel';
import NotebookTools from '../workspace/NotebookTools';
import StudyTimer from '../workspace/StudyTimer';
import Notetaker from '../workspace/Notetaker';
import { MembersButton } from '../workspace/NotebookSharing';
import Classrooms from '../workspace/Classrooms';

import { studioTools } from '../features/studio/catalog';
const Studio = lazy(() => import('../features/studio/Studio'));
const Academy = lazy(() => import('../features/academy/Academy'));

function Planner({ state, act }) {
  return (
    <section className="desk-panel">
      <h2>Academic planner</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fields = Object.fromEntries(new FormData(e.currentTarget));
          act({ action: 'task', ...fields });
        }}
      >
        <label>
          Type
          <select name="tab">
            <option>Study</option>
            <option>Exam</option>
            <option>Assignment</option>
          </select>
        </label>
        <label>
          Task or assignment step
          <input required name="value" maxLength="240" />
        </label>
        <label>
          Date
          <input required type="date" name="key" />
        </label>
        <button className="action">Schedule</button>
      </form>
      {(state.tasks || [])
        .slice()
        .sort((a, b) => a.due.localeCompare(b.due))
        .map((t) => (
          <p key={t.id}>
            <label>
              <input type="checkbox" checked={!!t.done} onChange={() => act({ action: 'done', key: t.id })} />{' '}
              {t.kind} · {t.title} · {t.due}
              {t.kind === 'Exam' &&
                ' · ' + Math.ceil((new Date(t.due + 'T00:00:00') - Date.now()) / 86400000) + ' days left'}
            </label>
          </p>
        ))}
    </section>
  );
}

function useCanvas(base, refresh) {
  const storageKey = 'prism.job.' + base;
  const [job, setJob] = useState(() => sessionStorage.getItem(storageKey));
  const [status, setStatus] = useState('');
  useEffect(() => {
    if (!job) return;
    const events = new EventSource('/api' + base + '/jobs/' + job + '/events');
    events.onerror = () => {
      if (events.readyState !== EventSource.CLOSED) {
        setStatus('Reconnecting to the worker…');
        return;
      }
      sessionStorage.removeItem(storageKey);
      setJob(null);
      setStatus('Canvas updates stopped. Refresh the notebook to check saved results.');
    };
    events.onmessage = (e) => {
      const data = JSON.parse(e.data);
      setStatus(data.error || data.state);
      if (['failed', 'cancelled', 'completed'].includes(data.state)) {
        events.close();
        sessionStorage.removeItem(storageKey);
        setJob(null);
        refresh();
      }
    };
    return () => events.close();
  }, [job, base]);
  async function queueCanvas(prompt) {
    const result = await api(base + '/jobs', 'POST', {
      prompt,
      request_id: crypto.randomUUID(),
    });
    sessionStorage.setItem(storageKey, result.id);
    setJob(result.id);
    setStatus('queued');
  }
  return { job, status, queueCanvas };
}

export default function NotebookPage({ visit, id, feature, initial, client, account, open, run, busy }) {
  const base = '/notebooks/' + id;
  const detail = useQuery({ queryKey: ['book', id], queryFn: () => api(base) });
  const learning = useQuery({
    queryKey: ['learning', id],
    queryFn: () => api(base + '/learning'),
  });
  const { job, status, queueCanvas } = useCanvas(base, detail.refetch);
  const book = detail.data,
    state = learning.data;
  if (detail.error || learning.error)
    return (
      <p role="alert">
        {(detail.error || learning.error).message}{' '}
        <button
          onClick={() => {
            detail.refetch();
            learning.refetch();
          }}
        >
          Retry
        </button>
      </p>
    );
  if (!book || !state) return <p>Opening notebook…</p>;
  const aid = Object.hasOwn(aidLinks, feature);
  const active = aid ? 'aid' : Object.hasOwn(features, feature) ? feature : 'overview';
  const go = (key, options) => open(id, key, options);
  function act(action) {
    return run(async () => {
      const queryKey = ['learning', id];
      if (action.action === 'complete') {
        const previous = state.completed || [];
        const completed = previous.includes(action.key)
          ? previous.filter((k) => k !== action.key)
          : [...previous, action.key];
        client.setQueryData(queryKey, { ...state, completed });
      }
      try {
        const next = await updateLearning(id, state.revision, action);
        client.setQueryData(queryKey, next);
      } catch (error) {
        await learning.refetch();
        throw error;
      }
      client.invalidateQueries({ queryKey: ['dashboard'] });
      if (action.action === 'reset') await detail.refetch();
    });
  }
  const mutate = (operation) =>
    run(async () => {
      await operation();
      await detail.refetch();
      client.invalidateQueries({ queryKey: ['dashboard'] });
    });
  return (
    <>
      <div className="feature-layout workspace-layout">
        <FeaturePanel active={aid ? feature : active} onSelect={go} notebook visit={visit} busy={busy} />
        <div className="dashboard-stream">
          <div className="desk-title notebook-heading">
            <div>
              <p>{state.demo ? 'Starter Academy / Sample' : 'Notebook'}</p>
              <h1>{book.title}</h1>
            </div>
            <div className="actions">
              {active !== 'overview' && <button onClick={() => go('overview')}>Notebook dashboard</button>}
              {active !== 'roadmap' && active !== 'overview' && <button onClick={() => go('roadmap')}>Roadmap</button>}
              <MembersButton book={book} />
            </div>
          </div>
          {active === 'overview' && <NotebookDashboard {...{ book, state, go, act, busy }} />}
          {status && (
            <p role="status">
              Smart Canvas · {status}{' '}
              {job && <button onClick={() => run(() => api(base + '/jobs/' + job, 'DELETE'))}>Cancel</button>}
            </p>
          )}
          {active === 'learn' && !state.path && (
            <section className="desk-panel">
              <h2>Learning path</h2>
              <p>This notebook has no lessons yet. Build a new course or open an Academy notebook.</p>
              <div className="actions">
                <button onClick={() => go('compiler')}>Compile a course</button>
                <button onClick={() => visit('academy')}>Browse Academy</button>
              </div>
            </section>
          )}
          {active === 'learn' && state.path && (
            <Academy
              {...{ state, book, act, go, base, initial, busy }}
              run={mutate}
              duplicate={() => run(async () => open((await api(base + '/duplicate', 'POST')).id))}
            />
          )}
          {active === 'roadmap' && state.path?.id === 'plan' && (
            <form
              className="desk-panel"
              onSubmit={(e) => {
                e.preventDefault();
                const goal = new FormData(e.target).get('goal');
                mutate(async () => {
                  const next = await api(base + '/replan', 'POST', {
                    goal,
                    revision: state.revision,
                  });
                  client.setQueryData(['learning', id], next);
                });
              }}
            >
              <h2>Adapt the study plan</h2>
              <label>
                Updated goal
                <input name="goal" defaultValue={state.path.description} required maxLength="200" />
              </label>
              <button disabled={busy} className="secondary">
                Regenerate unfinished days
              </button>
            </form>
          )}
          {active === 'planner' && <Planner {...{ state, act }} />}
          {active === 'timer' && <StudyTimer account={account.name} state={state} act={act} />}
          {active === 'notes' && <Notetaker book={id} initial={initial} />}
          {active === 'classrooms' && <Classrooms />}
          {Object.hasOwn(studioTools, active) && (
            <Studio
              {...{
                active,
                id,
                base,
                book,
                open,
                client,
                act,
                initial,
                state,
                go,
                busy,
              }}
            />
          )}
          {!Object.hasOwn(studioTools, active) &&
            !['overview', 'learn', 'planner', 'timer', 'notes', 'classrooms'].includes(active) && (
              <NotebookTools
                key={active}
                {...{
                  active,
                  book,
                  base,
                  busy,
                  initial: aid ? { ...initial, mode: feature.slice(4) } : initial,
                  queueCanvas,
                  state,
                  act,
                  go,
                }}
                job={job ? { book: id } : null}
                run={mutate}
              />
            )}
        </div>
      </div>
    </>
  );
}

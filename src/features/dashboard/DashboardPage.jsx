import MagicBento, { Stamp } from './MagicBento';
import { NotebookPen, Files, BookMarked, LibraryBig } from 'lucide-react';
import Insights from './Insights';
import FeaturePanel from '../../workspace/FeaturePanel';
import { dashboards } from '../../workspace/navigation';
import Career from './Career';
import React, { useState } from 'react';
import '../../features/studio/studio.css';
import { ArrowUpRight, BookOpen, Network, Paperclip, Pin, Plus, Sparkles } from 'lucide-react';
import { series } from './calendar';
import Productivity, { Streak } from './Productivity';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../workspace/api';
import { loadDashboard, updateLearning } from '../../shared/study';

const Launchpad = React.lazy(() => import('../launchpad/Launchpad'));

function SmartStart({ books, open, run, busy }) {
  const [mode, setMode] = useState('Plan');
  const [file, setFile] = useState('');
  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const { topic, goal, days, minutes, knowledge, language, resource, book, attachment, ai } =
      Object.fromEntries(form);
    run(async () => {
      if (mode === 'Plan') {
        const result = await api('/plans', 'POST', {
          topic,
          goal,
          days: +days,
          minutes: +minutes,
          knowledge,
          language,
          resource,
          ai: !!ai,
        });
        return open(result.id, 'learn');
      }
      const target = book || (await api('/notebooks/default', 'POST')).id;
      const base = '/notebooks/' + target;
      let source;
      if (attachment.size) {
        const data = new FormData();
        data.set('file', attachment);
        source = await api(base + '/sources', 'POST', data);
      }
      if (mode === 'Upload') return open(target, 'sources');
      if (mode === 'Slides' && source) {
        await api(base + '/artifacts', 'POST', {
          kind: 'slides',
          source: source.id,
        });
        return open(target, 'studio');
      }
      if (mode === 'Videos' || mode === 'Find passages') {
        await api(base + '/tools', 'POST', {
          tool: mode === 'Videos' ? 'videos' : 'passages',
          prompt: topic,
        });
        return open(target, 'activity');
      }
      open(target, 'aid', {
        prompt:
          (mode === 'Slides' ? 'Create slides about ' : mode === 'Code' ? 'Explain this code: ' : '') + topic,
        mode: 'canvas',
      });
    });
  }
  return (
    <form className="smart desk-panel" onSubmit={submit}>
      <h2>
        <Sparkles size={21} /> Smart Start
      </h2>
      <div className="actions">
        {['Plan', 'Ask', 'Find passages', 'Upload', 'Videos', 'Slides', 'Code'].map((m) => (
          <button type="button" key={m} aria-pressed={m === mode} onClick={() => setMode(m)}>
            {m}
          </button>
        ))}
      </div>
      {mode !== 'Upload' && (
        <input
          name="topic"
          aria-label="Topic or question"
          required
          maxLength={mode === 'Plan' ? 120 : 3500}
          placeholder={mode === 'Plan' ? 'What do you want to learn?' : 'Enter your question or topic'}
        />
      )}
      {mode === 'Plan' ? (
        <>
          <div className="fields">
            <label>
              Goal
              <input name="goal" maxLength="200" required defaultValue="Prepare for an exam" />
            </label>
            <label>
              Days
              <input type="number" name="days" min="1" max="30" defaultValue="7" required />
            </label>
            <label>
              Min / day
              <input name="minutes" type="number" min="10" max="240" required defaultValue="25" />
            </label>
          </div>
          <details>
            <summary>Study preferences</summary>
            <label>
              Prior knowledge
              <input name="knowledge" maxLength="250" />
            </label>
            <label>
              Language
              <input name="language" defaultValue="English" />
            </label>
            <label>
              Resource preference
              <input name="resource" defaultValue="Worked examples" />
            </label>
            <label>
              <input name="ai" type="checkbox" /> Generate with Gemini
            </label>
          </details>
        </>
      ) : (
        <>
          <label>
            Notebook
            <select name="book">
              <option value="">Personal study desk</option>
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            <Paperclip size={16} /> {file || 'Attach document or image'}
            <input
              type="file"
              name="attachment"
              required={mode === 'Upload'}
              onChange={(e) => setFile(e.target.files[0]?.name)}
            />
          </label>
        </>
      )}
      <button disabled={busy} className="action">
        {mode === 'Plan' ? 'Build learning path' : 'Continue'} <ArrowUpRight size={17} />
      </button>
    </form>
  );
}

export default function DashboardPage({ view, visit, context, open, run, busy, picker, account, client }) {
  const [filter, setFilter] = useState('Recent'),
    [query, setQuery] = useState(''),
    [offset, setOffset] = useState(0);
  const { data, error, refetch } = useQuery({
    queryKey: ['dashboard', account.name, offset],
    queryFn: () => loadDashboard(offset),
  });
  if (error)
    return (
      <p role="alert">
        {error.message} <button onClick={() => refetch()}>Retry</button>
      </p>
    );
  if (!data) return <p>Loading study desk…</p>;
  const clip = new URLSearchParams(window.location.hash.slice(1)).get('clip')?.slice(0, 2000);
  const { books, metrics, queue, recent, assignments, alerts } = data;
  const visible = books.filter((b) => !b.archive);
  const home = view === 'home';
  const selected = books.find((b) => b.id === context)?.id || '';
  const latest = visible.find((b) => b.updated);
  function resume(b) {
    open(b.id, b.resume?.tab === 'Document' ? 'sources' : undefined, b.resume || {});
  }
  const update = (b, action, value) =>
    run(async () => {
      await updateLearning(b.id, b.revision, { action, value });
      await refetch();
    });
  const demo = (name) =>
    run(async () => open((await api('/notebooks/demo?template=' + name, 'POST')).id, 'learn'));
  const personal = (feature) =>
    selected
      ? open(selected, feature)
      : run(async () => open((await api('/notebooks/default', 'POST')).id, feature));
  return (
    <div className="feature-layout workspace-layout">
      <FeaturePanel
        active={view}
        visit={visit}
        books={books}
        busy={busy}
        context={selected}
        setContext={(value) => visit(view, value, true)}
        onSelect={personal}
      />
      <div className="overview dashboard-stream">
        <div className="section-head desk-head">
          <h1>{home ? 'Study desk.' : dashboards[view][0]}</h1>
          <Streak activity={data.activity} />

          <button className="secondary" onClick={picker}>
            <Plus size={18} /> Notebook
          </button>
        </div>
        {clip && (
          <section className="desk-panel">
            <h2>Study selection</h2>
            <p>{clip}</p>
            <button
              className="action"
              onClick={() =>
                run(async () =>
                  open((await api('/notebooks/default', 'POST')).id, 'research', {
                    mode: 'Explanation',
                    prompt: clip,
                  }),
                )
              }
            >
              Review for explanation
            </button>
          </section>
        )}
        {view === 'launchpad' && <React.Suspense fallback={<p role="status">Loading Launchpad…</p>}>
          <Launchpad key={account.name} username={account.name} {...{ visit, open }} />
        </React.Suspense>}
        <Career key={account.name} username={account.name} {...{ open, demo, view, visit }} />
        <Productivity
          key={data.activity.today}
          activity={data.activity}
          {...{ view, visit, metrics, books, client, personal, busy, run }}
        />
        {view === 'start' && <SmartStart {...{ open, run, busy }} books={visible} />}
        {view === 'academy' && (
          <div className="desk-grid">
            {[
              [
                'graphs',
                'Graph Algorithms',
                'Follow seven lessons from your first graph to a minimum spanning tree.',
                'Explore sample notebook ↗',
              ],
              [
                'ml',
                'Machine Learning Fundamentals',
                'Explore models, loss functions and gradient descent through interactive lessons.',
                'Start machine learning ↗',
              ],
            ].map(([key, title, description, cta]) => (
              <section className="academy-card" key={key}>
                <div className="eyebrow">PRISM STARTER ACADEMY</div>
                <Network size={60} strokeWidth={1.5} />
                <h2>{title}</h2>
                <p>{description}</p>
                <button className="action" disabled={busy} onClick={() => demo(key)}>
                  {cta}
                </button>
              </section>
            ))}
          </div>
        )}
        {(home || view === 'library') && (
          <section className={home ? 'desk-panel' : 'book-shelf'}>
            {home && <><h2>Notebooks</h2><p>Open a notebook to see its dashboard and roadmap.</p></>}
            <div className="actions">
              {['Recent', 'Pinned', 'Archived'].map((f) => (
                <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {f}
                </button>
              ))}
            </div>
            <input
              aria-label="Search library"
              placeholder="Search notebooks"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Shelf
              {...{ home, books, shared: data.sharedBooks, filter, query, open, update, run }}
            />
            {!visible.length && (
              <button className="secondary" onClick={() => personal('overview')}>
                Open Study desk
              </button>
            )}
            <button className="text-button" onClick={picker}>
              Manage notebooks
            </button>
          </section>
        )}
        {home && (
          <>
            <h2>Across all notebooks</h2>
            <Insights account={account} activity={data.activity} visit={visit}>
              {['start', 'skills', 'daily', 'tutor'].map((key, i) => {
                const [name, Icon] = dashboards[key];
                return (
                  <button
                    className="book-link launch-tile"
                    aria-label={name}
                    key={key}
                    onClick={() => visit(key)}
                  >
                    <Stamp icon={Icon} caption={['Plan', 'Assess', 'Schedule', 'Ask'][i]} />
                    <strong>{name}</strong>
                    <span className="tile-hint">
                      {['Build a study plan', 'Explore skill gaps', 'Organise today', 'Ask a question'][i]}
                    </span>
                  </button>
                );
              })}
            </Insights>
            <button className="resume-strip" onClick={() => visit('launchpad')}>
              <Sparkles /> Launchpad <strong>{metrics.checks} independent checks · Build your career profile</strong><ArrowUpRight />
            </button>
            {latest && (
              <button className="resume-strip" onClick={() => resume(latest)}>
                <BookOpen /> Continue learning{' '}
                <strong>
                  {latest.title} {latest.lesson && ' / ' + latest.lesson}{' '}
                  {latest.resume?.tab && ' · ' + latest.resume.tab}
                </strong>
                <ArrowUpRight />
              </button>
            )}
            <div className="stats">
              {[
                [metrics.assessed, 'Concepts assessed'],
                [
                  metrics.checks ? Math.round((metrics.correct * 100) / metrics.checks) + '%' : '—',
                  'Independent accuracy',
                ],
                [metrics.reviewed, 'Lessons reviewed'],
                [Math.floor(metrics.seconds / 60) + 'm', 'Focus time'],
                [
                  series(data.activity, 7).reduce((total, day) => total + day.actions, 0),
                  'Activities · last 7 days',
                ],
              ].map(([v, label]) => (
                <div key={label}>
                  <b>{v}</b>
                  {label}
                </div>
              ))}
            </div>
          </>
        )}
        <div className="desk-single">
          {(home || view === 'briefing') && (
            <section className="desk-panel">
              {home && <h2>Daily briefing</h2>}
              {!queue.length && !assignments.length && (
                <p>Your queue is clear. Schedule a study session or start a lesson.</p>
              )}
              {queue.map((q, i) => (
                <button
                  key={i}
                  className="queue-link"
                  onClick={() => open(q.book, q.feature || (q.concept ? 'learn' : 'planner'), q)}
                >
                  {q.kind} · {q.title} ↗<br />
                  {q.due || q.minutes + ' min'}
                </button>
              ))}
              {assignments.map((a) => (
                <details key={a.id}>
                  <summary>
                    {a.title} · {a.due}
                  </summary>
                  <p>{a.material}</p>
                </details>
              ))}
              {(data.resources || []).map((r) => (
                <button
                  key={r.title}
                  className="queue-link"
                  onClick={() => open(r.book, 'learn', { concept: r.concept, tab: 'Videos' })}
                >
                  For {r.reason} · {r.title} ↗
                </button>
              ))}
              {alerts.map((a, i) => (
                <p key={i}>Smart Canvas · {a.error || a.state}</p>
              ))}
              <div className="actions">
                {[
                  ['planner', 'Planner'],
                  ['timer', 'Focus timer'],
                  ['classrooms', 'Classrooms'],
                  ['sources', 'Quick capture'],
                  ['notes', 'Notes'],
                ].map(([k, l]) => (
                  <button key={k} onClick={() => personal(k)}>
                    {l}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
        {view === 'recent' && (
          <section className="desk-panel">
            {!recent.length && <p>No creations on this page yet.</p>}
            {recent.map((r) => (
              <button
                key={r.id}
                className="queue-link"
                onClick={() => open(r.book, r.kind === 'roadmap' ? 'roadmap' : 'activity', { key: r.id })}
              >
                {r.kind === 'roadmap' ? 'Open roadmap' : r.kind} · {r.title} ↗
                <small> {books.find((book) => book.id === r.book)?.title}</small>
              </button>
            ))}
            <div className="actions">
              <button disabled={!offset} onClick={() => setOffset(offset - 8)}>
                Previous
              </button>
              <button disabled={recent.length < 8} onClick={() => setOffset(offset + 8)}>
                More
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function Shelf({ home, books, shared, filter, query, open, update, run }) {
  const items = books
    .filter((b) => b.archive === (filter === 'Archived') && (filter !== 'Pinned' || b.pin))
    .map((b) => ({ b, owned: true }));
  if (filter === 'Recent') items.push(...shared.map((b) => ({ b, owned: false })));
  const matches = items.filter(({ b }) => b.title.toLowerCase().includes(query.toLowerCase()));
  if (!matches.length)
    return (
      <p role="status">
        {query ? 'No matching notebooks.' : 'No ' + filter.toLowerCase() + ' notebooks yet.'}
      </p>
    );
  const cards = matches.map(({ b, owned }, i) => (
    <article className={home ? 'book-row' : 'book-cover'} key={b.id}>
      <button className="book-link" onClick={() => (owned ? open(b.id) : open(b.id, 'shared'))}>
        {!home && (
          <Stamp
            icon={b.pin ? BookMarked : [NotebookPen, Files, LibraryBig, BookOpen][i % 4]}
            caption={owned ? (b.archive ? 'Archived' : b.pin ? 'Pinned' : 'Notebook') : 'Shared'}
          />
        )}
        <span>
          {b.pin && <Pin size={16} />}
          {b.title}
          {owned ? (b.demo ? ' · sample' : '') : ' · Shared by ' + b.owner} {home && '↗'}
        </span>
      </button>
      {owned && (
        <details>
          <summary>Options</summary>
          <div className="actions">
            <button onClick={() => update(b, 'pin')}>{b.pin ? 'Unpin' : 'Pin'}</button>
            <button
              onClick={() => {
                const value = window.prompt('Notebook name', b.title);
                if (value) update(b, 'rename', value);
              }}
            >
              Rename
            </button>
            <button
              onClick={() =>
                run(async () => open((await api('/notebooks/' + b.id + '/duplicate', 'POST')).id))
              }
            >
              Duplicate
            </button>
            <button onClick={() => update(b, 'archive')}>{b.archive ? 'Restore' : 'Archive'}</button>
          </div>
        </details>
      )}
    </article>
  ));
  return home ? cards : <MagicBento label="Notebook collection">{cards}</MagicBento>;
}

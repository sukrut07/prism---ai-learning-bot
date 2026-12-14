import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../workspace/api';
import { shift } from '../dashboard/calendar';
import { tabs, today, useJob, Material, read, store, ask } from './Common';

function Inbox({ base, book, state, act, busy }) {
  const [text, setText] = useState(''),
    [date, setDate] = useState(shift(today(), 7)),
    [drafts, setDrafts] = useState([]);
  const job = useJob();
  function parse() {
    const tasks = text
      .split('\n')
      .filter((s) => s.trim())
      .slice(0, 30)
      .map((line) => {
        const found = line.match(/\b\d{4}-\d\d-\d\d\b/)?.[0];
        const due = found && Number.isFinite(Date.parse(found)) && shift(found, 0) === found ? found : date;
        return {
          due,
          title: line
            .replace(found || '', '')
            .trim()
            .slice(0, 240),
          kind: /exam|quiz/i.test(line) ? 'Exam' : 'Assignment',
        };
      });
    setDrafts(tasks);
  }
  function split(steps) {
    setDrafts(
      steps.map((item, i) => ({
        kind: 'Assignment',
        due: shift(date, i - steps.length + 1),
        title: item.slice(0, 240),
      })),
    );
  }
  return (
    <>
      <Material {...{ base, book }} onText={setText} />
      <label>
        Announcement or assignment
        <textarea
          rows={5}
          maxLength={24000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="One item per line, e.g. 2027-01-19 Submit database project"
        />
      </label>
      <label>
        Due date if unspecified
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <div className="actions">
        <button className="action" disabled={!text.trim() || !date} onClick={parse}>
          Extract tasks
        </button>
        <button
          disabled={!text.trim() || !date}
          onClick={() =>
            split(
              [
                'Define the deliverable',
                'Gather evidence',
                'Create a first draft',
                'Check the rubric',
                'Submit',
              ].map((k) => k + ' · ' + text.slice(0, 90)),
            )
          }
        >
          Break into steps
        </button>
        <button
          disabled={job.pending || !text.trim() || !date}
          onClick={() =>
            job.run(async () => split((await ask(base, 'Assignment', text)).map((c) => c.heading)))
          }
        >
          Decompose with Gemini
        </button>
      </div>
      {job.feedback}
      {drafts.map((t, i) => {
        function patch(fields) {
          setDrafts(drafts.map((item, j) => (i === j ? { ...item, ...fields } : item)));
        }
        const saved = state.tasks?.some((s) => s.title === t.title.trim() && s.due === t.due);
        return (
          <article key={i} className="study-piece">
            <label>
              Suggested task
              <input value={t.title} maxLength={240} onChange={(e) => patch({ title: e.target.value })} />
            </label>
            <div className="studio-grid">
              <label>
                Due
                <input type="date" value={t.due} onChange={(e) => patch({ due: e.target.value })} />
              </label>
              <label>
                Type
                <select value={t.kind} onChange={(e) => patch({ kind: e.target.value })}>
                  <option>Assignment</option>
                  <option>Exam</option>
                  <option>Study</option>
                </select>
              </label>
            </div>
            <button
              disabled={!t.due || !t.title.trim() || busy || saved}
              onClick={() => act({ action: 'task', value: t.title, tab: t.kind, key: t.due })}
            >
              {saved ? 'Scheduled' : 'Add to planner'}
            </button>
          </article>
        );
      })}
    </>
  );
}
function Semester({ act, state, busy }) {
  const subjects = read(state, 'subjects');
  const [index, select] = useState(-1);
  const current = subjects[index] || {};
  const [scores, setScores] = useState({});
  const value = (s, i) => s.earned + ((scores[i] ?? s.forecast) * (100 - s.weight)) / 100;
  const sum = subjects.reduce((n, s) => n + s.credits, 0);
  return (
    <>
      <form
        key={index}
        onSubmit={(e) => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.target));
          for (const name of ['credits', 'present', 'held', 'threshold', 'weight', 'earned', 'forecast'])
            values[name] = Number(values[name]);
          store(
            act,
            'subjects',
            index < 0 ? [...subjects, values] : subjects.map((s, i) => (index === i ? values : s)),
          );
          setScores({});
          select(-1);
          e.target.reset();
        }}
      >
        <div className="studio-grid">
          <label>
            Semester
            <input name="semester" defaultValue={current.semester || 'Semester 1'} required maxLength={50} />
          </label>
          <label>
            Subject
            <input name="name" required defaultValue={current.name} maxLength={80} />
          </label>
          <label>
            Goal
            <input name="goal" defaultValue={current.goal} maxLength={120} />
          </label>
          {Object.entries({
            credits: ['Credits', 4, 40],
            held: ['Classes held', 20, 5000],
            present: ['Attended', 15, 5000],
            threshold: ['Required attendance %', 75, 100],
            weight: ['Completed weight %', 40, 100],
            earned: ['Points earned out of completed weight', 32, 100],
            forecast: ['Remaining exam forecast %', 80, 100],
          }).map(([key, [label, fallback, max]]) => (
            <label key={key}>
              {label}
              <input
                required
                name={key}
                type="number"
                min={key === 'threshold' || key === 'credits' ? 1 : 0}
                max={max}
                defaultValue={current[key] ?? fallback}
                onInput={(e) => {
                  const f = e.target.form;
                  f.present.setCustomValidity(
                    +f.present.value > +f.held.value ? 'Attendance exceeds classes held.' : '',
                  );
                  f.earned.setCustomValidity(
                    +f.earned.value > +f.weight.value ? 'Points exceed weight.' : '',
                  );
                }}
              />
            </label>
          ))}
        </div>
        <button className="action" disabled={busy || (index < 0 && subjects.length >= 40)}>
          {index < 0 ? 'Add subject' : 'Save subject'}
        </button>
      </form>
      {sum > 0 && (
        <div className="studio-banner">
          {sum} credits · Projected weighted average{' '}
          {(subjects.reduce((n, s, i) => n + value(s, i) * s.credits, 0) / sum).toFixed(2)}%
        </div>
      )}
      {subjects.map((s, i) => {
        const deficit = s.threshold * s.held - 100 * s.present;
        const guidance =
          deficit <= 0
            ? Math.floor(-deficit / s.threshold) + ' more classes can be missed at this threshold.'
            : s.threshold === 100
              ? 'Perfect attendance is no longer possible.'
              : 'Attend the next ' + Math.ceil(deficit / (100 - s.threshold)) + ' classes.';
        return (
          <article className="study-piece" key={i}>
            <h3>
              {s.name} · {s.semester}
            </h3>
            <p>{s.goal}</p>
            <p>
              Attendance · {s.held ? ((100 * s.present) / s.held).toFixed(1) + '%' : 'No classes'} ·{' '}
              {guidance}
            </p>
            <label>
              Exam scenario · {scores[i] ?? s.forecast}%
              <input
                type="range"
                value={scores[i] ?? s.forecast}
                onChange={(e) => setScores({ ...scores, [i]: +e.target.value })}
              />
            </label>
            <strong>Projected mark · {value(s, i).toFixed(1)}%</strong>
            <div className="actions">
              <button onClick={() => select(i)}>Edit</button>
              <button
                disabled={busy}
                onClick={() => {
                  if (confirm('Remove this subject?')) {
                    store(
                      act,
                      'subjects',
                      subjects.filter((_, j) => j !== i),
                    );
                    setScores({});
                    select(-1);
                  }
                }}
              >
                Remove
              </button>
            </div>
          </article>
        );
      })}
    </>
  );
}
function Calendar({ state, act, busy }) {
  const start = today(),
    cutoff = shift(start, -6);
  const week = (stamp) => new Date(stamp * 1000) >= new Date(cutoff + 'T00:00:00');
  const tasks = (state.tasks || []).filter((t) => !t.done).sort((a, b) => a.due.localeCompare(b.due));
  const history = (state.history || []).filter((e) => week(e.time) && e.type === 'check');
  const names = (id) => state.path?.lessons.find((l) => l.id === id)?.title || id;
  const recovered = Object.keys(state.results || {}).filter(
    (id) => state.results[id].correct && history.some((e) => e.concept === id && !e.correct),
  );
  const weak = Object.keys(state.results || {}).filter((id) => !state.results[id].correct);
  const days = Array.from({ length: 21 }, (_, i) => shift(start, i));
  const free = days.filter((d) => !tasks.some((t) => t.due === d));
  const reviews = Object.entries(state.reviewed || {})
    .filter(([, t]) => week(t))
    .map(([k]) => names(k));
  return (
    <>
      <h3>Weekly learning report · last 7 days</h3>
      <div className="studio-banner">
        Reviewed · {reviews.join(', ') || 'No lessons yet'}
        <br />
        Independent checks · {history.filter((e) => e.correct).length} / {history.length} correct
        <br />
        Mistakes corrected · {recovered.map(names).join(', ') || 'None recorded'}
      </div>
      <h3>Upcoming priorities</h3>
      <p>
        Flags same-day deadlines in this notebook. Suggested reviews use free days before the deadline where
        possible.
      </p>
      {!tasks.length && !weak.length && (
        <p>Add a deadline in the inbox or complete a lesson check to get suggestions.</p>
      )}
      {tasks.map((t) => (
        <p key={t.id}>
          {t.due} · {t.title} {tasks.filter((o) => o.due === t.due).length > 1 && <b> · Deadline conflict</b>}
        </p>
      ))}
      {[
        ...weak.map((id) => ({ title: 'Review ' + names(id) })),
        ...tasks
          .filter((t) => t.kind !== 'Study' && t.due > start)
          .map((t) => ({ title: 'Prepare ' + t.title, due: t.due })),
      ]
        .filter((t) => !tasks.some((o) => o.title === t.title.slice(0, 240)))
        .map((t, i) => {
          const day = free[i];
          if (!day || day >= t.due) return <p key={i}>Reschedule manually · {t.title}</p>;
          return (
            <button
              className="queue-link"
              key={i}
              disabled={busy}
              onClick={() => act({ action: 'task', value: t.title.slice(0, 240), tab: 'Study', key: day })}
            >
              + {day} · {t.title}
            </button>
          );
        })}
    </>
  );
}
function Wiki({ go }) {
  const { data = [], error } = useQuery({ queryKey: ['wiki'], queryFn: () => api('/notes'), staleTime: 0 });
  const [q, search] = useState('');
  const terms = (n) =>
    new Set(
      (n.title + ' ' + n.tags + ' ' + n.body)
        .toLowerCase()
        .match(/[\w]{4,}|[a-z]=\S+/g)
        ?.filter(
          (t) => !['this', 'that', 'from', 'with', 'into', 'have', 'they', 'when', 'then'].includes(t),
        ) || [],
    );
  return (
    <>
      <label>
        Find notes and concepts
        <input type="search" value={q} onChange={(e) => search(e.target.value.toLowerCase())} />
      </label>
      {error && <p role="alert">{error.message}</p>}
      {!data.length && <button onClick={() => go('notes')}>Write a note</button>}
      {data
        .filter((n) => (n.body + n.title + n.tags).toLowerCase().includes(q))
        .map((n) => {
          const tokens = terms(n);
          return (
            <details key={n.id}>
              <summary>{n.title}</summary>
              <p>{n.body}</p>
              {data
                .filter((m) => m.id !== n.id)
                .map((m) => ({ note: m, links: [...terms(m)].filter((t) => tokens.has(t)) }))
                .filter((m) => m.links.length)
                .sort((a, b) => b.links.length - a.links.length)
                .slice(0, 5)
                .map((m) => (
                  <button
                    key={m.note.id}
                    className="queue-link"
                    onClick={() => search(m.note.title.toLowerCase())}
                  >
                    {m.note.title} · {m.links.slice(0, 4).join(', ')} ↗
                  </button>
                ))}
            </details>
          );
        })}
    </>
  );
}
function Vault({ base }) {
  const url = base + '/vault',
    job = useJob();
  const { data = [], refetch, error } = useQuery({ queryKey: ['vault', base], queryFn: () => api(url) });
  return (
    <>
      <p>Only the notebook owner can access these files. Up to 5 MB each.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.target;
          job.run(async () => {
            await api(url, 'POST', new FormData(form));
            await refetch();
            form.reset();
          });
        }}
      >
        <label>
          Category
          <select name="category">
            <option>Certificate</option>
            <option>Paper</option>
            <option>Report</option>
            <option>Notes</option>
          </select>
        </label>
        <label>
          Private document
          <input type="file" required name="file" />
        </label>
        <button className="action" disabled={job.pending}>
          Store document
        </button>
      </form>
      {job.feedback}
      {error && <p role="alert">{error.message}</p>}
      {data.map((d) => (
        <div className="study-piece" key={d.id}>
          <a download href={'/api' + url + '/' + d.id}>
            {d.category} · {d.name} ↓
          </a>
          <button
            className="text-button"
            disabled={job.pending}
            onClick={() =>
              confirm('Delete this document?') &&
              job.run(async () => {
                await api(url + '/' + d.id, 'DELETE');
                await refetch();
              })
            }
          >
            Delete
          </button>
        </div>
      ))}
    </>
  );
}
export default function Academic(props) {
  const views = {
    'Academic inbox': Inbox,
    'Semester & grades': Semester,
    'Calendar & report': Calendar,
    'Academic wiki': Wiki,
    'Document vault': Vault,
  };
  const [mode, setMode] = useState('Academic inbox');
  const View = views[mode];
  return (
    <>
      {tabs(Object.keys(views), mode, setMode)}
      <View {...props} />
    </>
  );
}

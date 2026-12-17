import React, { lazy, Suspense, useState } from 'react';
import { api } from '../../workspace/api';
const Diagram = lazy(() => import('./TutorDiagram'));

export function Interview({ plan, busy, act, coach }) {
  const { report, role } = plan;
  const skills = [...plan.route, 'Aptitude'];
  return (
    <section className="os-form">
      <h2>Career Studio</h2>
      <p>{role} · Use the topics below for a scored practice round or start an oral interview.</p>
      <button
        disabled={busy}
        onClick={() =>
          coach(
            'Run a mock technical interview for ' +
              role +
              '. Begin with ' +
              plan.focus +
              '. Ask one question at a time and give feedback on my answer.',
            'Viva',
          )
        }
      >
        Start Groq mock interview
      </button>
      {report && (
        <article className="score-report">
          <small>
            {report.date} / {report.role}
          </small>
          <h3>Interview report · {report.score}/100</h3>
          {Object.entries(report.scores).map(([name, score]) => (
            <div key={name}>
              <b>
                {name} · {score}%
              </b>
              <progress aria-label={name + ' score'} max="100" value={score} />
            </div>
          ))}
          <h4>Recovery plan</h4>
          {[...report.feedback, ...report.plan].map((text, i) => (
            <p key={i}>{text}</p>
          ))}
          <button disabled={busy} onClick={() => act('schedule', { kind: 'recovery' })}>
            Schedule recovery
          </button>
        </article>
      )}
      <form
        key={role + JSON.stringify(report)}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          act('report', {
            answers: skills.map((skill) => ({
              skill,
              level: plan.nodes[skill].item.level,
              choice: Number(f.get(skill)),
            })),
            resume: f.get('resume'),
            response: f.get('response'),
          });
        }}
      >
        <h3>Adaptive assessment</h3>
        {skills.map((s) => {
          const q = plan.nodes[s].item;
          return (
            <fieldset key={s + q.level}>
              <legend>
                {s} · {q.question}
              </legend>
              {q.options.map((option, i) => (
                <label key={option}>
                  <input required type="radio" name={s} value={i} /> {option}
                </label>
              ))}
            </fieldset>
          );
        })}
        <label>
          Explain a project problem, your action, a trade-off and the impact
          <textarea name="response" required minLength={10} maxLength={3000} />
        </label>
        <label>
          Optional résumé text for a role keyword review
          <textarea name="resume" maxLength={12000} />
        </label>
        <p>
          Each question and one English communication checklist count equally. Résumé matching is separate.
          Text is processed locally by PRISM and discarded. Only results persist.
        </p>
        <button className="action" disabled={busy}>
          Score interview
        </button>
      </form>
    </section>
  );
}

export function Forge({ plan, busy, act }) {
  const p = plan.project;
  return (
    <section className="os-form">
      <h2>ProjectForge</h2>
      <p>Build around your next skill · {plan.focus}. Creating a new plan replaces the current project.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          act('project', { topic: f.get('topic'), ai: f.has('ai') });
        }}
      >
        <label>
          Project domain
          <input name="topic" placeholder="Campus transport" required minLength={2} maxLength={100} />
        </label>
        <label>
          <input type="checkbox" name="ai" /> Send topic, focus and role to Groq for a custom design
        </label>
        <button className="action" disabled={busy}>
          Build project plan
        </button>
      </form>
      {p && (
        <section>
          <h3>{p.title}</h3>
          <small>
            {p.skill} · {p.origin}
          </small>
          <Suspense fallback="Drawing…">
            <Diagram
              nodes={p.components}
              edges={p.components.slice(1).map((_, i) => [i, i + 1])}
              diagram="architecture"
            />
          </Suspense>
          {p.milestones.map((m, i) => (
            <label key={i}>
              <input
                type="checkbox"
                disabled={busy}
                checked={p.done.includes(i)}
                onChange={() => act('milestone', { index: i })}
              />{' '}
              {m}
            </label>
          ))}
          <button
            disabled={busy || p.done.length === p.milestones.length}
            onClick={() => act('schedule', { kind: 'project' })}
          >
            Schedule remaining milestones
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              act('assess', { text: new FormData(e.currentTarget).get('text') });
            }}
          >
            <label>
              Describe a decision, an edge test and a measured result
              <textarea name="text" required minLength={20} maxLength={3000} />
            </label>
            <p>
              Self-review · milestones and English reflection cues each contribute half. No passport credit.
            </p>
            <button disabled={busy}>Assess reflection</button>
          </form>
          {p.assessment && (
            <p>
              Reflection · {p.assessment.score}% {p.assessment.gaps.join(' · ')}
            </p>
          )}
        </section>
      )}
    </section>
  );
}

export function CreateStudio({ plan, data, run, busy, open }) {
  const [result, setResult] = useState(null);
  const [book, choose] = useState('');
  return (
    <section className="os-form">
      <h2>Generative AI Studio</h2>
      <p>
        Build an interactive notebook with lessons, quizzes, flashcards, slides, notes and a concept map. Try
        a reading about {plan.focus}.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          run(async () =>
            setResult(
              await api('/pathway/studio', 'POST', {
                topic: f.get('title'),
                book,
                material: f.get('material') || '',
                ai: f.has('ai'),
              }),
            ),
          );
        }}
      >
        <label>
          Course title
          <input required name="title" minLength={2} maxLength={100} />
        </label>
        <label>
          Reading source
          <select value={book} onChange={(e) => choose(e.target.value)}>
            <option value="">Paste text</option>
            {data.notebooks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>
        </label>
        {!book && (
          <label>
            Two or more substantial sentences
            <textarea required name="material" maxLength={16000} rows={5} />
          </label>
        )}
        <label>
          <input type="checkbox" name="ai" /> Send up to 16,000 characters of reading to Groq. Local reading
          checks are available without a key.
        </label>
        <button disabled={busy} className="action">
          Generate notebook
        </button>
      </form>
      {result && (
        <>
          <p>{result.origin}</p>
          <Suspense fallback="Drawing…">
            <Diagram
              nodes={['Course', ...result.topics]}
              edges={result.topics.map((_, i) => [0, i + 1])}
              diagram="mind map"
            />
          </Suspense>
          <div className="actions">
            <button onClick={() => open(result.book, 'learn')}>Start lessons</button>
            <button onClick={() => open(result.book, 'studio')}>Open creations</button>
          </div>
        </>
      )}
    </section>
  );
}

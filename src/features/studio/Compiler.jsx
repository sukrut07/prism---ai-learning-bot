import React, { useState } from 'react';
import { api } from '../../workspace/api';
import { Material, useJob, today } from './Common';
import { shift } from '../dashboard/calendar';

export function Compiler({ base, book, open }) {
  const [topic, setTopic] = useState('Machine learning from scratch'),
    [material, setMaterial] = useState(''),
    [days, setDays] = useState(30);
  const job = useJob();
  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    job.run(async () => {
      const result = await api('/compile', 'POST', {
        topic,
        days: +days,
        material,
        level: form.get('level'),
        ai: !!form.get('ai'),
        playlist: !!form.get('playlist'),
      });
      open(result.id, 'learn');
    });
  }
  return (
    <>
      <p>
        Build a new personal notebook with short lessons, a presentation, flashcards, checks and a
        mini-project.
      </p>
      <div className="actions">
        {['Machine learning from scratch', 'Graph algorithms'].map((s) => (
          <button
            key={s}
            onClick={() => {
              setTopic(s);
              setMaterial('');
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <form onSubmit={submit}>
        <label>
          Learning objective
          <input value={topic} onChange={(e) => setTopic(e.target.value)} required maxLength={120} />
        </label>
        <div className="studio-grid">
          <label>
            Course length in days
            <input
              type="number"
              min="1"
              max="120"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              required
            />
          </label>
          <label>
            Starting level
            <select name="level">
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </label>
        </div>
        <Material {...{ base, book }} onText={setMaterial} />
        <label>
          Course reading
          <textarea
            rows={5}
            maxLength={40000}
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
            placeholder="Add at least two substantial sentences to build a reading course on any topic."
          />
        </label>
        <label>
          <input type="checkbox" name="ai" /> Send objective and reading to Gemini for tailored lessons
        </label>
        <label>
          <input type="checkbox" name="playlist" /> Search YouTube with the objective and distribute suggested
          videos across lessons
        </label>
        <p>
          Without Gemini, use either starter subject above or supply your own reading. Reading courses test
          missing terms. Review generated content before relying on it.
        </p>
        <button className="action" disabled={job.pending}>
          Compile notebook ↗
        </button>
      </form>
      {job.feedback}
    </>
  );
}

export function Cortex({ base, state, client, id, go, act, busy }) {
  const job = useJob();
  const { path, results = {}, history = [], final } = state;
  const lessons = path?.lessons.filter((l) => l.questions.length) || [];
  const met = (l) => results[l.id]?.met;
  const ready = (l) => l.requires.every((p) => results[p]?.met);
  const recovery = lessons.filter(
    (l) => met(l) && history.some((e) => e.concept === l.id && e.type === 'check' && !e.correct),
  );
  const quest =
    lessons.find((l) => ready(l) && results[l.id] && !results[l.id].correct) ||
    lessons.find((l) => ready(l) && !met(l));
  const [review, setReview] = useState(false);
  async function grade(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    job.run(async () => {
      await api(base + '/final', 'POST', {
        revision: state.revision,
        answers: lessons.map((l) => +form.get(l.id)),
      });
      await client.invalidateQueries({ queryKey: ['learning', id] });
      setReview(true);
    });
  }
  if (!lessons.length)
    return (
      <>
        <p>Compile a course with independent checks to unlock your skill tree and final assessment.</p>
        <button className="action" onClick={() => go('compiler')}>
          Open compiler
        </button>
      </>
    );
  return (
    <>
      <div className="studio-banner">
        <strong>Daily quest · {quest?.title || 'Take the final assessment'}</strong>
        {quest && (
          <div className="actions">
            <button className="action" onClick={() => go('learn', { concept: quest.id, tab: 'Check' })}>
              Try a check ↗
            </button>
            <button
              disabled={
                busy || (state.tasks || []).some((t) => t.title === 'Review ' + quest.title && !t.done)
              }
              onClick={() =>
                act({ action: 'task', key: shift(today(), 1), value: 'Review ' + quest.title, tab: 'Study' })
              }
            >
              Schedule tomorrow
            </button>
          </div>
        )}
      </div>
      <h3>
        Knowledge passport · {lessons.filter(met).length} / {lessons.length}
      </h3>
      <p>
        Pass two independent checks in a row to unlock the next skill here. Lessons remain available for
        exploration.
      </p>
      {lessons.map((l) => (
        <button
          className="queue-link"
          disabled={!ready(l)}
          key={l.id}
          onClick={() => go('learn', { concept: l.id, tab: 'Check' })}
        >
          {l.title} ·{' '}
          {met(l)
            ? '✓ Demonstrated'
            : ready(l)
              ? 'Available'
              : 'Requires ' + l.requires.map((p) => lessons.find((x) => x.id === p)?.title).join(', ')}
        </button>
      ))}
      {recovery.map((l) => (
        <p key={l.id}>★ Recovered · {l.title}</p>
      ))}
      {path.project && (
        <article className="study-piece">
          <h3>Mini-project</h3>
          <p>{path.project}</p>
          <button onClick={() => go('research', { prompt: path.project })}>Plan project ↗</button>
        </article>
      )}
      <h3>Boss battle · final assessment</h3>
      {final && (
        <p role="status">
          {final.passed.length} / {final.total} correct ·{' '}
          {lessons
            .filter((l) => !final.passed.includes(l.id))
            .map((l) => l.title)
            .join(', ') || 'All concepts passed'}
        </p>
      )}
      <form onSubmit={grade}>
        {lessons.map((l) => (
          <label key={l.id}>
            {l.questions.at(-1)}
            <input required name={l.id} type="number" />
          </label>
        ))}
        <button className="action" disabled={busy || job.pending}>
          Grade final
        </button>
      </form>
      {job.feedback}
      {review && final && <p>{final.passed.length} correct. Review missed concepts in the skill tree.</p>}
    </>
  );
}

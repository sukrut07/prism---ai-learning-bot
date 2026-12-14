import React, { lazy, useState, useRef } from 'react';
import Tree from './Tree';
import Simulator from '../../simulations/Simulator';
import Videos from './Videos';
import Result from '../../workspace/Result';
import { api } from '../../workspace/api';

const Code = lazy(() => import('./Code'));

function Question({ lesson, state, act, tab, busy }) {
  const independent = tab === 'Check';
  const action = independent ? 'check' : 'practice';
  const history = (state.history || []).filter((e) => e.concept === lesson.id && e.type === action);
  const last = history.at(-1);
  const [retry, setRetry] = useState(last ? history.length - 1 : 0);
  const index = independent ? 1 + (retry % (lesson.questions.length - 1)) : 0;
  const submitted = history.length > retry;
  return (
    <>
      <h3>{independent ? 'Independent check' : 'Guided practice'}</h3>
      <p>{lesson.questions[index]}</p>
      {submitted ? (
        <div role="status">
          <p>
            <b>{last.correct ? 'Correct.' : 'Try another approach.'}</b> {last.feedback}
          </p>
          {last.advice && <p>{last.advice}</p>}
          <button onClick={() => setRetry(history.length)}>Try again</button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act({ action, concept: lesson.id, answer: Number(new FormData(e.target).get('answer')) });
          }}
        >
          <label>
            Your answer
            <input name="answer" type="number" required />
          </label>
          <button className="action" disabled={busy}>
            Submit answer
          </button>
        </form>
      )}
      {independent && (
        <p>
          Two consecutive correct independent checks meet the lesson criterion. Review and practice are
          tracked separately.
        </p>
      )}
    </>
  );
}

export default function Academy({ state, act, go, book, run, base, initial, duplicate, busy }) {
  const inspector = useRef(null);
  const { path } = state;
  const [preview, setPreview] = useState({});
  const [start, setStart] = useState(true);
  const resume = start && initial.concept ? initial : act ? state.resume || {} : preview;
  const lessons = path.lessons;
  const lesson = lessons.find((l) => l.id === resume.concept) || lessons[0];
  const id = lesson.id;
  const entries = book?.entries || [];
  const source = entries.find((e) => e.kind === 'source' && e.content.concept === id);
  const artifacts = entries.filter(
    (e) => e.content.sections && (e.content.concept === id || (source && e.content.source === source.id)),
  );
  const tabs = ['Lesson'];
  if (lesson.simulation || path.compiled) tabs.push('Videos');
  if (lesson.simulation) tabs.push('Simulation');
  if (act && lesson.questions.length) tabs.push('Practice');
  if (lesson.challenge) tabs.push('Code');
  if (act && source) tabs.push('Creations');
  if (act && lesson.questions.length) tabs.push('Check');
  const tab = tabs.includes(resume.tab) ? resume.tab : 'Lesson';
  function choose(concept, tab = 'Lesson') {
    setStart(false);
    if (act) act({ action: 'open', concept, tab });
    else setPreview({ concept, tab });
  }
  const result = state.results?.[id];
  const next = lessons[lessons.indexOf(lesson) + 1];
  const recommendation = state.recommendation;
  const target = lessons.find((l) => l.id === recommendation?.next);
  const simKey = 'sim-' + id;
  const history = (state.history || []).filter((e) => e.concept === id);
  return (
    <div className="academy">
      <div className="actions">
        <strong>{state.demo ? 'Sample · excluded from academic metrics' : path.provenance}</strong>
        {state.demo && (
          <>
            <button onClick={duplicate}>Make private copy</button>
            <button
              onClick={() => {
                if (window.confirm('Reset sample progress and saved sample files?')) act({ action: 'reset' });
              }}
            >
              Reset sample
            </button>
          </>
        )}
      </div>
      {path.compiled && <div className="studio-banner">
        <strong>{path.days} days · {path.level}</strong> · {path.project}
        <div className="actions">
          <button className="action" onClick={()=>go('cortex')}>Skills & final assessment</button>
          <button onClick={()=>go('playground')}>Playgrounds</button>
          <button onClick={()=>go('codework')}>Code workshop</button>
          <button onClick={()=>go('revision')}>Flashcards</button>
        </div>
      </div>}
      <Tree
        {...{ path, state }}
        choose={(key) => {
          choose(key);
          inspector.current?.focus({ preventScroll: true });
          inspector.current?.scrollIntoView({
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            block: 'start',
          });
        }}
        selected={id}
      />
      <div className="lesson-layout">
        <section ref={inspector} tabIndex={-1} className="desk-panel lesson">
          <small>
            {lesson.minutes} MIN · {path.title}
          </small>
          <h2>{lesson.title}</h2>
          <div className="actions">
            {tabs.map((t) => (
              <button key={t} disabled={busy} aria-pressed={t === tab} onClick={() => choose(id, t)}>
                {t}
              </button>
            ))}
          </div>
          <div key={id + tab}>
            {tab === 'Lesson' && (
              <>
                <p>
                  <strong>{lesson.objective}</strong>
                </p>
                <p>{lesson.text}</p>
                <blockquote>{lesson.example}</blockquote>
                {lesson.mistake && (
                  <p>
                    <strong>Common mistake</strong> · {lesson.mistake}
                  </p>
                )}
                {source && (
                  <button className="text-button" onClick={() => go('sources', { key: source.id })}>
                    Source · {source.title} ↗
                  </button>
                )}
                {act && (
                  <div className="actions">
                    <button
                      className="action"
                      disabled={busy || !!state.reviewed?.[id]}
                      onClick={() => act({ action: 'review', concept: id })}
                    >
                      {state.reviewed?.[id] ? 'Reviewed' : 'Mark lesson reviewed'}
                    </button>
                    <button
                      onClick={() =>
                        go('notes', {
                          title: lesson.title,
                          body: window.getSelection()?.toString() || '',
                          tags: id,
                        })
                      }
                    >
                      Note selection
                    </button>
                    {next && <button onClick={() => choose(next.id)}>Next lesson ↗</button>}
                  </div>
                )}
              </>
            )}
            {tab === 'Videos' && <Videos {...{ lesson, state, base, act }} />}
            {tab === 'Simulation' && (
              <Simulator
                algorithm={lesson.simulation}
                saved={state.saved?.[simKey]}
                onSave={act && ((value) => act({ action: 'save', key: simKey, value }))}
              />
            )}
            {['Practice', 'Check'].includes(tab) && <Question {...{ lesson, state, act, tab, busy }} />}
            {tab === 'Code' && (
              <>
                <div className="actions">
                  {lessons
                    .filter((l) => l.challenge)
                    .map((l) => (
                      <button key={l.id} onClick={() => choose(l.id, 'Code')} aria-pressed={id === l.id}>
                        {l.id} source files
                      </button>
                    ))}
                </div>
                <Code {...{ lesson, state, act, base, run }} />
              </>
            )}
            {tab === 'Creations' && (
              <>
                <h3>Use this chapter</h3>
                <div className="actions">
                  {['slides', 'diagram', 'document', 'audio', 'video'].map((kind) => (
                    <button
                      key={kind}
                      disabled={busy}
                      onClick={() => run(() => api(base + '/artifacts', 'POST', { source: source.id, kind }))}
                    >
                      Create {kind}
                    </button>
                  ))}
                </div>
                <details>
                  <summary>More study formats</summary>
                  {['Mind map', 'Formula sheet', 'Flashcards', 'Viva questions', 'Practice worksheet'].map(
                    (format) => (
                      <button
                        className="queue-link"
                        key={format}
                        onClick={() =>
                          go('aid', {
                            mode: 'canvas',
                            prompt:
                              'Create a ' +
                              format +
                              ' for ' +
                              lesson.title +
                              ' using this chapter: ' +
                              lesson.text,
                          })
                        }
                      >
                        {format} with Smart Canvas ↗
                      </button>
                    ),
                  )}
                </details>
                {artifacts.map((item) => (
                  <Result key={item.id} {...{ item, run, base, entries }} />
                ))}
              </>
            )}
          </div>
          {tabs.indexOf(tab) < tabs.length - 1 && (
            <button className="text-button" onClick={() => choose(id, tabs[tabs.indexOf(tab) + 1])}>
              Continue to {tabs[tabs.indexOf(tab) + 1]} →
            </button>
          )}
        </section>
        <section className="desk-panel guidance">
          <h3>Learning GPS</h3>
          {lesson.requires.length > 0 && (
            <>
              <p>Prerequisites</p>
              {lesson.requires.map((p) => (
                <button className="queue-link" key={p} onClick={() => choose(p)}>
                  {lessons.find((l) => l.id === p).title} ·{' '}
                  {state.results?.[p]?.correct ? 'Passed' : state.reviewed?.[p] ? 'Reviewed' : 'Explore'}
                </button>
              ))}
            </>
          )}
          {act && (
            <>
              <p>
                {result
                  ? result.met
                    ? 'Meets criterion'
                    : result.correct
                      ? 'Independent check passed'
                      : 'Needs practice'
                  : 'No independent evidence yet.'}
              </p>
              {result && <p>Revision · {new Date(result.due * 1000).toLocaleDateString()}</p>}
              {target && (
                <>
                  <p>{recommendation.advice}</p>
                  <button className="secondary" onClick={() => choose(target.id)}>
                    Next · {target.title}
                  </button>
                </>
              )}
              {!!history.length && (
                <details>
                  <summary>Evidence · {history.length}</summary>
                  {history.map((e, i) => (
                    <p key={i}>
                      {e.type} · {e.correct ? 'Correct' : 'Incorrect'} ·{' '}
                      {new Date(e.time * 1000).toLocaleDateString()}
                    </p>
                  ))}
                  {result && (
                    <p>
                      Fixed-parameter BKT estimate {result.estimate.toFixed(2)}. This model has no
                      student-specific calibration.
                    </p>
                  )}
                </details>
              )}
              <button
                className="queue-link"
                onClick={() =>
                  go('aid', { mode: 'tutor', prompt: 'Explain ' + lesson.title + ' using an example.' })
                }
              >
                Ask tutor ↗
              </button>
              <button
                className="queue-link"
                onClick={() =>
                  go('aid', { mode: 'canvas', prompt: 'Build a study guide about ' + lesson.title })
                }
              >
                Smart Canvas ↗
              </button>
              <button className="queue-link" onClick={() => go('roadmap')}>
                Study schedule ↗
              </button>
              {source && (
                <button className="queue-link" onClick={() => go('studio', { source: source.id })}>
                  Creation studio ↗
                </button>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

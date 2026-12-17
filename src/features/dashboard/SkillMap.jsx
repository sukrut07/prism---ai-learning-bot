import React, { useState, useEffect } from 'react';
import { api } from '../../workspace/api';
import { ArrowUpRight, Compass } from 'lucide-react';
import './pathway.css';

const positions = {
  Python: [50, 14],
  ML: [83, 32],
  Design: [83, 70],
  SQL: [50, 86],
  Git: [17, 70],
  DSA: [17, 32],
};
const topics = Object.keys(positions);
const levels = ['Foundation', 'Application', 'Transfer'];

function QueueLab() {
  const [step, advance] = useState(0);
  const items = ['A', 'B', 'C'];
  return (
    <section className="queue-lab" aria-label="Queue and stack experiment">
      <b>One arrival order, two ways to serve it</b>
      <p>Requests arrive in order A, B, C. Predict which request leaves each line first.</p>
      <div aria-live="polite">
        {['Queue', 'Stack'].map((name, i) => {
          const left = i ? items.slice(0, 3 - step) : items.slice(step);
          return (
            <div className="queue-row" key={name}>
              <span>
                {name}
                <code>{i ? 'pop()' : 'pop(0)'}</code>
              </span>
              <div>{left.length ? left.map((v) => <b key={v}>{v}</b>) : 'Empty'}</div>
              <span>{step ? 'Served ' + items[i ? 3 - step : step - 1] : 'Waiting'}</span>
            </div>
          );
        })}
      </div>
      <div className="dna-buttons">
        <button disabled={step === 3} onClick={() => advance(step + 1)}>
          Serve next
        </button>
        <button onClick={() => advance(0)}>Reset lines</button>
      </div>
    </section>
  );
}

export function SkillMap({ visit, plan, busy, act, guest = false, learn, practice, tutor, feedback }) {
  const [selected, select] = useState(() => {
    const key = new URLSearchParams(window.location.search).get('skill');
    return !guest && Object.hasOwn(plan.nodes, key) ? key : '';
  });
  const name = selected || plan.focus;
  const skill = plan.nodes[name];
  const item = skill.item;
  const [stage, setStage] = useState(false);
  return (
    <section className="dna" aria-label="Adaptive learning pathway">
      <div className="dna-copy">
        <div className="dna-label">
          <Compass size={17} /> PRISM / SKILL DNA
        </div>
        <h2>
          {name} <span>· {skill.score}%</span>
        </h2>
        {!guest && (
          <label>
            Target role
            <select
              value={plan.role}
              disabled={busy}
              onChange={(e) => {
                select('');
                setStage(false);
                act('role', { role: e.target.value });
              }}
            >
              {plan.roles.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
        )}
        <p aria-live="polite">{plan.reason}</p>
        <div className="dna-path">
          {plan.route.map((k) => (
            <button
              key={k}
              aria-pressed={name === k}
              onClick={() => {
                select(k);
                setStage(false);
              }}
            >
              {k}
              {plan.nodes[k].recovery ? ' ↺' : ''}
            </button>
          ))}
        </div>
        <p className="dna-small">
          {skill.checks}/3 checks · {skill.labs.length} labs · {skill.academy} Academy concepts
        </p>
        {skill.needs.length > 0 && <p>Prerequisites · {skill.needs.join(' + ')}</p>}
        <div className="dna-buttons">
          <button className="dna-primary" aria-expanded={stage} onClick={() => setStage(!stage)}>
            {stage ? 'Close check' : skill.recovery ? 'Retry skill check' : 'Start skill check'}{' '}
            <ArrowUpRight size={16} />
          </button>
          {selected && selected !== plan.focus && (
            <button
              onClick={() => {
                select('');
                setStage(true);
              }}
            >
              Follow recommendation
            </button>
          )}
          {skill.url && (
            <a href={skill.url} target="_blank" rel="noreferrer">
              Roadmap ↗
            </a>
          )}
        </div>
      </div>
      <div className="dna-map" role="group" aria-label="Skill evidence graph">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {topics.map((k) => (
            <line key={k} x1="50" y1="50" x2={positions[k][0]} y2={positions[k][1]} />
          ))}
          {topics.flatMap((k) =>
            plan.nodes[k].needs.map((p) => (
              <line
                key={p + k}
                className={name === k ? 'lit' : ''}
                x1={positions[p][0]}
                y1={positions[p][1]}
                x2={positions[k][0]}
                y2={positions[k][1]}
              />
            )),
          )}
        </svg>
        <div className="dna-center">
          <strong>{plan.score}%</strong>Role coverage
        </div>
        {topics.map((k) => {
          const node = plan.nodes[k];
          return (
            <button
              key={k}
              aria-label={k + ' evidence ' + node.score + '%'}
              aria-pressed={name === k}
              onClick={() => {
                select(k);
                setStage(false);
              }}
              style={{
                left: positions[k][0] + '%',
                top: positions[k][1] + '%',
                '--tone': node.recovery
                  ? '#ffc871'
                  : node.score >= 60
                    ? '#60f2bb'
                    : node.score
                      ? '#b6a3ff'
                      : '#a3b3c8',
              }}
            >
              {k}
              <strong>{node.score}%</strong>
            </button>
          );
        })}
      </div>
      <div className="dna-bottom">
        {feedback && <p role="status">{feedback}</p>}
        {stage && (
          <div className="dna-check">
            <b>
              {name} / {levels[item.level]}
            </b>
            {skill.queueRetry && <QueueLab />}
            <p>{item.question}</p>
            <div className="dna-buttons">
              {item.options.map((option, choice) => (
                <button
                  disabled={busy}
                  key={option}
                  onClick={() => act('answer', { skill: name, level: item.level, choice })}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        )}
        {!guest && (
          <div className="dna-buttons">
            <button onClick={() => learn(name)}>AI Academy</button>
            {['DSA', 'Python'].includes(name) && (
              <button onClick={() => practice(name)}>Practise in CodeLab</button>
            )}
            <button onClick={() => tutor(name)}>Learn with tutor</button>
            <button disabled={busy} onClick={() => act('schedule', { kind: 'path' })}>
              Schedule pathway
            </button>
            <button onClick={() => visit('daily')}>Daily planner ↗</button>
          </div>
        )}
        <details>
          <summary>How coverage works</summary>
          <p>
            Each topic counts three checks, one point per listed Python or DSA lab, and one point for two
            consecutive correct checks in an Academy topic. Role coverage averages its topics. A missed check
            returns you to unfinished prerequisites. These practice results do not certify job readiness.
          </p>
        </details>
      </div>
    </section>
  );
}

export function Trial() {
  const [session, reset] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [data, setData] = useState(null),
    [error, fail] = useState(null),
    [isFetching, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    setBusy(true);
    fail(null);
    api('/pathway/demo', 'POST', { answers })
      .then((r) => {
        if (active) setData(r);
      })
      .catch((e) => {
        if (active) fail(e);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [answers]);
  return (
    <details className="trial">
      <summary>Try Skill DNA · no login required</summary>
      <p>
        Try a diagnostic, follow its recommendation and switch skills. This preview resets when you leave.
      </p>
      {data && (
        <SkillMap
          key={session}
          guest
          plan={data}
          busy={isFetching}
          act={(_, answer) => setAnswers([...answers.slice(-49), answer])}
          feedback={
            data.feedback && (data.feedback.correct ? 'Correct. ' : 'Review. ') + data.feedback.feedback
          }
        />
      )}
      {error && <p role="alert">{error.message}</p>}
      <button
        onClick={() => {
          reset(session + 1);
          setAnswers([]);
        }}
      >
        Reset trial
      </button>
    </details>
  );
}

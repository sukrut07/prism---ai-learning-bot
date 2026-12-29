import React from 'react';
import { date, hours, summary } from './launchModel';
import { Panel } from './Controls';

export default function Passport({ model, test }) {
  return (
    <>
      <Panel wide title="Evidence coverage">
        <p>
          {Object.entries(model.weights)
            .map(([k, v]) => k + ' ' + v + '%')
            .join(' · ')}
          . Missing categories earn zero. Hours and self-reported work never raise a score. Repeat attempts
          replace earlier results on the same item.
        </p>
        {!model.data.skills.length && <p>Your first lesson or skill check will appear here.</p>}
      </Panel>
      {model.data.skills.map((r) => (
        <Panel key={r.name} title={r.name}>
          <b>
            {r.status} · {r.score}/100
          </b>
          <progress max="100" value={r.score} />
          <p>
            {r.category} · {r.coverage}% coverage{' '}
            {r.coverage < 100 ? '· Insufficient evidence for a complete score' : ''}
          </p>
          {Object.entries(r.parts).map(([k, v]) => (
            <span key={k}>
              {k} {v}% ·{' '}
            </span>
          ))}
          <p>
            First activity {date(r.first)} · Last practice {date(r.last)} · Last check {date(r.assessed)}
          </p>
          <p>
            {hours(r.seconds)} · {r.lessons} lessons · {r.assessments.length} checks · {r.labs.length} labs
          </p>
          <p>
            {r.needs.length ? r.needs.join(' + ') + ' → ' : ''}
            {r.name} · {r.next}
          </p>
          <details>
            <summary>Evidence and retention</summary>
            {[...r.evidence, ...r.projects].map((v, i) => (
              <p key={i}>{v}</p>
            ))}
            {r.assessments.map((e, i) => (
              <p key={i}>
                {date(e.time)} · {e.method} · {e.correct ? 'Passed' : 'Review'}
              </p>
            ))}
            {r.retention.map((e, i) => (
              <p key={i}>
                Delayed check · {date(e.time)} · {e.correct ? 'Retained' : 'Review'}
              </p>
            ))}
          </details>
          {model.bank.includes(r.name) && <button onClick={() => test(r.name)}>Test {r.name}</button>}
        </Panel>
      ))}
    </>
  );
}

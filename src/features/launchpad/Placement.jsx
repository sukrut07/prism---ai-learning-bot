import React, { useState } from 'react';
import { date, toggle } from './launchModel';
import { Fields, Pick, Panel } from './Controls';
import RoadmapEditor from './RoadmapEditor';

export default function Placement({ model, save, test, visit, go, open, run }) {
  const [p, set] = useState(() => {
    const role = new URLSearchParams(location.search).get('role');
    return model.roles.includes(role) ? { ...model.profile, role } : model.profile;
  });
  const [application, edit] = useState({ stage: 'Planned' });
  const report = model.report;
  const tasks = [
    'Aptitude and reasoning',
    'Technical assessment',
    'Mock technical interview',
    'HR introduction and teamwork example',
    'Project defense',
    'Résumé review',
  ];
  const update = (patch) => {
    const next = { ...p, ...patch };
    save(next, () => set(next));
  };
  return (
    <>
      <Panel title="Placement goals">
        <Fields keys={['company']} value={p} onChange={set} />
        <Pick title="Target role" options={model.roles} value={p.role} set={(role) => set({ ...p, role })} />
        {p.role === 'Custom role' && <Fields keys={['custom', 'required']} value={p} onChange={set} />}
        <Fields keys={['job']} value={p} onChange={set} />
        <RoadmapEditor {...{ model, p, set, save, open, run }} />
      </Panel>
      <Panel title="Preparation report">
        <h3>
          {model.profile.company} ·{' '}
          {model.profile.role === 'Custom role' ? model.profile.custom : model.profile.role}
        </h3>
        <p>Required · {report.required.join(', ') || 'Add skills or a job description.'}</p>
        <p>Evidence recorded · {report.demonstrated.join(', ') || 'None yet'}</p>
        <button onClick={() => window.print()}>Print preparation report</button>
        <h3>Saved roadmap</h3>
        <ol>
          {model.profile.steps?.map((s, i) => (
            <li key={i}>
              {s} · {model.profile.minutes} min
            </li>
          ))}
        </ol>
        <h3>Suggested practice</h3>
        {report.gaps.map((name, i) => (
          <div key={name}>
            <p>
              {i + 1}. {name} · Review the fundamentals, build a small example, then explain an edge case.
            </p>
            {model.bank.includes(name) ? (
              <button onClick={() => test(name)}>Assess {name}</button>
            ) : (
              <button onClick={() => visit('start')}>Plan {name} lessons</button>
            )}
          </div>
        ))}
        <p>
          Project brief · Build a prototype using{' '}
          {report.gaps.slice(0, 2).join(' and ') || 'your strongest skills'} for a problem in{' '}
          {model.profile.company || 'your target organization'}. Document a test and a trade-off.
        </p>
        <button onClick={() => visit('forge')}>Open ProjectForge</button>
        <button onClick={() => go(5)}>Review résumé</button>
      </Panel>
      <Panel title="Interview checklist">
        {tasks.map((t) => (
          <label key={t}>
            <input
              type="checkbox"
              checked={p.checklist.includes(t)}
              onChange={() => update({ checklist: toggle(p.checklist, t) })}
            />
            {t}
          </label>
        ))}
        <button onClick={() => test('Aptitude')}>Practice aptitude</button>
        <button onClick={() => visit('interview')}>Mock interview</button>
        <p>
          HR practice · Why this role at {p.company || 'your target company'}? Describe a disagreement, your
          response and the outcome.
        </p>
      </Panel>
      <Panel title="Applications and interviews">
        <Fields keys={['company', 'role', 'date']} value={application} onChange={edit} />
        <Pick
          title="Stage"
          options={['Planned', 'Applied', 'Interview', 'Offer', 'Closed']}
          value={application.stage}
          set={(stage) => edit({ ...application, stage })}
        />
        <button onClick={() => update({ applications: [...p.applications, application] })}>
          Add application
        </button>
        {p.applications.map((a, i) => (
          <article key={i}>
            <p>
              {a.company} · {a.role} · {a.date?.replace('T', ' ')}
            </p>
            <Pick
              title="Application status"
              options={['Planned', 'Applied', 'Interview', 'Offer', 'Closed']}
              value={a.stage}
              set={(stage) =>
                update({ applications: p.applications.map((v, j) => (j === i ? { ...a, stage } : v)) })
              }
            />
            <button onClick={() => update({ applications: p.applications.filter((_, j) => j !== i) })}>
              Remove application
            </button>
          </article>
        ))}
      </Panel>
    </>
  );
}

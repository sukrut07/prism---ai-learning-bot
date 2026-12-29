import React, { useState } from 'react';
import { api } from '../../workspace/api';
import { date, summary } from './launchModel';
import { Fields, Pick, Panel } from './Controls';
import Coach from './Coach';

export default function Projects({ model, save, run, visit }) {
  const p = model.profile;
  const [draft, set] = useState({ category: 'Personal', team: 1 });
  const [index, edit] = useState(-1);
  const reset = () => {
    set({ category: 'Personal', team: 1 });
    edit(-1);
  };
  return (
    <>
      <Panel title={index < 0 ? 'Add project' : 'Edit project'}>
        <Pick
          title="Project type"
          value={draft.category}
          options={['Personal', 'Academic', 'Research', 'Hackathon', 'ProjectForge']}
          set={(category) => set({ ...draft, category })}
        />
        <Fields
          keys={['title', 'repo', 'live', 'description', 'stack', 'contribution']}
          value={draft}
          onChange={set}
        />
        <label>
          <input
            type="checkbox"
            checked={!!draft.completed}
            onChange={() => set({ ...draft, completed: !draft.completed })}
          />
          Project complete (self-reported)
        </label>
        <details>
          <summary>Problem, design and outcomes</summary>
          <Fields
            keys={['problem', 'team', 'duration', 'architecture', 'features', 'challenges', 'outcomes']}
            value={draft}
            onChange={set}
          />
        </details>
        <button
          className="action"
          onClick={() =>
            save(
              {
                ...p,
                projects:
                  index < 0 ? [...p.projects, draft] : p.projects.map((q, i) => (i === index ? draft : q)),
              },
              reset,
            )
          }
        >
          Save project
        </button>
        {index >= 0 && <button onClick={reset}>Cancel edit</button>}
      </Panel>
      <Panel title="ProjectForge">
        <button onClick={() => visit('forge')}>Open ProjectForge</button>
        {model.forge && (
          <>
            <p>
              {model.forge.title} · {model.forge.done.length}/{model.forge.milestones.length} milestones
            </p>
            <button
              onClick={() => {
                edit(-1);
                set({
                  category: 'ProjectForge',
                  team: 1,
                  title: model.forge.title,
                  stack: model.forge.skill,
                  architecture: model.forge.components.join(', '),
                });
              }}
            >
              Import plan
            </button>
          </>
        )}
        <p>
          Repository checks measure file and import recall at one revision. Contributions are self-declared.
        </p>
      </Panel>
      {p.projects.map((q, i) => {
        const defense = model.defenses[q.repo.replace('https://github.com/', '').toLowerCase()];
        return (
          <Panel title={q.title} key={i + q.title}>
            <p>
              {q.stack} · {q.category}
            </p>
            <p>{q.description}</p>
            <p>{q.contribution}</p>
            {defense && (
              <p>
                {defense.score}% · {date(defense.time)} · {defense.rubric} · {defense.sha}
              </p>
            )}
            {q.repo && (
              <button
                onClick={() =>
                  run(async () => {
                    await api('/pathway/review', 'POST', { revision: model.revision, repo: q.repo });
                    visit('intelligence');
                  })
                }
              >
                Defend My Project
              </button>
            )}
            <button
              onClick={() => {
                edit(i);
                set(q);
              }}
            >
              Edit
            </button>
            <button onClick={() => save({ ...p, projects: p.projects.filter((_, j) => i !== j) }, reset)}>
              Remove from draft
            </button>
            <Coach {...{ model, run }} index={i} />
          </Panel>
        );
      })}
    </>
  );
}

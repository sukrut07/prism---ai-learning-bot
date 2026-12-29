import React, { useState } from 'react';
import { api } from '../../workspace/api';
import { ArrowUp, ArrowDown, FlaskConical, Sparkles, Trash2 } from 'lucide-react';

export default function RoadmapEditor({ model, p, set, save, open, run }) {
  const [draft, show] = useState(null);
  const steps = p.steps || [];
  const update = (patch) => set({ ...p, ...patch });
  function move(i, d) {
    const next = [...steps];
    next.splice(i + d, 0, ...next.splice(i, 1));
    update({ steps: next });
  }
  const generate = () =>
    run(async () => {
      show(null);
      show(
        await api('/launchpad/roadmap', 'POST', {
          revision: model.revision,
          profile: {
            role: p.role,
            custom: p.custom,
            required: p.required,
            job: p.job,
            goal: p.goal || '',
            minutes: p.minutes || 30,
          },
        }),
      );
    });
  const launch = () =>
    run(async () => {
      const { id } = await api('/notebooks/default', 'POST');
      open(id, 'playground', {
        scene: p.experiment?.model || 'Random forest',
        experiment: p.experiment || { model: 'Random forest', noise: 0.1, size: 20 },
        hypothesis: p.hypothesis,
      });
    });
  return (
    <>
      <label>
        What do you want to build?
        <input
          maxLength={180}
          value={p.goal || ''}
          placeholder="Compare classifiers on noisy data"
          onChange={(e) => update({ goal: e.target.value })}
        />
      </label>
      <label>
        Session length · {p.minutes || 30} min
        <input
          type="range"
          min="10"
          max="180"
          step="5"
          value={p.minutes || 30}
          onChange={(e) => update({ minutes: Number(e.target.value) })}
        />
      </label>
      {model.localModel ? (
        <>
          <button onClick={generate}>
            <Sparkles size={16} />
            Generate with local AI
          </button>
          <small>
            {' '}
            {model.localModel} receives your role, goal, skill gaps and pace. Leave out private details.
          </small>
        </>
      ) : (
        <p>Manual planning is available. Set PRISM_OLLAMA_MODEL on the server to enable local suggestions.</p>
      )}
      {draft && (
        <div className="plan-suggestion">
          <strong>AI draft · review before using</strong>
          <ol>
            {draft.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          <p>
            {draft.experiment.model} · {draft.hypothesis}
          </p>
          <button
            onClick={() => {
              update(draft);
              show(null);
            }}
          >
            Replace steps with draft
          </button>
          <button onClick={() => show(null)}>Discard</button>
        </div>
      )}
      <h3>My sessions</h3>
      {!steps.length && <p>Add your own steps or use a suggestion. You can edit the sequence at any time.</p>}
      {steps.map((text, i) => (
        <div key={i}>
          <label>
            Session {i + 1}
            <textarea
              maxLength={240}
              value={text}
              onChange={(e) => update({ steps: steps.map((v, j) => (i === j ? e.target.value : v)) })}
            />
          </label>
          <button aria-label={'Move session ' + (i + 1) + ' up'} disabled={!i} onClick={() => move(i, -1)}>
            <ArrowUp size={16} />
          </button>
          <button
            aria-label={'Move session ' + (i + 1) + ' down'}
            disabled={i === steps.length - 1}
            onClick={() => move(i, 1)}
          >
            <ArrowDown size={16} />
          </button>
          <button
            aria-label={'Remove session ' + (i + 1)}
            onClick={() => update({ steps: steps.filter((_, j) => j !== i) })}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <button disabled={steps.length >= 12} onClick={() => update({ steps: [...steps, ''] })}>
        Add session
      </button>
      <button
        className="action"
        disabled={steps.some((s) => !s.trim())}
        onClick={() =>
          save(p, () => {
            const url = new URL(location.href);
            url.searchParams.delete('role');
            history.replaceState(history.state, '', url);
          })
        }
      >
        Save roadmap
      </button>
      <h3>Model experiment</h3>
      <p>{p.hypothesis || 'Try the two-moon classification example from the landing page.'}</p>
      <p>
        Save changes before opening the playground. You can adjust parameters there and train on synthetic
        data.
      </p>
      <button onClick={launch}>
        <FlaskConical size={17} />
        Open {p.experiment?.model || 'Random forest'} experiment
      </button>
    </>
  );
}

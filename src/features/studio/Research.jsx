import React, { useState } from 'react';
import { api } from '../../workspace/api';
import { useJob, ask, Material, Sections, read, store, today } from './Common';
import { shift } from '../dashboard/calendar';

const modes = [
  'Project mentor',
  'Gap finder',
  'Paper to code',
  'Method visualizer',
  'Evidence checker',
  'Skills mapper',
  'Dataset finder',
  'Experiment tracker',
  'Explanation',
];
function Tracker({ state, act, busy }) {
  const records = read(state, 'experiments');
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.target;
          store(act, 'experiments', [Object.fromEntries(new FormData(form)), ...records].slice(0, 24));
          form.reset();
        }}
      >
        <div className="studio-grid">
          {Object.entries({
            model: 'Experiment name',
            hypothesis: 'Hypothesis',
            config: 'Configuration',
            result: 'Measured result',
          }).map(([key, label]) => (
            <label key={key}>
              {label}
              <input name={key} required maxLength={200} />
            </label>
          ))}
        </div>
        <button className="action" disabled={busy}>
          Log experiment
        </button>
      </form>
      <p>Compare the last 24 runs, including experiments saved from Playgrounds.</p>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Run</th>
              <th>Hypothesis</th>
              <th>Setup</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r, i) => (
              <tr key={i}>
                <td>{r.model}</td>
                <td>{r.hypothesis}</td>
                <td>{r.config}</td>
                <td>{r.result}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
function Datasets({ base }) {
  const job = useJob(),
    [rows, setRows] = useState(null);
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const q = new FormData(e.target).get('q');
          job.run(async () => setRows(await api(base + '/datasets?q=' + encodeURIComponent(q))));
        }}
      >
        <label>
          Public datasets on Hugging Face
          <input name="q" required minLength={2} placeholder="Try sentiment analysis" />
        </label>
        <button disabled={job.pending} className="action">
          Find datasets
        </button>
      </form>
      {job.feedback}
      {rows && <p>{rows.length} results · Check each dataset’s license and documentation before use.</p>}
      {rows?.map((d) => (
        <p key={d.id}>
          <a href={'https://huggingface.co/datasets/' + d.id} target="_blank" rel="noreferrer">
            {d.id} · {d.downloads} downloads ↗
          </a>
        </p>
      ))}
    </>
  );
}
function Workflow({ cards }) {
  const [i, setI] = useState(0);
  return (
    <>
      <div className="actions">
        {cards.map((card, j) => (
          <button key={j} aria-pressed={i === j} onClick={() => setI(j)}>
            {j + 1} · {card.heading} →
          </button>
        ))}
      </div>
      <Sections cards={[cards[i]]} />
    </>
  );
}
export default function Research(props) {
  const { initial, base, book, act, state, busy } = props;
  const [mode, setMode] = useState(modes.includes(initial.mode) ? initial.mode : 'Project mentor'),
    [input, setInput] = useState(initial.prompt || ''),
    [cards, setCards] = useState([]),
    [version, bump] = useState(0);
  const job = useJob(),
    key = 'research-' + mode;
  function show(rows) {
    setCards(rows);
    bump((v) => v + 1);
  }
  const local = mode === 'Method visualizer' || mode === 'Evidence checker' || mode === 'Project mentor';
  function inspect() {
    const sentences = input
      .split(/\n+|(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 15);
    if (mode === 'Project mentor')
      return show(
        [
          'Define the user and success metric',
          'Sketch inputs, storage and outputs',
          'Build one working scenario',
          'Test an edge case',
          'Record a demo and limitations',
        ].map((heading, i) => ({ heading, text: 'Day ' + (i + 1) + ' · ' + input.slice(0, 220) })),
      );
    show(
      sentences.map((s, i) => ({
        heading:
          mode === 'Method visualizer'
            ? 'Step ' + (i + 1)
            : /\[\d+\]|\(\w+.*\d{4}\)|https?:/.test(s)
              ? 'Citation marker present'
              : 'Check citation',
        text: s,
      })),
    );
  }
  return (
    <>
      <label>
        Research tool
        <select
          value={mode}
          onChange={(e) => {
            setMode(e.target.value);
            show([]);
          }}
        >
          {modes.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
      {mode === 'Experiment tracker' ? (
        <Tracker {...props} />
      ) : mode === 'Dataset finder' ? (
        <Datasets base={base} />
      ) : (
        <>
          <Material
            {...{ book, base }}
            multiple
            onText={(s) => setInput((old) => (old + '\n' + s).trim().slice(0, 40000))}
          />
          <label>
            Project idea, claim or paper excerpts
            <textarea
              value={input}
              rows={7}
              maxLength={40000}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Add evidence with titles and page numbers. Append multiple sources to compare papers."
            />
          </label>
          <small>
            {input.length} / 40,000 characters · Check generated citations, code and gap hypotheses against
            the original papers.
          </small>
          <div className="actions">
            {local && (
              <button disabled={!input.trim()} onClick={inspect}>
                {mode === 'Project mentor'
                  ? 'Local milestones'
                  : mode === 'Method visualizer'
                    ? 'Map sentences'
                    : 'Check citation markers'}
              </button>
            )}
            <button
              className="action"
              disabled={!input.trim() || job.pending}
              onClick={() => job.run(async () => show(await ask(base, mode, input)))}
            >
              Send to Gemini
            </button>
            {!!cards.length && (
              <button
                disabled={busy || JSON.stringify(cards).length > 24000}
                onClick={() => store(act, key, cards)}
              >
                Save analysis
              </button>
            )}
            {!!read(state, key).length && (
              <button onClick={() => show(read(state, key))}>Open saved analysis</button>
            )}
          </div>
          {job.feedback}
          {cards.length > 0 &&
            (mode === 'Method visualizer' ? (
              <Workflow key={version} cards={cards} />
            ) : (
              <Sections
                key={version}
                cards={cards}
                save={
                  mode === 'Project mentor'
                    ? (heading, text) =>
                        act({
                          action: 'task',
                          tab: 'Assignment',
                          value: heading,
                          key: shift(
                            today(),
                            cards.findIndex((c) => c.heading === heading),
                          ),
                        })
                    : null
                }
              />
            ))}
          {mode === 'Project mentor' && (
            <p>
              {state.tasks?.filter((t) => cards.some((c) => c.heading === t.title)).length || 0} milestones
              scheduled
            </p>
          )}
        </>
      )}
    </>
  );
}

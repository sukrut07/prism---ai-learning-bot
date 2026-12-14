import React, { useState, useMemo } from 'react';
import DependencyMap, { mapImports } from './DependencyMap';
import { api } from '../../workspace/api';
import { useJob, tabs } from './Common';

function SQL({ base }) {
  const [sql, setSql] = useState(
      'SELECT course, ROUND(AVG(score), 1) AS average FROM scores GROUP BY course',
    ),
    [result, setResult] = useState(null);
  const job = useJob();
  return (
    <>
      <p>
        Practice on an isolated table of six rows. Try averaging scores by course, then find students scoring
        over 85.
      </p>
      <code>scores(student TEXT, course TEXT, score INTEGER)</code>
      <label>
        SQL query
        <textarea rows={4} value={sql} onChange={(e) => setSql(e.target.value)} />
      </label>
      <div className="actions">
        <button
          className="action"
          disabled={job.pending}
          onClick={() => job.run(async () => setResult(await api(base + '/sql', 'POST', { sql })))}
        >
          Run query
        </button>
        <button onClick={() => setSql('SELECT * FROM scores')}>Show sample query</button>
      </div>
      {job.feedback}
      {result && (
        <>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {result.columns.map((c, i) => (
                    <th key={i}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((v, j) => (
                      <td key={j}>{String(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3>Query plan</h3>
          <div className="flow">
            {result.plan.map((s, i) => (
              <span key={i}>{s}</span>
            ))}
          </div>
        </>
      )}
    </>
  );
}
function Contracts() {
  const [method, setMethod] = useState('POST'),
    [path, setPath] = useState('/students'),
    [keys, setKeys] = useState('name, subject'),
    [status, setStatus] = useState(201),
    [result, setResult] = useState('');
  function test(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    if (f.get('endpoint') !== path) return setResult('404 · Unknown endpoint');
    if (f.get('verb') !== method) return setResult('405 · Method mismatch');
    try {
      const data = JSON.parse(f.get('body'));
      const missing = keys
        .split(',')
        .map((s) => s.trim())
        .filter((k) => k && !Object.hasOwn(data, k));
      setResult(
        missing.length
          ? '422 · Missing ' + missing.join(', ')
          : status + ' · Contract satisfied\n' + JSON.stringify(data, null, 2),
      );
    } catch {
      setResult('400 · Enter a JSON object');
    }
  }
  return (
    <>
      <p>Design and check an in-memory mock. No requests leave the page.</p>
      <div className="studio-grid">
        <label>
          Contract method
          <select value={method} onChange={(e) => setMethod(e.target.value)}>
            <option>POST</option>
            <option>GET</option>
            <option>PUT</option>
          </select>
        </label>
        <label>
          Path
          <input value={path} onChange={(e) => setPath(e.target.value)} />
        </label>
        <label>
          Required JSON fields
          <input value={keys} onChange={(e) => setKeys(e.target.value)} />
        </label>
        <label>
          Success status
          <input type="number" value={status} onChange={(e) => setStatus(+e.target.value)} />
        </label>
      </div>
      <form onSubmit={test}>
        <div className="studio-grid">
          <label>
            Request method
            <select name="verb">
              <option>POST</option>
              <option>GET</option>
              <option>PUT</option>
            </select>
          </label>
          <label>
            Request path
            <input name="endpoint" defaultValue="/students" />
          </label>
        </div>
        <label>
          JSON request
          <textarea name="body" rows={3} defaultValue={'{"name":"Riya","subject":"Math"}'} />
        </label>
        <button className="action">Test contract</button>
      </form>
      <pre className="transcript" role="status">
        {result}
      </pre>
    </>
  );
}
function Git() {
  const [branches, setBranches] = useState({ main: [{ id: 0, text: 'Initial draft' }] }),
    [branch, checkout] = useState('main'),
    [message, setMessage] = useState(''),
    [conflict, setConflict] = useState(null);
  const here = branches[branch],
    head = here.at(-1),
    [target, select] = useState('main'),
    other = branches[target];
  const [line, edit] = useState(head.text);
  function save(commits) {
    setBranches({ ...branches, [branch]: commits });
    edit(commits.at(-1).text);
    setConflict(null);
  }
  function integrate(action) {
    const common = here.filter((c) => other.some((o) => o.id === c.id)).at(-1);
    if (common.id === other.at(-1).id) return setMessage('Already up to date.');
    if (common.id === head.id) return save(other);
    if (head.text !== other.at(-1).text) {
      setConflict(action);
      return;
    }
    resolve(action);
  }
  function resolve(action) {
    const unique = here.filter((c) => !other.some((o) => o.id === c.id));
    save(
      action === 'Merge'
        ? [...here, { id: Date.now(), text: line, from: target }]
        : [
            ...other,
            ...unique.map((c, i) => ({ id: Date.now() + i, text: i === unique.length - 1 ? line : c.text })),
          ],
    );
    setMessage(action + ' complete.');
  }
  return (
    <>
      <p>
        Simulate one line of a file. Create a branch, commit a different line on each branch, then merge or
        rebase.
      </p>
      <form
        className="actions"
        onSubmit={(e) => {
          e.preventDefault();
          const name = new FormData(e.target).get('branch').trim();
          if (name && !Object.hasOwn(branches, name)) {
            setBranches({ ...branches, [name]: here });
            checkout(name);
            edit(head.text);
            e.target.reset();
          }
        }}
      >
        <label>
          New branch
          <input required name="branch" pattern="[A-Za-z0-9_]+" maxLength={24} />
        </label>
        <button disabled={!!conflict}>Branch here</button>
      </form>
      {Object.entries(branches).map(([name, rows]) => (
        <div key={name}>
          <button
            disabled={!!conflict}
            onClick={() => {
              checkout(name);
              edit(rows.at(-1).text);
              setMessage('');
            }}
          >
            {name}
            {branch === name ? ' · HEAD' : ''}
          </button>
          <div className="flow">
            {rows.map((r) => (
              <span key={r.id}>
                {r.from ? 'Merge ' + r.from + ' · ' : ''}
                {r.text}
              </span>
            ))}
          </div>
        </div>
      ))}
      <label>
        Working line
        <input value={line} onChange={(e) => edit(e.target.value)} />
      </label>
      {conflict ? (
        <>
          <p>
            Conflict · “{head.text}” versus “{other.at(-1).text}”. Edit the working line and save your
            resolution.
          </p>
          <button onClick={() => resolve(conflict)}>Resolve {conflict}</button>
        </>
      ) : (
        <div className="actions">
          <button
            className="action"
            disabled={head.text === line}
            onClick={() => save([...here, { text: line, id: Date.now() }])}
          >
            Commit
          </button>
          <label>
            Other branch
            <select value={target} onChange={(e) => select(e.target.value)}>
              {Object.keys(branches).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          {['Merge', 'Rebase'].map((k) => (
            <button key={k} disabled={target === branch || head.text !== line} onClick={() => integrate(k)}>
              {k}
            </button>
          ))}
        </div>
      )}
      <p role="status">{message}</p>
    </>
  );
}
function Trace() {
  const [n, setN] = useState(4),
    [step, setStep] = useState(0);
  const frames = [];
  let value = 1;
  for (let i = n; i >= 1; i--)
    frames.push({
      stack: Array.from({ length: n - i + 1 }, (_, j) => n - j),
      line: 'Call factorial(' + i + ')',
      value: 'pending',
    });
  for (let i = 1; i <= n; i++) {
    value *= i;
    frames.push({
      stack: Array.from({ length: n - i + 1 }, (_, j) => n - j),
      line: 'Return from factorial(' + i + ')',
      value,
    });
  }
  const frame = frames[step];
  return (
    <>
      <label>
        Factorial input · {n}
        <input
          type="range"
          min="1"
          max="10"
          value={n}
          onChange={(e) => {
            setN(+e.target.value);
            setStep(0);
          }}
        />
      </label>
      <pre className="transcript">
        {'def factorial(n):\n    if n == 1: return 1\n    return n * factorial(n - 1)'}
      </pre>
      <p>
        {frame.line} · value {frame.value}
      </p>
      <div className="flow">
        {frame.stack.map((x) => (
          <span key={x}>n = {x}</span>
        ))}
      </div>
      <div className="actions">
        <button disabled={!step} onClick={() => setStep(step - 1)}>
          Back
        </button>
        <button className="action" onClick={() => setStep((step + 1) % frames.length)}>
          Next frame
        </button>
        {step + 1} / {frames.length}
      </div>
    </>
  );
}
function Debug() {
  const [i, next] = useState(0),
    [answer, change] = useState(null),
    [feedback, setFeedback] = useState('');
  const cases = [
    ['Return the maximum', 'return min(values)', 'return max(values)'],
    ['Return the mean', 'return sum(values) * len(values)', 'return sum(values) / len(values)'],
    ['Include n in the loop', 'for i in range(n):', 'for i in range(n + 1):'],
  ];
  const [q, wrong, right] = cases[i];
  return (
    <>
      <h3>{q}</h3>
      <p>
        Repair the line in this guided Python exercise. The check matches the expected expression without
        spaces.
      </p>
      <label>
        Line to repair
        <input value={answer ?? wrong} onChange={(e) => change(e.target.value)} />
      </label>
      <div className="actions">
        <button
          className="action"
          onClick={() =>
            setFeedback(
              (answer ?? wrong).replace(/\s/g, '') === right.replace(/\s/g, '')
                ? 'Correct repair.'
                : 'Try again. Check the function or operator.',
            )
          }
        >
          Check repair
        </button>
        <button
          onClick={() => {
            next((i + 1) % cases.length);
            change(null);
            setFeedback('');
          }}
        >
          New challenge
        </button>
      </div>
      <p role="status">{feedback}</p>
    </>
  );
}
function Hygiene() {
  const [sample, setSample] = useState('print(user.password)\nassert is_authorized(user)');
  const rules = [
    [/print\([^)]*(password|token|secret)/i, 'Exclude credentials from logs. Log an event name instead.'],
    [/^\s*assert\s+.*(auth|permi)/, 'Use explicit permission checks. Assertions can be disabled.'],
    [/verify\s*=\s*False/, 'Keep certificate verification enabled.'],
    [/except\s*:\s*pass/, 'Handle the specific exception and record a safe diagnostic.'],
  ];
  return (
    <>
      <p>
        Practice defensive Python review on classroom snippets only. These four style checks cannot certify
        security. Leave out real credentials.
      </p>
      <label>
        Practice snippet
        <textarea rows={5} value={sample} onChange={(e) => setSample(e.target.value)} />
      </label>
      {sample.split('\n').map((s, i) =>
        rules.map(
          ([r, tip]) =>
            r.test(s) && (
              <p key={tip}>
                Line {i + 1} · {tip}
              </p>
            ),
        ),
      )}
    </>
  );
}
const exampleFiles = {
  'main.py': 'import model\nprint(model.score(4))',
  'model.py': 'def score(x):\n    return x * 2',
};
function Repo({ base, book, client, id }) {
  const [repo, setRepo] = useState(''),
    [paths, setPaths] = useState([]),
    [files, setFiles] = useState(() => {
      const saved = book.entries.filter((e) => e.kind === 'source' && e.content.git_sha).slice(0, 24);
      if (!saved.length) return exampleFiles;
      return Object.fromEntries(
        saved.map((e) => [e.title, e.content.passages.map((p) => p.text).join('\n')]),
      );
    }),
    [name, choose] = useState(() => Object.keys(files)[0]);
  const job = useJob();
  const names = Object.keys(files);
  const map = useMemo(() => mapImports(files), [files]);
  const deps = (n) => map.imports.get(n);
  const incoming = names.filter((m) => deps(m).includes(name));
  return (
    <>
      <p>
        Start with the example or select local text files. Import individual public GitHub files to your
        notebook as sources. Imported files will be visible to its viewers.
      </p>
      <label>
        Local code files
        <input
          type="file"
          multiple
          accept=".py,.ts,.js,.tsx,.jsx,.cpp,.java"
          onChange={(e) => {
            const list = Array.from(e.target.files).slice(0, 24);
            if (list.length)
              job.run(async () => {
                const next = Object.fromEntries(
                  await Promise.all(list.map(async (f) => [f.name, await f.slice(0, 40000).text()])),
                );
                setFiles(next);
                choose(list[0].name);
              });
          }}
        />
      </label>
      <form
        className="actions"
        onSubmit={(e) => {
          e.preventDefault();
          job.run(async () => {
            const r = await api(base + '/repository?repo=' + encodeURIComponent(repo));
            setPaths(r.files);
            if (!r.files.length) throw Error('No supported files found.');
          });
        }}
      >
        <label>
          Public owner/repository
          <input
            required
            placeholder="owner/project"
            value={repo}
            onChange={(e) => {
              setRepo(e.target.value);
              setPaths([]);
            }}
          />
        </label>
        <button disabled={job.pending}>List files</button>
      </form>
      {paths.length > 0 && (
        <form
          className="actions"
          onSubmit={(e) => {
            e.preventDefault();
            const path = new FormData(e.target).get('file');
            job.run(async () => {
              const data = await api(base + '/github', 'POST', { repo, path });
              const text = data.content.passages.map((p) => p.text).join('\n');
              setFiles((old) =>
                Object.fromEntries([
                  [data.title, text],
                  ...Object.entries(old === exampleFiles ? {} : old)
                    .filter(([key]) => key !== data.title)
                    .slice(0, 23),
                ]),
              );
              choose(data.title);
              client.invalidateQueries({ queryKey: ['book', id] });
            });
          }}
        >
          <label>
            Up to 250 files
            <select name="file">
              {paths.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <button disabled={job.pending}>Import to notebook</button>
        </form>
      )}
      {job.feedback}
      <h3>Dependency walkthrough</h3>
      <p>
        Arrows point from each file to its likely imports. Select a file to inspect it. The map uses filenames
        and import lines from up to 24 files.
      </p>
      <DependencyMap map={map} selected={name} choose={choose} />
      {names.map((n) => (
        <div key={n} className="actions">
          <button aria-pressed={name === n} onClick={() => choose(n)}>
            {n}
          </button>
          →{' '}
          {deps(n).length
            ? deps(n).map((m) => (
                <button key={m} onClick={() => choose(m)}>
                  {m}
                </button>
              ))
            : 'No local imports detected'}
        </div>
      ))}
      <article className="study-piece">
        <h3>{name}</h3>
        <p>
          {incoming.length ? 'Imported by ' + incoming.join(', ') : 'Possible entry point'} · Trace the inputs
          passed to {deps(name).join(', ') || 'each function'}.
        </p>
        <pre className="transcript">{files[name]}</pre>
      </article>
    </>
  );
}
const views = {
  'GitHub learning': Repo,
  'Visual execution': Trace,
  Debugging: Debug,
  'Code hygiene': Hygiene,
  SQL: SQL,
  'API design': Contracts,
  'Git simulator': Git,
};
export default function Code(props) {
  const [mode, select] = useState('GitHub learning');
  const View = views[mode];
  return (
    <>
      {tabs(Object.keys(views), mode, select)}
      <View {...props} />
      <div className="actions">
        <button className="secondary" onClick={() => props.go('aid', { mode: 'execute' })}>
          Open isolated runner ↗
        </button>
        <button onClick={() => props.go('playground')}>ML experiments ↗</button>
      </div>
    </>
  );
}

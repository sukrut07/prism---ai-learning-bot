import React, { lazy, Suspense, useState } from 'react';
const Diagram = lazy(() => import('./TutorDiagram'));
const Editor = lazy(() => import('../../workspace/CodeEditor'));

function FileTree({ paths, choose }) {
  const folders = new Map(),
    leaves = [];
  paths.forEach(([path, ...rest]) => {
    if (!rest.length) leaves.push(path);
    else {
      if (!folders.has(path)) folders.set(path, []);
      folders.get(path).push(rest);
    }
  });
  return (
    <ul>
      {[...folders].map(([path, sub]) => (
        <li key={path}>
          <details>
            <summary>{path}/</summary>
            <FileTree paths={sub} choose={(rest) => choose(path + '/' + rest)} />
          </details>
        </li>
      ))}
      {leaves.map((path) => (
        <li key={path}>
          <button onClick={() => choose(path)}>{path}</button>
        </li>
      ))}
    </ul>
  );
}

export default function Intelligence({ plan, act, busy }) {
  const [repo, setRepo] = useState('');
  const [index, pick] = useState(0);
  const [notice, setNotice] = useState('');
  const review = plan.review;
  const file = review?.files[index] || review?.files[0];
  function select(path) {
    const target = review.files.findIndex((f) => f.path === path);
    setNotice(target < 0 ? 'This path is in the tree but outside the reviewed sample.' : '');
    if (target >= 0) pick(target);
  }
  function load(value) {
    pick(0);
    setNotice('');
    act('review', { repo: value });
  }
  return (
    <section className="intel">
      <h2>Code Intelligence</h2>
      <p>
        Enter a public GitHub repository. A new review replaces the current snapshot and defense. PRISM reads
        up to 12 small Python or JS/TS files. It never runs them.
      </p>
      <form
        className="actions"
        onSubmit={(e) => {
          e.preventDefault();
          load(repo);
        }}
      >
        <input
          aria-label="Public GitHub repository"
          required
          value={repo}
          onChange={(e) => setRepo(e.target.value)}
          placeholder="owner/repository"
        />
        <button className="action" disabled={busy}>
          Review repository
        </button>
        <button type="button" disabled={busy} onClick={() => load('sample')}>
          Try sample project
        </button>
      </form>
      {review && (
        <div key={review.sha}>
          <h3>
            {review.repo} · {review.sha.slice(0, 10)}
          </h3>
          <p>
            {review.summary}
            {review.limited ? ' · Partial tree' : ''}
          </p>
          <p>{review.types.map(([type, count]) => type + ' ' + count).join('  /  ')}</p>
          <p>{review.architecture}</p>
          <details>
            <summary>Folder structure</summary>
            <div className="repo-tree">
              <FileTree paths={review.paths.map((p) => p.split('/'))} choose={select} />
            </div>
          </details>
          <p role="status">{notice}</p>
          {review.edges.length > 0 && (
            <details open>
              <summary>Import graph</summary>
              <Suspense fallback="Drawing graph…">
                <Diagram
                  nodes={review.files.map((f) => f.path)}
                  edges={review.edges}
                  diagram="dependencies"
                />
              </Suspense>
            </details>
          )}
          <details>
            <summary>Generated README and API reference</summary>
            <pre>{review.readme}</pre>
            <a
              download="PRISM-review.md"
              href={'data:text/markdown;charset=utf-8,' + encodeURIComponent(review.readme)}
            >
              Download Markdown
            </a>
          </details>
          {file && (
            <section key={file.path}>
              <label>
                Reviewed file
                <select value={file.path} onChange={(e) => select(e.target.value)}>
                  {review.files.map((f) => (
                    <option key={f.path}>{f.path}</option>
                  ))}
                </select>
              </label>
              <p>
                {file.lines} lines · {file.functions.length} functions · {file.imports.length} imports
              </p>
              {file.functions.map((fn, i) => (
                <p key={i}>
                  <b>{fn.name}</b> {fn.description}
                </p>
              ))}
              <h3>Review findings</h3>
              <p>
                Python checks are heuristic. JavaScript and TypeScript receive import and declaration
                summaries only.
              </p>
              {file.findings.map((f, i) => (
                <p key={i}>{f}</p>
              ))}
              <details>
                <summary>Source snapshot</summary>
                <pre>{file.original}</pre>
              </details>
              {file.original.trim() !== file.proposal.trim() && (
                <details>
                  <summary>Compare proposed import cleanup</summary>
                  <Suspense fallback="Opening diff…">
                    <Editor language="Python" original={file.original} value={file.proposal} />
                  </Suspense>
                </details>
              )}
              {file.tests && (
                <details>
                  <summary>Generated Python contract tests</summary>
                  <p>Signature checks only. Review before running in an isolated environment.</p>
                  <pre>{file.tests}</pre>
                </details>
              )}
            </section>
          )}
          {review.prompts.length > 0 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                act('defense', { answers: new FormData(e.currentTarget).getAll('answer') });
              }}
            >
              <h3>Code Defense</h3>
              <p>Use the snapshot to explain where responsibilities live. Names are case-sensitive.</p>
              {review.prompts.map((prompt, i) => (
                <label key={i}>
                  {prompt}{' '}
                  {review.defense && (review.defense.correct[i] ? '✓ Correct' : '· Review this answer')}
                  <input required name="answer" maxLength={500} />
                </label>
              ))}
              <button className="action" disabled={busy}>
                Grade defense
              </button>
              {review.defense && <strong> {review.defense.score}% · open-book repository check</strong>}
            </form>
          )}
        </div>
      )}
    </section>
  );
}

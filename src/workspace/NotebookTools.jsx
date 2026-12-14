import React, { lazy, Suspense, useRef, useState } from 'react';
import {
  BookOpenText, Calculator, Check, FileCode2, PanelsTopLeft, Route,
  ScrollText, Sparkles, Table2, Terminal, Video,
} from 'lucide-react';
import { api } from './api';
import { QRCodeSVG } from 'qrcode.react';
import Result from './Result';
const Legacy = lazy(() => import('../Legacy'));
const CodeEditor = lazy(() => import('./CodeEditor'));
const modes = {
  canvas: { label: 'Ask Smart Canvas', Icon: PanelsTopLeft },
  passages: { label: 'Find source passages', Icon: BookOpenText },
  tutor: { label: 'Ask Gemini', Icon: Sparkles },
  roadmap: { label: 'Plan a learning roadmap', Icon: Route },
  papers: { label: 'Find research papers', Icon: ScrollText },
  videos: { label: 'Find educational videos', Icon: Video },
  math: { label: 'Calculate an expression', Icon: Calculator },
  dataset: { label: 'Profile CSV data', Icon: Table2 },
  diagnostics: { label: 'Check Python syntax', Icon: FileCode2 },
  execute: { label: 'Run code in isolation', Icon: Terminal },
};

function AidTools({ mode, setMode }) {
  return (
    <section className="aid-tools" aria-label="AI tools">
      <h3>AI tools</h3>
      <div className="aid-options">
        {Object.entries(modes).map(([key, { label, Icon }]) => (
          <button
            key={key}
            type="button"
            aria-pressed={mode === key}
            aria-label={mode === key ? 'Selected · ' + label : label}
            onClick={() => setMode(key)}
          >
            <Icon size={17} aria-hidden="true" />
            {label}
            {mode === key && <Check size={16} strokeWidth={3} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </section>
  );
}

export default function NotebookTools({
  active,
  book,
  base,
  run,
  busy,
  job,
  queueCanvas,
  initial,
  state,
  act,
  go,
}) {
  const id = book.id;
  const [mode, setMode] = useState(Object.hasOwn(modes, initial.mode) ? initial.mode : 'passages');
  const aidForm = useRef(null);
  function chooseTool(key) {
    setMode(key);
    if (aidForm.current.getBoundingClientRect().top < 0) {
      aidForm.current.scrollIntoView({ block: 'start' });
    }
  }
  const [prompt, setPrompt] = useState(initial.prompt || '');
  const [pdfSource, setPdfSource] = useState('');
  const [capture, setCapture] = useState(null);
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(12);
  const [code, setCode] = useState(''),
    [language, setLanguage] = useState('Python');
  const coding = ['execute', 'diagnostics'].includes(mode);
  async function importLocal() {
    const data = JSON.parse(localStorage.getItem('prism.study.v1') || '{}');
    if (!data.sets?.length) throw new Error('No local recall sets were found in this browser.');
    for (const s of data.sets)
      await api(base + '/import', 'POST', { ...s, ratings: data.ratings?.[s.id] || {} });
  }
  const entries = book?.entries ?? [],
    sources = entries.filter((e) => e.kind === 'source');

  const kinds = {
    sources: ['source'],
    studio: ['slides', 'document', 'diagram', 'audio', 'video'],
    roadmap: ['roadmap'],
    practice: ['attempt', 'question'],
    revision: ['recall'],
  };
  const matching = entries
    .filter((e) => {
      if (['version', 'capture'].includes(e.kind) || !e.title.toLowerCase().includes(search.toLowerCase()))
        return false;
      if (kinds[active]) return kinds[active].includes(e.kind);
      if (active === 'aid') return !e.content.seed || e.kind === 'source';
      return active === 'activity';
    })
    .reverse();
  matching.sort((a, b) => Number(b.id === initial.key) - Number(a.id === initial.key));
  const filtered = matching.slice(0, limit);
  const content = (
    <>
      {active === 'aid' && (
        <form
          ref={aidForm}
          className="desk-panel"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            run(() =>
              mode === 'canvas'
                ? queueCanvas(f.get('prompt'))
                : api(base + '/tools', 'POST', {
                    tool: mode,
                    prompt: coding ? code : f.get('prompt'),
                    days: Number(f.get('days') || 7),
                    grounded: f.get('grounded') === 'on',
                    language,
                    stdin: f.get('stdin') || '',
                  }),
            );
          }}
        >
          <h2>AI study aid</h2>
          <label className="aid-picker">
            AI tool
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              {Object.entries(modes).map(([key, { label }]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </label>
          {coding ? (
            <Suspense fallback={<p>Loading code editor…</p>}>
              <CodeEditor
                value={code}
                onChange={setCode}
                language={mode === 'diagnostics' ? 'Python' : language}
              />
            </Suspense>
          ) : (
            <label>
              {mode === 'dataset' ? 'CSV with column headers' : 'Question or topic'}
              <textarea
                required
                name="prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                maxLength="24000"
                rows="4"
              />
            </label>
          )}
          {mode === 'roadmap' && (
            <label>
              Study days
              <input type="number" min="1" max="30" defaultValue="7" name="days" />
            </label>
          )}
          {mode === 'execute' && (
            <>
              <label>
                Standard input
                <textarea name="stdin" maxLength="4000" />
              </label>
              <label>
                Language
                <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                  {['Python', 'C++', 'C', 'Java', 'JavaScript'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </>
          )}
          {mode === 'tutor' && (
            <label>
              <input type="checkbox" defaultChecked name="grounded" /> Ground answer in notebook sources
            </label>
          )}
          <button className="action" disabled={busy || (mode === 'canvas' && job?.book === id)}>
            {modes[mode].label}
          </button>
        </form>
      )}
      {active === 'sources' && (
        <div className="desk-panel">
          <h2>Import sources</h2>
          <form
            className="inline"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(() => api(base + '/sources', 'POST', f));
            }}
          >
            <label>
              Document · up to 5 MB
              <input
                name="file"
                type="file"
                accept=".pdf,.txt,.md,.csv,.docx,.pptx,.xlsx,.png,.jpg,.jpeg,.webp,.mp3,.wav"
                required
              />
            </label>
            <button disabled={busy} className="action">
              Add source
            </button>
          </form>
          <p>
            <small>
              Image text is read locally. Audio files are sent to the configured Gemini provider for
              transcription.
            </small>
          </p>
          <details>
            <summary>Other import options</summary>
            <form
              className="inline"
              onSubmit={(e) => {
                e.preventDefault();
                const body = Object.fromEntries(new FormData(e.currentTarget));
                run(() => api(base + '/github', 'POST', body));
              }}
            >
              <label>
                Public GitHub repository
                <input name="repo" placeholder="owner/repository" required />
              </label>
              <label>
                File path
                <input name="path" placeholder="src/example.py" required />
              </label>
              <button className="secondary">Import file</button>
            </form>
            <button
              className="secondary"
              onClick={() =>
                run(async () => {
                  const session = await api(base + '/capture', 'POST');
                  setCapture({
                    book: id,
                    url: location.origin + '/capture#' + session.token,
                    expires: session.expires,
                  });
                })
              }
            >
              Create phone upload QR
            </button>
            {capture?.book === id && (
              <div>
                <QRCodeSVG value={capture.url} />
                <p>
                  One upload before {new Date(capture.expires * 1000).toLocaleTimeString()}. Your phone must
                  be able to reach this site.
                </p>
              </div>
            )}
          </details>
          <button disabled={busy} className="text-button" onClick={() => run(importLocal)}>
            Import this browser’s recall sets
          </button>
        </div>
      )}
      {active === 'pdf' && (
        <section className="desk-panel">
          <h2>Document to PDF</h2>
          <p>Download the full extracted text of an uploaded source as a reading copy.</p>
          <label>
            Document to convert
            <select
              value={sources.some((s) => s.id === pdfSource) ? pdfSource : (sources[0]?.id ?? '')}
              onChange={(e) => setPdfSource(e.target.value)}
            >
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </label>
          {sources.length ? (
            <a
              className="secondary"
              href={
                '/api' +
                base +
                '/sources/' +
                (sources.some((s) => s.id === pdfSource) ? pdfSource : sources[0].id) +
                '/pdf'
              }
            >
              Download PDF
            </a>
          ) : (
            <p>Import a source to convert it.</p>
          )}
        </section>
      )}
      {active === 'roadmap' && (
        <form
          className="desk-panel"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            run(() =>
              api(base + '/study-plan', 'POST', {
                goal: f.get('topic'),
                topics: f.get('topics'),
                days: Number(f.get('days')),
              }),
            );
          }}
        >
          <h2>Roadmap creator</h2>
          <label>
            Learning goal
            <input required name="topic" maxLength="120" placeholder="What do you want to learn?" />
          </label>
          <label>
            Topics in study order, one per line
            <textarea name="topics" required maxLength="1200" rows="3" />
          </label>
          <label>
            Days to study
            <input name="days" type="number" min="1" max="30" defaultValue="7" required />
          </label>
          <button className="action" disabled={busy}>
            Create roadmap
          </button>
        </form>
      )}
      {active === 'studio' && (
        <form
          className="desk-panel"
          onSubmit={(e) => {
            e.preventDefault();
            const body = Object.fromEntries(new FormData(e.currentTarget));
            run(() => api(base + '/artifacts', 'POST', body));
          }}
        >
          <h2>Create from a source</h2>
          <p>Build an editable draft from extracted passages.</p>
          <label>
            Source
            <select required name="source" defaultValue={initial.source}>
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Format
            <select name="kind">
              <option value="slides">Slide deck · PPTX</option>
              <option value="document">Report · DOCX</option>
              <option value="audio">Narrated overview · WAV</option>
              <option value="video">Narrated slides · MP4</option>
              <option value="diagram">Sequence of passages · SVG</option>
            </select>
          </label>
          <button disabled={busy || !sources.length} className="action">
            Create draft
          </button>
          {!sources.length && <p>Import a source to begin.</p>}
        </form>
      )}
      {active === 'practice' && (
        <section className="desk-panel">
          <h2>Graph diagnostics</h2>
          <p>Calculate shortest paths. A missed answer leads to practice adding edge weights.</p>
          <button
            disabled={busy}
            className="action"
            onClick={() => run(() => api(base + '/practice', 'POST'))}
          >
            Generate question
          </button>
        </section>
      )}
      {active === 'recall' && (
        <div>
          <Suspense fallback={<p>Opening recall…</p>}>
            <Legacy embedded />
          </Suspense>
        </div>
      )}
      {(active === 'activity' || active === 'revision' || matching.length > 0 || search) && (
        <section className="entries desk-panel">
          <h2>Notebook activity</h2>
          <label>
            Filter by title
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          {filtered.map((item) => (
            <Result key={item.id} {...{ item, base, run, entries, state, act, go, initial, busy }} />
          ))}
          {matching.length > limit && <button onClick={() => setLimit(limit + 12)}>Load more</button>}
          {!matching.length && <p>Import a source or start a question to add your first entry.</p>}
        </section>
      )}
    </>
  );

  if (active !== 'aid') return content;
  return (
    <div className="aid-layout">
      <AidTools mode={mode} setMode={chooseTool} />
      <div className="dashboard-stream">{content}</div>
    </div>
  );
}

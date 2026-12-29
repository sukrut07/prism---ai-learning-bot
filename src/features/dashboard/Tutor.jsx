import React, { useEffect, lazy, Suspense, useState } from 'react';
import { Volume2, Send, BookOpen } from 'lucide-react';
import { api } from '../../workspace/api';
import Microphone from '../../shared/Microphone';

const Diagram = lazy(() => import('./TutorDiagram'));
const modes = {
  Answer: 'Get a detailed explanation with references to your selected material.',
  Socratic: 'Work through the problem one hint and question at a time.',
  Exam: 'Practice a structured response for the selected mark allocation.',
  Beginner: 'Start with a familiar analogy and unpack technical terms.',
  Mathematics: 'Follow the calculation from formula to final units.',
  Diagram: 'Turn a process or system into a visual map.',
  Code: 'Trace an algorithm with example inputs. Describe the algorithm without uploading programs.',
  Viva: 'Start with a topic, then answer one spoken or typed question at a time.',
  Research: 'Select a notebook with uploaded papers to compare evidence and methods.',
  Revision: 'Condense the topic into key facts, formulas and recall prompts.',
};

function Sources({ sources, open = false }) {
  if (!sources?.length) return null;
  return (
    <details open={open}>
      <summary>
        <BookOpen size={16} /> Study excerpts ({sources.length})
      </summary>
      {sources.map(({ kind, label, text }, i) => (
        <p key={i} tabIndex={-1}>
          <strong>
            [{i + 1}] {kind} · {label}
          </strong>
          {'\n'}
          {text}
        </p>
      ))}
    </details>
  );
}

function Answer({ content, sources }) {
  if (!sources?.length) return <p>{content}</p>;
  return (
    <p>
      {content.split(/(\[\d+\])/g).map((part, i) => {
        const ref = i % 2 && sources[Number(part.slice(1, -1)) - 1];
        if (!ref) return part;
        return (
          <button
            key={i}
            type="button"
            className="tutor-citation"
            title={ref.label}
            onClick={(e) => {
              const panel = e.currentTarget.closest('article').querySelector('details');
              panel.open = true;
              panel.querySelectorAll('p')[Number(part.slice(1, -1)) - 1].focus();
            }}
          >
            {part}
          </button>
        );
      })}
    </p>
  );
}

function speak(text) {
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

export default function Tutor({ chat, setChat, question, ask, run, busy, data, track, report }) {
  const { mode, scope, marks, diagram, messages } = chat;
  const [useLocal, setUseLocal] = useState(false);
  const provider = data.ollama && (useLocal || !data.tutor) ? 'ollama' : 'groq';
  const enabled = data.tutor || !!data.ollama;
  const [preview, setPreview] = useState(null);
  const [voice, setVoice] = useState(false);
  useEffect(() => () => window.speechSynthesis?.cancel(), [mode, scope]);
  const ready = !!question.trim() && !busy;
  function change(patch) {
    report('');
    setPreview(null);
    setChat({ ...chat, ...patch });
  }
  function draft(text) {
    setPreview(null);
    ask(text.slice(0, 2000));
  }
  const request = { mode, scope, marks, diagram, track, question, language: chat.language || 'Auto' };
  function readLocally() {
    run(async () => {
      const { answer, sources } = await api('/career/tutor/reading', 'POST', request);
      change({
        messages: [
          ...messages,
          { role: 'user', content: question, local: true },
          { role: 'assistant', content: answer, sources, local: true },
        ],
      });
      ask('');
    });
  }
  function submit(e) {
    e.preventDefault();
    if (!ready || !enabled) return;
    run(async () => {
      const history = messages
        .filter((m) => !m.local && (m.provider || 'groq') === provider)
        .slice(-6)
        .map(({ role, content }) => ({ role, content }));
      const { answer, sources, nodes, edges } = await api('/career/tutor', 'POST', { ...request, history, provider });
      change({
        messages: [
          ...messages,
          { role: 'user', content: question, provider },
          { role: 'assistant', provider, mode, content: answer, sources, nodes, edges, diagram },
        ],
      });
      ask('');
      if (voice && mode === 'Viva') speak(answer);
    });
  }
  return (
    <form className="copilot" onSubmit={submit}>
      {data.ollama && data.tutor && (
        <label>
          <input type="checkbox" checked={useLocal} disabled={busy}
            onChange={(e) => { setUseLocal(e.target.checked); ask(''); change({ messages: [] }); }} />
          Use local AI ({data.ollama})
        </label>
      )}
      <h2>{provider === 'ollama' ? 'Local tutor · ' + data.ollama : data.tutor ? 'Ask Groq' : 'Study with your sources'}</h2>
      <div className="tutor-options">
        <label>
          Teaching mode
          <select value={mode} disabled={busy} onChange={(e) => change({ mode: e.target.value })}>
            {Object.keys(modes).map((m) => (
              <option key={m} value={m}>
                {m} Mode
              </option>
            ))}
          </select>
        </label>
        <label>
          Reply language
          <select
            value={chat.language || 'Auto'}
            disabled={busy}
            onChange={(e) => change({ language: e.target.value })}
          >
            {[
              'Auto',
              'English',
              'Hindi',
              'Marathi',
              'Spanish',
              'French',
              'German',
              'Tamil',
              'Telugu',
              'Bengali',
              'Japanese',
            ].map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        {mode === 'Exam' && (
          <label>
            Exam length
            <select disabled={busy} value={marks} onChange={(e) => change({ marks: Number(e.target.value) })}>
              {[2, 5, 10].map((n) => (
                <option key={n} value={n}>
                  {n} marks
                </option>
              ))}
            </select>
          </label>
        )}
        {mode === 'Diagram' && (
          <label>
            Diagram type
            <select value={diagram} disabled={busy} onChange={(e) => change({ diagram: e.target.value })}>
              <option value="flowchart">Flowchart</option>
              <option value="mind map">Mind map</option>
              <option value="architecture">Architecture</option>
            </select>
          </label>
        )}
        <label>
          Study context
          <select
            value={scope}
            disabled={busy}
            onChange={(e) => change({ scope: e.target.value, messages: [] })}
          >
            <option value="general">No private material</option>
            <option value="workspace">My workspace · {data.tracks[track]} labs</option>
            <optgroup label="My notebooks">
              {data.notebooks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
      </div>
      <p>{modes[mode]}</p>
      {scope !== 'general' && (
        <p>
          Uses matching notes, uploaded sources, syllabus, recent results and roadmap steps. Upload syllabi
          and papers as notebook sources.
        </p>
      )}
      <div role="log" aria-label="Tutor conversation">
        {messages.map((m, i) => (
          <article key={i}>
            <strong>
              {m.role === 'user' ? 'You' : m.local ? 'Local reading · excerpts' : (m.provider === 'ollama' ? 'Ollama · ' : 'Groq · ') + m.mode}
            </strong>
            {m.role === 'user' ? <p>{m.content}</p> : <Answer {...m} />}
            {m.nodes && (
              <Suspense fallback="Drawing…">
                <Diagram {...m} />
              </Suspense>
            )}
            <Sources sources={m.sources} />
            {m.mode === 'Viva' && window.speechSynthesis && (
              <button type="button" onClick={() => speak(m.content)}>
                Read aloud
              </button>
            )}
          </article>
        ))}
      </div>
      {mode === 'Viva' && (
        <>
          {window.speechSynthesis && (
            <div className="actions">
              <label>
                <input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} />{' '}
                <Volume2 size={16} /> Speak replies
              </label>
              <button type="button" onClick={() => window.speechSynthesis.cancel()}>
                Stop audio
              </button>
            </div>
          )}
          {!busy && <Microphone receive={(text) => draft((question + ' ' + text).trim())} />}
        </>
      )}
      <textarea
        rows={3}
        aria-label="Academic question"
        maxLength={2000}
        placeholder={
          messages.length ? 'Ask a follow-up or give your answer…' : 'What would you like to learn?'
        }
        value={question}
        disabled={busy}
        onChange={(e) => draft(e.target.value)}
      />
      {provider === 'ollama' ? (
        <p>Ollama runs on this server. It receives your question, recent local exchanges and selected excerpts. Leave out secrets and programs.</p>
      ) : <p>
        Ask Groq shares your question, up to three recent Groq exchanges
        {scope !== 'general' ? ' and selected study excerpts' : ''} with Groq. Switching context clears the
        conversation. Leave out secrets and programs.
      </p>}
      {!enabled && <p>Groq chat needs a server key. Local reading works now.</p>}
      <p>
        Search {scope === 'general' ? 'the built-in Academy' : 'your selected material'} for matching
        sentences. Local reading stays on this server and uses the original wording regardless of teaching
        mode.
      </p>
      {preview &&
        (preview.length ? <Sources sources={preview} open /> : <p>No matching material in this notebook.</p>)}
      <div className="actions">
        <button
          type="button"
          className={data.tutor ? 'secondary' : 'action'}
          disabled={!ready}
          onClick={readLocally}
        >
          Search locally
        </button>
        <button className="action" type="submit" disabled={!ready || !enabled}>
          <Send size={16} /> {provider === 'ollama' ? 'Ask local AI' : 'Ask Groq'}
        </button>
        {scope !== 'general' && (
          <button
            type="button"
            disabled={!ready}
            onClick={() => run(async () => setPreview(await api('/career/tutor/preview', 'POST', request)))}
          >
            Preview excerpts
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            window.speechSynthesis?.cancel();
            change({ messages: [] });
            ask('');
          }}
        >
          Clear chat
        </button>
      </div>
    </form>
  );
}

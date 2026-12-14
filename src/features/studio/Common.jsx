import React, { useState } from 'react';
import { api } from '../../workspace/api';

export function useJob() {
  const [pending, setPending] = useState(false),
    [error, setError] = useState('');
  async function run(fn) {
    setPending(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return {
    run,
    pending,
    feedback: error ? (
      <p className="notice" role="alert">
        {error}
      </p>
    ) : pending ? (
      <p role="status">Working…</p>
    ) : null,
  };
}
export function read(state, key, fallback = []) {
  try {
    return JSON.parse(state.saved?.['studio-' + key]) ?? fallback;
  } catch {
    return fallback;
  }
}
export function store(act, key, value) {
  return act({ action: 'save', key: 'studio-' + key, value: JSON.stringify(value) });
}
export function tabs(list, active, choose) {
  return (
    <div className="actions">
      {list.map((name) => (
        <button key={name} aria-pressed={active === name} onClick={() => choose(name)}>
          {name}
        </button>
      ))}
    </div>
  );
}
export function sources(book) {
  return book.entries.filter((e) => e.kind === 'source');
}
export function extract(source, limit = 8000) {
  return source.content.passages
    .map((p) => '[' + source.title + ' · ' + p.location + '] ' + p.text)
    .join('\n')
    .slice(0, limit);
}
export function Material({ book, base, onText, multiple = false }) {
  const job = useJob();
  return (
    <div className="material">
      <label>
        {multiple ? 'Append a source' : 'Use a notebook source'}
        <select
          value=""
          onChange={(e) => {
            const source = sources(book).find((s) => s.id === e.target.value);
            if (source) onText(extract(source, 12000));
          }}
        >
          <option value="">Select reading…</option>
          {sources(book).map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Read a file
        <input
          type="file"
          accept=".txt,.md,.pdf,.docx,.pptx,.csv"
          onChange={(e) => {
            const file = e.target.files[0];
            if (!file) return;
            job.run(async () => {
              const form = new FormData();
              form.set('file', file);
              const data = await api(base + '/extract', 'POST', form);
              onText(data.text);
            });
            e.target.value = '';
          }}
        />
      </label>
      {job.feedback}
    </div>
  );
}
export async function ask(base, mode, prompt, roles = []) {
  return (await api(base + '/mentor', 'POST', { mode, prompt: prompt.slice(0, 40000), roles })).sections;
}
export function Sections({ cards = [], save }) {
  const [shown, setShown] = useState({});
  return (
    <div>
      {cards.map(({ heading, text, answer }, i) => (
        <article key={i} className="study-piece">
          <h3>{heading}</h3>
          <p>{text}</p>
          {answer && (
            <>
              <button onClick={() => setShown({ ...shown, [i]: !shown[i] })}>
                {shown[i] ? 'Hide answer' : 'Reveal answer'}
              </button>
              {shown[i] && <p>{answer}</p>}
            </>
          )}
          {save && (
            <button className="text-button" onClick={() => save(heading, text)}>
              Schedule
            </button>
          )}
        </article>
      ))}
    </div>
  );
}
export function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export function practice(text) {
  return text
    .split(/[\n.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12)
    .slice(0, 10)
    .map((s, i) => {
      const key = s.match(/[A-Za-z]{3,}/g)?.sort((a, b) => b.length - a.length)[0] || s.split(/\s+/)[0];
      return { heading: 'Recall ' + (i + 1), text: s.replace(key, '_____'), answer: key };
    });
}

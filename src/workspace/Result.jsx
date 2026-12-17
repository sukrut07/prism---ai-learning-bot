import Schedule from '../features/academy/Schedule';
import Blocks from './Blocks';
import React, { useState } from 'react';
import { api } from './api';

function Editor({ item, base, run }) {
  const [draft, setDraft] = useState(() => ({
    title: item.title,
    sections: item.content.sections.map((s) => ({ ...s })),
    revision: item.revision,
  }));
  function change(i, field, value) {
    setDraft({ ...draft, sections: draft.sections.map((s, n) => (n === i ? { ...s, [field]: value } : s)) });
  }
  return (
    <details>
      <summary>Edit and export</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => api(base + '/artifacts/' + item.id, 'PUT', draft));
        }}
      >
        <label>
          Artifact title
          <input
            required
            maxLength="120"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
        </label>
        {draft.sections.map((s, i) => (
          <fieldset key={i}>
            <legend>Section {i + 1}</legend>
            <input
              aria-label={'Heading ' + (i + 1)}
              required
              maxLength="180"
              value={s.heading}
              onChange={(e) => change(i, 'heading', e.target.value)}
            />
            <textarea
              aria-label={'Body ' + (i + 1)}
              maxLength="2000"
              value={s.text}
              onChange={(e) => change(i, 'text', e.target.value)}
            />
          </fieldset>
        ))}
        <button className="action">Save edits</button>{' '}
        <a href={'/api' + base + '/artifacts/' + item.id + '/export'}>
          Download saved{' '}
          {
            { slides: 'PPTX', diagram: 'SVG', document: 'DOCX', roadmap: 'DOCX', audio: 'WAV', video: 'MP4' }[
              item.kind
            ]
          }
        </a>{' '}
        · <a href={'/api' + base + '/artifacts/' + item.id + '/export?format=pdf'}>PDF</a> ·{' '}
        <a href={'/api' + base + '/artifacts/' + item.id + '/export?format=png'}>First page PNG</a>
      </form>
    </details>
  );
}
export default function Result({ item, base, run, entries = [], state, act, go, initial, busy }) {
  const c = item.content;
  React.useEffect(() => {
    if (initial?.key === item.id && initial?.tab === 'Document') {
      document.getElementById(item.id + '-' + initial.position)?.scrollIntoView();
    }
  }, [initial?.key, item.id]);
  return (
    <article className="record" id={'entry-' + item.id}>
      <small>
        {c.seed ? 'Starter Academy · ' : ''}
        {item.kind} · {new Date(item.created).toLocaleDateString()}
      </small>
      <h3>{item.title}</h3>
      {c.blocks && <Blocks blocks={c.blocks} book={item.book} />}
      {c.failures?.map((f, i) => (
        <p key={i} role="alert">
          {f.tool} · {f.error}
        </p>
      ))}
      {c.code && (
        <details>
          <summary>{c.language} source</summary>
          <pre>{c.code}</pre>
        </details>
      )}
      {c.outputs && (
        <p>
          {c.outputs.map((id, i) => (
            <a key={id} href={'#entry-' + id}>
              Open result {i + 1}{' '}
            </a>
          ))}
        </p>
      )}
      {item.kind === 'roadmap' && state && <Schedule {...{ item, state, act, busy }} />}
      {c.passages && (
        <details open={initial?.key === item.id}>
          <summary>Read {c.passages.length} passages</summary>
          {c.passages.map((p, i) => (
            <div id={item.id + '-' + i} key={i}>
              <b>{p.location}</b>
              <p>{p.text}</p>
              {act && (
                <div className="actions">
                  <button
                    onClick={() => act({ action: 'open', tab: 'Document', key: item.id, value: String(i) })}
                  >
                    Bookmark passage
                  </button>
                  <button
                    onClick={() =>
                      go('notes', {
                        title: item.title.slice(0, 120),
                        body: window.getSelection()?.toString() || p.text,
                        tags: p.location,
                      })
                    }
                  >
                    Save to notes
                  </button>
                </div>
              )}
            </div>
          ))}
        </details>
      )}
      {typeof c.answer === 'string' && <p>{c.answer}</p>}
      {c.readings?.length > 0 && <ol>{c.readings.map((label, i) => <li key={i}>{label}</li>)}</ol>}
      {c.references?.map((r) => (
        <blockquote key={r.source + r.index}>
          <a
            href={'#' + r.source + '-' + r.index}
            onClick={(e) => {
              const el = document.getElementById(r.source + '-' + r.index);
              if (el) {
                e.preventDefault();
                el.closest('details').open = true;
                el.scrollIntoView();
              } else if (go) {
                e.preventDefault();
                go('sources', { key: r.source, position: r.index, tab: 'Document' });
              }
            }}
          >
            {r.title} · {r.location}
          </a>
          <p>{r.text}</p>
        </blockquote>
      ))}
      {c.sections && (
        <>
          <details>
            <summary>Preview · {c.sections.length} sections</summary>
            {c.sections.map((s, i) => (
              <section key={i}>
                <h4>{s.heading}</h4>
                <p>{s.text}</p>
              </section>
            ))}
          </details>
          <Editor key={item.revision} {...{ item, base, run }} />
          <button onClick={() => run(() => api(base + '/artifacts/' + item.id + '/copy', 'POST'))}>
            Duplicate artifact
          </button>
          {entries
            .filter((e) => e.kind === 'version' && e.content.artifact === item.id)
            .map((v) => (
              <details key={v.id}>
                <summary>
                  Version {v.content.revision} · {v.title}
                </summary>
                {v.content.snapshot.sections.map((s, i) => (
                  <p key={i}>
                    <b>{s.heading}</b> {s.text}
                  </p>
                ))}
              </details>
            ))}
        </>
      )}
      {c.links &&
        (!c.links.length ? (
          <p>No results found.</p>
        ) : (
          c.links.map((l) => (
            <p key={l.url}>
              <a href={l.url} target="_blank" rel="noreferrer">
                {l.title}
              </a>{' '}
              {l.channel} {l.duration}
            </p>
          ))
        ))}
      {c.columns && (
        <>
          <p>
            {c.rows} rows · {c.duplicates} duplicate rows
          </p>
          <table>
            <thead>
              <tr>
                <th>Column</th>
                <th>Missing</th>
                <th>Mean</th>
              </tr>
            </thead>
            <tbody>
              {c.columns.map((v, i) => (
                <tr key={i}>
                  <td>{v.column}</td>
                  <td>{v.missing}</td>
                  <td>{v.mean?.toPrecision(4) ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {c.cards && (
        <details>
          <summary>{c.cards.length} imported recall cards</summary>
          {c.cards.map(([q, a], i) => (
            <details key={i}>
              <summary>{q}</summary>
              <p>{a}</p>
              <small>
                {c.ratings?.[i] ?? 'Unseen'}{' '}
                {c.due?.[i] && ' · Due ' + new Date(c.due[i] * 1000).toLocaleDateString()}
              </small>
              <div className="buttons">
                {['again', 'learned'].map((rating) => (
                  <button
                    key={rating}
                    onClick={() =>
                      run(() =>
                        api(base + '/recall/' + item.id, 'POST', {
                          index: i,
                          rating,
                          revision: item.revision,
                        }),
                      )
                    }
                  >
                    {rating === 'again' ? 'Review again' : 'Recalled'}
                  </button>
                ))}
              </div>
            </details>
          ))}
        </details>
      )}
      {item.kind === 'attempt' && (
        <p>
          {c.correct ? 'Correct.' : 'Review this concept.'} Expected {c.expected}. Estimated mastery{' '}
          {Math.round(c.mastery * 100)}% (fixed-parameter BKT).
        </p>
      )}
      {item.kind === 'question' && (
        <>
          <p>{c.question}</p>
          {c.open && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const answer = Number(new FormData(e.currentTarget).get('answer'));
                run(() => api(base + '/practice/' + item.id, 'POST', { answer }));
              }}
            >
              <label>
                Distance
                <input type="number" min="0" required name="answer" />
              </label>
              <button className="action">Check answer</button>
            </form>
          )}
        </>
      )}
    </article>
  );
}

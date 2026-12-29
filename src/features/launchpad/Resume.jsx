import React, { useState } from 'react';
import { api } from '../../workspace/api';
import { date, summary, makeDraft } from './launchModel';
import { Pick, Panel } from './Controls';
import Coach from './Coach';

export default function Resume({ model, send, run }) {
  const [style, styleSet] = useState('One-page placement');
  const [name, setName] = useState(model.profile.name);
  const [sections, set] = useState(() => makeDraft(model, style));
  const [original, compare] = useState('');
  const [font, setFont] = useState('Roman');
  const [margin, setMargin] = useState(18);
  const [qr, setQr] = useState(false);
  const [pdf, showPdf] = useState(null);
  const change = (index, patch) => set(sections.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  const display = sections.filter((s) => s.visible && s.text.trim());
  const text = display.map((s) => s.title + '\n' + s.text).join('\n');
  const terms = model.report.terms;
  function shift(i, by) {
    const next = [...sections];
    next.splice(i + by, 0, ...next.splice(i, 1));
    set(next);
  }
  function tailor() {
    compare(text);
    const rank = (s) => terms.filter((k) => s.text.toLowerCase().includes(k.toLowerCase())).length;
    set([...sections].sort((a, b) => rank(b) - rank(a)));
  }
  return (
    <>
      <Panel title="Résumé Studio">
        <Pick
          title="Template"
          value={style}
          options={[
            'One-page placement',
            'Academic CV',
            'Internship',
            'Research',
            'Role-specific',
            'Custom order',
          ]}
          set={(v) => {
            styleSet(v);
            set(makeDraft(model, v));
          }}
        />
        <p>
          Changing template rebuilds the draft from your saved profile. Confirm every claim before saving.
        </p>
        <details>
          <summary>Customize LaTeX layout</summary>
          <Pick title="Typeface" options={['Roman', 'Sans', 'Mono']} value={font} set={setFont} />
          <label>
            Margins in mm
            <input
              type="number"
              min="12"
              max="30"
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
            />
          </label>
        </details>
        <label>
          Résumé name
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        {sections.map((s, i) => (
          <div key={s.title + i} className="lp-line">
            <label>
              <input
                type="checkbox"
                checked={s.visible}
                onChange={() => change(i, { visible: !s.visible })}
              />
              {s.title}
            </label>
            <button aria-label={'Move ' + s.title + ' up'} disabled={!i} onClick={() => shift(i, -1)}>
              ↑
            </button>
            <button
              aria-label={'Move ' + s.title + ' down'}
              disabled={i === sections.length - 1}
              onClick={() => shift(i, 1)}
            >
              ↓
            </button>
            {s.visible && (
              <textarea
                aria-label={'Edit ' + s.title}
                value={s.text}
                onChange={(e) => change(i, { text: e.target.value })}
              />
            )}
          </div>
        ))}
        <label>
          <input type="checkbox" checked={qr} onChange={() => setQr(!qr)} />
          Include published verification QR
        </label>
        <button
          className="action"
          disabled={!display.length}
          onClick={() =>
            send('/resume', {
              style,
              name,
              qr,
              font,
              margin,
              sections: display.map(({ title, text }) => ({ title, text })),
            })
          }
        >
          Save résumé version
        </button>
        <p>
          Versions show which PDF renderer was used. For Overleaf imports, select XeLaTeX. The latest 30
          versions are kept.
        </p>
      </Panel>
      <div>
        <article
          className="lp-page"
          style={{
            fontFamily: { Roman: 'serif', Sans: 'sans-serif', Mono: 'monospace' }[font],
            padding: margin + 'px',
          }}
        >
          <h2>{name}</h2>
          {display.map((s, i) => (
            <div key={i}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </article>
        <Panel title="Job fit">
          <p>Save a job description in Placement Preparation. Keyword overlap is a writing aid only.</p>
          <p>
            Present · {terms.filter((k) => text.toLowerCase().includes(k.toLowerCase())).join(', ') || '—'}
          </p>
          <p>
            Missing · {terms.filter((k) => !text.toLowerCase().includes(k.toLowerCase())).join(', ') || '—'}
          </p>
          <p>
            Hidden or blank ·{' '}
            {sections
              .filter((s) => !display.includes(s))
              .map((s) => s.title)
              .join(', ') || 'None'}
          </p>
          {text.length > 2500 && <p>Long draft. Review page breaks before sharing.</p>}
          <button disabled={!terms.length} onClick={tailor}>
            Prioritize matching sections
          </button>
          {original && (
            <details>
              <summary>Compare original</summary>
              <p style={{ whiteSpace: 'pre-line' }}>{original}</p>
            </details>
          )}
          <Coach {...{ model, run }} />
        </Panel>
        <Panel title="Version history">
          {model.versions.length === 0 && <p>Save a version to download it.</p>}
          {model.versions.map((v, i) => (
            <article key={v.id}>
              <h3>
                {v.style} · {date(v.time)} · #{model.versions.length - i} · {v.renderer || 'Text PDF'}
              </h3>
              <button
                onClick={() => {
                  setName(v.name);
                  styleSet(v.style);
                  set(v.sections.map((s) => ({ ...s, visible: true })));
                  setQr(!!v.verify);
                  setFont(v.font || 'Roman');
                  setMargin(v.margin || 18);
                }}
              >
                Restore draft
              </button>
              {['pdf', 'tex', 'zip'].map((fmt) => (
                <a key={fmt} href={'/api/launchpad/resume/' + v.id + '/' + fmt} download>
                  {fmt.toUpperCase()}
                </a>
              ))}
              <button onClick={() => showPdf(pdf === v.id ? null : v.id)}>PDF preview</button>
              {pdf === v.id && (
                <iframe title={'PDF ' + v.id} src={'/api/launchpad/resume/' + v.id + '/pdf?inline=true'} />
              )}
            </article>
          ))}
        </Panel>
      </div>
    </>
  );
}

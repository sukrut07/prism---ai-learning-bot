import React, { useState } from 'react';
import { api } from '../../workspace/api';
import { ResumeCode } from '../../workspace/ResumeQR';
import { date, hours, toggle } from './launchModel';
import { labels, Fields, Pick, Panel } from './Controls';

const prefs = [
  'name',
  'bio',
  'education',
  'experience',
  'certifications',
  'achievements',
  'github',
  'linkedin',
  'contact',
  'hours',
];

export default function Portfolio({ model, save, send, run, refresh }) {
  const [draft, set] = useState(model.profile);
  const [audience, pick] = useState({ fields: [], projects: [], skills: [], resume: '', expires: 0 });
  const [previewId, setPreviewId] = useState('');
  const [html, render] = useState('');
  const [mobile, narrow] = useState(false);
  const [approved, accept] = useState(false);
  const url = model.share && (model.origin || location.origin) + '/api/launchpad/verify/' + model.share.token;
  const patch = (value) => {
    pick({ ...audience, ...value });
    render('');
    accept(false);
  };
  const box = (group, id, label) => (
    <label key={id}>
      <input
        type="checkbox"
        checked={audience[group].includes(id)}
        onChange={() => patch({ [group]: toggle(audience[group], id) })}
      />
      {label}
    </label>
  );
  return (
    <>
      <Panel title="Private profile">
        <Fields keys={[...prefs.slice(0, -1), 'responsibility', 'coursework']} value={draft} onChange={set} />
        <Pick
          title="Portfolio theme"
          value={draft.theme}
          options={['Minimal Professional', 'Developer Dark', 'Academic Research']}
          set={(theme) => set({ ...draft, theme })}
        />
        <Fields keys={['color']} value={draft} onChange={set} />
        <button onClick={() => save(draft, () => patch({}))}>Save private profile</button>
      </Panel>
      <Panel title="Sharing permissions">
        {url && (
          <>
            <a href={url} target="_blank" rel="noreferrer">
              Open recruiter page ↗
            </a>
            <ResumeCode url={url} />
            <p>{model.share.expires ? 'Expires ' + date(model.share.expires) : 'No expiry'}</p>
            <button
              onClick={() =>
                run(async () => {
                  await api('/launchpad/publish', 'DELETE');
                  await refresh();
                  patch({});
                })
              }
            >
              Revoke access
            </button>
          </>
        )}
        <p>
          Start with a blank selection. Only saved fields are included. Publishing replaces the entire public
          snapshot for anyone with this link.
        </p>
        {prefs.map((k) => box('fields', k, labels[k] || k))}
        <h3>Assessment evidence</h3>
        {model.data.skills
          .filter(
            (r) => model.bank.includes(r.name) && (r.checks || r.labs.length || r.parts.practical != null),
          )
          .map((r) => box('skills', r.name, r.name + ' · checks and labs'))}
        <h3>Featured projects</h3>
        {model.profile.projects.map((q, i) =>
          box('projects', i, q.title + ' · links, stack, description, contribution and defense'),
        )}
        <label>
          Full downloadable résumé
          <select value={audience.resume} onChange={(e) => patch({ resume: e.target.value })}>
            <option value="">Hidden</option>
            {model.versions.map((v, i) => (
              <option value={v.id} key={v.id}>
                {v.style} · {date(v.time)} · #{model.versions.length - i} · {v.renderer || 'Text PDF'}
              </option>
            ))}
          </select>
        </label>
        {audience.resume && (
          <a href={'/api/launchpad/resume/' + audience.resume + '/pdf'}>
            Check full PDF including contact details
          </a>
        )}
        <label>
          Days before expiry (0 for no expiry)
          <input
            type="number"
            min="0"
            max="365"
            value={audience.expires}
            onChange={(e) => patch({ expires: Number(e.target.value) })}
          />
        </label>
        <button
          onClick={() =>
            run(async () => {
              const r = await fetch('/api/launchpad/preview', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...audience, revision: model.revision }),
              });
              if (!r.ok) throw Error('Refresh and check your selections.');
              setPreviewId(r.headers.get('X-Preview-ID'));
              render(await r.text());
              accept(false);
            })
          }
        >
          Preview portfolio
        </button>
        {html && (
          <>
            <button onClick={() => narrow(!mobile)}>{mobile ? 'Desktop' : 'Mobile'} preview</button>
            <iframe
              title="Portfolio preview"
              sandbox=""
              srcDoc={html}
              style={{ maxWidth: mobile ? 360 : '100%' }}
            />
            <label>
              <input type="checkbox" checked={approved} onChange={() => accept(!approved)} />I approve this
              snapshot and any selected PDF for public access
            </label>
            <button
              className="action"
              disabled={!approved || model.demo}
              onClick={() =>
                send('/publish', { ...audience, approved, preview_id: previewId }, () => patch({}))
              }
            >
              Publish portfolio
            </button>
          </>
        )}
      </Panel>
    </>
  );
}

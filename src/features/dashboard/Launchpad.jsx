import RoadmapEditor from './RoadmapEditor';
import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { ArrowUpRight, Target } from 'lucide-react';
import { api } from '../../workspace/api';
import { ResumeCode } from '../../workspace/ResumeQR';
import { summary, makeDraft, toggle } from './launchModel';
import './launchpad.css';

const tabs = [
  'Overview',
  'Skill Passport',
  'Assessments',
  'Learning Experience',
  'Project Showcase',
  'Resume Builder',
  'My Portfolio',
  'Placement Preparation',
];
const levels = ['Foundation', 'Intermediate', 'Advanced'];
const date = (t) => (t ? new Date(t * 1000).toISOString().slice(0, 10) : '—');
const hours = (t) => (t / 3600).toFixed(2) + ' h';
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
const labels = {
  name: 'Display name',
  bio: 'Biography',
  repo: 'GitHub repository URL',
  live: 'Deployment URL',
  team: 'Team size',
  stack: 'Technology stack',
  job: 'Job description',
  required: 'Required skills, comma separated',
  custom: 'Custom role',
  date: 'Interview date and time',
  contact: 'Contact details',
};
function Fields({ keys, value, onChange }) {
  return keys.map((k) => {
    const Tag = [
      'bio',
      'education',
      'experience',
      'coursework',
      'responsibility',
      'achievements',
      'certifications',
      'description',
      'problem',
      'contribution',
      'architecture',
      'features',
      'challenges',
      'outcomes',
      'job',
    ].includes(k)
      ? 'textarea'
      : 'input';
    return (
      <label key={k}>
        {labels[k] || k[0].toUpperCase() + k.slice(1)}
        <Tag
          value={value[k] ?? ''}
          type={k === 'team' ? 'number' : k === 'date' ? 'datetime-local' : k === 'color' ? 'color' : 'text'}
          onChange={(e) => onChange({ ...value, [k]: e.target.value })}
        />
      </label>
    );
  });
}
function Pick({ title, value, options, set }) {
  return (
    <label>
      {title}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {options.map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
    </label>
  );
}
function Panel({ title, children, wide = false }) {
  return (
    <section className={'desk-panel ' + (wide ? 'lp-wide' : '')}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
function Overview({ model, go }) {
  const { data, report, profile: p, versions } = model;
  const rows = data.skills.slice(0, 6);
  return (
    <>
      <section className="lp-hero lp-wide">
        <div>
          <small>PRISM / CAMPUS HIRING</small>
          <h2>{p.custom && p.role === 'Custom role' ? p.custom : p.role}</h2>
          <p>
            {report.required.length - report.gaps.length} of {report.required.length} target skills have
            assessment evidence. Educational preparation only.
          </p>
          <button onClick={() => go(2)}>
            Test My Skills <ArrowUpRight size={16} />
          </button>
        </div>
        <div className="lp-numbers">
          {[
            [data.labs, 'Labs passed'],
            [hours(data.seconds), 'Logged study'],
            [data.assessments, 'Checks'],
            [data.active.length, 'Active days'],
          ].map(([v, l]) => (
            <div key={l}>
              <strong>{v}</strong>
              {l}
            </div>
          ))}
        </div>
      </section>
      <Panel title="Skill Passport">
        {rows.length >= 3 ? (
          <ResponsiveContainer width="100%" height={240}>
            <RadarChart data={rows} outerRadius="64%">
              <PolarGrid />
              <PolarAngleAxis
                dataKey="name"
                tickFormatter={(s) => s.slice(0, 10)}
                tick={{ fill: 'currentColor', fontSize: 11 }}
              />
              <PolarRadiusAxis domain={[0, 100]} tick={false} />
              <Radar
                dataKey="score"
                stroke="#8973ed"
                fill="#8973ed"
                fillOpacity={0.5}
                isAnimationActive={false}
              />
            </RadarChart>
          </ResponsiveContainer>
        ) : (
          <p>Assess three subjects to reveal your radar.</p>
        )}
        {rows.map((r) => (
          <p key={r.name}>
            {r.name} · {r.status} · {r.score}/100
          </p>
        ))}
        <button onClick={() => go(1)}>View Skill Passport</button>
      </Panel>
      <Panel title="Next steps">
        {p.applications
          .filter((a) => a.date && new Date(a.date) > new Date())
          .map((a, i) => (
            <p key={i}>
              Interview · {a.company} · {a.date.replace('T', ' ')}
            </p>
          ))}
        <p>
          {report.gaps.length
            ? 'Start with ' + report.gaps.join(', ')
            : 'Revisit a recent skill after 24 hours.'}
        </p>
        {data.skills
          .filter((r) => r.status === 'Needs reassessment')
          .map((r) => (
            <p key={r.name}>Reassess {r.name}</p>
          ))}
        <button onClick={() => go(7)}>Prepare for Placement</button>
        <h3>Project showcase</h3>
        <p>
          {p.projects.map((q) => q.title).join(', ') ||
            'Add your first project to document your contribution.'}
        </p>
        <button onClick={() => go(4)}>Defend My Project</button>
      </Panel>
      <Panel title="Latest résumé">
        <p>
          {versions[0]?.name} {versions[0]?.style || 'No private versions yet.'}
        </p>
        <p>{versions[0]?.sections[0]?.text}</p>
        <button onClick={() => go(5)}>Generate Resume</button>
      </Panel>
      <Panel title="Portfolio">
        <p>
          {p.name} · {p.theme}
        </p>
        <p>{p.bio || 'Choose what recruiters can see.'}</p>
        <button onClick={() => go(6)}>Build Portfolio</button>
      </Panel>
    </>
  );
}

function Passport({ model, test }) {
  return (
    <>
      <Panel wide title="Evidence coverage">
        <p>
          {Object.entries(model.weights)
            .map(([k, v]) => k + ' ' + v + '%')
            .join(' · ')}
          . Missing categories earn zero. Hours and self-reported work never raise a score. Repeat attempts
          replace earlier results on the same item.
        </p>
        {!model.data.skills.length && <p>Your first lesson or skill check will appear here.</p>}
      </Panel>
      {model.data.skills.map((r) => (
        <Panel key={r.name} title={r.name}>
          <b>
            {r.status} · {r.score}/100
          </b>
          <progress max="100" value={r.score} />
          <p>
            {r.category} · {r.coverage}% coverage{' '}
            {r.coverage < 100 ? '· Insufficient evidence for a complete score' : ''}
          </p>
          {Object.entries(r.parts).map(([k, v]) => (
            <span key={k}>
              {k} {v}% ·{' '}
            </span>
          ))}
          <p>
            First activity {date(r.first)} · Last practice {date(r.last)} · Last check {date(r.assessed)}
          </p>
          <p>
            {hours(r.seconds)} · {r.lessons} lessons · {r.assessments.length} checks · {r.labs.length} labs
          </p>
          <p>
            {r.needs.length ? r.needs.join(' + ') + ' → ' : ''}
            {r.name} · {r.next}
          </p>
          <details>
            <summary>Evidence and retention</summary>
            {[...r.evidence, ...r.projects].map((v, i) => (
              <p key={i}>{v}</p>
            ))}
            {r.assessments.map((e, i) => (
              <p key={i}>
                {date(e.time)} · {e.method} · {e.correct ? 'Passed' : 'Review'}
              </p>
            ))}
            {r.retention.map((e, i) => (
              <p key={i}>
                Delayed check · {date(e.time)} · {e.correct ? 'Retained' : 'Review'}
              </p>
            ))}
          </details>
          {model.bank.includes(r.name) && <button onClick={() => test(r.name)}>Test {r.name}</button>}
        </Panel>
      ))}
    </>
  );
}

function Assess({ model, skill, setSkill, run, send, visit, open }) {
  const [task, set] = useState(null);
  const [selected, select] = useState([]);
  const [feedback, tell] = useState('');
  return (
    <>
      <Panel title="Test My Skills">
        <Pick
          title="Assessment skill"
          value={skill}
          options={model.bank}
          set={(k) => {
            setSkill(k);
            set(null);
            tell('');
          }}
        />
        {task ? (
          <>
            <h3>
              {task.applied ? 'Applied scenario' : levels[task.level]} · {task.question}
            </h3>
            {task.applied ? (
              <>
                {task.options.map((option, i) => (
                  <label key={i}>
                    <input
                      type="checkbox"
                      checked={selected.includes(i)}
                      onChange={() => select(toggle(selected, i))}
                    />
                    {option}
                  </label>
                ))}
                <button
                  disabled={!selected.length}
                  onClick={() =>
                    send('/submit', { id: task.id, selected }, (result) => {
                      tell((result.correct ? 'Passed. ' : 'Review. ') + result.feedback);
                      set(null);
                    })
                  }
                >
                  Submit selections
                </button>
              </>
            ) : (
              task.options.map((option, i) => (
                <button
                  key={i}
                  onClick={() =>
                    send('/submit', { id: task.id, choice: i }, (result) => {
                      tell((result.correct ? 'Passed. ' : 'Review. ') + result.feedback);
                      set(null);
                    })
                  }
                >
                  {option}
                </button>
              ))
            )}
          </>
        ) : (
          <button
            className="action"
            onClick={() =>
              send('/assessment', { skill }, (q) => {
                set(q);
                tell('');
              })
            }
          >
            Start assessment
          </button>
        )}
        {!task && (
          <button
            onClick={() =>
              send('/assessment', { skill, applied: true }, (q) => {
                select([]);
                set(q);
                tell('');
              })
            }
          >
            Multiple-select scenario
          </button>
        )}
        <p role="status">{feedback}</p>
        <p>Three levels · server graded · unproctored. Revisit after 24 hours for retention evidence.</p>
        {model.readings.includes(skill) && (
          <button
            onClick={() => run(async () => open((await api('/pathway/academy/' + skill, 'POST')).book))}
          >
            Study {skill} lesson
          </button>
        )}
      </Panel>
      <Panel title="Applied practice">
        <p>Exercise scores require a configured isolated runner.</p>
        <button onClick={() => visit('lab')}>Open CodeLab</button>
        <button onClick={() => visit('interview')}>Technical interview</button>
        <button onClick={() => visit('forge')}>Practical assignment</button>
        <button onClick={() => visit('skills')}>Skill dependency map</button>
      </Panel>
    </>
  );
}

function Experience({ model }) {
  const d = model.data;
  const [month, choose] = useState(new Date().toISOString().slice(0, 7));
  const days = month ? new Date(...month.split('-').map(Number), 0).getDate() : 0;
  return (
    <>
      <Panel title="Independent learning">
        <p>{summary(d) || 'No recorded study yet.'}</p>
        <p>
          {d.sessions} focus sessions · {hours(d.coding)} tracked coding · {d.active.length} active days ·{' '}
          {d.reviews.length} review records · {d.completedProjects} projects marked complete
        </p>
        <p>
          Student-recorded focus intervals in UTC. Overlaps count once. CodeLab intervals are foreground
          estimates. Legacy focus logs have no activity source.
        </p>
        {d.skills.map((r) => (
          <p key={r.name}>
            {r.name} · {hours(r.seconds)} · {r.lessons} lessons
          </p>
        ))}
        <details>
          <summary>Revision history</summary>
          {d.reviews.map((r, i) => (
            <p key={i}>
              {date(r.time)} · {r.name}
            </p>
          ))}
        </details>
      </Panel>
      <Panel title="Activity calendar">
        <label>
          Month
          <input type="month" value={month} onChange={(e) => choose(e.target.value)} />
        </label>
        <div className="lp-days">
          {Array.from({ length: days }, (_, i) => {
            const key = month + '-' + String(i + 1).padStart(2, '0');
            return (
              <span
                title={key + ' · ' + hours(d.days[key] || 0)}
                data-active={d.active.includes(key)}
                key={key}
              >
                {i + 1}
              </span>
            );
          })}
        </div>
        <h3>Weekly focus</h3>
        {[3, 2, 1, 0].map((w) => {
          const end = Math.floor(Date.now() / 86400000) - 7 * w;
          const total = Array.from({ length: 7 }, (_, i) => d.days[date((end - i) * 86400)] || 0).reduce(
            (a, b) => a + b,
            0,
          );
          return (
            <p key={w}>
              Through {date(end * 86400)} · {hours(total)}
            </p>
          );
        })}
      </Panel>
    </>
  );
}

function Coach({ index = -1, model, run }) {
  const [provider, setProvider] = useState('offline');
  const [result, set] = useState(null);
  const [response, write] = useState('');
  const [challenge, flag] = useState(false);
  const project = index >= 0;
  return (
    <details>
      <summary>{project ? 'Practice a project defense' : 'Résumé coaching'}</summary>
      <Pick
        title="Feedback method"
        options={['offline', 'ollama', 'groq']}
        value={provider}
        set={setProvider}
      />
      <p>
        {provider === 'groq'
          ? 'Sends the saved project and response or job description, skill names and project titles to Groq.'
          : 'Local feedback stays on this server.'}{' '}
        Formative only. No proficiency credit.
      </p>
      {result && (
        <>
          <b>{result.source}</b>
          <p>{result.advice}</p>
          {project && (
            <label>
              Explain the decision, test and measured outcome
              <textarea value={response} onChange={(e) => write(e.target.value)} />
            </label>
          )}
          <button onClick={() => flag(true)}>Challenge feedback</button>
          {challenge && (
            <p>
              Feedback excluded from evidence. Compare the response to your decision rationale, test and
              measured result. Edit and request another review.
            </p>
          )}
        </>
      )}
      <button
        onClick={() =>
          run(async () => {
            set(
              await api('/launchpad/coach', 'POST', {
                revision: model.revision,
                project: index,
                provider,
                response,
                prompt: result?.advice.slice(0, 180) || '',
              }),
            );
            flag(false);
          })
        }
      >
        {project ? (result ? 'Review and follow up' : 'Ask a defense question') : 'Review job fit'}
      </button>
    </details>
  );
}

function Projects({ model, save, run, visit }) {
  const p = model.profile;
  const [draft, set] = useState({ category: 'Personal', team: 1 });
  const [index, edit] = useState(-1);
  const reset = () => {
    set({ category: 'Personal', team: 1 });
    edit(-1);
  };
  return (
    <>
      <Panel title={index < 0 ? 'Add project' : 'Edit project'}>
        <Pick
          title="Project type"
          value={draft.category}
          options={['Personal', 'Academic', 'Research', 'Hackathon', 'ProjectForge']}
          set={(category) => set({ ...draft, category })}
        />
        <Fields
          keys={['title', 'repo', 'live', 'description', 'stack', 'contribution']}
          value={draft}
          onChange={set}
        />
        <label>
          <input
            type="checkbox"
            checked={!!draft.completed}
            onChange={() => set({ ...draft, completed: !draft.completed })}
          />
          Project complete (self-reported)
        </label>
        <details>
          <summary>Problem, design and outcomes</summary>
          <Fields
            keys={['problem', 'team', 'duration', 'architecture', 'features', 'challenges', 'outcomes']}
            value={draft}
            onChange={set}
          />
        </details>
        <button
          className="action"
          onClick={() =>
            save(
              {
                ...p,
                projects:
                  index < 0 ? [...p.projects, draft] : p.projects.map((q, i) => (i === index ? draft : q)),
              },
              reset,
            )
          }
        >
          Save project
        </button>
        {index >= 0 && <button onClick={reset}>Cancel edit</button>}
      </Panel>
      <Panel title="ProjectForge">
        <button onClick={() => visit('forge')}>Open ProjectForge</button>
        {model.forge && (
          <>
            <p>
              {model.forge.title} · {model.forge.done.length}/{model.forge.milestones.length} milestones
            </p>
            <button
              onClick={() => {
                edit(-1);
                set({
                  category: 'ProjectForge',
                  team: 1,
                  title: model.forge.title,
                  stack: model.forge.skill,
                  architecture: model.forge.components.join(', '),
                });
              }}
            >
              Import plan
            </button>
          </>
        )}
        <p>
          Repository checks measure file and import recall at one revision. Contributions are self-declared.
        </p>
      </Panel>
      {p.projects.map((q, i) => {
        const defense = model.defenses[q.repo.replace('https://github.com/', '').toLowerCase()];
        return (
          <Panel title={q.title} key={i + q.title}>
            <p>
              {q.stack} · {q.category}
            </p>
            <p>{q.description}</p>
            <p>{q.contribution}</p>
            {defense && (
              <p>
                {defense.score}% · {date(defense.time)} · {defense.rubric} · {defense.sha}
              </p>
            )}
            {q.repo && (
              <button
                onClick={() =>
                  run(async () => {
                    await api('/pathway/review', 'POST', { revision: model.revision, repo: q.repo });
                    visit('intelligence');
                  })
                }
              >
                Defend My Project
              </button>
            )}
            <button
              onClick={() => {
                edit(i);
                set(q);
              }}
            >
              Edit
            </button>
            <button onClick={() => save({ ...p, projects: p.projects.filter((_, j) => i !== j) }, reset)}>
              Remove from draft
            </button>
            <Coach {...{ model, run }} index={i} />
          </Panel>
        );
      })}
    </>
  );
}

function Resume({ model, send, run }) {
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

function Portfolio({ model, save, send, run, refresh }) {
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

function Placement({ model, save, test, visit, go, open, run }) {
  const [p, set] = useState(() => {
    const role = new URLSearchParams(location.search).get('role');
    return model.roles.includes(role) ? { ...model.profile, role } : model.profile;
  });
  const [application, edit] = useState({ stage: 'Planned' });
  const report = model.report;
  const tasks = [
    'Aptitude and reasoning',
    'Technical assessment',
    'Mock technical interview',
    'HR introduction and teamwork example',
    'Project defense',
    'Résumé review',
  ];
  const update = (patch) => {
    const next = { ...p, ...patch };
    save(next, () => set(next));
  };
  return (
    <>
      <Panel title="Placement goals">
        <Fields keys={['company']} value={p} onChange={set} />
        <Pick title="Target role" options={model.roles} value={p.role} set={(role) => set({ ...p, role })} />
        {p.role === 'Custom role' && <Fields keys={['custom', 'required']} value={p} onChange={set} />}
        <Fields keys={['job']} value={p} onChange={set} />
        <RoadmapEditor {...{ model, p, set, save, open, run }} />
      </Panel>
      <Panel title="Preparation report">
        <h3>
          {model.profile.company} ·{' '}
          {model.profile.role === 'Custom role' ? model.profile.custom : model.profile.role}
        </h3>
        <p>Required · {report.required.join(', ') || 'Add skills or a job description.'}</p>
        <p>Evidence recorded · {report.demonstrated.join(', ') || 'None yet'}</p>
        <button onClick={() => window.print()}>Print preparation report</button>
        <h3>Saved roadmap</h3>
        <ol>
          {model.profile.steps?.map((s, i) => (
            <li key={i}>
              {s} · {model.profile.minutes} min
            </li>
          ))}
        </ol>
        <h3>Suggested practice</h3>
        {report.gaps.map((name, i) => (
          <div key={name}>
            <p>
              {i + 1}. {name} · Review the fundamentals, build a small example, then explain an edge case.
            </p>
            {model.bank.includes(name) ? (
              <button onClick={() => test(name)}>Assess {name}</button>
            ) : (
              <button onClick={() => visit('start')}>Plan {name} lessons</button>
            )}
          </div>
        ))}
        <p>
          Project brief · Build a prototype using{' '}
          {report.gaps.slice(0, 2).join(' and ') || 'your strongest skills'} for a problem in{' '}
          {model.profile.company || 'your target organization'}. Document a test and a trade-off.
        </p>
        <button onClick={() => visit('forge')}>Open ProjectForge</button>
        <button onClick={() => go(5)}>Review résumé</button>
      </Panel>
      <Panel title="Interview checklist">
        {tasks.map((t) => (
          <label key={t}>
            <input
              type="checkbox"
              checked={p.checklist.includes(t)}
              onChange={() => update({ checklist: toggle(p.checklist, t) })}
            />
            {t}
          </label>
        ))}
        <button onClick={() => test('Aptitude')}>Practice aptitude</button>
        <button onClick={() => visit('interview')}>Mock interview</button>
        <p>
          HR practice · Why this role at {p.company || 'your target company'}? Describe a disagreement, your
          response and the outcome.
        </p>
      </Panel>
      <Panel title="Applications and interviews">
        <Fields keys={['company', 'role', 'date']} value={application} onChange={edit} />
        <Pick
          title="Stage"
          options={['Planned', 'Applied', 'Interview', 'Offer', 'Closed']}
          value={application.stage}
          set={(stage) => edit({ ...application, stage })}
        />
        <button onClick={() => update({ applications: [...p.applications, application] })}>
          Add application
        </button>
        {p.applications.map((a, i) => (
          <article key={i}>
            <p>
              {a.company} · {a.role} · {a.date?.replace('T', ' ')}
            </p>
            <Pick
              title="Application status"
              options={['Planned', 'Applied', 'Interview', 'Offer', 'Closed']}
              value={a.stage}
              set={(stage) =>
                update({ applications: p.applications.map((v, j) => (j === i ? { ...a, stage } : v)) })
              }
            />
            <button onClick={() => update({ applications: p.applications.filter((_, j) => j !== i) })}>
              Remove application
            </button>
          </article>
        ))}
      </Panel>
    </>
  );
}

const panels = [Overview, Passport, Assess, Experience, Projects, Resume, Portfolio, Placement];
export default function Launchpad({ username, visit, open }) {
  const client = useQueryClient();
  const [tab, go] = useState(() => (new URLSearchParams(location.search).get('tab') === 'plan' ? 7 : 0));
  const [skill, setSkill] = useState('');
  const [busy, lock] = useState(false);
  const [status, notify] = useState('');
  const [error, fail] = useState('');
  const query = useQuery({
    queryKey: ['launchpad', username],
    queryFn: () => api('/launchpad'),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
  const model = query.data;
  if (!model)
    return query.isError ? (
      <p role="alert">
        {query.error.message} <button onClick={() => query.refetch()}>Retry</button>
      </p>
    ) : (
      <p className="desk-panel" role="status">
        Gathering learning evidence…
      </p>
    );
  async function run(action) {
    lock(true);
    fail('');
    notify('');
    try {
      await action();
    } catch (e) {
      fail(e.message);
    } finally {
      lock(false);
    }
  }
  async function refresh() {
    await query.refetch({ throwOnError: true });
    await client.invalidateQueries({ queryKey: ['pathway', username] });
  }
  function send(path, body, done, method = 'POST') {
    return run(async () => {
      const result = await api('/launchpad' + path, method, { ...body, revision: model.revision });
      await refresh();
      done?.(result);
      notify(result.message || (path === '/publish' ? 'Published. Review your recruiter link.' : ''));
    });
  }
  const save = (profile, done) => send('/profile', { profile }, done, 'PUT');
  const test = (name) => {
    setSkill(name);
    go(2);
  };
  const View = panels[tab];
  return (
    <section className="lp" aria-label="Campus hiring and career acceleration">
      {model.demo && <b>Demo profile · simulated activity · publishing disabled</b>}
      <nav aria-label="Launchpad sections">
        {tabs.map((t, i) => (
          <button
            key={t}
            aria-current={i === tab ? 'page' : undefined}
            disabled={busy}
            onClick={() => {
              notify('');
              fail('');
              go(i);
            }}
          >
            {i === 0 && <Target size={15} />}
            {t}
          </button>
        ))}
      </nav>
      {error && (
        <div role="alert">
          {error} <button onClick={() => location.reload()}>Reload saved data</button>
        </div>
      )}
      <div role="status">{busy ? 'Working…' : status}</div>
      <fieldset disabled={busy} className="lp-grid">
        <View
          {...{
            model,
            go,
            test,
            skill: skill || model.report.next,
            setSkill,
            send,
            run,
            save,
            visit,
            open,
            refresh,
          }}
        />
      </fieldset>
    </section>
  );
}

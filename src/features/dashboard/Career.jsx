import CodingTime from '../launchpad/CodingTime';
import { EvidenceBars } from './Insights';
import { ResumeScanner, ResumeCode } from '../../workspace/ResumeQR';
import React, { lazy, Suspense, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../workspace/api';
import { loadCareer, recommend, labGuides } from './skills';
import Tutor from './Tutor';
import { SkillMap } from './SkillMap';
import { Interview, Forge, CreateStudio } from './Studios';
import Intelligence from './Intelligence';
import './career.css';

const Editor = lazy(() => import('../../workspace/CodeEditor'));
const tabs = ['tutor', 'lab', 'interview', 'passport', 'career', 'intelligence', 'forge', 'generate'];

export default function Career({ username, open, demo, view, visit }) {
  const client = useQueryClient();
  const [feedback, setFeedback] = useState('');
  const pathway = useQuery({
    queryKey: ['pathway', username],
    queryFn: () => api('/pathway'),
    enabled: view === 'skills' || tabs.includes(view),
    staleTime: 0,
  });
  const plan = pathway.data;
  function act(action, payload) {
    setFeedback('');
    run(async () => {
      const result = await api('/pathway/' + action, 'POST', {
        revision: plan.revision,
        ...payload,
      });
      await pathway.refetch();
      if (action === 'schedule') {
        await client.invalidateQueries({ queryKey: ['dashboard'] });
        await refetch();
      }
      const message = result.feedback
        ? (result.correct ? 'Correct. ' : 'Review. ') + result.feedback
        : result.message;
      if (['answer', 'role', 'schedule'].includes(action)) setFeedback(message);
      if (action !== 'answer') report(message);
    });
  }
  function coach(text, mode = 'Socratic') {
    ask(text);
    setChat({ ...chat, mode, messages: [], scope: 'general' });
    change(0);
  }
  function practice(name) {
    setTrack(name === 'Python' ? 'python' : 'computer-science');
    select(plan.nodes[name].retry[0] || '');
    setLanguage('Python');
    change(1);
  }
  function academy(name) {
    if (name === 'DSA' || name === 'ML') demo(name === 'ML' ? 'ml' : 'graphs');
    else run(async () => open((await api('/pathway/academy/' + name, 'POST')).book, 'learn'));
  }

  const tab = tabs.includes(view) ? tabs.indexOf(view) : null;
  const [track, setTrack] = useState('python');
  const [selected, select] = useState('');
  const [language, setLanguage] = useState('Python');
  const [drafts, setDrafts] = useState({});
  const [chat, setChat] = useState({
    mode: 'Answer',
    scope: 'general',
    marks: 5,
    diagram: 'flowchart',
    messages: [],
  });
  const [question, ask] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({});
  const status = notice.view === view ? notice.message : '';
  function report(message) {
    setNotice({ view, message });
  }
  const { data, error, refetch } = useQuery({
    queryKey: ['career', username],
    queryFn: loadCareer,
    enabled: tab !== null,
  });
  const path = data?.lessons.filter((s) => s.track === track) ?? [];
  const next = recommend(path);
  const skill = path.find((s) => s.id === selected) ?? next ?? path[0];
  const key = skill?.id + language;
  const code =
    drafts[key] ?? (language === 'Python' ? 'import sys\nlines = sys.stdin.read().splitlines()\n' : '');
  const link = data?.token && (data.resumeOrigin || location.origin) + '/api/career/verify/' + data.token;

  function change(index) {
    visit(tabs[index]);
    report('');
  }

  async function run(action) {
    report('');
    setBusy(true);
    try {
      await action();
    } catch (e) {
      if (e.status === 409) await pathway.refetch();
      report(e.message);
    } finally {
      setBusy(false);
    }
  }

  function submit() {
    run(async () => {
      select(skill.id);
      const result = await api('/career/grade/' + skill.id, 'POST', {
        language,
        code,
      });
      await Promise.all([refetch(), pathway.refetch()]);
      report(
        result.passed +
          '/' +
          result.total +
          ' private checks passed. ' +
          (result.passed === result.total
            ? 'Added to your learning résumé.'
            : 'Review the example and try an edge case.'),
      );
    });
  }

  function share(enabled) {
    run(async () => {
      await api('/career/share?enabled=' + enabled, 'POST');
      await refetch();
    });
  }

  if (tab === null && view !== 'skills') return null;
  return (
    <>
      {view === 'skills' && !plan && !pathway.error && <p>Loading pathway…</p>}
      {view === 'skills' && plan && (
        <SkillMap
          {...{ plan, busy, act, feedback, practice, visit }}
          learn={academy}
          tutor={(name) =>
            coach('Teach me ' + name + ' through this question: ' + plan.nodes[name].item.question)
          }
        />
      )}
      {pathway.error && (
        <p role="alert">
          {pathway.error.message} <button onClick={() => pathway.refetch()}>Reload pathway</button>
        </p>
      )}
      {tab === null && status && <p role="status">{status}</p>}
      {tab !== null && (
        <section className="career desk-panel" aria-label="Learning copilot">
          {error ? (
            <p role="alert">
              {error.message} <button onClick={() => refetch()}>Retry</button>
            </p>
          ) : !data ? (
            <p>Loading copilot…</p>
          ) : (
            <div className="career-body">
              {plan && tab === 4 && <Interview {...{ plan, busy, act, coach }} />}
              {plan && tab === 5 && <Intelligence {...{ plan, busy, act }} />}
              {plan && tab === 6 && <Forge {...{ plan, busy, act }} />}
              {plan && tab === 7 && <CreateStudio {...{ plan, busy, data, run, open }} />}
              {tab === 0 && (
                <Tutor
                  {...{
                    chat,
                    setChat,
                    question,
                    ask,
                    run,
                    busy,
                    data,
                    track,
                    report,
                  }}
                />
              )}
              {(tab === 1 || tab === 2) && (
                <div className="career-path">
                  <aside>
                    <select
                      aria-label="Roadmap"
                      value={track}
                      disabled={busy}
                      onChange={(e) => {
                        setTrack(e.target.value);
                        select('');
                        setLanguage('Python');
                        report('');
                      }}
                    >
                      {Object.entries(data.tracks).map(([id, name]) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </select>
                    <a href={'https://roadmap.sh/' + track} target="_blank" rel="noreferrer">
                      Full roadmap.sh guide ↗
                    </a>
                    <p>
                      {path.filter((s) => s.verified).length}/{path.length} PRISM labs verified
                    </p>
                    {tab===1&&<CodingTime {...{username,track}}/>}
                    {path.map((s) => (
                      <button
                        key={s.id}
                        disabled={busy}
                        aria-pressed={skill.id === s.id}
                        onClick={() => {
                          select(s.id);
                          report('');
                        }}
                      >
                        {s.verified ? '✓ ' : ''}
                        {s.name}
                      </button>
                    ))}
                    {next ? (
                      <button
                        className="secondary"
                        disabled={busy}
                        onClick={() => {
                          select(next.id);
                          change(next.attempts >= 2 ? 2 : 1);
                        }}
                      >
                        {next.attempts >= 2 ? 'Review interview' : next.attempts ? 'Retry' : 'Next lab'} ·{' '}
                        {next.name}
                      </button>
                    ) : (
                      <p>All labs passed. Try another track.</p>
                    )}
                  </aside>
                  <div>
                    <h2>{skill.name}</h2>
                    <p>
                      Level {path.indexOf(skill) + 1} / {path.length} ·{' '}
                      {['Foundation', 'Application', 'Transfer'][path.indexOf(skill)]}
                    </p>
                    {tab === 1 ? (
                      <>
                        <p>{skill.task}</p>
                        <pre>{skill.sample}</pre>
                        <details key={skill.id}>
                          <summary>Hint and complexity target</summary>
                          <p>{labGuides[skill.id]}</p>
                        </details>
                        {track !== 'python' && (
                          <select
                            aria-label="Lab language"
                            disabled={busy}
                            value={language}
                            onChange={(e) => {
                              setLanguage(e.target.value);
                              report('');
                            }}
                          >
                            {['Python', 'JavaScript', 'C++', 'Java'].map((l) => (
                              <option key={l}>{l}</option>
                            ))}
                          </select>
                        )}
                        <Suspense fallback={<p>Opening editor…</p>}>
                          <Editor
                            key={key}
                            language={language}
                            value={code}
                            onChange={(value) => setDrafts((old) => ({ ...old, [key]: value }))}
                          />
                        </Suspense>
                        <p>
                          {data.runner
                            ? 'Programs run in isolation. Drafts last until you leave the desk.'
                            : 'Grading requires CODE_RUNNER_URL on the server.'}{' '}
                          · {skill.attempts} attempts
                        </p>
                        <div className="actions">
                          <button
                            className="action"
                            disabled={busy || !data.runner || !code.trim()}
                            onClick={submit}
                          >
                            Run private checks
                          </button>
                          {language === 'Python' && (
                            <button
                              disabled={busy}
                              onClick={() =>
                                run(async () => {
                                  const result = await api('/pathway/debug', 'POST', { code });
                                  report(
                                    'Explicit loop depth ' +
                                      result.depth +
                                      ' · ' +
                                      result.functions +
                                      ' functions. ' +
                                      (result.findings.join(' · ') ||
                                        'No syntax or style findings. Loop depth alone cannot determine runtime complexity.'),
                                  );
                                })
                              }
                            >
                              Debug Python
                            </button>
                          )}
                          <button
                            disabled={busy}
                            onClick={() =>
                              coach(
                                'Give one hint and discuss time and space complexity without solving this exercise: ' +
                                  skill.task,
                                'Code',
                              )
                            }
                          >
                            AI hint & complexity
                          </button>
                          <button disabled={busy} onClick={() => change(2)}>
                            Practice interview
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p>{skill.question}</p>
                        <div className="actions">
                          {skill.options.map((option, i) => (
                            <button
                              key={option}
                              disabled={busy}
                              onClick={() =>
                                run(async () => {
                                  const result = await api(
                                    '/career/interview/' + skill.id + '?choice=' + i,
                                    'POST',
                                  );
                                  report((result.correct ? 'Correct. ' : 'Try again. ') + result.feedback);
                                })
                              }
                            >
                              {option}
                            </button>
                          ))}
                        </div>
                        <p>Practice only. Complete the lab to verify this skill.</p>
                        <div className="actions">
                          <button disabled={busy} onClick={() => change(1)}>
                            Open lab
                          </button>
                          <button
                            disabled={busy}
                            onClick={() => {
                              setChat({ ...chat, mode: 'Viva', messages: [] });
                              ask(
                                'Mock interview me on ' +
                                  skill.name +
                                  '. Ask one question at a time, then critique my reasoning.',
                              );
                              change(0);
                            }}
                          >
                            Prepare a Groq mock interview
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
              {tab === 3 && (
                <>
                  <h2>{data.name} · Learning résumé</h2>
                  <ResumeScanner />
                  {data.name.startsWith('Demo ') && (
                    <p>
                      Demo account · The public résumé labels simulated checks. Signing out expires this demo
                      link.
                    </p>
                  )}
                  {link && <ResumeCode url={link} />}
                  {plan && (
                    <label>
                      <input
                        type="checkbox"
                        checked={plan.published}
                        disabled={busy}
                        onChange={(e) => act('publish', { enabled: e.target.checked })}
                      />{' '}
                      Include earned Skill DNA scores and the current public repository name, tree ID and
                      defense result in my verification link
                    </label>
                  )}
                  {plan?.published && (
                    <label>
                      <input
                        type="checkbox"
                        checked={plan.experience}
                        disabled={busy}
                        onChange={(e) => act('publish', { enabled: true, experience: e.target.checked })}
                      />{' '}
                      Include practice gaps, unassessed topics, logged focus time, session and lesson totals
                      from active personal notebooks
                    </label>
                  )}
                  <p>
                    Skill DNA tracks private checks passed in each pathway. These unproctored results cannot
                    establish identity, authorship or professional certification.
                  </p>
                  {plan && <EvidenceBars nodes={plan.nodes} />}
                  <div className="career-scores">
                    {Object.entries(data.tracks).map(([id, name]) => {
                      const labs = data.lessons.filter((s) => s.track === id);
                      const count = labs.filter((s) => s.verified).length;
                      return (
                        <div key={id}>
                          <b>
                            {name} · {Math.round((count / labs.length) * 100)}%
                          </b>
                          <progress aria-label={name} value={count} max={labs.length} />
                          {labs.map((s) => (
                            <p key={s.id}>
                              {s.name} ·{' '}
                              {s.verified ? 'Passed ' + s.verified : s.attempts ? 'Practicing' : 'Unstarted'}
                            </p>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                  <p>
                    Anyone with the link can see your username, track totals and current and future passed
                    labs with dates.
                  </p>
                  <div className="actions">
                    {link && (
                      <>
                        <a target="_blank" rel="noreferrer" href={link}>
                          Preview / print résumé ↗
                        </a>
                        <input
                          readOnly
                          aria-label="Employer verification link"
                          value={link}
                          onFocus={(e) => e.target.select()}
                        />
                        <button
                          disabled={busy}
                          onClick={() =>
                            run(async () => {
                              await navigator.clipboard.writeText(link);
                              report('Link copied.');
                            })
                          }
                        >
                          Copy link
                        </button>
                      </>
                    )}
                    <button disabled={busy} onClick={() => share(!link)}>
                      {link ? 'Revoke link' : 'Create verification link'}
                    </button>
                  </div>
                </>
              )}
              <div role="status">{busy ? 'Working…' : status}</div>
            </div>
          )}
        </section>
      )}
    </>
  );
}

import { useSearchParams } from 'react-router-dom';
import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Target } from 'lucide-react';
import { api } from '../../workspace/api';
import Overview from './Overview';
import Passport from './Passport';
import Assess from './Assess';
import Experience from './Experience';
import Projects from './Projects';
import Resume from './Resume';
import Portfolio from './Portfolio';
import Placement from './Placement';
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

const routes = ['overview', 'passport', 'assess', 'experience', 'projects', 'resume', 'portfolio', 'plan'];
const panels = [Overview, Passport, Assess, Experience, Projects, Resume, Portfolio, Placement];
export default function Launchpad({ username, visit, open }) {
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const tab = Math.max(0, routes.indexOf(params.get('tab')));
  function go(index) {
    const next = new URLSearchParams(params);
    next.set('tab', routes[index]);
    setParams(next);
  }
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

import React from 'react';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { ArrowUpRight } from 'lucide-react';
import { date, hours } from './launchModel';
import { Panel } from './Controls';

export default function Overview({ model, go }) {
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

import React, { useState } from 'react';
import { date, hours, summary } from './launchModel';
import { Panel } from './Controls';

export default function Experience({ model }) {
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

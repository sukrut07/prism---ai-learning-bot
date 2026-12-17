import MagicBento from './MagicBento';
import { useSearchParams } from 'react-router-dom';
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../workspace/api';
import { series, label, duration } from './calendar';
import './insights.css';

function Sculpture() {
  return (
    <div className="study-art" aria-hidden="true">
      <svg viewBox="0 0 200 200">
        <g fill="none" stroke="#1d1631" strokeWidth="1.7">
          <ellipse cx="100" cy="108" rx="91" ry="43" transform="rotate(-28 100 108)" strokeDasharray="4 5" />
          <ellipse cx="100" cy="100" rx="90" ry="78" opacity=".28" />
          <path d="M146 12v30m-15-15h30M25 121v19m-10-10h20" />
          <circle cx="174" cy="144" r="9" fill="#ffbc76" />
          <circle cx="37" cy="51" r="6" fill="#dbff69" />
          <ellipse cx="100" cy="172" rx="49" ry="11" fill="#493a98" opacity=".35" stroke="none" />
        </g>
      </svg>
      <div className="art-orbit">
        {['#d7fc71', '#fffdf5', '#ffc37d'].map((color, i) => (
          <div className="art-slab" key={color} style={{ '--z': (i - 1) * 32 + 'px', '--tile': color }}>
            <span />
            <span />
            <span />
            <span />
            <b>{i === 2 ? '✦' : ''}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Insights({ account, activity, visit, children }) {
  const { data: plan } = useQuery({ queryKey: ['pathway', account.name], queryFn: () => api('/pathway') });
  const [index, select] = useState(6);
  const days = series(activity, 7),
    day = days[index];
  const max = Math.max(1, ...days.map((d) => d.actions));
  const total = days.reduce((sum, d) => sum + d.actions, 0);
  return (
    <MagicBento
      label="Study insights"
      columns={4}
      rowHeight={200}
      gap={12}
      radius={20}
      enableBorderGlow
      enableSpotlight
      spotlightRadius={300}
      clickEffect
      textAutoHide
      intro
    >
      <div className="next-step">
        <div>
          <div className="eyebrow">
            {account.name.startsWith('Demo ') ? 'DEMO · SAMPLE PROGRESS' : 'YOUR NEXT STEP'}
          </div>
          <h2>{plan ? plan.focus + ' practice' : 'Plan your learning'}</h2>
          <p>{plan?.reason || 'Choose a role and try a short skill check to see what to study next.'}</p>
          <button className="action" onClick={() => visit('skills')}>
            Open skill map ↗
          </button>
        </div>
        <Sculpture />
      </div>
      <div className="week-insight">
        <div className="week-heading">
          <strong>Last 7 days</strong>
          <span>
            {total} {total === 1 ? 'action' : 'actions'}
          </span>
        </div>
        <div className="week-bars">
          {days.map((d, i) => (
            <button
              key={d.day}
              type="button"
              aria-label={label(d.day) + ' · ' + d.actions + ' actions'}
              aria-pressed={i === index}
              onClick={() => select(i)}
              onFocus={() => select(i)}
              onMouseEnter={() => select(i)}
            >
              <span>
                <i style={{ height: (100 * d.actions) / max + '%', animationDelay: i * 45 + 'ms' }} />
              </span>
              {label(d.day, { weekday: 'short' })}
            </button>
          ))}
        </div>
        <div className="week-detail" aria-live="polite">
          {label(day.day)} · {day.actions} actions · {duration(day.seconds)} focus
        </div>
        <button className="text-button" onClick={() => visit('analytics')}>
          Explore activity ↗
        </button>
      </div>
      {children}
    </MagicBento>
  );
}

export function EvidenceBars({ nodes }) {
  const [params, setParams] = useSearchParams();
  function inspect(skill) {
    const next = new URLSearchParams(params);
    next.set('view', 'skills');
    next.set('skill', skill);
    setParams(next);
  }
  return (
    <section className="evidence-bars">
      <h3>Practice coverage</h3>
      <p>Select a row to practise that skill. A zero means no points are recorded yet.</p>
      {Object.entries(nodes).map(([skill, node]) => (
        <button
          key={skill}
          onClick={() => inspect(skill)}
          title={node.checks + ' checks · ' + node.labs.length + ' labs'}
        >
          <b>{skill}</b>
          <span>
            <i style={{ width: node.score + '%' }} />
          </span>
          {node.score}%
        </button>
      ))}
    </section>
  );
}

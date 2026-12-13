import React, { useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartColumn } from 'lucide-react';
import { duration, label } from './calendar';

const metrics = {
  actions: { label: 'Activity', unit: 'actions', color: '#baa4fb' },
  seconds: { label: 'Focus', unit: 'focus', color: '#88d7ef' },
  completed: { label: 'Tasks', unit: 'tasks done', color: '#bde954' },
};

function Breakdown({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="bar-tip">
      <b>{label(row.day)}</b>
      <span>{duration(row.seconds)} focus · {row.sessions} session{row.sessions !== 1 && 's'}</span>
      <span>{row.reviews} review{row.reviews !== 1 && 's'} · {row.attempts} attempt{row.attempts !== 1 && 's'}</span>
      <span>{row.completed} task{row.completed !== 1 && 's'} done</span>
    </div>
  );
}

export default function ActivityChart({ days, select }) {
  const [range, setRange] = useState(7);
  const [key, setKey] = useState('actions');
  const rows = days.slice(-range);
  const metric = metrics[key];
  const sum = values => values.reduce((n, row) => n + row[key], 0);
  const total = sum(rows);
  const delta = total - sum(days.slice(-range * 2, -range));
  const unit = key === 'actions' && total === 1 ? 'action' : key === 'completed' && total === 1 ? 'task done' : metric.unit;
  const value = n => key === 'seconds' ? duration(n) : n;
  const Chart = key === 'seconds' ? AreaChart : BarChart;
  const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const axis = key === 'seconds' ? 'minutes' : key;

  return (
    <section className="desk-panel activity-chart" aria-label="Productivity">
      <div className="meter-heading">
        <h2><ChartColumn size={22} /> Productivity</h2>
        <select aria-label="Chart period" value={range} onChange={e => setRange(+e.target.value)}>
          {[7, 14, 30].map(n => <option key={n} value={n}>{n} days</option>)}
        </select>
      </div>
      <div className="actions">
        {Object.entries(metrics).map(([id, m]) => (
          <button key={id} aria-pressed={key === id} onClick={() => setKey(id)}>{m.label}</button>
        ))}
      </div>
      <div className="chart-numbers" aria-live="polite">
        <b>{value(total)}</b> {unit}
        <small>{delta > 0 ? '+' : delta < 0 ? '−' : ''}{value(Math.abs(delta))} vs prior {range} days</small>
      </div>
      <div className="bar-area">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <Chart data={rows} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.2} strokeDasharray="4 4" />
            <XAxis onClick={tick => select(tick.value)} dataKey="day" tickFormatter={day => label(day, range === 7 ? { weekday: 'short' } : undefined)}
              tick={{ fill: 'currentColor', fontSize: 12 }} tickLine={false} axisLine={false} minTickGap={9} />
            <YAxis width={38} allowDecimals={false} domain={[0, max => Math.max(4, Math.ceil(max))]}
              tickFormatter={n => axis === 'minutes' ? n + 'm' : n} tick={{ fill: 'currentColor', fontSize: 11 }}
              axisLine={false} tickLine={false} />
            <Tooltip content={<Breakdown />} cursor={{ fill: 'currentColor', opacity: 0.07 }} />
            {key === 'seconds' ? (
              <Area dataKey="minutes" type="monotone" stroke="#508cbb" strokeWidth={3}
                activeDot={({ cx, cy, payload }) => (
                  <circle cx={cx} cy={cy} r={6} fill="#ffd583" stroke="#19191b" onClick={() => select(payload.day)} />
                )}
                fill={metric.color} fillOpacity={0.42} dot={{ fill: metric.color, r: 3 }}
                animationDuration={480} animationBegin={0} isAnimationActive={animate} />
            ) : (
              <Bar onClick={bar => select(bar.payload.day)} key={key + range} dataKey={axis} fill={metric.color} maxBarSize={40}
              stroke="#19191b" strokeWidth={1.5} radius={[5,5,0,0]} background={{ fill: 'var(--track)', radius: 5 }}
              activeBar={{ fill: '#ffd583' }} animationDuration={480} animationBegin={0}
              isAnimationActive={animate} />
            )}
          </Chart>
        </ResponsiveContainer>
      </div>
      <small>{key === 'actions' ? 'Each review, attempt, timer session and completed task counts once.'
        : key === 'seconds' ? 'Minutes from saved focus and stopwatch sessions.'
        : 'Tasks by completion date, including work finished ahead of schedule.'}</small>
    </section>
  );
}

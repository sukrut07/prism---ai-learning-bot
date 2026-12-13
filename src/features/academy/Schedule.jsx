import React, { useState } from 'react';

export default function Schedule({ item, state, act, busy }) {
  const [view, setView] = useState('Timeline');
  const startKey = 'start-' + item.id;
  const start = state.saved?.[startKey] || new Date(item.created).toLocaleDateString('sv-SE');
  const sections = item.content.sections;
  return (
    <section>
      <div className="actions">
        {['Timeline', 'Checklist', 'Calendar'].map((v) => (
          <button key={v} aria-pressed={v === view} onClick={() => setView(v)}>
            {v}
          </button>
        ))}
      </div>
      {view === 'Calendar' && (
        <label>
          Start date
          <input
            type="date"
            value={start}
            onChange={(e) => {
              if (e.target.value) act({ action: 'save', key: startKey, value: e.target.value });
            }}
          />
        </label>
      )}
      <div className={view === 'Calendar' ? 'calendar-grid' : 'schedule'}>
        {sections.map((s, i) => {
          const day = new Date(start + 'T12:00');
          day.setDate(day.getDate() + i);
          const key = item.id + '-' + i;
          const done = state.completed?.includes(key);
          return (
            <article key={i}>
              {view === 'Calendar' && (
                <b>
                  {day.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                </b>
              )}
              <label>
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={!!done}
                  onChange={() => act({ action: 'complete', key })}
                />{' '}
                {s.heading}
              </label>
              {(view !== 'Checklist' || !done) && <p>{s.text}</p>}
            </article>
          );
        })}
      </div>
    </section>
  );
}

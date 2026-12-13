import React, { useState } from 'react';

export const features = {
  learn: 'Learning path',
  planner: 'Academic planner',
  revision: 'Revision',
  aid: 'AI study aid',
  sources: 'Import sources',
  pdf: 'Document to PDF',
  roadmap: 'Roadmap creator',
  studio: 'Creation studio',
  notes: 'Notetaker',
  timer: 'Study timer',
  classrooms: 'Classrooms & Meet',
  practice: 'Graph diagnostics',
  recall: 'Local recall',
  activity: 'Notebook activity',
};

export default function FeaturePanel({ active, onSelect, path }) {
  const [open, setOpen] = useState(() => !matchMedia('(max-width:760px)').matches);
  return (
    <div className="feature-panel">
      <button
        className="feature-toggle"
        type="button"
        aria-controls="feature-list"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Features <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      <nav id="feature-list" aria-label="Dashboard features" hidden={!open}>
        {Object.entries({
          Learning: ['learn', 'aid', 'practice', 'revision', 'roadmap'],
          Library: ['sources', 'pdf', 'studio', 'activity'],
          Productivity: ['planner', 'notes', 'timer', 'classrooms', 'recall'],
        }).map(([name, keys]) => (
          <details key={name} open>
            <summary>{name}</summary>
            {keys
              .filter((k) => k !== 'learn' || path)
              .map((key) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={active === key}
                  onClick={() => {
                    onSelect(key);
                    if (matchMedia('(max-width:760px)').matches) setOpen(false);
                  }}
                >
                  {features[key]}
                </button>
              ))}
          </details>
        ))}
      </nav>
    </div>
  );
}

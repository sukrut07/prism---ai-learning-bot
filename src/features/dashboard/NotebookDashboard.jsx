import React from 'react';
import Schedule from '../academy/Schedule';
import './notebook-dashboard.css';

export default function NotebookDashboard({ book, state, go, act, busy }) {
  const plans = book.entries.filter((entry) => entry.kind === 'roadmap').reverse();
  const plan = plans[0];
  const lessons = state.path?.lessons || [];
  const reviewed = lessons.filter((lesson) => state.reviewed?.[lesson.id]).length;
  const sources = book.entries.filter((entry) => entry.kind === 'source').length;
  const tasks = (state.tasks || []).filter((task) => !task.done).sort((a, b) => a.due.localeCompare(b.due));
  const completed = plan?.content.sections.filter((_, i) => state.completed?.includes(plan.id + '-' + i)).length;
  return (
    <section className="notebook-overview" aria-label="Notebook dashboard">
      <h2>Notebook dashboard</h2>
      <div className="notebook-metrics">
        <button onClick={() => go('learn')}><strong>{reviewed} / {lessons.length}</strong>Lessons reviewed ↗</button>
        <button onClick={() => go('sources')}><strong>{sources}</strong>Sources ↗</button>
        <button onClick={() => go('planner')}><strong>{tasks.length}</strong>Open tasks ↗</button>
      </div>
      <section className="desk-panel notebook-plan">
        <h2>Roadmap</h2>
        {plan ? (
          <>
            <h3>{plan.title}</h3>
            <p>{completed} of {plan.content.sections.length} milestones complete</p>
            <progress aria-label="Roadmap progress" value={completed} max={plan.content.sections.length} />
            <div className="actions">
              <button className="action" onClick={() => go('roadmap', { key: plan.id })}>Open roadmap ↗</button>
              {lessons.length > 0 && <button onClick={() => go('learn')}>Continue lessons</button>}
            </div>
            <Schedule key={plan.id} item={plan} {...{ state, act, busy }} />
            {plans.slice(1).map((item) => (
              <button className="queue-link" key={item.id} onClick={() => go('roadmap', { key: item.id })}>
                {item.title} ↗
              </button>
            ))}
          </>
        ) : (
          <>
            <p>Choose a goal, list your topics and set the number of study days for this notebook.</p>
            <div className="actions">
              <button className="action" onClick={() => go('roadmap')}>Create a roadmap</button>
              {lessons.length > 0 && <button onClick={() => go('learn')}>Continue lessons</button>}
            </div>
          </>
        )}
      </section>
      {tasks.length > 0 && (
        <button className="queue-link" onClick={() => go('planner')}>
          Next task · {tasks[0].title} · {tasks[0].due} ↗
        </button>
      )}
      {state.resume?.tab === 'Document' && (
        <button className="queue-link" onClick={() => go('sources', state.resume)}>Resume reading ↗</button>
      )}
    </section>
  );
}

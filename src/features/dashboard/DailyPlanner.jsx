import React, { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Pencil, Plus, Trash2, X } from 'lucide-react';
import { api } from '../../workspace/api';
import { updateLearning } from '../../shared/study';
import { label, monday, shift } from './calendar';

function TaskEditor({ task, books, date, close, mutate, busy }) {
  const dialog = useRef(null);
  const [error, setError] = useState('');
  useEffect(() => { dialog.current.showModal(); }, []);

  async function save(event) {
    event.preventDefault();
    const { title, due, kind, book } = Object.fromEntries(new FormData(event.currentTarget));
    if (!title.trim()) return setError('Enter a task title.');
    try {
      await mutate(task?.book || book, {
        action: task ? 'edit-task' : 'task', key: task?.id || due, due, tab: kind, value: title.trim(),
      });
      close(due);
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <dialog ref={dialog} className="task-editor" aria-labelledby="task-heading"
      onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
      <form onSubmit={save}>
        <div className="meter-heading">
          <h2 id="task-heading">{task ? 'Edit task' : 'New task'}</h2>
          <button type="button" aria-label="Close task" onClick={() => close()} disabled={busy}><X size={17} /></button>
        </div>
        <label>Task title
          <input name="title" required maxLength={240} defaultValue={task?.title} placeholder="Review weighted paths" />
        </label>
        <div className="fields">
          <label>Due date<input type="date" name="due" required min="1900-01-01" max="9998-12-31" defaultValue={date} /></label>
          <label>Type<select name="kind" defaultValue={task?.kind}>
            <option>Study</option><option>Assignment</option><option>Exam</option>
          </select></label>
        </div>
        {!task && <label>Notebook<select name="book">
          <option value="">Personal study desk</option>
          {books.map(b => <option value={b.id} key={b.id}>{b.title}</option>)}
        </select></label>}
        {error && <p role="alert">{error}</p>}
        <div className="meter-heading">
          <button className="action" disabled={busy}>Save task</button>
          {task && <button type="button" disabled={busy} onClick={async () => {
            if (!window.confirm('Delete this task from your planner and notebook?')) return;
            try {
              await mutate(task.book, { action: 'delete-task', key: task.id });
              close();
            } catch (e) { setError(e.message); }
          }}><Trash2 size={16} /> Delete task</button>}
        </div>
      </form>
    </dialog>
  );
}

export default function DailyPlanner({ activity, date, select, books, client }) {
  const [editor, setEditor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pendingToggle, setPendingToggle] = useState(null);
  const [error, setError] = useState('');
  const { today, tasks } = activity;
  const week = monday(date);
  const scheduled = tasks.filter(t => t.due === date);
  const finished = scheduled.filter(t => t.done).length;
  const overdue = tasks.filter(t => !t.done && t.due < today).map(t => t.due).sort();
  const allowed = books.filter(b => !b.demo && !b.archive);
  const previous = shift(date, -7);
  const next = shift(date, 7);

  async function mutate(book, action) {
    setBusy(true);
    if (action.action === 'done') {
      setPendingToggle({ id: action.key, done: !tasks.find(t => t.id === action.key).done });
    }
    setError('');
    try {
      const id = book || (await api('/notebooks/default', 'POST')).id;
      const summary = books.find(b => b.id === id);
      if (summary?.archive) throw Error('Restore the archived Study desk notebook or choose another notebook.');
      const revision = summary?.revision ?? (await api('/notebooks/' + id + '/learning')).revision;
      const result = await updateLearning(id, revision, action);
      client.setQueryData(['learning', id], result);
    } finally {
      await client.invalidateQueries({ queryKey: ['dashboard'] });
      setPendingToggle(null);
      setBusy(false);
    }
  }

  return (
    <section className="desk-panel day-planner" aria-label="Daily planner">
      <div className="meter-heading">
        <h2><CalendarDays size={21} /> Daily planner</h2>
        <button className="action" disabled={busy} onClick={() => setEditor({})}><Plus size={16} /> Add task</button>
      </div>
      <div className="meter-heading date-controls">
        <strong>{label(date, { weekday: 'long', month: 'short', day: 'numeric',
          year: date.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric' })}</strong>
        <div>
          <button aria-label="Previous week" disabled={previous < '1900-01-01'} onClick={() => select(previous)}><ChevronLeft size={16}/></button>
          <button onClick={() => select(today)}>Today</button>
          <button aria-label="Next week" disabled={next > '9998-12-31'} onClick={() => select(next)}><ChevronRight size={16}/></button>
        </div>
      </div>
      <div className="week-strip">
        {Array.from({ length: 7 }, (_, i) => {
          const day = shift(week, i);
          const pending = tasks.filter(t => t.due === day && !t.done).length;
          return (
            <button key={day} aria-pressed={day === date} aria-current={day === today ? 'date' : undefined}
              aria-label={label(day) + ', ' + pending + ' pending'} onClick={() => select(day)}>
              {label(day, { weekday: 'short' })}<b>{Number(day.slice(-2))}</b>
              <i className={pending ? 'pending' : ''} />
            </button>
          );
        })}
      </div>
      <div className="day-tasks" key={date}>
        {!scheduled.length && <div className="clear-day">
          <strong>Nothing scheduled for {date === today ? 'today' : label(date)}.</strong>
          <span>Add a study session, assignment or exam.</span>
        </div>}
        {scheduled.map(task => (
          <div key={task.id} className="daily-task">
            <label>
              <input type="checkbox" disabled={busy} checked={pendingToggle?.id === task.id ? pendingToggle.done : !!task.done}
                onChange={() => mutate(task.book, { action: 'done', key: task.id }).catch(e => setError(e.message))} />
              <span><b>{task.title}</b><small>{task.kind} · {books.find(b => b.id === task.book)?.title}</small></span>
            </label>
            <button disabled={busy} aria-label={'Edit ' + task.title} onClick={() => setEditor({ task })}><Pencil size={15} /></button>
          </div>
        ))}
      </div>
      <div className="meter-heading day-summary">
        <span aria-live="polite">{finished} of {scheduled.length} done</span>
        <progress aria-label="Tasks completed" value={finished} max={scheduled.length || 1} />
        {overdue.length > 0 && <button onClick={() => select(overdue[0])}>{overdue.length} overdue</button>}
      </div>
      {error && <p role="alert">{error}</p>}
      {editor && <TaskEditor {...{ date, mutate, busy }} task={editor.task} books={allowed}
        close={due => { setEditor(null); if (due) select(due); }} />}
    </section>
  );
}

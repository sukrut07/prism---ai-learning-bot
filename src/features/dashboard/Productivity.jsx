import Counter from '../../shared/Counter';
import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCheck,
  Flame,
  Footprints,
  Grid2X2,
  LockKeyhole,
  Medal,
  Pencil,
  Rocket,
  Target,
  Timer,
  Trophy,
} from 'lucide-react';
import { api } from '../../workspace/api';
import DailyPlanner from './DailyPlanner';
import { duration, label, monday, series, shift } from './calendar';
import './productivity.css';

const ActivityChart = lazy(() => import('./ActivityChart'));

export function Streak({ activity: { streak, today, visits } }) {
  return (
    <div className="visit-streak" title="Sign in or open your signed-in workspace each day">
      <Flame size={23} fill="#ff995e" strokeWidth={1.7} />
      <span>
        {streak.current} day{streak.current === 1 ? '' : 's'} signed in
        <small>Best streak · {streak.best}d</small>
      </span>
      <div className="visit-dots" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => {
          const day = shift(today, i - 6);
          return <i key={day} className={visits.includes(day) ? 'lit' : ''} title={label(day)} />;
        })}
      </div>
    </div>
  );
}

function FocusGoal({ activity, client, personal, busy, run }) {
  const [editing, setEditing] = useState(false);
  const { goal, today, days } = activity;
  const seconds = days[today]?.seconds || 0;
  const percent = Math.min(100, Math.floor((seconds * 100) / (60 * goal)));
  function save(e) {
    e.preventDefault();
    const minutes = Number(new FormData(e.currentTarget).get('minutes'));
    run(async () => {
      await api('/dashboard/goal', 'PUT', { minutes });
      await client.invalidateQueries({ queryKey: ['dashboard'] });
      setEditing(false);
    });
  }
  return (
    <section className="desk-panel focus-goal">
      <div className="meter-heading">
        <h2>
          <Target size={20} /> Daily focus
        </h2>
        <button aria-label="Edit focus goal" aria-expanded={editing} onClick={() => setEditing(!editing)}>
          <Pencil size={15} />
        </button>
      </div>
      {editing ? (
        <form onSubmit={save}>
          <label>
            Daily minutes
            <input type="number" name="minutes" min="5" max="480" defaultValue={goal} required />
          </label>
          <button className="action" disabled={busy}>
            Save goal
          </button>
        </form>
      ) : (
        <div className="focus-dial" role="progressbar" aria-label="Daily focus goal" aria-valuenow={percent}>
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="51" stroke="#1a191b" strokeWidth="16" />
            <circle cx="60" cy="60" r="51" stroke="#f8f6ef" strokeWidth="12" />
            <circle
              cx="60"
              cy="60"
              r="51"
              stroke="#a98bef"
              strokeWidth="12"
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={100 - percent}
            />
          </svg>
          <strong>
            <Counter value={percent} />%
          </strong>
          <small>
            {duration(seconds)} / {goal}m
          </small>
        </div>
      )}
      <button className="start-focus" disabled={busy} onClick={() => personal('timer')}>
        <Timer size={17} /> {percent === 100 ? 'Goal met · Open timer' : 'Open timer'}
      </button>
    </section>
  );
}

function Heatmap({ days, date, select }) {
  const [preview, setPreview] = useState(null);
  const today = days.at(-1).day;
  const first = shift(monday(today), -84);
  const visible = days.filter((d) => d.day >= first);
  const detail = preview || visible.find((d) => d.day === date) || days.at(-1);
  const level = (d) => (d.actions >= 6 ? 4 : d.actions >= 3 ? 3 : d.actions ? 2 : d.visited ? 1 : 0);
  const tabDay = visible.some((d) => d.day === date) ? date : today;
  function move(event, index) {
    const steps = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 };
    if (!Object.hasOwn(steps, event.key)) return;
    event.preventDefault();
    event.currentTarget.parentElement.children[index + steps[event.key]]?.focus();
  }
  const summary = (d) =>
    label(d.day) +
    ' · ' +
    d.actions +
    (d.actions === 1 ? ' action · ' : ' actions · ') +
    duration(d.seconds) +
    ' focus' +
    (d.visited ? ' · Signed in' : '');
  return (
    <section className="desk-panel heatmap">
      <div className="meter-heading">
        <h2>
          <Grid2X2 size={19} /> Study heatmap
        </h2>
        <small title="13 calendar weeks">
          {label(first)} – {label(today)}
        </small>
      </div>
      <div className="heat-layout">
        <div className="weekday-labels" aria-hidden="true">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>
        <div className="heat-cells" onMouseLeave={() => setPreview(null)}>
          {visible.map((d, index) => (
            <button
              key={d.day}
              aria-label={summary(d)}
              title={summary(d)}
              aria-pressed={date === d.day}
              tabIndex={tabDay === d.day ? 0 : -1}
              onKeyDown={(e) => move(e, index)}
              data-level={level(d)}
              onClick={() => select(d.day)}
              onMouseEnter={() => setPreview(d)}
              onFocus={() => setPreview(d)}
              onBlur={() => setPreview(null)}
            />
          ))}
        </div>
      </div>
      <small className="heat-detail">{summary(detail)}</small>
      <div className="heat-key">
        <i data-level="1" />
        Sign-in only
        {[2, 3, 4].map((n, i) => (
          <React.Fragment key={n}>
            <i data-level={n} />
            {['1–2', '3–5', '6+'][i]}
          </React.Fragment>
        ))}
      </div>
    </section>
  );
}

function useBadges(activity, metrics) {
  const [chosen, setChosen] = useState(0);
  const done = activity.tasks.filter((task) => task.done).length;
  const badges = [
    ['First step', Footprints, activity.streak.best, 1, 'sign-in day', '#ffd583'],
    ['Getting it done', CheckCheck, done, 3, 'tasks completed', '#d8fa65'],
    ['Bookworm', BookOpen, metrics.reviewed, 5, 'lessons reviewed', '#baa4fb'],
    ['On fire', Flame, activity.streak.best, 3, 'consecutive sign-in days', '#ff9b7a'],
    ['In the zone', Rocket, Math.floor(metrics.seconds / 60), 60, 'focus minutes', '#95dcfc'],
    ['Sharp mind', Trophy, metrics.correct, 10, 'correct checks', '#ffb9e4'],
  ];
  const [name, , count, target, unit] = badges[chosen];
  const earned = badges.map(([, , n, goal]) => n >= goal);
  const unlocked = earned.filter(Boolean).length;
  const previous = useRef(earned);
  useEffect(() => {
    const earnedNow = earned.findIndex((yes, i) => yes && !previous.current[i]);
    if (earnedNow !== -1) setChosen(earnedNow);
    previous.current = earned;
  }, [earned]);
  return { name, count, target, unit, badges, earned, unlocked, chosen, setChosen };
}

function Badges({ name, count, target, unit, badges, earned, unlocked, chosen, setChosen }) {
  return (
    <section className="desk-panel badges">
      <div className="meter-heading">
        <h2>
          <Award size={20} /> Badges
        </h2>
        <small>
          {unlocked} / {badges.length} earned
        </small>
      </div>
      <div className="badge-grid">
        {badges.map(([title, Icon, n, goal, , color], i) => (
          <button
            key={title}
            aria-label={title + (n >= goal ? ' earned' : ' locked')}
            title={title}
            aria-pressed={chosen === i}
            onClick={() => setChosen(i)}
            data-earned={n >= goal}
            style={{ '--medal': color }}
          >
            <Icon size={25} strokeWidth={1.8} />
            {n < goal && <LockKeyhole size={16} className="badge-lock" />}
          </button>
        ))}
      </div>
      <div className="badge-info" aria-live="polite" key={name}>
        <strong>
          {count >= target && <Medal size={17} />} {name}
        </strong>
        <progress aria-label={name} max={target} value={Math.min(count, target)} />
        <small>
          {Math.min(count, target)} / {target} {unit}
        </small>
      </div>
    </section>
  );
}

export default function Productivity({ view, visit, activity, metrics, books, ...props }) {
  const [date, select] = useState(activity.today);
  const badges = useBadges(activity, metrics);
  function inspect(day) {
    select(day);
    visit('daily');
  }
  if (!['daily', 'analytics', 'focus', 'heatmap', 'badges'].includes(view)) return null;
  const days = series(activity, 91);
  return (
    <div className="productivity standalone">
      {view === 'daily' && <DailyPlanner {...{ date, select, activity, books, client: props.client }} />}
      {view === 'analytics' && (
        <Suspense fallback={<div className="desk-panel">Loading chart…</div>}>
          <ActivityChart days={days} select={inspect} />
        </Suspense>
      )}
      {view === 'focus' && <FocusGoal activity={activity} {...props} />}
      {view === 'heatmap' && <Heatmap days={days} date={date} select={inspect} />}
      {view === 'badges' && <Badges {...badges} />}
    </div>
  );
}

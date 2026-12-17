import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../workspace/api';
import Player, { clock } from './Player';
import './room.css';

function Publish({ post, busy }) {
  const [url, setUrl] = useState(''),
    [seconds, duration] = useState(0),
    [error, say] = useState('');
  function publish(e) {
    e.preventDefault();
    const form = e.currentTarget,
      values = new FormData(form);
    const questions = Array.from({ length: Math.ceil(seconds / 120) }, (_, i) => ({
      prompt: values.get('prompt' + i),
      choices: [values.get('a' + i), values.get('b' + i)],
      correct: Number(values.get('key' + i)),
    }));
    post('/lectures', { title: values.get('title'), due: values.get('due'), url, seconds, questions }, () => {
      form.reset();
      setUrl('');
      duration(0);
    });
  }
  return (
    <details>
      <summary>Post a lecture</summary>
      <form onSubmit={publish}>
        <label>
          Lecture title
          <input required name="title" maxLength={120} />
        </label>
        <label>
          Due date (UTC)
          <input required name="due" type="date" />
        </label>
        <label>
          Direct HTTPS video link
          <input
            required
            type="url"
            pattern="https://.+"
            placeholder="https://…/lesson.mp4"
            onChange={() => {
              setUrl('');
              duration(0);
              say('');
            }}
          />
        </label>
        <small>
          Choose a browser-playable MP4 or WebM up to two hours. Everyone in this room can see the URL. Use a
          trusted host without private credentials.
        </small>
        <button
          type="button"
          className="secondary"
          onClick={(e) => {
            const field = e.target.form.querySelector('[type=url]');
            if (field.reportValidity()) setUrl(field.value);
          }}
        >
          Preview & split
        </button>
        {url && (
          <video
            key={url}
            controls
            preload="metadata"
            src={url}
            onError={() => say('Could not play this video. Check the URL and format.')}
            onLoadedMetadata={(e) => {
              const length = Math.ceil(e.target.duration);
              if (length >= 1 && length <= 7200) duration(length);
              else say('Use a recording between one second and two hours.');
            }}
          />
        )}
        <span role="alert">{error}</span>
        {Array.from({ length: Math.ceil(seconds / 120) }, (_, i) => (
          <fieldset key={i}>
            <legend>
              Part {i + 1} · {clock(i * 120)} – {clock(Math.min(seconds, (i + 1) * 120))}
            </legend>
            <label>
              Checkpoint question
              <input name={'prompt' + i} required maxLength={500} />
            </label>
            <label>
              Choice A<input name={'a' + i} required maxLength={250} />
            </label>
            <label>
              Choice B<input name={'b' + i} required maxLength={250} />
            </label>
            <label>
              Correct choice
              <select name={'key' + i}>
                <option value="0">A</option>
                <option value="1">B</option>
              </select>
            </label>
          </fieldset>
        ))}
        <button className="action" disabled={!seconds || busy}>
          Publish lecture
        </button>
      </form>
    </details>
  );
}

function Rankings({ data, teacher }) {
  const { leaderboard, assignments, lectures } = data;
  const flags = leaderboard.reduce((sum, s) => sum + s.flags?.length, 0);
  return (
    <>
      {teacher && (
        <section className="teacher-report">
          <h4>Follow-up · {flags} overdue</h4>
          <p>
            After the UTC due date, missing responses and unfinished recordings appear here. Playback records
            show checkpoint progress. Confirm circumstances with the student.
          </p>
          {leaderboard.length > 0 && (
            <div className="room-totals">
              {[...lectures, ...assignments].map((item) => {
                const done = leaderboard.filter((student) =>
                  item.questions
                    ? student.parts[item.id] === item.questions.length
                    : student.work[item.id],
                ).length;
                return (
                  <div key={item.id}>
                    <strong>{item.title}</strong>
                    <div>{done} of {leaderboard.length} {item.questions ? 'completed' : 'submitted'}</div>
                    <progress aria-label={item.title} value={done} max={leaderboard.length} />
                  </div>
                );
              })}
            </div>
          )}
          {leaderboard.map((s) => (
            <details key={s.name}>
              <summary>
                {s.name} · {s.flags.length ? s.flags.length + ' flagged' : 'On track'}
              </summary>
              {s.flags.map((flag, i) => (
                <p key={i} className="class-flag">
                  {flag}
                </p>
              ))}
              {lectures.map((l) => (
                <p key={l.id}>
                  {l.title} · {s.parts[l.id] || 0}/{l.questions.length} passed
                </p>
              ))}
              {assignments.map((t) => (
                <div key={t.id}>
                  <strong>
                    {t.title} · {s.work[t.id]?.day || 'Awaiting submission'}
                  </strong>
                  <p>{s.work[t.id]?.text}</p>
                </div>
              ))}
            </details>
          ))}
        </section>
      )}
      <h4>Class leaderboard</h4>
      <small>
        10 points per checkpoint. Pass one each day to keep a streak (UTC). Members see your username, points
        and streak.
      </small>
      {!leaderboard.length && <p>Share your room code to invite learners.</p>}
      <ol>
        {leaderboard.map((s) => (
          <li key={s.name}>
            <strong>
              {s.name}
              {s.me ? ' (you)' : ''}
            </strong>{' '}
            · {s.points} pts · {s.streak} days
            <progress
              value={s.points}
              max={Math.max(10, leaderboard[0].points)}
              aria-label={s.name + ' relative score'}
            />
          </li>
        ))}
      </ol>
    </>
  );
}

export default function RoomBoard({ room, version }) {
  const [open, select] = useState(''),
    [message, say] = useState(''),
    [busy, lock] = useState(false);
  const base = '/classrooms/' + room.id;
  const { data, error, refetch } = useQuery({
    queryKey: ['room', room.id, version],
    queryFn: () => api(base + '/board'),
    refetchInterval: room.host ? 30000 : false,
  });
  async function post(path, body, done) {
    say('');
    lock(true);
    try {
      await api(base + path, 'POST', body);
      done?.();
      await refetch();
      say('Saved to this classroom.');
    } catch (err) {
      say(err.message);
    } finally {
      lock(false);
    }
  }
  return (
    <section className="room-board">
      <div className="actions">
        <h3>{room.host ? 'Teacher dashboard' : 'Student dashboard'}</h3>
        <button onClick={() => refetch()}>Refresh room</button>
      </div>
      {room.host && <Publish post={post} busy={busy} />}
      <p role="status">{error?.message || message}</p>
      {data && (
        <>
          {room.host && <Rankings data={data} teacher />}
          <h4>Lectures · {data.lectures.length}</h4>
          {data.lectures.map((l) => {
            const complete = l.progress.part === l.questions.length;
            return (
              <article className="room-card" key={l.id}>
                <strong>{l.title}</strong>
                <p>
                  Due {l.due} · {clock(l.seconds)} · {l.questions.length} parts
                </p>
                {room.host || complete ? (
                  <details>
                    <summary>{room.host ? 'Preview' : 'Revision'} · Watch and recall</summary>
                    <video controls preload="none" src={l.url} />
                    <ol>
                      {l.questions.map((q, i) => (
                        <li key={i}>
                          {clock(i * 120)} · {q.prompt}
                          <br />
                          {q.choices.join(' / ')}
                        </li>
                      ))}
                    </ol>
                  </details>
                ) : (
                  <>
                    <button
                      className="action"
                      aria-expanded={open === l.id}
                      onClick={() => {
                        if (open) refetch();
                        select(open === l.id ? '' : l.id);
                      }}
                    >
                      {open === l.id ? 'Close lesson' : 'Study lecture'} · {l.progress.part}/
                      {l.questions.length}
                    </button>
                    {open === l.id && <Player base={base} lesson={l} reload={refetch} />}
                  </>
                )}
              </article>
            );
          })}
          <h4>Assignments · {data.assignments.length}</h4>
          {data.assignments.map((t) => (
            <article key={t.id} className="room-card">
              <strong>
                {t.title} · Due {t.due}
              </strong>
              <p>{t.material}</p>
              {!room.host && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    post('/assignments/' + t.id + '/submit', {
                      answer: new FormData(e.target).get('answer'),
                    });
                  }}
                >
                  <label>
                    Your response
                    <textarea name="answer" required maxLength={4000} defaultValue={data.work[t.id]?.text} />
                  </label>
                  <button className="action" disabled={busy}>
                    {data.work[t.id] ? 'Update submission' : 'Submit assignment'}
                  </button>
                </form>
              )}
            </article>
          ))}
          {!room.host && <Rankings data={data} />}
        </>
      )}
    </section>
  );
}

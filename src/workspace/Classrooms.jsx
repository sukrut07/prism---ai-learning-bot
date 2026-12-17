import RoomBoard from '../classroom/RoomBoard';
import React, { useEffect, useState } from 'react';
import { api } from './api';
export default function Classrooms() {
  const [version, bump] = useState(0);
  const [rooms, setRooms] = useState([]),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    api('/classrooms')
      .then((v) => {
        if (active) setRooms(v);
      })
      .catch((e) => {
        if (active) setMessage(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  async function submit(event, path, method = 'POST') {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage('');
    try {
      await api('/classrooms' + path, method, Object.fromEntries(new FormData(form)));
      setRooms(await api('/classrooms'));
      bump((v) => v + 1);
      if (method === 'POST') form.reset();
      setMessage('Classroom updated.');
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="desk-panel classrooms">
      <h2>Study classrooms</h2>
      <p>
        Create a room, share its invite code and meet your classmates. Room members see usernames, checkpoint
        scores and streaks. Only teachers see submitted work and overdue flags.
      </p>
      <div className="class-actions">
        <form onSubmit={(e) => submit(e, '')}>
          <label>
            Classroom name
            <input required name="name" maxLength="100" />
          </label>
          <button disabled={busy} className="action">
            Create classroom
          </button>
        </form>
        <form onSubmit={(e) => submit(e, '/join')}>
          <label>
            Invite code
            <input required name="code" maxLength="32" />
          </label>
          <button disabled={busy} className="secondary">
            Join classroom
          </button>
        </form>
      </div>
      {rooms.map((r) => (
        <article key={r.id} className="class-room">
          <h3>{r.name}</h3>
          {r.host && (
            <p>
              Invite code <code>{r.invite}</code>
            </p>
          )}
          {r.meet && (
            <a href={r.meet} target="_blank" rel="noreferrer">
              Join Google Meet ↗
            </a>
          )}
          {r.host && (
            <details>
              <summary>New assignment</summary>
              <form onSubmit={(e) => submit(e, '/' + r.id + '/assignments')}>
                <label>
                  Assignment title
                  <input name="title" maxLength="120" required />
                </label>
                <label>
                  Deadline
                  <input type="date" name="due" required />
                </label>
                <label>
                  Shared reading or instructions
                  <textarea name="material" maxLength="4000" />
                </label>
                <button className="action" disabled={busy}>
                  Share with class
                </button>
              </form>
            </details>
          )}
          {r.host && (
            <details>
              <summary>Manage Google Meet</summary>
              <p>
                <a href="https://meet.google.com/" target="_blank" rel="noreferrer">
                  Open Google Meet ↗
                </a>{' '}
                to create a meeting, then paste its link here.
              </p>
              <form onSubmit={(e) => submit(e, '/' + r.id + '/meeting', 'PUT')}>
                <label>
                  Google Meet link
                  <input
                    type="url"
                    name="meet"
                    defaultValue={r.meet}
                    placeholder="https://meet.google.com/abc-defg-hij"
                  />
                </label>
                <button disabled={busy}>Save meeting link</button>
              </form>
            </details>
          )}
          <RoomBoard room={r} version={version} />
        </article>
      ))}
      <span role="status">{message}</span>
    </section>
  );
}

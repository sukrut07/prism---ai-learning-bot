import React, { useEffect, useState } from 'react';
import { api } from '../../workspace/api';

// Store timestamps only. Each tab writes unique interval keys, replayed idempotently.
export default function CodingTime({ username, track }) {
  const [active, set] = useState(false);
  const [note, tell] = useState('');
  useEffect(() => {
    const prefix = 'prism.coding.' + username + '/';
    let syncing = false;
    async function sync() {
      if (syncing) return;
      syncing = true;
      try {
        const keys = Object.keys(localStorage).filter((key) => key.startsWith(prefix));
        const cutoff = Date.now() / 1000 - 30 * 86400;
        const batch = [];
        for (const k of keys) {
          const v = JSON.parse(localStorage.getItem(k));
          if (!v) continue;
          if (v.started < cutoff) localStorage.removeItem(k);
          else batch.push([k, v]);
          if (batch.length === 100) break;
        }
        if (batch.length) {
          await api('/launchpad/coding', 'POST', { username, intervals: batch.map(([, v]) => v) });
          batch.forEach(([key]) => localStorage.removeItem(key));
          tell('Coding time saved.');
        }
      } catch {
        tell('Time sync pending. Reopen CodeLab when online.');
      } finally {
        syncing = false;
      }
    }
    sync();
    window.addEventListener('online', sync);
    let start = null,
      last = Date.now();
    function cut() {
      if (start === null) return;
      const ended = Math.floor(Math.min(Date.now(), last + 60000) / 1000);
      if (ended > start && ended - start <= 300) {
        try {
          localStorage.setItem(
            prefix + start,
            JSON.stringify({ started: start, ended, subject: track === 'python' ? 'Python' : 'DSA' }),
          );
          sync();
        } catch {
          tell('Local storage unavailable. Time was not saved.');
        }
      }
      start = null;
    }
    function activity() {
      if (!active || document.hidden || !document.hasFocus()) return;
      if (Date.now() - last >= 60000) cut();
      last = Date.now();
      if (start === null) start = Math.floor(last / 1000);
    }
    activity();
    const timer = setInterval(() => {
      cut();
      if (active && Date.now() - last < 60000 && !document.hidden && document.hasFocus())
        start = Math.floor(Date.now() / 1000);
    }, 60000);
    const events = ['pointerdown', 'scroll', 'input', 'focus'];
    events.forEach((e) => window.addEventListener(e, activity, true));
    window.addEventListener('blur', cut);
    window.addEventListener('pagehide', cut);
    document.addEventListener('visibilitychange', cut);
    return () => {
      clearInterval(timer);
      cut();
      window.removeEventListener('online', sync);
      window.removeEventListener('blur', cut);
      window.removeEventListener('pagehide', cut);
      document.removeEventListener('visibilitychange', cut);
      events.forEach((e) => window.removeEventListener(e, activity, true));
    };
  }, [username, track, active]);
  return (
    <>
      <button aria-pressed={active} onClick={() => set(!active)}>
        {active ? 'Stop coding timer' : 'Track coding time'}
      </button>
      <small>
        {active ? 'Foreground only · pauses after one idle minute. ' : ''}
        {note}
      </small>
    </>
  );
}

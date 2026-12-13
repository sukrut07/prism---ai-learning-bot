import React, {useEffect, useState} from 'react';
import {api} from './api';

function blank() {
  return {id: crypto.randomUUID(), title: '', body: '', revision: 0};
}

export default function Notetaker() {
  const [notes, setNotes] = useState([]);
  const [draft, setDraft] = useState(blank);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState('');
  const original = notes.find(n => n.id === draft.id);
  const dirty = draft.title !== (original?.title ?? '') || draft.body !== (original?.body ?? '');

  useEffect(() => {
    let active = true;
    api('/notes').then(rows => {
      if (active) {
        setNotes(rows);
        if (rows.length) setDraft(rows[0]);
      }
    }).catch(error => { if (active) setMessage(error.message); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);

  function open(note) {
    if (dirty && !window.confirm('Discard unsaved changes to this note?')) return;
    setDraft(note);
    setMessage('');
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const row = await api('/notes/' + draft.id, 'PUT', draft);
      setNotes(prev => [row, ...prev.filter(note => note.id !== row.id)]);
      setDraft(row);
      setMessage('Note saved.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="desk-panel dashboard-notes" aria-labelledby="notes-title">
    <header className="notes-heading"><h2 id="notes-title">Notetaker</h2>
      <button type="button" disabled={busy} onClick={() => open(blank())}>New note</button>
    </header>
    {notes.length > 0 && <label>Saved notes
      <select disabled={busy} value={original?.id ?? ''} onChange={e => open(notes.find(note => note.id === e.target.value))}>
        {!original && <option value="" disabled>New draft</option>}
        {notes.map(note => <option key={note.id} value={note.id}>{note.title}</option>)}
      </select>
    </label>}
    <form onSubmit={save}>
      <label>Note title<input required maxLength="120" value={draft.title} disabled={busy}
        onChange={e => {setDraft({...draft, title:e.target.value}); setMessage('');}}/></label>
      <label>Note text<textarea rows="5" maxLength="50000" value={draft.body} disabled={busy}
        onChange={e => {setDraft({...draft, body:e.target.value}); setMessage('');}}/></label>
      <button className="action" disabled={busy || !dirty || !draft.title.trim()}>Save note</button>
      <span className="note-status" role="status">{message || (dirty ? 'Unsaved changes' : '')}</span>
    </form>
  </section>;
}

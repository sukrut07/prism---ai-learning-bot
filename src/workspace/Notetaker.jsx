import React, {useEffect, useState} from 'react';
import {api} from './api';

function blank() {
  return {id: crypto.randomUUID(), title: '', body: '', revision: 0};
}

export default function Notetaker({book,initial={}}) {
  const [notes, setNotes] = useState([]);
  const [draft, setDraft] = useState(()=>({...blank(),book,title:initial.title||'',body:initial.body||'',tags:initial.tags||''}));
  const [search,setSearch]=useState('');
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState('');
  const original = notes.find(n => n.id === draft.id);
  const dirty = (draft.tags||'') !== (original?.tags||'') || draft.title !== (original?.title ?? '') || draft.body !== (original?.body ?? '');

  useEffect(() => {
    let active = true;
    api('/notes').then(rows => {
      if (active) {
        rows=rows.filter(row=>!row.book||row.book===book);setNotes(rows);
        if (rows.length&&!initial.title) setDraft(rows.find(n=>n.id===initial.key)||rows[0]);
      }
    }).catch(error => { if (active) setMessage(error.message); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [book,initial.key]);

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
      <button type="button" disabled={busy} onClick={() => open({...blank(),book})}>New note</button>
    </header>
    <label>Search notes and tags<input type="search" value={search} onChange={e=>setSearch(e.target.value)}/></label>
    {notes.length > 0 && <label>Saved notes
      <select disabled={busy} value={original?.id ?? ''} onChange={e => open(notes.find(note => note.id === e.target.value))}>
        {!original && <option value="" disabled>New draft</option>}
        {notes.filter(n=>[n.title,n.tags,n.body].join(' ').toLowerCase().includes(search.toLowerCase())).map(note => <option key={note.id} value={note.id}>{note.title}</option>)}
      </select>
    </label>}
    <form onSubmit={save}>
      <label>Note title<input required maxLength="120" value={draft.title} disabled={busy}
        onChange={e => {setDraft({...draft, title:e.target.value}); setMessage('');}}/></label>
      <label>Tags<input maxLength="240" value={draft.tags||''} onChange={e=>setDraft({...draft,tags:e.target.value})}/></label>
      <label>Note text<textarea rows="5" maxLength="50000" value={draft.body} disabled={busy}
        onChange={e => {setDraft({...draft, body:e.target.value}); setMessage('');}}/></label>
      <button className="action" disabled={busy || !dirty || !draft.title.trim()}>Save note</button>
      <span className="note-status" role="status">{message || (dirty ? 'Unsaved changes' : '')}</span>
    </form>
  </section>;
}

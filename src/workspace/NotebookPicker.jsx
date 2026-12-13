import { useQuery } from '@tanstack/react-query';
import { Plus, Users } from 'lucide-react';
import { api } from './api';
import { features } from './FeaturePanel';
import React, { useEffect, useRef, useState } from 'react';

function JoinNotebook({ invite, onJoin, cancel }) {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setFailure('');
    try {
      await onJoin(new FormData(e.currentTarget).get('code').trim());
    } catch (error) {
      setFailure(error.message);
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <h1 id="picker-title">Join notebook.</h1>
      <p>Use the owner’s code to read shared materials. The owner will see your username.</p>
      <label>
        Join code
        <input autoFocus required name="code" defaultValue={invite || ''} maxLength={32}
          placeholder="XXXX-XXXX-XXXX" autoComplete="off" spellCheck={false} autoCapitalize="characters" />
      </label>
      {failure && <p role="alert">{failure}</p>}
      <div className="actions">
        <button className="action" disabled={busy}>Join notebook</button>
        <button type="button" onClick={cancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

export default function NotebookPicker({
  invite,
  onJoin,
  books,
  selected,
  onTool,
  onSelect,
  onResult,
  onCreate,
  onDefault,
  onCancel,
  busy,
  error,
}) {
  const dialog = useRef(null);
  const [mode, setMode] = useState(invite ? 'join' : 'open');
  const back = () => {
    if (invite || mode === 'open') onCancel();
    else setMode('open');
  };
  const [query, setQuery] = useState('');
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  const [term,setTerm] = useState('');
  useEffect(()=>{
    const handle=setTimeout(()=>setTerm(query.trim()),250)
    return ()=>clearTimeout(handle)
  },[query])
  const search=useQuery({
    queryKey:['search',term],
    queryFn:()=>api('/search?q='+encodeURIComponent(term)),
    enabled:term.length>=2,
    staleTime:0
  })
  const matches = books.filter((b) => b.title.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <dialog
      className="notebook-picker"
      ref={dialog}
      aria-labelledby="picker-title"
      onCancel={(e) => {
        e.preventDefault();
        back();
      }}
    >
      <button style={{ float: 'right' }} type="button" onClick={onCancel}>
        Close
      </button>
      <img className="picker-prism" src="/prism.svg" alt="" width="52" height="52" />
      {mode === 'join' ? (
        <JoinNotebook invite={invite} onJoin={onJoin} cancel={back} />
      ) : mode === 'create' ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onCreate(new FormData(e.currentTarget).get('title').trim());
          }}
        >
          <h1 id="picker-title">Create notebook.</h1>
          <label>
            Notebook name
            <input autoFocus required pattern=".*\S.*" maxLength="120" name="title" defaultValue={query.trim()} />
          </label>
          <div className="actions">
            <button className="action" disabled={busy}>Create notebook</button>
            <button type="button" onClick={back}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <h1 id="picker-title">Open a notebook.</h1>
          <label>
            Find a notebook, tool, note or source
            <input autoFocus maxLength="100" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <button className="action picker-create" type="button" onClick={() => setMode('create')}>
            <Plus size={18} aria-hidden="true" /> Create notebook
          </button>
          <button className="secondary picker-create picker-join" type="button" onClick={() => setMode('join')}>
            <Users size={18} aria-hidden="true" /> Join notebook
          </button>
          <div className="picker-list">
            {matches.map((b) => (
              <button key={b.id} disabled={busy} onClick={() => onSelect(b)}>
                {b.title}{b.shared && ' · Shared by ' + b.owner}
                <span aria-hidden="true">{b.id === selected ? '●' : '↗'}</span>
              </button>
            ))}
          </div>
          {books.length === 0 ? (
            <button className="action" disabled={busy} onClick={onDefault}>
              Open Study desk
            </button>
          ) : (
            matches.length === 0 && <p>No matching notebooks.</p>
          )}
          <details>
            <summary>Manage notebooks</summary>
            <button className="text-button" disabled={busy} onClick={() => onCreate('', true)}>
              Explore sample notebook
            </button>
          </details>
          {query &&
            Object.entries(features)
              .filter(([k, label]) => k !== 'learn' && label.toLowerCase().includes(query.toLowerCase()))
              .map(([k, label]) => (
                <button className="text-button" key={k} onClick={() => onTool(k)}>
                  {label}
                </button>
              ))}
          {query.trim()===term && search.data?.map(row=>
            <button className="queue-link" key={row.id} onClick={()=>onResult(row.book,
              row.kind==='note'?'notes':row.kind==='source'?'sources':'activity',{key:row.id})}>
              {row.kind} · {row.title} ↗
            </button>
          )}
          {search.error&&<p role="alert">{search.error.message}</p>}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}

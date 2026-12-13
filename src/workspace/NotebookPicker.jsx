import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import { features } from './FeaturePanel';
import React, { useEffect, useRef, useState } from 'react';

export default function NotebookPicker({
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
        onCancel();
      }}
    >
      <button style={{ float: 'right' }} type="button" onClick={onCancel}>
        Close
      </button>
      <img className="picker-prism" src="/prism.svg" alt="" width="52" height="52" />
      <h1 id="picker-title">Open a notebook.</h1>
      <label>
        Find a notebook, tool, note or source
        <input autoFocus maxLength="100" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <div className="picker-list">
        {matches.map((b) => (
          <button key={b.id} disabled={busy} onClick={() => onSelect(b.id)}>
            {b.title}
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
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onCreate(new FormData(e.currentTarget).get('title'));
          }}
        >
          <label>
            Notebook name
            <input required maxLength="120" name="title" />
          </label>
          <button className="action" disabled={busy}>
            Create notebook
          </button>
        </form>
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
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}

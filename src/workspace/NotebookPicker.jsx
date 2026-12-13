import { features } from './FeaturePanel';
import React, { useEffect, useRef, useState } from 'react';

export default function NotebookPicker({
  books,
  selected,
  onTool,
  onSelect,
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
        Find a notebook or tool
        <input autoFocus type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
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
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}

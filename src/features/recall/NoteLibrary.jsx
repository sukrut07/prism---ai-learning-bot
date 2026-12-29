import React, { useState } from 'react';
import { ArrowUpRight, ChevronDown, Layers, Monitor, Plus, Search } from 'lucide-react';
import { parseNotes } from './study';
import './note-library.css';

function LibraryArt() {
  return <svg className="library-art" viewBox="0 0 240 120" aria-hidden="true" stroke="#19191b" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx="126" cy="106" rx="89" ry="5" fill="#19191b"/>
    <g transform="rotate(4 120 90)">
      <path d="M190 79H58a12 12 0 0 0 0 24h132Z" fill="#ffb78f"/>
      <path d="M191 83H77a8 8 0 0 0 0 16h114q-6-8 0-16Z" fill="#fffdf7"/>
      <path d="M87 90h90" strokeWidth="1.5"/>
    </g>
    <g transform="rotate(-6 120 70)">
      <path d="M57 53h135a13 13 0 0 1 0 26H57Z" fill="#d8fa65"/>
      <path d="M56 57h111a9 9 0 0 1 0 18H56q5-9 0-18Z" fill="#fffdf7"/>
      <path d="M70 65h87" strokeWidth="1.5"/>
      <path d="M91 65h15v24l-8-6-7 6Z" fill="#ff947b"/>
    </g>
    <g transform="rotate(10 120 38)">
      <rect x="54" y="20" width="126" height="31" rx="6" fill="#bca3fa"/>
      <path d="M66 21v29m6-29v29m91-29v29m6-29v29"/>
      <rect x="92" y="30" width="51" height="11" rx="2" fill="#fffdf7"/>
    </g>
    <path d="M207 9q1 16 15 18-14 2-15 18-2-16-15-18 13-2 15-18ZM26 54q1 10 10 12-9 1-10 12-2-11-10-12 8-2 10-12Z" fill="#ffda62"/>
    <path d="m35 20 9 6M32 35l10 1m176 44 8-6m-7 16 11 2"/>
  </svg>;
}

export default function NoteLibrary({ data, start, addSet, loaded }) {
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [created, setCreated] = useState('');
  const search = query.trim().toLowerCase();
  const sets = data.sets.slice().reverse().filter(set =>
    set.title.toLowerCase().includes(search) ||
    set.cards.some(([term]) => term.toLowerCase().includes(search)));

  function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    try {
      const title = fields.get('title').trim();
      const cards = parseNotes(fields.get('notes'));
      if (!title || !cards.length) throw new Error('Add a title and at least one concept.');
      addSet({ id: crypto.randomUUID(), title, cards });
      setCreated(title);
      setQuery('');
      setError('');
      form.reset();
    } catch (e) {
      setError(e.message);
    }
  }

  return <div className="note-library">
    <div className="library-intro">
      <div><h1>Note library.</h1><p><Monitor size={17}/> Study sets are stored in this browser.</p></div>
      <LibraryArt/>
    </div>
    <div className="library-grid">
      <section>
        <h2>Your study sets <span>{data.sets.length}</span></h2>
        <label className="library-search"><Search size={18}/>
          <input type="search" aria-label="Search study sets" placeholder="Search by title or term" value={query} onChange={e=>setQuery(e.target.value)}/>
        </label>
        {!sets.length && <p role="status">No matching sets. <button className="clear-search" onClick={()=>setQuery('')}>Clear search</button></p>}
        {sets.map(set => {
          const count = set.cards.length;
          const learned = Object.values(data.ratings[set.id] || {}).filter(value=>value==='learned').length;
          return <article className="set-row" key={set.id}>
            <div className="set-info">
              <div className="set-icon"><Layers size={24}/></div>
              <div><h3>{set.title}</h3><small>{count} {count===1?'concept':'concepts'} · {learned} recalled</small></div>
            </div>
            <button className="secondary" onClick={()=>start(set)}>Practice <ArrowUpRight size={17}/></button>
            <details>
              <summary>Preview concepts <ChevronDown size={16}/></summary>
              <dl>{set.cards.map(([term, definition],i)=><div key={i}><dt>{term}</dt><dd>{definition}</dd></div>)}</dl>
            </details>
          </article>;
        })}
      </section>
      <form onSubmit={save} onInput={()=>{setCreated('');setError('')}}>
        <h2><Plus size={23}/> Add a study set</h2>
        <label>Title<input required name="title" maxLength="90" placeholder="e.g. Wave optics"/></label>
        <label>Notes<small>Use one line per concept, with a colon after each term.</small>
          <textarea name="notes" rows="5" required placeholder={'Refraction: Light bending as it enters water\nReflection: Light bouncing off a surface'}/>
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="action" disabled={!loaded}>Save study set</button>
        {created && <p role="status">Added “{created}” to your study sets.</p>}
      </form>
    </div>
  </div>;
}

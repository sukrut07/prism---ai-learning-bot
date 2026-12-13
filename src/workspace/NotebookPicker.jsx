import React,{useEffect,useRef,useState} from 'react';

export default function NotebookPicker({books,selected,onSelect,onCreate,onDefault,onCancel,busy,error}){
  const dialog=useRef(null);
  const [query,setQuery]=useState('');
  useEffect(()=>{
    const el=dialog.current;
    el.showModal();
    return ()=>el.close();
  },[]);
  const matches=books.filter(b=>b.title.toLowerCase().includes(query.trim().toLowerCase()));
  return <dialog className="notebook-picker" ref={dialog} aria-labelledby="picker-title" onCancel={e=>{e.preventDefault();if(!busy)onCancel()}}>
    <img className="picker-prism" src="/prism.svg" alt="" width="52" height="52"/>
    <h1 id="picker-title">Open a notebook.</h1>
    {books.length>0&&<label>Find a notebook<input autoFocus type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>}
    <div className="picker-list">{matches.map(b=><button key={b.id} disabled={busy} onClick={()=>onSelect(b.id)}>{b.title}<span aria-hidden="true">{b.id===selected?'●':'↗'}</span></button>)}</div>
    {books.length===0?<button className="action" disabled={busy} onClick={onDefault}>Open Study desk</button>:matches.length===0&&<p>No matching notebooks.</p>}
    <details><summary>Manage notebooks</summary><form onSubmit={e=>{e.preventDefault();onCreate(new FormData(e.currentTarget).get('title'))}}>
      <label>Notebook name<input required maxLength="120" name="title"/></label><button className="action" disabled={busy}>Create notebook</button>
    </form><button className="text-button" disabled={busy} onClick={()=>onCreate('',true)}>Create DSA demo notebook</button></details>
    {error&&<p role="alert">{error}</p>}
  </dialog>;
}

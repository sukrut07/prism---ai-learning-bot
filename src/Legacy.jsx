import {get,set} from 'idb-keyval';
import React, { useEffect, useState } from 'react';
import { starter, priority, parseNotes } from './study';
import {useLocation, useNavigate} from 'react-router-dom';
import '@fontsource-variable/unbounded/index.css';
import '@fontsource-variable/dm-sans/index.css';
import './style.css';
import { ThemeSwitch } from './shared/Theme';
import Hero from './Hero';

function Brand() {
  return <a className="brand" href="/" aria-label="PRISM home"><img src="/prism.svg" alt="" />prism<span>.</span></a>;
}

const tools = [
  {name:'Recall studio', page:'practice', text:'Test what sticks with a focused round of flashcards.', color:'#cbb8fa', icon:'cards'},
  {name:'Note library', page:'library', text:'Collect your notes and build your own study sets.', color:'#dafa7d', icon:'book'},
  {name:'Learning GPS', page:'progress', text:'Track your recall and see what to revisit next.', color:'#ffc39f', icon:'target'}
];

function ToolIcon({type}) {
  return <svg width="37" height="37" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">{type==='cards'?<><path d="m4 10 22-5 6 23-22 6Z" fill="currentColor"/><path d="m10 12 23-2 2 24-23 2Z" fill="var(--accent)"/><path d="m22 15 1.5 4.5L28 21l-4.5 2-1.5 4.5-2-4.5-4-2 4-1.5Z"/></>:type==='book'?<><path d="M3 8q8-3 17 2 9-5 17-2v23q-9-2-17 3-8-5-17-3Z"/><path d="M20 10v24M7 15l8 2m10 0 8-2"/></>:<><circle cx="19" cy="22" r="14"/><circle cx="19" cy="22" r="8"/><path d="m19 22 15-16m-1-3v6h6"/></>}</svg>;
}

export default function Legacy({embedded=false}) {
  const routePage=useLocation().pathname.split('/').pop();
  const [inlinePage,setInlinePage]=useState('library');
  const page=embedded?inlinePage:routePage;
  const navigate = useNavigate();
  const [data,setData]=useState(()=>{
    try { return JSON.parse(localStorage.getItem('prism.study.v1')) || {sets:[starter], ratings:{}}; }
    catch { return {sets:[starter], ratings:{}}; }
  });
  const [storageError,setStorageError]=useState(false);
  const [loaded,setLoaded]=useState(false);
  useEffect(()=>{
    let active=true;
    async function restore(){
      try {
        if(!localStorage.getItem('prism.study.v1')){
          const backup=await get('prism-study');
          if(active&&backup?.sets?.length){setData(backup);setSelected(backup.sets[0].id)}
        }
      }catch{ /* The browser-local fallback stays available. */ }
      finally{if(active)setLoaded(true)}
    }
    restore();return()=>{active=false};
  },[]);
  const [selected,setSelected]=useState(data.sets[0].id);
  const [queue,setQueue]=useState(null);
  const [revealed,setRevealed]=useState(false);
  const [error,setError]=useState('');
  const deck=data.sets.find(set=>set.id===selected) || data.sets[0];
  const ratings=data.ratings[deck.id] || {};

  useEffect(()=>{if(!loaded)return;set('prism-study',data).catch(()=>{});try{localStorage.setItem('prism.study.v1',JSON.stringify(data));setStorageError(false)}catch{setStorageError(true)}},[data,loaded]);
  function start(set=deck) {
    const scores=data.ratings[set.id] || {};
    setSelected(set.id);
    setQueue(set.cards.map((_,i)=>i).sort((a,b)=>priority(a,scores)-priority(b,scores)));
    setRevealed(false);
    if(embedded)setInlinePage('practice');else navigate('/local/practice');
  }
  function rate(value) {
    setData(prev=>({...prev,ratings:{...prev.ratings,[deck.id]:{...prev.ratings[deck.id],[queue[0]]:value}}}));
    setQueue(queue.slice(1));setRevealed(false);
  }
  function addSet(event) {
    event.preventDefault();const fields=new FormData(event.currentTarget);
    try{
      const title=fields.get('title').trim(),cards=parseNotes(fields.get('notes'));
      if(!title || !cards.length)throw new Error('Add a title and at least one concept.');
      const set={id:crypto.randomUUID(),title,cards};
      setData(prev=>({...prev,sets:[...prev.sets,set]}));setSelected(set.id);setQueue(null);setError('');event.currentTarget.reset();
    }catch(e){setError(e.message)}
  }
  function choose(id){setSelected(id);setRevealed(false);setQueue(null)}
  const selector=<label className="select-label">Study set <select value={deck.id} onChange={e=>choose(e.target.value)}>{data.sets.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label>;
  return <div className={page==='home'?'landing':undefined}>{embedded?<div className="buttons">{['library','practice','progress'].map(p=><button key={p} onClick={()=>setInlinePage(p)}>{p}</button>)}</div>:<header className="recall-header"><Brand/><nav aria-label="Main navigation">{['workspace','library','progress'].map(p=><a key={p} href={p==='workspace'?'/workspace':'/local/'+p} aria-current={page===p?'page':undefined}>{p}</a>)}</nav><ThemeSwitch compact /></header>}
    <div>{storageError&&<p role="alert">Browser storage is unavailable. This session is saved in memory only.</p>}
    {page==='home'?<Hero start={()=>start()}/>:page==='workspace'?<><section className="tool-section"><div className="section-head"><h1>Study tools<span>.</span></h1><div className="rule"/></div><div className="tool-grid">{tools.map(t=><a href={'#'+t.page} key={t.name} style={{'--accent':t.color}} className="tool" onClick={t.page==='practice'?()=>start():undefined}><div className="tool-top"><div className="tile"><ToolIcon type={t.icon}/></div><span className="arrow">↗</span></div><h3>{t.name}</h3><p>{t.text}</p></a>)}</div></section></>:
    <>{!embedded&&<a className="back" href="/workspace">← Workspace</a>}<h1 className="page-title">{tools.find(t=>t.page===page).name}.</h1>
    {page==='library'?<div className="columns"><section className="panel"><h2>Your study sets</h2>{data.sets.map(s=><div className="set-row" key={s.id}><div><b>{s.title}</b><small>{s.cards.length} concepts</small></div><button className="secondary" onClick={()=>start(s)}>Practice ↗</button></div>)}</section>
    <form className="panel" onSubmit={addSet}><h2>Add a study set</h2><label>Title<input required name="title" maxLength="90" placeholder="e.g. Wave optics"/></label><label>Notes <small>Enter one term and definition per line.</small><textarea name="notes" rows="6" required placeholder="Refraction: A change in the direction of light…"/></label>{error&&<p role="alert">{error}</p>}<button className="action">Save study set</button></form></div>:
    page==='practice'?<section className="panel practice">{selector}{queue?.length?<><p className="meta">CARD {deck.cards.length-queue.length+1} OF {deck.cards.length}</p><h2>{deck.cards[queue[0]][0]}</h2><p>{revealed?deck.cards[queue[0]][1]:'How would you explain this concept?'}</p>{revealed?<div className="buttons"><button className="secondary" onClick={()=>rate('again')}>Review again</button><button className="action" onClick={()=>rate('learned')}>Got it ✓</button></div>:<button className="action" onClick={()=>setRevealed(true)}>Reveal answer</button>}</>:<><h2>{queue?'Session complete.':'Ready to recall?'}</h2><p>{queue?'Your ratings are saved in Learning GPS.':'Review the concepts in this study set, starting with the ones you marked for another look.'}</p><button className="action" onClick={()=>start()}>{queue?'Practice again':'Begin practice'}</button> {queue&&<button className="text-button" onClick={()=>embedded?setInlinePage("progress"):navigate("/local/progress")}>See progress →</button>}</>}</section>:
    <section className="panel">{selector}<h2>{Object.values(ratings).filter(v=>v==='learned').length} of {deck.cards.length} recalled</h2><p>Concepts marked for review come first in your next session.</p>{deck.cards.map(([term],i)=><div className="set-row" key={i}><b>{term}</b><span>{({learned:'Recalled',again:'Review again'})[ratings[i]] || 'Unseen'}</span></div>)}<button className="action" onClick={()=>start()}>Practice this set ↗</button></section>}</>}
    </div>{!embedded&&<footer><b>prism.</b><span>Learn what matters.</span><div className="swatches" aria-hidden="true">{['#baa5ef','#dcf887','#ffd28f','#f6ad99'].map(c=><i key={c} style={{background:c}}/>)}</div></footer>}</div>;
}


import React,{lazy,Suspense,useEffect,useRef,useState} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {api} from './api';
import {QRCodeSVG} from 'qrcode.react';
import Result from './Result';
import Lab from './Lab';
import Notetaker from './Notetaker';

const CodeEditor=lazy(()=>import('./CodeEditor'));
const modes = {canvas:'Ask Smart Canvas',passages:'Find source passages',tutor:'Ask Gemini',roadmap:'Plan a learning roadmap',papers:'Find research papers',videos:'Find educational videos',math:'Calculate an expression',dataset:'Profile CSV data',diagnostics:'Check Python syntax',execute:'Run code in isolation'};
const tabs = {notebook:'Source desk',tutor:'Tutor & research',studio:'Creation studio',code:'CodeLab',lab:'Interactive lab',practice:'Learning GPS'};
export default function Workspace(){
  const {id,studio='notebook'}=useParams(),navigate=useNavigate();
  const [account,setAccount]=useState(null),[books,setBooks]=useState([]),[book,setBook]=useState(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[mode,setMode]=useState('passages');
  const [search,setSearch]=useState(''),[palette,setPalette]=useState(false),[dark,setDark]=useState(()=>localStorage.getItem('prism.theme')==='dark');
  const [code,setCode]=useState(''),[language,setLanguage]=useState('Python');
  const coding=['execute','diagnostics'].includes(mode);
  const current=useRef(id);current.current=id;
  const base='/notebooks/'+id;
  const [job,setJob]=useState(null);
  const [capture,setCapture]=useState(null);
  useEffect(()=>{
    if(!job||job.book!==id)return;
    const events=new EventSource('/api'+base+'/jobs/'+job.id+'/events');
    events.onmessage=e=>{
      const data=JSON.parse(e.data);
      if(['failed','cancelled','completed'].includes(data.state)){
        events.close();setJob(null);
        if(data.error)setError(data.error);
        refresh().catch(failed);
      }else setJob(prev=>prev?{...prev,state:data.state}:null);
    };
    return()=>events.close();
  },[job?.id,id]);
  async function queueCanvas(prompt){
    const j=await api(base+'/jobs','POST',{prompt,request_id:crypto.randomUUID()});
    setJob({book:id,id:j.id,state:'queued'});
  }
  async function refresh(){
    const [list,detail]=await Promise.all([api('/notebooks'),id?api(base):Promise.resolve(null)]);
    if(current.current===id){setBooks(list);setBook(detail)}
  }
  function failed(e){if(e.status===401)navigate('/login',{replace:true});else setError(e.message)}
  useEffect(()=>{let active=true;setBook(null);setError('');setSearch('');
    api('/me').then(user=>{if(active){setAccount(user);return refresh()}}).catch(e=>{if(active)failed(e)});return()=>{active=false}
  },[id]);
  useEffect(()=>{const key=e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setPalette(v=>!v)}if(e.key==='Escape')setPalette(false)};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[]);
  async function run(operation){setBusy(true);setError('');try{await operation();await refresh()}catch(e){failed(e)}finally{setBusy(false)}}
  async function newBook(title,demo=false){const b=await api('/notebooks'+(demo?'/demo':''),'POST',demo?undefined:{title});navigate('/notebooks/'+b.id)}
  async function importLocal(){
    const data=JSON.parse(localStorage.getItem('prism.study.v1')||'{}');
    if(!data.sets?.length)throw new Error('No local recall sets were found in this browser.');
    for(const s of data.sets)await api(base+'/import','POST',{...s,ratings:data.ratings?.[s.id]||{}});
  }
  const entries=book?.entries??[],sources=entries.filter(e=>e.kind==='source');
  const filtered=entries.filter(e=>!['version','capture'].includes(e.kind)&&e.title.toLowerCase().includes(search.toLowerCase())).slice().reverse();
  const nav=(tab)=>'/notebooks/'+id+'/'+tab;
  return <div className={'academic '+(dark?'night':'')}><header><Link className="brand" to="/"><img src="/prism.svg" alt=""/>prism.</Link><Link to="/workspace">Workspace</Link><button onClick={()=>setPalette(!palette)} title="Find a notebook (Ctrl/Cmd + K)">Find ⌘K</button><button onClick={()=>{setDark(!dark);localStorage.setItem('prism.theme',dark?'light':'dark')}}>{dark?'Light':'Dark'} theme</button>{account&&<button onClick={()=>run(async()=>{await api('/logout','POST');navigate('/login')})}>Sign out</button>}</header>
    {palette&&<section className="finder" aria-label="Notebook finder"><label>Find notebook<input autoFocus type="search" value={search} onChange={e=>setSearch(e.target.value)}/></label>{books.filter(b=>b.title.toLowerCase().includes(search.toLowerCase())).map(b=><Link key={b.id} to={'/notebooks/'+b.id} onClick={()=>{setPalette(false);setSearch('')}}>{b.title}</Link>)}<button onClick={()=>setPalette(false)}>Close</button></section>}
    <div className="desk"><aside><Link to="/workspace">All notebooks</Link>{id&&Object.entries(tabs).map(([k,label])=><Link aria-current={k===studio?'page':undefined} key={k} to={nav(k)}>{label}</Link>)}<hr/><Link to="/local/library">Local recall ↗</Link><Link to="/">Optics lab ↗</Link></aside>
    <main aria-busy={busy}>{error&&<p className="notice" role="alert">{error}</p>}{job?.book===id&&job&&<p role="status">Smart Canvas · {job.state} <button onClick={()=>run(()=>api(base+'/jobs/'+job.id,'DELETE'))}>Cancel</button></p>}{busy&&<p role="status">Processing…</p>}
    {!id?<><div className="desk-title"><p className="eyebrow">ACADEMIC WORKSPACE / 2.0</p><h1>Your notebooks.</h1><p>Keep sources, questions and study materials together by subject.</p></div><form className="inline" onSubmit={e=>{e.preventDefault();const title=new FormData(e.currentTarget).get('title');run(()=>newBook(title))}}><label>Notebook name<input name="title" placeholder="e.g. Discrete mathematics" required maxLength="120"/></label><button disabled={busy} className="action">Create notebook</button></form><div className="book-list">{books.map(b=><Link key={b.id} to={'/notebooks/'+b.id}>{b.title}<span>↗</span></Link>)}</div><button disabled={busy} className="secondary" onClick={()=>run(()=>newBook('',true))}>Create DSA demo notebook</button>{account&&<Notetaker key={account.name}/>}</>:
    book?<><div className="desk-title"><p className="eyebrow">NOTEBOOK / {tabs[studio]??'Source desk'}</p><h1>{book.title}</h1></div>
    {studio==='notebook'&&<div className="desk-panel"><h2>Import sources</h2><form className="inline" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(()=>api(base+'/sources','POST',f))}}><label>Document · up to 5 MB<input name="file" type="file" accept=".pdf,.txt,.md,.csv,.docx,.pptx,.xlsx,.png,.jpg,.jpeg,.webp,.mp3,.wav" required/></label><button disabled={busy} className="action">Add source</button></form><p><small>Image text is read locally. Audio files are sent to the configured Gemini provider for transcription.</small></p><details><summary>Other import options</summary><form className="inline" onSubmit={e=>{e.preventDefault();const body=Object.fromEntries(new FormData(e.currentTarget));run(()=>api(base+'/github','POST',body))}}><label>Public GitHub repository<input name="repo" placeholder="owner/repository" required/></label><label>File path<input name="path" placeholder="src/example.py" required/></label><button className="secondary">Import file</button></form>
      <button className="secondary" onClick={()=>run(async()=>{const session=await api(base+'/capture','POST');setCapture({book:id,url:location.origin+'/capture#'+session.token,expires:session.expires})})}>Create phone upload QR</button>
      {capture?.book===id&&<div><QRCodeSVG value={capture.url}/><p>One upload before {new Date(capture.expires*1000).toLocaleTimeString()}. Your phone must be able to reach this site.</p></div>}</details>
      <button disabled={busy} className="text-button" onClick={()=>run(importLocal)}>Import this browser’s recall sets</button></div>}
    {studio==='tutor'&&<form className="desk-panel" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(()=>mode==='canvas'?queueCanvas(f.get('prompt')):api(base+'/tools','POST',{tool:mode,prompt:coding?code:f.get('prompt'),days:Number(f.get('days')||7),grounded:f.get('grounded')==='on',language,stdin:f.get('stdin')||''}))}}><label>Tool<select value={mode} onChange={e=>setMode(e.target.value)}>{Object.entries(modes).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>{coding?<Suspense fallback={<p>Loading code editor…</p>}><CodeEditor value={code} onChange={setCode} language={mode==='diagnostics'?'Python':language}/></Suspense>:<label>{mode==='dataset'?'CSV with column headers':['execute','diagnostics'].includes(mode)?'Source code':'Question or topic'}<textarea required name="prompt" maxLength="24000" rows="4"/></label>}{mode==='roadmap'&&<label>Study days<input type="number" min="1" max="30" defaultValue="7" name="days"/></label>}{mode==='execute'&&<><label>Standard input<textarea name="stdin" maxLength="4000"/></label><label>Language<select value={language} onChange={e=>setLanguage(e.target.value)}>{['Python','C++','C','Java','JavaScript'].map(s=><option key={s}>{s}</option>)}</select></label></>}{mode==='tutor'&&<label><input type="checkbox" defaultChecked name="grounded"/> Ground answer in notebook sources</label>}<button className="action" disabled={busy||(mode==='canvas'&&job?.book===id)}>{modes[mode]}</button></form>}
    {studio==='studio'&&<form className="desk-panel" onSubmit={e=>{e.preventDefault();const body=Object.fromEntries(new FormData(e.currentTarget));run(()=>api(base+'/artifacts','POST',body))}}><h2>Create from a source</h2><p>Build an editable draft from extracted passages.</p><label>Source<select required name="source">{sources.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label><label>Format<select name="kind"><option value="slides">Slide deck · PPTX</option><option value="document">Report · DOCX</option><option value="audio">Narrated overview · WAV</option><option value="video">Narrated slides · MP4</option><option value="diagram">Sequence of passages · SVG</option></select></label><button disabled={busy||!sources.length} className="action">Create draft</button>{!sources.length&&<p><Link to={nav('notebook')}>Import a source to begin.</Link></p>}</form>}
    {studio==='practice'&&<section className="desk-panel"><h2>Graph diagnostics</h2><p>Calculate shortest paths. A missed answer leads to practice adding edge weights.</p><button disabled={busy} className="action" onClick={()=>run(()=>api(base+'/practice','POST'))}>Generate question</button></section>}
    {studio==='code'&&<form className="desk-panel" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(()=>api(base+'/benchmark','POST',{original:f.get('original'),proposed:f.get('proposed'),language:f.get('language'),cases:[{stdin:f.get('stdin'),expected:f.get('expected')}]}))}}>
      <h2>Compare implementations</h2><p>Test both versions against an expected output before comparing three runs on the isolated runner.</p><label>Language<select name="language">{['C++','Python','C','Java','JavaScript'].map(s=><option key={s}>{s}</option>)}</select></label>
      {['Original','Proposed','Stdin','Expected'].map((v,i)=><label key={v}>{v}<textarea required={i<2} name={v.toLowerCase()} rows={i<2?5:2}/></label>)}<button disabled={busy} className="action">Verify and benchmark</button></form>}
    {studio==='lab'&&<Lab/>}
    <section className="entries"><h2>Notebook activity</h2><label>Filter by title<input type="search" value={search} onChange={e=>setSearch(e.target.value)}/></label>{filtered.map(item=><Result key={item.id} {...{item,base,run}}/>)}{!entries.length&&<p>Import a source or start a question to add your first entry.</p>}</section>
    </>:<p>Opening notebook…</p>}</main></div></div>
}

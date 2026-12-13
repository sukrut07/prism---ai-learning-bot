import React,{useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {api} from './api';
export default function Login(){
  const [register,setRegister]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const navigate=useNavigate();
  const target=useLocation().state?.returnTo;
  const destination=/^\/(workspace|notebooks)([/?#]|$)/.test(target)?target:'/workspace';
  async function submit(e){
    e.preventDefault(); setBusy(true);setError('');
    try{await api(register?'/register':'/login','POST',Object.fromEntries(new FormData(e.currentTarget)));navigate(destination,{replace:true});}
    catch(e){setError(e.message)}finally{setBusy(false)}
  }
  return <main className="auth"><Link to="/" className="brand"><img src="/prism.svg" alt=""/>prism.</Link><form className="panel" onSubmit={submit}><h1>{register?'Create an account':'Welcome back.'}</h1><p>Keep your notebooks, source documents and study progress together.</p><label>Username<input name="name" autoComplete="username" required minLength="3" maxLength="80" pattern="[a-zA-Z0-9_.\-]+"/></label><label>Password<input name="password" type="password" autoComplete={register?'new-password':'current-password'} minLength="10" maxLength="128" required/></label>{error&&<p role="alert">{error}</p>}<button className="action" disabled={busy}>{register?'Create account':'Sign in'}</button><button type="button" className="text-button" onClick={()=>{setRegister(!register);setError('')}}>{register?'Use existing account':'Create an account'}</button></form><Link to="/local/library">Continue with local recall →</Link></main>
}

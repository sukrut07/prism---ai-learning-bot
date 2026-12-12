import React,{useState} from 'react';
import {api} from './api';
export default function Capture(){
  const [message,setMessage]=useState(''),[done,setDone]=useState(false),[busy,setBusy]=useState(false);
  return <main className="auth"><form className="panel" onSubmit={async e=>{
    e.preventDefault();const data=new FormData(e.currentTarget);data.append('token',location.hash.slice(1));setBusy(true);
    try{await api('/capture','POST',data);setMessage('Source added to the notebook.');setDone(true);history.replaceState(null,'','/capture')}catch(e){setMessage(e.message)}finally{setBusy(false)}
  }}><h1>Send a source.</h1><p>Choose a photograph, PDF or text file to add to the linked notebook.</p><label>Source file<input type="file" name="file" required accept=".png,.jpeg,.jpg,.webp,.txt,.pdf"/></label><button className="action" disabled={done||busy}>Upload</button><p role="status">{message}</p></form></main>
}

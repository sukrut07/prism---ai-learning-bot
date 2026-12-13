import React, {lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter, Routes, Route, Link, Navigate, useNavigate} from 'react-router-dom';
import '@fontsource-variable/unbounded/index.css';
import '@fontsource-variable/dm-sans/index.css';
import './style.css';
import './workspace/workspace.css';
import Hero from './Hero';
const Sample = lazy(()=>import('./features/academy/Sample'))
const Legacy = lazy(()=>import('./Legacy'));
const Workspace = lazy(()=>import('./workspace/Workspace'));
const Capture=lazy(()=>import('./workspace/Capture'));
const Login = lazy(()=>import('./workspace/Login'));
const old = {workspace:'/workspace',library:'/local/library',practice:'/local/practice',progress:'/local/progress',home:'/'};
if (location.pathname==='/' && Object.hasOwn(old,location.hash.slice(1))) history.replaceState(null,'',old[location.hash.slice(1)]);
function Landing() {
  const navigate=useNavigate();
  return <div className="landing"><header><Link to="/" className="brand"><img src="/prism.svg" alt=""/>prism.</Link><nav><Link to="/sample">Explore sample notebook</Link><Link to="/workspace">Workspace</Link><Link to="/local/library">Local recall</Link></nav></header><main><Hero start={()=>navigate('/workspace')}/></main><footer><b>prism.</b><span>Learn what matters.</span></footer></div>;
}
createRoot(document.getElementById('root')).render(<BrowserRouter><Suspense fallback={<main>Opening workspace…</main>}><Routes>
  <Route path="/sample" element={<Sample/>}/><Route path="/" element={<Landing/>}/><Route path="/capture" element={<Capture/>}/><Route path="/login" element={<Login/>}/>
  {['practice','library','progress'].map(p=><Route key={p} path={'/local/'+p} element={<Legacy/>}/>)}
  {['/workspace','/notebooks','/notebooks/:id','/notebooks/:id/:studio'].map(path=><Route key={path} path={path} element={<Workspace/>}/>)}
  <Route path="*" element={<Navigate to="/workspace" replace/>}/>
</Routes></Suspense></BrowserRouter>);

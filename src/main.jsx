import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/unbounded/index.css';
import '@fontsource-variable/dm-sans/index.css';
import './style.css';
import Hero from './Hero';

function Brand() {
  return <a className="brand" href="#workspace" aria-label="PRISM workspace"><img src="./prism.svg" alt="" />prism<span>.</span></a>;
}

function App() {
  return <><header><Brand /></header><main><Hero start={()=>location.hash="library"}/></main></>;
}

createRoot(document.getElementById('root')).render(<App />);

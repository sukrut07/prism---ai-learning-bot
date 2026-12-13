import React,{useState} from 'react';

export const features = {
  aid:'AI study aid', sources:'Import sources', pdf:'Document to PDF', roadmap:'Roadmap creator',
  studio:'Creation studio', notes:'Notetaker', timer:'Study timer', classrooms:'Classrooms & Meet',
  practice:'Graph diagnostics', benchmark:'CodeLab benchmarks', graph:'Interactive graph lab',
  optics:'Optics lab', recall:'Local recall', activity:'Notebook activity'
};

export default function FeaturePanel({active,onSelect}){
  const [open,setOpen]=useState(()=>!matchMedia('(max-width:760px)').matches);
  return <div className="feature-panel">
    <button className="feature-toggle" type="button" aria-controls="feature-list" aria-expanded={open} onClick={()=>setOpen(!open)}>
      Features <span aria-hidden="true">{open?'−':'+'}</span>
    </button>
    <nav id="feature-list" aria-label="Dashboard features" hidden={!open}>
      {Object.entries(features).map(([key,label])=><button type="button" key={key} aria-pressed={active===key} onClick={()=>{
        onSelect(key);if(matchMedia('(max-width:760px)').matches)setOpen(false);
      }}>{label}</button>)}
    </nav>
  </div>
}

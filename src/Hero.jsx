import React, {useEffect, useState} from 'react';
import ShapeGrid from './ShapeGrid';

function PrismPlate() {
  const spectrum = ['#ff948c','#ffbc77','#f7ea7d','#bfe39b','#8acbdf','#bc9df0'];
  return <figure className="plate"><figcaption><span>FIG. 01</span> LIGHT DISPERSION</figcaption>
    <svg viewBox="0 0 440 245" role="img" aria-label="A beam of white light enters a glass prism and splits into six colours">
      <defs><pattern id="graph" width="19" height="19" patternUnits="userSpaceOnUse"><path d="M19 0H0V19" fill="none" stroke="#948bae" strokeOpacity=".17"/></pattern>
      <linearGradient id="glass" x2=".85" y2="1"><stop stopColor="#f6f0ff"/><stop offset="1" stopColor="#aa91ed"/></linearGradient></defs>
      <rect width="440" height="245" fill="#ded6f3"/><rect width="440" height="245" fill="url(#graph)"/>
      <ellipse cx="232" cy="209" rx="92" ry="8" fill="#8e7faa" opacity=".27"/>
      <g stroke="#26212d" strokeWidth="2" strokeLinejoin="round">
      <path d="m0 148 177-43 4 12L0 163" fill="#fffaf1"/>
      <path d="m223 31 37 18 53 144-35 12Z" fill="#9881c8"/>
      <path d="m223 31-82 150 137 24Z" fill="url(#glass)"/>
      <path d="m141 181 137 24 35-12-133-23Z" fill="#bba6ec" opacity=".65"/>
      </g>
      <path d="m177 105 88 4 4 17-92-9Z" fill="white" opacity=".68"/>
      {spectrum.map((color,i)=><path key={color} d={`M${252+i*.8} ${108+i*3} L440 ${48+i*20} v20 L${253+i*.8} ${111+i*3}Z`} fill={color} stroke="#211c26" strokeWidth=".7"/>)}
      <path d="m220 50-61 116" stroke="#fff" strokeWidth="3" opacity=".85"/>
      <g fill="#28212e" fontFamily="monospace" fontSize="9"><text x="17" y="127">λ IN</text><text x="370" y="190">λ OUT</text></g>
      </svg></figure>;
}

export default function Hero({start}) {
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduced(media.matches);media.addEventListener('change',change);return ()=>media.removeEventListener('change',change)},[]);
  return <section className="hero"><div className="grid-bg" aria-hidden="true"><ShapeGrid shape="square" direction="diagonal" lineColor="rgba(42,39,52,.18)" cellSize={40} speed={0.5} rainbow fillOpacity={0.55} clickCascade intro={!reduced} paused={reduced}/></div>
    <div className="intro"><div className="eyebrow"><i/> LEARNING WORKSPACE</div><h1>Learning<br/>in <em>focus.</em></h1><p>Turn your notes into recall practice. Find the concepts that need a second look.</p><button className="action" onClick={start}>Start a session <span>↗</span></button></div>
    <PrismPlate/></section>;
}

import React, {useEffect, useRef, useState} from 'react';
import {lightSources} from './lightSources';
import { useTheme } from '../../shared/Theme';
import ShapeGrid from './ShapeGrid';

function PrismIllustration() {
  const spectrum = ['#ff948c','#ffbc77','#f7ea7d','#bfe39b','#8acbdf','#bc9df0'];
  return <svg viewBox="0 0 440 245" role="img" aria-label="A beam of white light enters a glass prism and splits into six colours">
      <defs>
      <linearGradient id="glass" x2=".85" y2="1"><stop stopColor="#f6f0ff"/><stop offset="1" stopColor="#aa91ed"/></linearGradient></defs>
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
      </svg>;
}

const models = [
  {name: 'Prism', effect: 'Light dispersion'},
  {name: 'Sphere', effect: 'Rays converge'},
  {name: 'Block', effect: 'Parallel rays shift'},
  {name: 'Convex lens', effect: 'Focuses light'},
  {name: 'Concave lens', effect: 'Spreads light'}
];

export function PrismPlate() {
  const scene = useRef(null);
  const [index, setIndex] = useState(0);
  const model = models[index];
  const [sourceIndex, setSourceIndex] = useState(0);
  const source = lightSources[sourceIndex];
  function nextSource() {
    const next = (sourceIndex + 1) % lightSources.length;
    scene.current.setSource(lightSources[next]);
    setSourceIndex(next);
  }
  function nextShape() {
    const next = (index + 1) % models.length;
    scene.current.setShape(models[next].name);
    setIndex(next);
  }
  const canvas = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;

    import('./PrismScene').then(({mountPrism}) => {
      if (active) {
        scene.current = mountPrism(canvas.current);
        setReady(true);
      }
    }).catch(() => { if (active) setReady(false); });
    return () => { active = false; scene.current?.dispose(); scene.current = null; };
  }, []);
  return <figure className="plate">
    <figcaption className="shape-caption">
      <span aria-live="polite">{model.name} · {source.color && model.name === 'Prism' ? 'Beam deflection' : model.effect}</span>
      {ready && <div className="optic-controls">
        <button type="button" className="shape-switch" onClick={nextShape}>Switch shape ↻</button>
        <button type="button" className="shape-switch" onClick={nextSource} aria-label={`Switch light source. Current source: ${source.name}`}>
          <i className="source-dot" style={{background: source.color ?? 'white'}} aria-hidden="true"/> {source.name} ↻
        </button>
      </div>}
    </figcaption>
    {ready && <small className="prism-hint">Hover or tap to trace light · Drag to rotate</small>}
    <div className="prism-stage">
      {!ready && <PrismIllustration/>}
      <canvas ref={canvas} className="prism-canvas" style={{visibility: ready ? 'visible' : 'hidden'}}
        tabIndex={ready ? 0 : -1} aria-label={`Interactive ${model.name.toLowerCase()}. Arrow keys rotate. Enter or Space toggles the light.`}/>
    </div>
  </figure>;
}

export function HoverGrid({dark=false}) {
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduced(media.matches);media.addEventListener('change',change);return ()=>media.removeEventListener('change',change)},[]);
  return <div className="grid-bg" aria-hidden="true"><ShapeGrid shape="square" direction="none" lineColor={dark?"rgba(220,210,244,.18)":"rgba(42,39,52,.18)"} cellSize={40} speed={0} rainbow fillOpacity={0.55} fade={0.25} clickCascade={false} intro={false} paused={reduced}/></div>;
}

export default function Hero({start, grid = true}) {
  const { dark } = useTheme();
  return <section className="hero">{grid && <HoverGrid dark={dark}/>}
    <div className="intro"><div className="eyebrow"><i/> PRISM / LEARNING WORKSPACE</div><h1>Learning<br/>in <em>focus.</em></h1><p>Pick a role, build your roadmap and turn what you learn into projects you can explain.</p><button className="action" onClick={start}>Build my roadmap <span aria-hidden="true">↗</span></button> <a className="workspace-link" href="#career-map">How it works ↓</a></div>
    <PrismPlate/></section>;
}

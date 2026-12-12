import React,{useState} from 'react';
export function dijkstra(weights){
  const links=[[0,1,weights[0]],[0,2,weights[1]],[1,2,weights[2]],[1,3,weights[3]],[2,3,weights[4]]];
  const dist=[0,Infinity,Infinity,Infinity],done=new Set(),steps=[{dist:[...dist],done:[]}];
  while(done.size<4){
    let next=-1;
    for(let v=0;v<4;v++)if(!done.has(v)&&(next===-1||dist[v]<dist[next]))next=v;
    done.add(next);
    for(const [a,b,w] of links){if(a===next)dist[b]=Math.min(dist[b],dist[a]+w);if(b===next)dist[a]=Math.min(dist[a],dist[b]+w)}
    steps.push({dist:[...dist],done:[...done]});
  }
  return steps;
}
export default function Lab(){
  const [weights,setWeights]=useState([2,5,1,6,2]),[step,setStep]=useState(0);
  const state=dijkstra(weights)[step],pos=[[35,80],[135,30],[135,130],[235,80]],pairs=[[0,1],[0,2],[1,2],[1,3],[2,3]];
  return <section className="lab"><h2>Shortest path lab</h2><p>Start at A. At each step, settle the closest unvisited node and update its neighbours.</p><svg viewBox="0 0 270 160" role="img" aria-label="Weighted graph with four vertices">{pairs.map(([a,b],i)=><g key={i}><line x1={pos[a][0]} y1={pos[a][1]} x2={pos[b][0]} y2={pos[b][1]} stroke="currentColor"/><text x={(pos[a][0]+pos[b][0])/2+3} y={(pos[a][1]+pos[b][1])/2-4}>{weights[i]}</text></g>)}{pos.map(([x,y],i)=><g key={x+y}><circle cx={x} cy={y} r="15" fill={state.done.includes(i)?'#dafa7d':'#ded2ff'} stroke="#19191b"/><text x={x} y={y+5} textAnchor="middle">{'ABCD'[i]}</text></g>)}</svg><p aria-live="polite">Distance estimates · {state.dist.map((v,i)=>'ABCD'[i]+' '+(Number.isFinite(v)?v:'∞')).join(' / ')}</p><button className="action" onClick={()=>setStep(step===4?0:step+1)}>{step===4?'Reset':'Next step'}</button><details><summary>Edit edge weights</summary>{pairs.map(([a,b],i)=><label key={i}>{'ABCD'[a]}–{'ABCD'[b]}<input type="range" value={weights[i]} min="1" max="10" onChange={e=>{setWeights(weights.map((v,j)=>i===j?Number(e.target.value):v));setStep(0)}}/></label>)}</details></section>
}

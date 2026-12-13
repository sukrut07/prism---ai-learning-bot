import React,{useEffect,useRef} from 'react';

const colours=['#c5a5ff','#9ddaf6','#ffc89f','#d5f776','#f7addc'];

export default function DeskBackdrop(){
  const layer=useRef(null);
  useEffect(()=>{
    const media=matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
    const cells=layer.current.children;
    let frame=0,x=0,y=0,last='',index=0,lit=null;
    function fade(){
      if(!lit)return;
      lit.style.opacity='0';
      lit.animate([{opacity:.55},{opacity:0}],{duration:430,easing:'ease-out'});
      lit=null;
    }
    function paint(){
      frame=0;
      const col=Math.floor(x/40),row=Math.floor(y/40),key=col+','+row;
      if(key===last)return;
      last=key;
      fade();
      const cell=cells[index++%cells.length];
      cell.style.transform='translate3d('+col*40+'px,'+row*40+'px,0)';
      cell.style.backgroundColor=colours[Math.abs(col+row)%colours.length];
      cell.getAnimations().forEach(a=>a.cancel());
      cell.style.opacity='.55';lit=cell;
      const prism=document.querySelector('.picker-prism') || document.querySelector('.feature-dashboard .brand img');
      if(prism)prism.style.transform='translate3d('+((x/innerWidth-.5)*10)+'px,'+((y/innerHeight-.5)*8)+'px,0)';
    }
    function move(e){
      if(!media.matches||e.pointerType==='touch')return;
      x=e.clientX;y=e.clientY;
      if(!frame)frame=requestAnimationFrame(paint);
    }
    function leave(){cancelAnimationFrame(frame);frame=0;last='';fade()}
    document.documentElement.addEventListener('pointerleave',leave);
    window.addEventListener('pointermove',move,{passive:true});
    return ()=>{document.documentElement.removeEventListener('pointerleave',leave);window.removeEventListener('pointermove',move);cancelAnimationFrame(frame)};
  },[]);
  return <div ref={layer} aria-hidden="true" className="desk-backdrop">{Array.from({length:12},(_,i)=><i key={i}/>)}</div>;
}

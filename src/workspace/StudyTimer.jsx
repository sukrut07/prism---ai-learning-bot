import React, {useEffect, useState} from 'react';

const modes = {Focus:25, 'Short break':5, 'Long break':15, Countdown:10, Stopwatch:0};
function fresh(mode) {
  return {mode, minutes:modes[mode], elapsed:0, started:null};
}

export default function StudyTimer({account,state,act}) {
  const key='prism.timer.'+account;
  const [timer,setTimer]=useState(()=>{
    try {const value=JSON.parse(localStorage.getItem(key));if(value && Object.hasOwn(modes,value.mode))return value;} catch {}
    return fresh('Focus');
  });
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{try {localStorage.setItem(key,JSON.stringify(timer));} catch {}},[key,timer]);
  useEffect(()=>{
    if(timer.started===null)return;
    const interval=setInterval(()=>setNow(Date.now()),200);
    return ()=>clearInterval(interval);
  },[timer.started]);
  const elapsed=timer.elapsed+(timer.started===null?0:Math.max(0,now-timer.started));
  const stopwatch=timer.mode==='Stopwatch';
  const duration=timer.minutes*60000;
  const finished=!stopwatch && elapsed>=duration;
  useEffect(()=>{
    if(finished && timer.started!==null){
      if(timer.mode==='Focus')act({action:'focus',answer:Math.floor((duration-timer.elapsed)/1000),key:String(timer.started)})
      setTimer(t=>({...t,elapsed:duration,started:null}));
    }
  },[finished,timer.started,duration]);
  const seconds=stopwatch?Math.floor(elapsed/1000):Math.ceil(Math.max(0,duration-elapsed)/1000);
  function toggle(){
    const time=Date.now();setNow(time);
    if(timer.started&&['Focus','Stopwatch'].includes(timer.mode)&&time-timer.started>=1000){
      act({action:'focus',answer:Math.min(14400,Math.floor((time-timer.started)/1000)),key:String(timer.started)})
    }
    setTimer(t=>t.started===null?{...t,started:time,elapsed:finished?0:t.elapsed}:{...t,started:null,elapsed:t.elapsed+Math.max(0,time-t.started)});
  }
  return <section className="study-clock"><h2>Study timer</h2><label>Timer mode<select value={timer.mode} onChange={e=>setTimer(fresh(e.target.value))}>{Object.keys(modes).map(m=><option key={m}>{m}</option>)}</select></label>
    {timer.mode==='Countdown'&&<label>Minutes<input type="number" min="1" max="240" value={timer.minutes} onChange={e=>setTimer({...fresh('Countdown'),minutes:Math.max(1,Math.min(240,Number(e.target.value)))})}/></label>}
    <div className="clock-face" role="timer">{String(Math.floor(seconds/60)).padStart(2,'0')}:{String(seconds%60).padStart(2,'0')}</div>
    <button className="action" onClick={toggle}>{timer.started!==null?'Pause':finished?'Restart':timer.elapsed?'Resume':'Start'}</button> <button className="text-button" onClick={()=>setTimer({...timer,elapsed:0,started:null})}>Reset</button>
    <span role="status">{finished?'Session complete.':''}</span><h3>Focus history</h3>
    {Object.values(state.sessions||{}).reverse().map((s,i)=><p key={i}>{new Date(s.time*1000).toLocaleString()} · {s.seconds}s</p>)}</section>;
}
